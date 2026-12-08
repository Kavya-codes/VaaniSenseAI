from typing import Any

from pydantic import BaseModel, Field


class Segment(BaseModel):
    id: int | None = None
    start: float
    end: float
    text: str


class AnalyzeRequest(BaseModel):
    transcript: str = Field(min_length=1)
    language: str = "unknown"
    segments: list[Segment] = Field(default_factory=list)


class ChatRequest(BaseModel):
    transcript: str = Field(min_length=1)
    question: str = Field(min_length=1)
    segments: list[Segment] = Field(default_factory=list)


class ReplyRequest(BaseModel):
    transcript: str = Field(min_length=1)
    language: str = "unknown"


class SpeakRequest(BaseModel):
    text: str = Field(min_length=1, max_length=5000)
    language: str = "hi"
