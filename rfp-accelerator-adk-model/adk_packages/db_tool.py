"""
Backend database operations — save and fetch RFP responses.

Replaces: rfp_search.py save_response() and escape_special_chars_maketrans()
No LangChain dependency.
"""
import httpx
from adk_packages.config import DB_API
from adk_packages.status_output import print_status

MAIN_URL = DB_API.strip()
SAVE_RESPONSE_URL = f"{MAIN_URL}/save_model_response"


def escape_special_chars(text: str) -> str:
    """Escape special characters before storing in the database."""
    table = str.maketrans({
        "'":  "''",
        '"':  '""',
        "\\": "\\\\",
        "%":  "\\%",
        "_":  "\\_",
        "\r": "\\r",
        "\t": "\\t",
        "|":  "\\|",
        "&":  "\\&",
    })
    return text.translate(table)


def save_rfp_response(
    expert_request_id: str,
    question_id: int,
    response: str,
    dependency: str,
    context: str,
    run_status: str = "processed",
    process_status: str = "pa_review",
) -> dict:
    """
    Save a generated RFP answer to the backend database.

    Args:
        expert_request_id: The RFP file/request identifier.
        question_id: The individual question identifier.
        response: The generated answer text.
        dependency: JSON-serialised list of dependent question IDs.
        context: Retrieved document context used to generate the answer.
        run_status: Processing status ('processed' or 'error').
        process_status: Review stage (default 'pa_review').

    Returns:
        dict with 'success' (bool) and 'status_code' (int).
    """
    payload = {
        "expert_request_id": expert_request_id,
        "action": "update_model_response",
        "data": [{
            "question_id":    str(question_id),
            "response":       escape_special_chars(response),
            "dependency":     dependency,
            "run_status":     run_status,
            "context":        escape_special_chars(context),
            "process_status": process_status,
        }],
    }
    try:
        resp = httpx.post(SAVE_RESPONSE_URL, json=payload, timeout=90, verify=False)
        print_status(f"save_response status: {resp.status_code}")
        return {"success": resp.status_code == 200, "status_code": resp.status_code}
    except Exception as e:
        print_status(f"save_response error: {e}", stat="ERROR")
        return {"success": False, "status_code": 0}


def save_error_response(expert_request_id: str, question_id: int, dependency: str) -> None:
    """Save an error placeholder when answer generation fails."""
    save_rfp_response(
        expert_request_id=expert_request_id,
        question_id=question_id,
        response="Unable to generate model response",
        dependency=dependency,
        context="",
        run_status="error",
        process_status="pa_review",
    )
