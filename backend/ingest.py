import os
from pathlib import Path
from dotenv import load_dotenv
from langchain_chroma import Chroma
from langchain_core.documents import Document
from langchain_google_genai import GoogleGenerativeAIEmbeddings
from langchain_text_splitters import RecursiveCharacterTextSplitter
from pypdf import PdfReader

load_dotenv()

PDF_PATH = Path("data/monopoly_deal_rules.pdf")
PERSIST_DIR = "text_index"


def load_pdf_documents(pdf_path: Path) -> list[Document]:
    reader = PdfReader(str(pdf_path))
    docs: list[Document] = []

    for page_number, page in enumerate(reader.pages, start=1):
        text = page.extract_text() or ""
        docs.append(
            Document(
                page_content=text,
                metadata={"source": pdf_path.name, "page": page_number},
            )
        )

    return docs


def run_ingest() -> None:
    if not os.getenv("GEMINI_API_KEY") and not os.getenv("GOOGLE_API_KEY"):
        raise RuntimeError("Defina GEMINI_API_KEY ou GOOGLE_API_KEY antes de rodar.")

    pages = load_pdf_documents(PDF_PATH)
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=600,
        chunk_overlap=120,
    )
    chunks = splitter.split_documents(pages)

    embeddings_model = GoogleGenerativeAIEmbeddings(model="gemini-embedding-001")
    Chroma.from_documents(
        documents=chunks,
        embedding=embeddings_model,
        persist_directory=PERSIST_DIR,
    )
    print(f"Indexação concluída: {len(chunks)} chunks salvos em '{PERSIST_DIR}'.")


if __name__ == "__main__":
    run_ingest()
