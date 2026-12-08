# VaaniSense AI

Multilingual speech analytics MVP for Indian customer-support and insurance calls.

## Features
- Audio upload (`.mp3`, `.wav`, `.m4a`, `.ogg`, `.webm`) and browser microphone recording
- Groq Whisper transcription with timestamped segments and language detection
- Gemini structured call analytics: summary, sentiment, intent, urgency, entities, action items, keywords and evidence-based compliance flags
- Transcript-grounded Q&A with quoted evidence and timestamps
- Same-language customer reply generation and Edge-TTS voice output
- Lightweight duration, WPM and filler-word metrics
- FastAPI backend + Next.js/TypeScript/Tailwind frontend

> This is an MVP, not a validated compliance product. Compliance flags are suggestions for human review. Do not upload real customer recordings containing personal or financial information unless you have the required consent and authorization.

## Requirements
- Python 3.10+
- Node.js 20+
- Groq API key
- Google Gemini API key

## Backend
```bash
cd backend
python -m venv .venv
# Windows: .venv\\Scripts\\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
# Copy .env.example to .env, then set GROQ_API_KEY and GEMINI_API_KEY
uvicorn app.main:app --reload --port 8000
```
Health check: http://localhost:8000/health

## Frontend
```bash
cd frontend
npm install
# Copy .env.local.example to .env.local
npm run dev
```
Open http://localhost:3000. Set `NEXT_PUBLIC_API_BASE_URL=http://localhost:8000` in `.env.local`.

## API
- `POST /api/transcribe` multipart field `file`
- `POST /api/analyze` JSON `{ "transcript": "...", "language": "hi", "segments": [] }`
- `POST /api/chat` JSON `{ "transcript": "...", "question": "...", "segments": [] }`
- `POST /api/reply` JSON `{ "transcript": "...", "language": "hi" }`
- `POST /api/speak` JSON `{ "text": "...", "language": "hi" }` returns MP3 bytes
- `GET /health`

## Production checklist
Add authentication, rate limiting, durable storage, retention controls, consent workflows, audit logs, PII redaction, strict output validation and a human-review workflow before handling real customer data. Provider file/duration limits also apply.
