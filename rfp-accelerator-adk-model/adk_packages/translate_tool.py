"""
Google Cloud Translation wrapper.
No LangChain dependency.
"""
from google.cloud import translate_v2 as translate


def translate_text(target: str, text: str) -> dict:
    """
    Translate text to the target language using Google Cloud Translation.

    Args:
        target: ISO 639-1 language code (e.g. 'en', 'fr').
        text: Text to translate.

    Returns:
        dict with 'translatedText' and 'detectedSourceLanguage'.
    """
    if isinstance(text, bytes):
        text = text.decode("utf-8")
    client = translate.Client()
    return client.translate(text, target_language=target)
