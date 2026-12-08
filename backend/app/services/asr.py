import httpx

from app.config import settings

GROQ_URL = "https://api.groq.com/openai/v1/audio/transcriptions"


async def transcribe_audio(filename: str, content: bytes) -> dict:
    if not settings.groq_api_key:
        raise RuntimeError("GROQ_API_KEY is not configured.")

    headers = {"Authorization": f"Bearer {settings.groq_api_key}"}
    data = {
        "model": settings.groq_model,
        "response_format": "verbose_json",
        "timestamp_granularities[]": "segment",
    }
    files = {"file": (filename, content, "application/octet-stream")}
    async with httpx.AsyncClient(timeout=180) as client:
        response = await client.post(GROQ_URL, headers=headers, data=data, files=files)

    if response.status_code >= 400:
        raise RuntimeError(
            f"Groq transcription failed ({response.status_code}): {response.text[:500]}"
        )

    payload = response.json()
    segments = [
        {
            "id": i,
            "start": float(segment.get("start", 0)),
            "end": float(segment.get("end", 0)),
            "text": segment.get("text", "").strip(),
        }
        for i, segment in enumerate(payload.get("segments", []))
    ]
    return {
        "language": payload.get("language", "unknown"),
        "duration_sec": float(payload.get("duration", 0) or 0),
        "transcript": payload.get("text", ""),
        "segments": segments,
    }
