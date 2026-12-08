from pathlib import Path

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from app.config import settings
from app.schemas import AnalyzeRequest, ChatRequest, ReplyRequest, SpeakRequest
from app.services.asr import transcribe_audio
from app.services.gemini import analyze, chat, generate_reply
from app.services.metrics import transcript_metrics
from app.services.tts import synthesize

app = FastAPI(title="VaaniSense AI", version="1.0.0")
origins = [item.strip() for item in settings.cors_origins.split(",") if item.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "VaaniSense AI"}


@app.post("/api/transcribe")
async def transcribe(file: UploadFile = File(...)):
    allowed = {".mp3", ".wav", ".m4a", ".ogg", ".webm", ".mpeg", ".mpga"}
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in allowed:
        raise HTTPException(400, "Unsupported audio format.")
    content = await file.read()
    if not content:
        raise HTTPException(400, "Uploaded file is empty.")
    if len(content) > settings.max_upload_mb * 1024 * 1024:
        raise HTTPException(413, f"File exceeds {settings.max_upload_mb} MB.")
    try:
        result = await transcribe_audio(file.filename or "recording.webm", content)
        result["metrics"] = transcript_metrics(
            result["transcript"], result["duration_sec"]
        )
        return result
    except Exception as exc:
        raise HTTPException(502, str(exc)) from exc


@app.post("/api/analyze")
async def analyze_call(body: AnalyzeRequest):
    try:
        return analyze(
            body.transcript, body.language,
            [segment.model_dump() for segment in body.segments],
        )
    except Exception as exc:
        raise HTTPException(502, str(exc)) from exc


@app.post("/api/chat")
async def chat_call(body: ChatRequest):
    try:
        return chat(
            body.transcript, body.question,
            [segment.model_dump() for segment in body.segments],
        )
    except Exception as exc:
        raise HTTPException(502, str(exc)) from exc


@app.post("/api/reply")
async def reply_call(body: ReplyRequest):
    try:
        return generate_reply(body.transcript, body.language)
    except Exception as exc:
        raise HTTPException(502, str(exc)) from exc


@app.post("/api/speak")
async def speak(body: SpeakRequest):
    try:
        path = await synthesize(body.text, body.language)
        return FileResponse(path, media_type="audio/mpeg", filename="vaanisense-reply.mp3")
    except Exception as exc:
        raise HTTPException(502, str(exc)) from exc
