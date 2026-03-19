import fitz
import io

def extract_text_from_file(file_bytes:bytes,filename:str) -> str:
    text = ""

    if filename.lower().endswith(".pdf"):
        doc = fitz.open(stream=file_bytes,filetype="pdf")
        for page in doc:
            text += page.get_text()
    
    elif filename.lower().endswith('.txt'):
        text = file_bytes.decode('utf-8')
    else:
        raise ValueError("Unsupported file type")

    return text

def chunk_text(text:str,chunk_size:int = 500,overlap:int = 50) -> list[str]:
    chunks = []
    start = 0
    while start < len(text):
        end = start + chunk_size
        chunks.append(text[start:end])

        start += (chunk_size - overlap)

    return chunks

