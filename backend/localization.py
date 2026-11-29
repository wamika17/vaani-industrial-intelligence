"""Small, fixed response templates; these are not machine translation."""
import json
from pathlib import Path

with (Path(__file__).parent.parent / "shared" / "assistant-messages.json").open(encoding="utf-8") as file:
    MESSAGES = json.load(file)

def assistant_message(language: str, key: str, **values) -> str:
    selected = language if language in MESSAGES.get(key, {}) else "English"
    return MESSAGES[key][selected].format(**values)
