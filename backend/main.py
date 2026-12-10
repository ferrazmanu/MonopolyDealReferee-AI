import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from google.api_core.exceptions import ResourceExhausted
from langchain_chroma import Chroma
from langchain_classic.chains import create_retrieval_chain
from langchain_classic.chains.combine_documents import create_stuff_documents_chain
from langchain_core.prompts import ChatPromptTemplate
from langchain_google_genai import ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings
from pydantic import BaseModel

FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")
app = FastAPI(title="Monopoly Deal Rules Referee")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL, "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MODEL_PRIORITY = [
    "gemini-3.5-flash-lite",
    "gemini-2.5-flash",
    "gemini-2.5-flash-lite",
]

embeddings_model = GoogleGenerativeAIEmbeddings(model="gemini-embedding-001")

vectodb = Chroma(
    persist_directory="text_index",
    embedding_function=embeddings_model,
)
retriever = vectodb.as_retriever(search_kwargs={"k": 3})

prompt = ChatPromptTemplate.from_messages(
    [
        (
            "system",
            "Você é um árbitro oficial de Monopoly Deal. Responda à pergunta usando "
            "APENAS o contexto das regras abaixo. Se a resposta não estiver no "
            "contexto, diga que essa regra não consta no manual.\n\nContexto:\n{context}",
        ),
        ("human", "{input}"),
    ]
)


class AskRequest(BaseModel):
    question: str


class SourceItem(BaseModel):
    page: int | str
    snippet: str


class AskResponse(BaseModel):
    answer: str
    model_used: str
    sources: list[SourceItem]
    from_cache: bool = False


# Cache simples em memória para evitar gastar cota em perguntas repetidas
QUESTION_CACHE: dict[str, AskResponse] = {}


def normalize_question(question: str) -> str:
    return " ".join(question.lower().strip().split())


def invoke_with_fallback(question: str) -> tuple[dict, str]:
    last_error: Exception | None = None

    for model_name in MODEL_PRIORITY:
        try:
            current_llm = ChatGoogleGenerativeAI(
                model=model_name,
                max_output_tokens=500,
            )
            qa_chain = create_stuff_documents_chain(current_llm, prompt)
            chain = create_retrieval_chain(retriever, qa_chain)

            result = chain.invoke({"input": question})
            return result, model_name

        except ResourceExhausted as err:
            print(f"[Fallback] Limite atingido para {model_name}. Trocando...")
            last_error = err
            continue

    raise HTTPException(
        status_code=429,
        detail=f"Todos os modelos atingiram o limite gratuito: {last_error}",
    )


@app.get("/")
  def healthcheck() -> dict[str, str]:
    return {"status": "ok", "service": "Monopoly Deal Rules Referee"}

@app.post("/ask", response_model=AskResponse)
def ask_rule(payload: AskRequest) -> AskResponse:
    clean_question = payload.question.strip()
    if not clean_question:
        raise HTTPException(status_code=400, detail="A pergunta não pode ser vazia.")

    cache_key = normalize_question(clean_question)
    if cache_key in QUESTION_CACHE:
        cached = QUESTION_CACHE[cache_key]
        print(f"[Cache hit] Pergunta respondida do cache: '{cache_key}'")
        return cached.model_copy(update={"from_cache": True})

    result, model_used = invoke_with_fallback(clean_question)

    sources = [
        SourceItem(
            page=doc.metadata.get("page", "?"),
            snippet=doc.page_content[:220].strip(),
        )
        for doc in result.get("context", [])
    ]

    response = AskResponse(
        answer=result["answer"],
        model_used=model_used,
        sources=sources,
        from_cache=False,
    )

    QUESTION_CACHE[cache_key] = response
    return response
