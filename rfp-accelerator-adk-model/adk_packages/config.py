"""
Configuration handling — reads config.ini.
"""
import ast
import configparser

config = configparser.ConfigParser()
config.read("config.ini")

# Search / model parameters
_SEARCH = config["search-model-parameters"]
SEARCH_MODEL_NAME            = _SEARCH["model_name"]
SEARCH_MODEL_TEMPERATURE     = float(_SEARCH["temperature"])
SEARCH_MODEL_MAX_OUTPUT_TOKENS = int(_SEARCH["max_output_tokens"])
SEARCH_MODEL_TOP_P           = float(_SEARCH["top_p"])
SEARCH_MODEL_TOP_K           = int(_SEARCH["top_k"])
SEARCH_LANGUAGE_TRANSLATION  = _SEARCH["language_translation"]
SEARCH_PAGE_SIZE             = int(_SEARCH["page_size"])

# Dependency-extraction LLM parameters
_DEPS = config["deps-parameters"]
DEPS_LLM                     = _DEPS["llm"]
DEPS_TEMPERATURE             = float(_DEPS["temperature"])
DEPS_MAX_TOKEN               = int(_DEPS["max_output_tokens"])
DEPS_CONTEXT_LENGTH          = int(_DEPS["deps_context_length"])

# GCP project
_PROJ = config["project-general"]
LOG_NAME   = _PROJ["LOG_NAME"]
PROJECT_ID = _PROJ["PROJECT_ID"]
REGION     = _PROJ["REGION"]

# Vertex AI Search data stores
_DS = config["datastore"]
LOCATION_ID     = _DS["LOCATION_ID"]
DATA_STORE_LIST = [ds.strip() for ds in _DS["DATA_STORE_LIST"].split(",")]

# Backend database API
DB_API = config["db"]["DATABASE_API"]

# Auth / secrets
_AUTH      = config["auth"]
SECRET_ID    = _AUTH["SECRET_ID"]
SECRETS_NAME = str(_AUTH["SECRETS_NAME"])
