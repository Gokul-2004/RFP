"""
Vertex AI Search tool for the ADK agent.

Replaces: search_app.py + custom_retriever.py + merge_retriever.py
          (DocArrayInMemorySearch, LangChain BaseRetriever, MergerRetriever,
           EmbeddingsRedundantFilter, LongContextReorder, DocumentCompressorPipeline)

Uses Vertex AI Search directly — no LangChain, no re-embedding step.
Documents are returned to the ADK agent which synthesises the final answer.
"""
import datetime
from typing import Optional

from google.api_core.client_options import ClientOptions
from google.cloud import discoveryengine_v1beta as discoveryengine

from adk_packages.config import PROJECT_ID, LOCATION_ID, SEARCH_PAGE_SIZE
from adk_packages.status_output import print_status


def _get_search_client() -> discoveryengine.SearchServiceClient:
    client_options = (
        ClientOptions(api_endpoint=f"{LOCATION_ID}-discoveryengine.googleapis.com")
        if LOCATION_ID != "global"
        else None
    )
    return discoveryengine.SearchServiceClient(client_options=client_options)


def search_rfp_data_store(
    data_store_id: str,
    query: str,
    prev_questions: list,
    search_refinement: str,
    page_size: int = 10,
) -> dict:
    """
    Search a Vertex AI Search data store and return relevant document segments.

    Searches the specified knowledge base data store for information relevant to
    the RFP question. Returns extracted document segments and a Vertex AI summary.
    The ADK agent uses these results to synthesise the final grounded answer.

    Args:
        data_store_id: The Vertex AI Search engine/data store ID to query.
        query: The RFP question to search for.
        prev_questions: Previous questions in the RFP for context.
        search_refinement: Keywords that guide the search focus.
        page_size: Number of document segments to retrieve (default 10).

    Returns:
        dict with keys:
            data_store (str): The data store that was searched.
            documents (list): Extracted segments, each with 'content' and 'source'.
            vertex_summary (str): Vertex AI Search's built-in grounded summary.
            total_segments (int): Number of segments retrieved.
    """
    preamble = (
        f"You are an intelligent assistant helping with RFP questions.\n"
        f"Date today: {datetime.date.today()}\n"
        f"Search refinement keywords: [{search_refinement}]\n"
        f"Previous questions (context only): {prev_questions}\n"
        f"Answer only the present question. Do not make up answers. "
        f"If the answer is not in the context say so."
    )

    full_query = query
    if prev_questions:
        full_query = (
            "Previous questions: " + " | ".join(str(q) for q in prev_questions)
            + "\nPresent question: " + query
        )

    serving_config = (
        f"projects/{PROJECT_ID}/locations/{LOCATION_ID}/collections/default_collection"
        f"/engines/{data_store_id}/servingConfigs/default_config"
    )

    content_search_spec = discoveryengine.SearchRequest.ContentSearchSpec(
        extractive_content_spec=(
            discoveryengine.SearchRequest.ContentSearchSpec.ExtractiveContentSpec(
                max_extractive_segment_count=4,
            )
        ),
        summary_spec=(
            discoveryengine.SearchRequest.ContentSearchSpec.SummarySpec(
                summary_result_count=3,
                include_citations=True,
                ignore_adversarial_query=True,
                ignore_non_summary_seeking_query=True,
                model_prompt_spec=(
                    discoveryengine.SearchRequest.ContentSearchSpec.SummarySpec.ModelPromptSpec(
                        preamble=preamble,
                    )
                ),
                model_spec=(
                    discoveryengine.SearchRequest.ContentSearchSpec.SummarySpec.ModelSpec(
                        version="stable",
                    )
                ),
            )
        ),
    )

    request = discoveryengine.SearchRequest(
        serving_config=serving_config,
        query=full_query,
        page_size=page_size,
        content_search_spec=content_search_spec,
        query_expansion_spec=discoveryengine.SearchRequest.QueryExpansionSpec(
            condition=discoveryengine.SearchRequest.QueryExpansionSpec.Condition.AUTO,
        ),
        spell_correction_spec=discoveryengine.SearchRequest.SpellCorrectionSpec(
            mode=discoveryengine.SearchRequest.SpellCorrectionSpec.Mode.AUTO,
        ),
    )

    try:
        client = _get_search_client()
        response = client.search(request)
    except Exception as e:
        print_status(f"Vertex AI Search error [{data_store_id}]: {e}", stat="ERROR")
        return {
            "data_store": data_store_id,
            "documents": [],
            "vertex_summary": "",
            "total_segments": 0,
        }

    documents = []
    for result in response.results:
        title = str(result.document.derived_struct_data.get("title", ""))
        link  = str(result.document.derived_struct_data.get("link", ""))
        md_link = f"[{title}]({link})" if title else link

        for field_key, field_val in result.document.derived_struct_data.items():
            if field_key == "extractive_segments":
                for segment in field_val:
                    content = str(segment.get("content", "")).strip()
                    if content:
                        documents.append({"content": content, "source": md_link})

    vertex_summary = ""
    if response.summary and response.summary.summary_text:
        vertex_summary = response.summary.summary_text

    print_status(
        f"Search [{data_store_id}]: {len(documents)} segments retrieved"
    )

    return {
        "data_store": data_store_id,
        "documents": documents,
        "vertex_summary": vertex_summary,
        "total_segments": len(documents),
    }
