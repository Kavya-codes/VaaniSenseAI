import uuid
from pathlib import Path

import edge_tts

VOICE_MAP = {
    "hi": "hi-IN-SwaraNeural",
    "en": "en-IN-NeerjaNeural",
    "ta": "ta-IN-PallaviNeural",
    "te": "te-IN-ShrutiNeural",
    "bn": "bn-IN-TanishaaNeural",
    "mr": "mr-IN-AarohiNeural",
}


async def synthesize(text: str, language: str) -> Path:
    language_code = language.split("-")[0].lower()
    voice = VOICE_MAP.get(language_code, "en-IN-NeerjaNeural")
    output_dir = Path("/tmp/vaanisense-audio")
    output_dir.mkdir(parents=True, exist_ok=True)
    path = output_dir / f"{uuid.uuid4().hex}.mp3"
    communicate = edge_tts.Communicate(text, voice)
    await communicate.save(str(path))
    return path
