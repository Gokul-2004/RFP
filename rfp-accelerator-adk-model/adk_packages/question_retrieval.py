"""
Fetches questions to process from the backend database API.
"""
import json
import requests
import pandas as pd
from google.cloud import secretmanager

from adk_packages.config import DB_API, PROJECT_ID, SECRET_ID, SECRETS_NAME
from adk_packages.status_output import print_status

MAIN_URL = DB_API.strip()
GET_QUESTIONS_URL = f"{MAIN_URL}/run_model_question"

# Load JWT secret once at startup
_secret_client = secretmanager.SecretManagerServiceClient()
_secret_response = _secret_client.access_secret_version(request={"name": SECRETS_NAME})
JWT_SECRET_KEY = _secret_response.payload.data.decode("UTF-8")


def get_questions_by_req_id_by_status(exp_id: str, exp_status: str, token: str, user_ldap: str):
    """
    Fetch questions from the backend for a given expert request ID and status.

    Returns:
        (count, DataFrame) — count of questions and the questions as a DataFrame.
    """
    payload = {
        "expert_request_id": exp_id,
        "run_status": exp_status,
        "token": token,
        "user_ldap": user_ldap,
    }
    try:
        response = requests.post(GET_QUESTIONS_URL, json=payload, timeout=30)
        if response.status_code == 200:
            data = json.loads(response.text)
            if data.get("questions") is None:
                return 0, []
            return len(data["questions"]), pd.DataFrame(data["questions"])
        print_status("DB error fetching questions", stat="ERROR")
        return 0, []
    except Exception as e:
        print_status(f"Exception fetching questions: {e}", stat="ERROR")
        return 0, []
