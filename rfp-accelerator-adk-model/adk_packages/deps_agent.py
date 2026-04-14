"""
Dependency analysis for RFP questions.

Replaces: deps_extractor.py
  - Removes: langchain_core.output_parsers.JsonOutputParser
  - Removes: langchain_core.prompts.PromptTemplate
  - Removes: langchain_core.pydantic_v1.BaseModel / Field
  - Removes: langchain_google_vertexai.VertexAI

Uses Gemini directly via the Vertex AI SDK.
response_mime_type="application/json" replaces JsonOutputParser — Gemini
outputs valid JSON natively without any parsing glue.
"""
import json
import time

import vertexai
from vertexai.generative_models import GenerativeModel
from google.cloud import logging as gcp_logging
from pandas import DataFrame

from adk_packages.config import (
    DEPS_LLM,
    DEPS_TEMPERATURE,
    DEPS_MAX_TOKEN,
    DEPS_CONTEXT_LENGTH,
    PROJECT_ID,
    REGION,
    LOG_NAME,
    DB_API,
)
from adk_packages.db_tool import save_rfp_response, save_error_response
from adk_packages.status_output import print_status

vertexai.init(project=PROJECT_ID, location=REGION)

logging_client = gcp_logging.Client()
logger = logging_client.logger(LOG_NAME)

MAIN_URL = DB_API.strip()


# ---------------------------------------------------------------------------
# Dependency extraction — direct Gemini call, no LangChain
# ---------------------------------------------------------------------------

def _build_deps_prompt(question: str, prev_questions: list) -> str:
    """Load and format the dependency analysis prompt."""
    with open("prompts/dependency_prompt.txt", "r", encoding="UTF-8") as f:
        template = f.read()
    return template.format(query=question, prev_ques=prev_questions)


def analyze_dependencies(question: str, prev_questions: list) -> dict:
    """
    Determine which previous questions the current question depends on.

    Uses Gemini with native JSON output mode — no LangChain JsonOutputParser.

    Args:
        question: The RFP question to analyse.
        prev_questions: All preceding questions for context.

    Returns:
        dict with keys: present_question, dependent_questions, reason.
    """
    prompt = _build_deps_prompt(question, prev_questions)
    model  = GenerativeModel(DEPS_LLM)

    response = model.generate_content(
        prompt,
        generation_config={
            "temperature":      DEPS_TEMPERATURE,
            "max_output_tokens": DEPS_MAX_TOKEN,
            "response_mime_type": "application/json",  # native JSON — replaces JsonOutputParser
        },
    )

    try:
        return json.loads(response.text)
    except json.JSONDecodeError:
        # Fallback: no dependencies if the model output is malformed
        return {
            "present_question":    question,
            "dependent_questions": [],
            "reason":              "JSON parse error — treating as independent.",
        }


# ---------------------------------------------------------------------------
# Full deps processing loop — called from main.py /deps-query endpoint
# ---------------------------------------------------------------------------

async def deps_process(
    data: DataFrame,
    run_rfp_search_fn,        # injected to avoid circular imports
    translate_service: str,
    model_parameters: dict,
    log_id: str,
) -> None:
    """
    Process all questions in an RFP file:
      1. Determine question dependencies via Gemini.
      2. Call the ADK RFP agent for each question with its dependency context.

    Replaces: deps_extractor.deps_process() + the internal HTTP self-call to /string-query.

    Args:
        data: DataFrame of questions with columns: question, id, expert_request_id,
              search_refinement.
        run_rfp_search_fn: The async run_rfp_search function from rfp_agent.py.
        translate_service: 'gt' or 'mt'.
        model_parameters: Model config dict.
        log_id: Unique run identifier for logging.
    """
    print_status(f"deps_process started for run {log_id}")

    try:
        for i in range(len(data)):
            start_idx = max(0, i - DEPS_CONTEXT_LENGTH)

            # --- Dependency analysis ---
            try:
                prev_questions = list(data["question"][start_idx:i])
                deps_result    = analyze_dependencies(data["question"][i], prev_questions)
                dependent_qs   = deps_result.get("dependent_questions", [])
            except Exception as deps_err:
                print_status(f"Deps error q{i}: {deps_err}", stat="WARNING")
                dependent_qs = []

            # --- Build search parameters (same shape as /string-query payload) ---
            search_parameters = {
                "query": {
                    "query":             data["question"][i],
                    "prev_ques":         dependent_qs,
                    "question_id":       int(data["id"][i]),
                    "expert_request_id": data["expert_request_id"][i],
                    "search_refinement": data["search_refinement"][i],
                    "run_id":            log_id,
                },
                "page_size": 10,
            }

            logger.log_text(
                f"Run: {log_id} processing question {i+1}/{len(data)}",
                severity="INFO",
            )

            # --- Call the ADK agent directly (no internal HTTP hop) ---
            await run_rfp_search_fn(
                log_id=f"{log_id}-q{i}",
                search_parameters=search_parameters,
                translate_service=translate_service,
                model_parameters=model_parameters,
            )

            time.sleep(0.2)   # small back-off between questions

    except Exception as e:
        log = f"Run: {log_id} deps_process exception: {e}"
        logger.log_text(log, severity="ERROR")
        print_status(f"deps_process exception: {e}", stat="ERROR")
