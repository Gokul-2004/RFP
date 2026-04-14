"""
Entry point — FastAPI application.

Same API contract as rfp-accelerator-customer-model/main.py so the backend
does not need any changes. Swap the App Engine service name to point here.

Endpoints:
  POST /string-query  — single question search + answer
  POST /deps-query    — full RFP file processing with dependency analysis
  GET  /              — health check
"""
import uuid

from fastapi import BackgroundTasks, FastAPI, HTTPException, Body, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, validator, root_validator

from adk_packages.rfp_agent import run_rfp_search
from adk_packages.deps_agent import deps_process
from adk_packages.question_retrieval import get_questions_by_req_id_by_status
from adk_packages.validation import validate_dict_values
from adk_packages.status_output import print_status
from adk_packages.config import SEARCH_LANGUAGE_TRANSLATION

app = FastAPI(title="RFP Accelerator — ADK Model")

app.add_middleware(
    CORSMiddleware,
    allow_origins="*",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Request schemas (identical to the original model so the backend is unchanged)
# ---------------------------------------------------------------------------

class StringQuery(BaseModel):
    """Single-question search request."""
    model_parameters: dict
    search_parameters: dict
    language_translation: str

    @root_validator(pre=True)
    def root_validate(cls, v):
        expected = {
            "model_parameters":   dict,
            "search_parameters":  dict,
            "language_translation": str,
        }
        if validate_dict_values(v, expected):
            raise HTTPException(status_code=400, detail="Invalid root parameter")
        return v

    @validator("model_parameters")
    def validate_model_parameters(cls, v):
        expected = {
            "model_name":        str,
            "temperature":       float,
            "max_output_tokens": int,
            "top_p":             float,
            "top_k":             int,
            "preview_model":     bool,
        }
        if validate_dict_values(v, expected):
            raise HTTPException(status_code=400, detail="Invalid model parameter")
        return v

    @validator("search_parameters")
    def validate_search_parameters(cls, v):
        expected_outer = {"query": dict, "page_size": int}
        expected_query = {
            "query":             str,
            "prev_ques":         list,
            "question_id":       int,
            "expert_request_id": str,
            "search_refinement": str,
            "run_id":            str,
        }
        if validate_dict_values(v["query"], expected_query):
            raise HTTPException(status_code=400, detail="Invalid search:query parameter")
        if validate_dict_values(v, expected_outer):
            raise HTTPException(status_code=400, detail="Invalid search parameter")
        return v


class DepsExtract(BaseModel):
    """Full-file dependency-extraction request."""
    expert_request_id: str
    user_name: str
    token: str

    @root_validator(pre=True)
    def root_validate(cls, v):
        expected = {"expert_request_id": str, "user_name": str, "token": str}
        if validate_dict_values(v, expected):
            raise HTTPException(status_code=400, detail="Invalid root parameter")
        return v


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@app.post("/string-query")
async def string_query(
    background_tasks: BackgroundTasks,
    string_query_data: StringQuery = Body(...),
) -> dict:
    """
    Answer a single RFP question asynchronously.

    Starts a background task that:
      1. Searches all Vertex AI Search data stores via the ADK agent.
      2. Synthesises a grounded answer.
      3. Saves the result to the backend database.

    Returns an answer_id that the backend polls to retrieve the result.
    """
    query = string_query_data.search_parameters["query"].get("query")
    if not query:
        raise HTTPException(status_code=400, detail="String query is required")

    print_status(f"Query received: {str(query)[:15]}.....")
    log_id = str(uuid.uuid4())

    # Stamp the run_id into search_parameters so it's available downstream
    string_query_data.search_parameters["query"]["run_id"] = log_id

    background_tasks.add_task(
        run_rfp_search,
        log_id,
        string_query_data.search_parameters,
        string_query_data.language_translation,
        string_query_data.model_parameters,
    )
    return {"answer_id": log_id, "status": "logged"}


@app.post("/deps-query")
async def deps_query(
    background_tasks: BackgroundTasks,
    deps_query_data: DepsExtract,
) -> dict:
    """
    Process a full RFP file with dependency analysis.

    Fetches all questions with status='waiting', analyses dependencies between
    them, and answers each question using the ADK agent.  All work runs in a
    background task so the response is returned immediately.
    """
    exp_id     = deps_query_data.expert_request_id
    user_ldap  = deps_query_data.user_name
    token      = deps_query_data.token

    if not exp_id:
        raise HTTPException(status_code=400, detail="expert_request_id is required")

    _, dta = get_questions_by_req_id_by_status(exp_id, "waiting", token, user_ldap)
    if dta is None or len(dta) == 0:
        print_status("No questions found for this expert_request_id", stat="WARNING")
        raise HTTPException(
            status_code=400,
            detail="Invalid request — no questions under provided expert_request_id",
        )

    dta.fillna("", inplace=True)
    log_id = str(uuid.uuid4())

    # Default model parameters (same defaults as config.ini)
    model_parameters = {
        "model_name":        "gemini-2.0-flash",
        "temperature":       0.0,
        "max_output_tokens": 1024,
        "top_p":             0.9,
        "top_k":             40,
        "preview_model":     True,
    }

    background_tasks.add_task(
        deps_process,
        dta,
        run_rfp_search,           # pass the agent fn — no internal HTTP hop
        SEARCH_LANGUAGE_TRANSLATION,
        model_parameters,
        log_id,
    )
    return {"status": "queued", "id": log_id}


@app.get("/")
async def home() -> dict:
    """Health check."""
    return {"message": "RFP Accelerator — ADK Model is running"}
