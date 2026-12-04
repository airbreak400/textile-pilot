import hashlib
import json
import logging
import requests
from django.conf import settings

logger = logging.getLogger(__name__)


def compute_input_hash(prefix: str, data: dict) -> str:
    serialized = json.dumps(data, sort_keys=True, separators=(",", ":"), default=str)
    return hashlib.sha256(f"{prefix}:{serialized}".encode("utf-8")).hexdigest()


def call_gemini_json(
    system_instruction: str,
    user_payload: dict,
    max_output_tokens: int = 1024,
    timeout: float = 8.0,
) -> dict | None:
    """
    Token-economical wrapper around Gemini REST API using Flash-Lite models.
    - Compact JSON serialization (no whitespace) minimizes prompt tokens.
    - Tries GEMINI_MODEL (gemini-3.5-flash-lite) and retries once on 503/429 with gemini-3.1-flash-lite.
    - Cached in AIInsight by caller so repeat page loads use 0 tokens.
    """
    api_key = getattr(settings, "GEMINI_API_KEY", "").strip()
    if not api_key:
        return None

    primary_model = getattr(settings, "GEMINI_MODEL", "gemini-3.5-flash-lite")
    models_to_try = [primary_model]
    if primary_model != "gemini-3.1-flash-lite":
        models_to_try.append("gemini-3.1-flash-lite")

    compact_input = json.dumps(user_payload, ensure_ascii=False, separators=(",", ":"), default=str)

    body = {
        "systemInstruction": {
            "parts": [{"text": system_instruction}],
        },
        "contents": [
            {
                "role": "user",
                "parts": [{"text": compact_input}],
            }
        ],
        "generationConfig": {
            "temperature": 0.1,
            "maxOutputTokens": max_output_tokens,
            "responseMimeType": "application/json",
        },
    }

    for model in models_to_try:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
        try:
            resp = requests.post(url, json=body, timeout=timeout)
            if resp.status_code in (429, 500, 502, 503, 504) and model != models_to_try[-1]:
                continue
            resp.raise_for_status()
            result = resp.json()
            candidates = result.get("candidates") or []
            if not candidates:
                continue
            text = candidates[0].get("content", {}).get("parts", [{}])[0].get("text", "")
            if not text:
                continue
            return json.loads(text)
        except Exception as exc:
            logger.warning("Gemini API (%s) failed: %s", model, exc)
            continue

    return None
