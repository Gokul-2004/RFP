"""
ADK-based RFP Answer Agent.

Replaces:
  - rfp_search.py  (RetrievalQA, PromptTemplate, LLMChainFilter, etc.)
  - merge_retriever.py (MergerRetriever, ContextualCompressionRetriever,
                        EmbeddingsRedundantFilter, LongContextReorder,
                        DocumentCompressorPipeline)
  - custom_retriever.py (LangChain BaseRetriever wrapper)
  - search_app.py  (DocArrayInMemorySearch, VertexAIEmbeddings re-ranking)
  - custom_llm.py  (LangChain LLM wrapper)

Architecture:
  ADK Agent (Gemini) orchestrates tool calls:
    1. search_rfp_data_store — called once per data store in DATA_STORE_LIST
    2. Agent synthesises retrieved segments into a grounded answer
  Runs fully on GCP — no LangChain, no re-embedding step.
"""
import datetime
import uuid
from typing import Optional

from google.adk.agents import Agent
from google.adk.runners import Runner
from google.adk.sessions import InMemorySessionService
from google.genai import types as genai_types

from adk_packages.config import (
    SEARCH_MODEL_NAME,
    DATA_STORE_LIST,
    LOG_NAME,
)
from adk_packages.search_tool import search_rfp_data_store
from adk_packages.db_tool import save_rfp_response, save_error_response
from adk_packages.translate_tool import translate_text
from adk_packages.status_output import print_status

from google.cloud import logging as gcp_logging

logging_client = gcp_logging.Client()
logger = logging_client.logger(LOG_NAME)

# ---------------------------------------------------------------------------
# Agent definition
# ---------------------------------------------------------------------------

AGENT_INSTRUCTION = """
You are an intelligent AI assistant specialising in answering RFP (Request for Proposal) questions for enterprise clients.

Your job for each request:
1. Call search_rfp_data_store for EVERY data store listed in the user message — no exceptions.
2. Carefully read ALL retrieved document segments from every data store.
3. Synthesise a single, comprehensive, grounded answer using only the retrieved context.
4. Append a References section listing every unique source link.

ANSWERING RULES:
- Use ONLY information from retrieved context. Never fabricate answers.
- If the exact question-answer pair appears in context, reproduce the answer verbatim.
- If the answer cannot be determined from context: say "I cannot determine the answer to that."
- If context is empty: say "I do not know the answer to that."
- Previous questions are provided for CONTEXT only — answer only the PRESENT question.
- Use Search Refinement Keywords to focus the answer on the right topic.
- Write in THIRD PERSON — never first person.
- Never mention source file names or document titles in the answer body.
- Never tell the user to verify information on the internet.
- If sources conflict, prefer the most recently dated information.
- Use markdown formatting with proper explanation.
- Never use large headers (# or ##) in your answer.
- If conflicting information exists across sources, note the conflict briefly.

OUTPUT FORMAT:
[Detailed answer in markdown, without large headers]

#### References
[source link 1]
[source link 2]
"""

# ---------------------------------------------------------------------------
# Session service and runner (initialised once, reused across requests)
# ---------------------------------------------------------------------------

_session_service = InMemorySessionService()

def _build_agent() -> Agent:
    return Agent(
        name="rfp_answer_agent",
        model=SEARCH_MODEL_NAME,
        description="Answers RFP questions using Vertex AI Search knowledge bases. No LangChain.",
        instruction=AGENT_INSTRUCTION,
        tools=[search_rfp_data_store],
    )

_agent  = _build_agent()
_runner = Runner(
    agent=_agent,
    app_name="rfp-accelerator-adk",
    session_service=_session_service,
)


# ---------------------------------------------------------------------------
# Public interface — called by main.py background tasks
# ---------------------------------------------------------------------------

async def run_rfp_search(
    log_id: str,
    search_parameters: dict,
    translate_service: str,
    model_parameters: dict,
) -> None:
    """
    Full search-and-answer pipeline for a single RFP question.

    1. Translate query to English.
    2. Run the ADK agent — it calls search_rfp_data_store per data store.
    3. Agent synthesises the grounded answer.
    4. Translate answer back if needed.
    5. Save result to the backend DB.
    """
    query_raw     = str(search_parameters["query"]["query"])
    question_id   = search_parameters["query"]["question_id"]
    exp_id        = search_parameters["query"]["expert_request_id"]
    prev_ques     = search_parameters["query"].get("prev_ques", [])
    search_ref    = search_parameters["query"].get("search_refinement", "")
    page_size     = search_parameters.get("page_size", 10)

    # --- 1. Translation (query → English) ---
    try:
        translation  = translate_text("en", query_raw)
        query_en     = translation["translatedText"]
        language     = translation["detectedSourceLanguage"]
    except Exception as tr_err:
        print_status(f"Translation skipped: {tr_err}", stat="WARNING")
        query_en = query_raw
        language = "en"

    if translate_service == "gt":
        language = "en"

    logger.log_text(f"Run: {log_id} detected_language: {language}", severity="INFO")
    logger.log_text(f"Run: {log_id} query: {query_en[:80]}", severity="INFO")

    # --- 2. Build agent message ---
    data_stores_block = "\n".join(f"  - {ds}" for ds in DATA_STORE_LIST)
    agent_message = f"""Answer this RFP question using the knowledge base.

PRESENT QUESTION: {query_en}
QUESTION ID: {question_id}
EXPERT REQUEST ID: {exp_id}
RUN ID: {log_id}
DATE: {datetime.date.today()}
ANSWER LANGUAGE: {language}
SEARCH REFINEMENT KEYWORDS: {search_ref}
PREVIOUS QUESTIONS (context only): {prev_ques}

DATA STORES TO SEARCH (call search_rfp_data_store for EACH):
{data_stores_block}

For each data store above call search_rfp_data_store with:
  data_store_id  = <the data store id>
  query          = the present question
  prev_questions = the previous questions list
  search_refinement = the search refinement keywords
  page_size      = {page_size}

After all searches, write the answer following your instructions.
"""

    # --- 3. Run ADK agent ---
    try:
        session_id = log_id
        await _session_service.create_session(
            app_name="rfp-accelerator-adk",
            user_id="rfp-system",
            session_id=session_id,
        )

        final_answer = ""
        content_in = genai_types.Content(
            role="user",
            parts=[genai_types.Part(text=agent_message)],
        )

        async for event in _runner.run_async(
            user_id="rfp-system",
            session_id=session_id,
            new_message=content_in,
        ):
            if event.is_final_response():
                if event.content and event.content.parts:
                    final_answer = event.content.parts[0].text

        print_status(f"Agent completed for run {log_id}")
        logger.log_text(f"Run: {log_id} agent completed", severity="INFO")

    except Exception as agent_err:
        print_status(f"Agent error: {agent_err}", stat="ERROR")
        logger.log_text(f"Run: {log_id} agent error: {agent_err}", severity="ERROR")
        save_error_response(exp_id, question_id, str(prev_ques))
        return

    if not final_answer:
        save_error_response(exp_id, question_id, str(prev_ques))
        return

    # --- 4. Translate answer back (Google Translate path only) ---
    if translate_service == "gt" and language != "en":
        try:
            back = translate_text(language, final_answer)
            final_answer = back["translatedText"]
            logger.log_text(f"Run: {log_id} answer translated back to {language}", severity="INFO")
        except Exception as tr_err:
            print_status(f"Back-translation skipped: {tr_err}", stat="WARNING")

    # --- 5. Save to backend DB ---
    save_rfp_response(
        expert_request_id=exp_id,
        question_id=question_id,
        response=final_answer,
        dependency=str(prev_ques),
        context="",          # context is embedded in the answer via citations
        run_status="processed",
        process_status="pa_review",
    )
    logger.log_text(f"Run: {log_id} saved successfully", severity="INFO")
    print_status(f"Run {log_id} complete")
