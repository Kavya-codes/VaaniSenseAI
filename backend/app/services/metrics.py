import re

FILLERS = {
    "en": {"um", "uh", "erm", "like", "you know"},
    "hi": {"matlab", "haan", "achha"},
    "hinglish": {"matlab", "like", "you know", "umm", "uh"},
}


def transcript_metrics(transcript: str, duration_sec: float) -> dict:
    words = re.findall(r"\b[\w'-]+\b", transcript, flags=re.UNICODE)
    tokens = [word.lower() for word in words]
    filler_set = set().union(*FILLERS.values())
    filler_count = sum(1 for token in tokens if token in filler_set)
    minutes = duration_sec / 60 if duration_sec > 0 else 0
    return {
        "word_count": len(words),
        "words_per_minute": round(len(words) / minutes, 1) if minutes else 0,
        "filler_word_count": filler_count,
    }
