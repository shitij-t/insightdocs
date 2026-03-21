import pytest
from services.chunker import chunk_text, extract_text_from_file

def test_chunk_text_size_and_overlap():
    # Create a string of 1000 characters
    text = "A" * 1000
    
    # Chunk it with size 500, overlap 50
    chunks = chunk_text(text, chunk_size=500, overlap=50)
    
    # We expect 3 chunks:
    # Chunk 1: 0 - 500
    # Chunk 2: 450 - 950
    # Chunk 3: 900 - 1000 (length 100)
    assert len(chunks) == 3
    assert len(chunks[0]) == 500
    assert len(chunks[1]) == 500
    assert len(chunks[2]) == 100

def test_extract_text_from_txt():
    dummy_text = "Hello World!"
    file_bytes = dummy_text.encode('utf-8')
    
    extracted = extract_text_from_file(file_bytes, "test.txt")
    assert extracted == "Hello World!"

def test_extract_text_unsupported_file():
    with pytest.raises(ValueError, match="Unsupported file type"):
        extract_text_from_file(b"dummy data", "image.png")
