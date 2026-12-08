from app.services.metrics import transcript_metrics


def test_metrics():
    result = transcript_metrics("Hello um this is a test", 30)
    assert result["word_count"] == 6
    assert result["words_per_minute"] == 12.0
    assert result["filler_word_count"] == 1
