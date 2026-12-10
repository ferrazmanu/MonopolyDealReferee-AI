# Monopoly Deal Rules Referee

Árbitro de regras para partidas de **Monopoly Deal** construído com **RAG (Retrieval-Augmented Generation)**, **ChromaDB** e **Gemini**, com interface web inspirada em cartas e tabuleiro do jogo.

## Para que funciona

Durante uma partida de Monopoly Deal, dúvidas sobre interações de cartas, condições de vitória, limites de mão, cobrança de aluguel ou bloqueios costumam gerar pausas para consultar o manual. Este projeto transforma o PDF oficial de regras em uma base consultável:

- **Respostas fundamentadas no manual:** recupera os trechos mais relevantes do PDF no banco vetorial e instrui o modelo a responder com base nesse contexto.
- **Transparência e fontes:** exibe os trechos recuperados do manual (`page` e `snippet`), indica qual modelo respondeu e sinaliza quando a resposta veio do cache.
- **Fallback automático de modelos e cache:** tenta modelos Gemini em ordem de prioridade caso ocorra limite de cota (`429`) e reaproveita perguntas repetidas em memória para economizar requisições.

## Stack utilizada

### Back-end

- **Python** (`venv`)
- **FastAPI** + **Uvicorn** + **Pydantic**
- **LangChain** (`langchain-core`, `langchain-classic`, `langchain-google-genai`, `langchain-chroma`, `langchain-text-splitters`)
- **ChromaDB** (persistência vetorial local em `text_index/`)
- **pypdf** (extração de texto das páginas do PDF)
- **Google Gemini API** (`gemini-embedding-001` para embeddings e modelos `gemini-3.5-flash-lite`, `gemini-2.5-flash` e `gemini-2.5-flash-lite` para geração)

### Front-end

- **Next.js** (App Router)
- **TypeScript**
- **Tailwind CSS**
- **Yarn**

## Estrutura do projeto

```text
monopoly-deal-referee/
├── backend/
│   ├── data/
│   │   └── monopoly_deal_rules.pdf
│   ├── text_index/
│   ├── ingest.py
│   ├── main.py
│   └── requirements.txt
└── frontend/
    └── src/
        └── app/
            ├── globals.css
            └── page.tsx

```

## Como rodar o projeto

### 1. Configurar o ambiente do back-end

Na pasta `backend/`, crie e ative o ambiente virtual, instale as dependências e configure a chave da API do Gemini (`GEMINI_API_KEY` ou `GOOGLE_API_KEY`):

```bash
cd backend
python -m venv .venv
source .venv/Scripts/activate
pip install -r requirements.txt
export GEMINI_API_KEY="sua-chave-aqui"

```

### 2. Rodar o script de ingestão (`ingest.py`)

Com o `.venv` ativo dentro de `backend/`, processe o PDF para gerar/atualizar o índice vetorial em `text_index/`:

```bash
python ingest.py

```

_(Se for reindexar do zero após alterar o PDF ou o chunking, pare o servidor, remova a pasta `text_index/` e rode o `ingest.py` novamente)._

### 3. Rodar o back-end

Dentro de `backend/` (com o `.venv` ativo e a chave da API configurada):

```bash
python -m uvicorn main:app --reload --port 8000

```

### 4. Rodar o front-end

Em outro terminal, na pasta `frontend/`:

```bash
cd frontend
yarn install
yarn dev

```

Acesse `http://localhost:3000` no navegador para usar o chat.

```

```
