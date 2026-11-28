from app.documents import chunk_text, process_document


def test_txt_processing():
    result = process_document("policy.txt", b"Annual leave is 24 days.")
    assert result["filename"] == "policy.txt"
    assert "24 days" in result["text"]


def test_empty_txt_is_rejected():
    try:
        process_document("empty.txt", b"")
        assert False, "Empty documents must be rejected"
    except ValueError:
        assert True


def test_chunking_is_deterministic():
    chunks = chunk_text("a" * 900, "policy.txt", chunk_size=700, overlap=100)
    assert len(chunks) == 2
    assert chunks[0]["filename"] == "policy.txt"
