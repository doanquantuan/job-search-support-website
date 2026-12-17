import re


def clean_text(text: str) -> str:
    """Normalize and clean input text before feeding into ML models."""
    if not text:
        return ""
    text = text.strip()
    text = re.sub(r"\s+", " ", text)
    return text
