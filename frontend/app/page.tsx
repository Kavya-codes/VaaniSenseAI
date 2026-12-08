"use client";

import { useRef, useState } from "react";
import {
  AudioLines, Bot, CheckCircle2, CircleAlert, FileAudio, Languages,
  Loader2, Mic, Play, Send, ShieldCheck, Sparkles, UploadCloud, Volume2,
} from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";
type Segment = { id: number; start: number; end: number; text: string };
type Analysis = {
  summary: string; translated_summary_en: string; sentiment: string;
  sentiment_score: number; intent: string; urgency: string;
  entities: Record<string, string | null>; action_items: string[];
  keywords: string[]; compliance_risk: string;
};
const fmt = (n: number) =>
  `${Math.floor(n / 60).toString().padStart(2, "0")}:${Math.floor(n % 60).toString().padStart(2, "0")}`;

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [transcript, setTranscript] = useState("");
  const [segments, setSegments] = useState<Segment[]>([]);
  const [language, setLanguage] = useState("unknown");
  const [duration, setDuration] = useState(0);
  const [metrics, setMetrics] = useState<any>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [question, setQuestion] = useState("What does the customer want?");
  const [answer, setAnswer] = useState<any>(null);
  const [reply, setReply] = useState("");
  const [audioUrl, setAudioUrl] = useState("");
  const [recording, setRecording] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const input = useRef<HTMLInputElement>(null);

  async function request(path: string, body: unknown) {
    const response = await fetch(API + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.detail || "Request failed");
    }
    return response.json();
  }

  async function processAudio(selected: File) {
    setFile(selected); setError(""); setAnalysis(null); setAnswer(null);
    setBusy("Transcribing audio…");
    try {
      const form = new FormData(); form.append("file", selected);
      const response = await fetch(API + "/api/transcribe", { method: "POST", body: form });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.detail || "Transcription failed");
      }
      const result = await response.json();
      setTranscript(result.transcript); setSegments(result.segments || []);
      setLanguage(result.language || "unknown"); setDuration(result.duration_sec || 0);
      setMetrics(result.metrics || null); setBusy("Analyzing conversation…");
      const insights = await request("/api/analyze", {
        transcript: result.transcript, language: result.language, segments: result.segments || [],
      });
      setAnalysis(insights);
    } catch (err: any) {
      setError(err.message || "Something went wrong.");
    } finally { setBusy(""); }
  }

  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const media = new MediaRecorder(stream);
      recorder.current = media; chunks.current = [];
      media.ondataavailable = (event) => { if (event.data.size) chunks.current.push(event.data); };
      media.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(chunks.current, { type: media.mimeType || "audio/webm" });
        const ext = blob.type.includes("mp4") ? "m4a" : "webm";
        void processAudio(new File([blob], `recording.${ext}`, { type: blob.type }));
      };
      media.start(); setRecording(true); setError("");
    } catch { setError("Microphone permission was denied or is unavailable."); }
  }

  function stopRecording() { recorder.current?.stop(); setRecording(false); }

  async function ask() {
    if (!transcript || !question.trim()) return;
    setBusy("Searching the call…"); setError("");
    try { setAnswer(await request("/api/chat", { transcript, question, segments })); }
    catch (err: any) { setError(err.message); }
    finally { setBusy(""); }
  }

  async function generateReply() {
    setBusy("Writing customer reply…"); setError("");
    try {
      const result = await request("/api/reply", { transcript, language });
      setReply(result.reply); setBusy("");
    } catch (err: any) { setError(err.message); setBusy(""); }
  }

  async function speak() {
    if (!reply) return;
    setBusy("Generating voice…"); setError("");
    try {
      const response = await fetch(API + "/api/speak", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: reply, language }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.detail || "TTS failed");
      }
      const blob = await response.blob();
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      setAudioUrl(URL.createObjectURL(blob)); setBusy("");
    } catch (err: any) { setError(err.message); setBusy(""); }
  }

  const sentiment = analysis?.sentiment || "—";
  const cards = [
    ["Sentiment", sentiment, analysis?.sentiment === "Negative" ? "text-rose-300" : analysis?.sentiment === "Positive" ? "text-emerald-300" : "text-slate-200"],
    ["Intent", analysis?.intent || "—", "text-violet-300"],
    ["Urgency", analysis?.urgency || "—", analysis?.urgency === "High" ? "text-rose-300" : "text-amber-200"],
    ["Language", language.toUpperCase(), "text-sky-300"],
  ];

  return (
    <main className="min-h-screen px-5 py-8 md:px-10">
      <div className="mx-auto max-w-7xl">
        <header className="mb-9 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="gradient flex h-12 w-12 items-center justify-center rounded-2xl"><AudioLines size={25} /></div>
            <div><div className="text-xl font-bold tracking-tight">VaaniSense <span className="text-violet-300">AI</span></div><div className="muted text-xs">MULTILINGUAL SPEECH INTELLIGENCE</div></div>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/5 px-3 py-2 text-xs text-emerald-300"><span className="h-2 w-2 rounded-full bg-emerald-400" /> AI workspace</div>
        </header>

        <section className="mb-7 grid gap-6 lg:grid-cols-[1.1fr_.9fr]">
          <div className="panel p-6 md:p-8">
            <div className="mb-2 flex items-center gap-2 text-sm text-violet-300"><Sparkles size={16} /> CALL INTELLIGENCE</div>
            <h1 className="mb-3 text-3xl font-semibold tracking-tight md:text-4xl">Every conversation,<br /><span className="text-violet-300">understood.</span></h1>
            <p className="muted mb-7 max-w-xl text-sm leading-6">Turn multilingual customer calls into searchable transcripts, actionable insights and natural voice responses.</p>
            <div onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); const selected = event.dataTransfer.files?.[0]; if (selected) void processAudio(selected); }} onClick={() => input.current?.click()} className="cursor-pointer rounded-2xl border border-dashed border-violet-300/40 bg-violet-400/5 p-7 text-center transition hover:bg-violet-400/10">
              <input ref={input} type="file" accept=".mp3,.wav,.m4a,.ogg,.webm" className="hidden" onChange={(event) => { const selected = event.target.files?.[0]; if (selected) void processAudio(selected); event.currentTarget.value = ""; }} />
              <UploadCloud className="mx-auto mb-3 text-violet-300" size={30} /><div className="font-medium">Drop a call recording here</div><div className="muted mt-1 text-xs">MP3, WAV, M4A, OGG or WEBM · Up to 25 MB</div>
            </div>
            <div className="mt-4 flex flex-wrap gap-3">
              <button onClick={() => input.current?.click()} className="gradient flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold"><FileAudio size={17} /> Upload audio</button>
              <button onClick={recording ? stopRecording : startRecording} className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${recording ? "border-red-400/40 bg-red-500/10 text-red-300" : "border-slate-600 bg-slate-800"}`}><Mic size={17} />{recording ? "Stop recording" : "Record a call"}</button>
            </div>
            {file && <div className="muted mt-3 text-xs">Selected: {file.name}</div>}
          </div>

          <div className="panel flex flex-col justify-between p-6 md:p-8">
            <div><div className="mb-4 flex items-center gap-2 text-sm text-sky-300"><Languages size={17} /> MULTILINGUAL BY DESIGN</div><div className="mb-5 text-2xl font-semibold">One platform.<br />Many ways to speak.</div>
              <div className="flex flex-wrap gap-2">{["Hindi", "English", "Hinglish", "Tamil", "Telugu", "Bengali", "Marathi"].map((item) => <span key={item} className="rounded-full border border-slate-600/70 bg-slate-800/70 px-3 py-2 text-xs text-slate-300">{item}</span>)}</div>
            </div>
            <div className="mt-8 rounded-xl border border-slate-700/70 bg-slate-900/60 p-4"><div className="mb-2 flex items-center gap-2 text-sm font-medium"><ShieldCheck size={16} className="text-emerald-300" /> Evidence-first AI</div><p className="muted text-xs leading-5">Answers are grounded in the supplied transcript. Potential compliance concerns are surfaced for human review, not treated as final decisions.</p></div>
          </div>
        </section>

        {busy && <div className="mb-5 flex items-center gap-3 rounded-xl border border-violet-400/20 bg-violet-400/5 p-4 text-sm text-violet-200"><Loader2 className="animate-spin" size={18} />{busy}</div>}
        {error && <div className="mb-5 flex items-center gap-2 rounded-xl border border-red-400/30 bg-red-500/10 p-4 text-sm text-red-200"><CircleAlert size={18} />{error}</div>}

        {analysis ? <>
          <div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-semibold">Call overview</h2><span className="muted text-xs">Processed with Whisper + Gemini</span></div>
          <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {cards.map(([label, value, color]) => <div key={label} className="panel p-5"><div className="muted mb-2 text-xs">{label}</div><div className={`text-lg font-semibold ${color}`}>{value}</div></div>)}
          </div>
          <div className="mb-6 grid gap-5 lg:grid-cols-[1.15fr_.85fr]">
            <div className="panel p-6"><h3 className="mb-3 font-semibold">Conversation summary</h3><p className="leading-7">{analysis.summary}</p><p className="muted mt-3 border-t border-slate-700 pt-3 text-sm">{analysis.translated_summary_en}</p><div className="mt-5 flex flex-wrap gap-2">{analysis.keywords?.map((keyword) => <span key={keyword} className="rounded-full bg-slate-800 px-3 py-1.5 text-xs text-slate-300">{keyword}</span>)}</div></div>
            <div className="panel p-6"><h3 className="mb-4 font-semibold">Call metrics</h3><div className="grid grid-cols-2 gap-4">
              <div><div className="muted text-xs">Duration</div><div className="mt-1 text-2xl font-semibold">{fmt(duration)}</div></div>
              <div><div className="muted text-xs">Words / min</div><div className="mt-1 text-2xl font-semibold">{metrics?.words_per_minute ?? "—"}</div></div>
              <div><div className="muted text-xs">Word count</div><div className="mt-1 text-2xl font-semibold">{metrics?.word_count ?? "—"}</div></div>
              <div><div className="muted text-xs">Filler words</div><div className="mt-1 text-2xl font-semibold">{metrics?.filler_word_count ?? "—"}</div></div>
            </div><div className="mt-5 border-t border-slate-700 pt-4"><div className="muted mb-1 text-xs">Sentiment score</div><div className="text-lg font-semibold">{analysis.sentiment_score}</div></div></div>
          </div>
          <div className="mb-6 grid gap-5 lg:grid-cols-2">
            <div className="panel p-6"><h3 className="mb-3 font-semibold">Recommended action items</h3>{analysis.action_items?.length ? <ul className="space-y-3">{analysis.action_items.map((item, index) => <li key={index} className="flex gap-3 text-sm leading-6"><CheckCircle2 className="mt-1 shrink-0 text-emerald-300" size={16} />{item}</li>)}</ul> : <p className="muted text-sm">No action items identified.</p>}</div>
            <div className="panel p-6"><h3 className="mb-3 font-semibold">Compliance review flag</h3><p className="text-sm leading-6">{analysis.compliance_risk}</p><p className="muted mt-3 text-xs">AI-assisted flag only. Human verification required.</p></div>
          </div>
          <div className="mb-6 grid gap-5 lg:grid-cols-2">
            <div className="panel p-6"><h3 className="mb-4 font-semibold">Transcript</h3><div className="max-h-96 space-y-3 overflow-y-auto pr-2">{segments.length ? segments.map((segment, index) => <div key={index} className="flex gap-3 text-sm"><span className="shrink-0 font-mono text-xs text-violet-300">{fmt(segment.start)}</span><p className="leading-6 text-slate-200">{segment.text}</p></div>) : <p className="whitespace-pre-wrap text-sm leading-7">{transcript}</p>}</div></div>
            <div className="panel p-6">
              <div className="mb-4 flex items-center gap-2"><Bot size={18} className="text-violet-300" /><h3 className="font-semibold">Ask this conversation</h3></div>
              <textarea value={question} onChange={(event) => setQuestion(event.target.value)} className="mb-3 min-h-24 w-full rounded-xl border border-slate-700 bg-slate-900 p-3 text-sm outline-none focus:border-violet-400" placeholder="Ask a question about the call…" />
              <button onClick={ask} disabled={!question.trim() || !!busy} className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold disabled:opacity-50"><Send size={15} /> Ask VaaniSense</button>
              {answer && <div className="mt-5 rounded-xl border border-violet-400/20 bg-violet-400/5 p-4"><p className="text-sm leading-6">{answer.answer}</p>{answer.citation_segment && <blockquote className="mt-3 border-l-2 border-violet-400 pl-3 text-xs italic text-slate-300">“{answer.citation_segment}”</blockquote>}<div className="muted mt-2 text-xs">Confidence: {answer.confidence}</div></div>}
              <div className="mt-6 border-t border-slate-700 pt-5"><h4 className="mb-3 text-sm font-semibold">Generate customer voice reply</h4>
                <button onClick={generateReply} disabled={!!busy} className="rounded-xl border border-slate-600 bg-slate-800 px-4 py-2.5 text-sm">Draft reply</button>
                {reply && <><p className="mt-3 rounded-xl bg-slate-900 p-3 text-sm leading-6">{reply}</p><button onClick={speak} disabled={!!busy} className="mt-3 flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold"><Volume2 size={16} /> Generate voice reply</button>{audioUrl && <audio className="mt-3 w-full" controls src={audioUrl} />}</>}
              </div>
            </div>
          </div>
        </> : <div className="panel mt-6 p-7 text-center"><div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-slate-800"><Play size={19} className="text-violet-300" /></div><div className="font-medium">Your call insights will appear here</div><p className="muted mt-1 text-sm">Upload or record an audio call to begin.</p></div>}

        <footer className="muted mt-10 border-t border-slate-800 pt-5 text-xs">VaaniSense AI · Applied speech intelligence · Human review required for consequential decisions</footer>
      </div>
    </main>
  );
}
