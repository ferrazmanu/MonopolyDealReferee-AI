"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

interface SourceItem {
  page: number | string;
  snippet: string;
}

interface AskResponse {
  answer: string;
  model_used: string;
  sources: SourceItem[];
  from_cache?: boolean;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  modelUsed?: string;
  fromCache?: boolean;
  sources?: SourceItem[];
}

interface RuleCardPrompt {
  id: string;
  category: string;
  value: string;
  stripeColor: string;
  question: string;
}

const RULE_CARDS: RuleCardPrompt[] = [
  {
    id: "victory",
    category: "OBJETIVO",
    value: "M$ 5M",
    stripeColor: "bg-[var(--prop-blue)] text-white",
    question: "Qual é a condição de vitória no Monopoly Deal?",
  },
  {
    id: "just-say-no",
    category: "AÇÃO",
    value: "M$ 4M",
    stripeColor: "bg-[var(--prop-green)] text-white",
    question: `Posso usar "Diga Não" contra "Golpe Baixo"?`,
  },
  {
    id: "hand-limit",
    category: "TURNO",
    value: "M$ 2M",
    stripeColor: "bg-[var(--prop-orange)] text-white",
    question: "Qual o limite de cartas na mão no fim do turno?",
  },
  {
    id: "rent",
    category: "ALUGUEL",
    value: "M$ 3M",
    stripeColor: "bg-[var(--prop-purple)] text-white",
    question: "Como funciona o pagamento de aluguel se eu não tiver dinheiro?",
  },
];

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export default function HomePage() {
  const [question, setQuestion] = useState<string>("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const sendQuestion = async (textToAsk: string) => {
    const trimmed = textToAsk.trim();
    if (!trimmed || isLoading) return;

    setError(null);
    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmed,
    };

    setMessages((prev) => [...prev, userMessage]);
    setQuestion("");
    setIsLoading(true);

    try {
      const response = await fetch(`${API_URL}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed }),
      });

      if (!response.ok) {
        const errData = (await response.json().catch(() => null)) as {
          detail?: string;
        } | null;
        throw new Error(
          errData?.detail ?? "Falha ao consultar o árbitro de regras.",
        );
      }

      const data: AskResponse = await response.json();

      const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: data.answer,
        modelUsed: data.model_used,
        fromCache: data.from_cache,
        sources: data.sources,
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro inesperado ao responder.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendQuestion(question);
  }

  return (
    <div className="min-h-screen px-4 py-6 sm:px-6">
      <main className="mx-auto flex max-w-4xl flex-col gap-5">
        {/* Cabeçalho estilo tabuleiro / caixa do jogo */}
        <header className="rounded-2xl border-2 border-[var(--ink)] bg-[var(--card-bg)] p-4 shadow-[5px_5px_0px_var(--ink)] sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="rotate-[-2deg] rounded-lg border-2 border-[var(--ink)] bg-[var(--monopoly-red)] px-3.5 py-1.5 shadow-[3px_3px_0px_var(--ink)]">
                <span className="text-lg font-black tracking-wider text-white uppercase sm:text-xl">
                  MONOPOLY DEAL
                </span>
              </div>
              <div>
                <h1 className="text-lg font-extrabold tracking-tight uppercase sm:text-xl">
                  Árbitro Oficial de Regras
                </h1>
                <p className="text-xs font-medium text-neutral-600">
                  RAG + ChromaDB + Gemini · Consultas diretas no manual oficial
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-full border-2 border-[var(--ink)] bg-[var(--monopoly-gold)] px-3 py-1 text-xs font-extrabold uppercase">
              <span className="h-2 w-2 rounded-full bg-emerald-700" />
              Manual Indexado
            </div>
          </div>
        </header>

        {/* Baralho de perguntas rápidas (Cartas de Propriedade / Ação) */}
        <section aria-label="Perguntas sugeridas" className="space-y-2">
          <p className="text-xs font-extrabold tracking-wider text-neutral-800 uppercase">
            Comprar Carta de Dúvida Rápida:
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {RULE_CARDS.map((card) => (
              <button
                key={card.id}
                type="button"
                disabled={isLoading}
                onClick={() => void sendQuestion(card.question)}
                className="group flex flex-col justify-between overflow-hidden rounded-xl border-2 border-[var(--ink)] bg-[var(--card-bg)] text-left shadow-[4px_4px_0px_var(--ink)] transition-transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60"
              >
                <div
                  className={`flex items-center justify-between border-b-2 border-[var(--ink)] px-3 py-1.5 text-[11px] font-black tracking-wider uppercase ${card.stripeColor}`}
                >
                  <span>{card.category}</span>
                  <span className="rounded-full border border-[var(--ink)] bg-white px-2 py-0.5 text-[10px] text-[var(--ink)]">
                    {card.value}
                  </span>
                </div>
                <div className="p-3">
                  <p className="text-xs font-bold leading-snug text-neutral-900 group-hover:underline">
                    {card.question}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Área da mesa / histórico da conversa */}
        <section className="flex min-h-[380px] max-h-[520px] flex-col justify-between overflow-hidden rounded-2xl border-2 border-[var(--ink)] bg-[var(--card-bg)] shadow-[5px_5px_0px_var(--ink)]">
          <div className="flex items-center justify-between border-b-2 border-[var(--ink)] bg-neutral-900 px-4 py-2 text-xs font-bold text-white uppercase">
            <span>Mesa de Julgamento</span>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setError(null);
                }}
                className="rounded border border-white/30 px-2 py-0.5 text-[11px] hover:bg-white/15"
              >
                Limpar mesa
              </button>
            )}
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center py-10 text-center">
                <div className="mb-3 rounded-xl border-2 border-dashed border-neutral-400 bg-white/70 px-5 py-4">
                  <p className="text-sm font-extrabold uppercase">
                    Nenhuma jogada contestada ainda
                  </p>
                  <p className="mt-1 max-w-md text-xs text-neutral-600">
                    Escolha uma das cartas acima ou pergunte qualquer interação
                    de cartas, cobrança de aluguel ou limite de turno.
                  </p>
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  {msg.role === "user" ? (
                    <div className="max-w-[85%] rounded-2xl rounded-br-sm border-2 border-[var(--ink)] bg-[var(--monopoly-gold)] px-4 py-2.5 text-sm font-semibold text-[var(--ink)] shadow-[3px_3px_0px_var(--ink)]">
                      {msg.content}
                    </div>
                  ) : (
                    <article className="w-full max-w-[92%] overflow-hidden rounded-2xl rounded-bl-sm border-2 border-[var(--ink)] bg-white shadow-[4px_4px_0px_var(--ink)]">
                      {/* Topo da carta de veredito */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[var(--ink)] bg-[var(--monopoly-red)] px-3.5 py-1.5 text-[11px] font-black text-white uppercase">
                        <span>Veredito do Árbitro</span>
                        <div className="flex items-center gap-1.5">
                          {msg.fromCache && (
                            <span className="rounded border border-[var(--ink)] bg-[var(--monopoly-gold)] px-2 py-0.5 text-[10px] text-[var(--ink)]">
                              CACHE
                            </span>
                          )}
                          {msg.modelUsed && (
                            <span className="rounded border border-white/40 bg-black/25 px-2 py-0.5 font-mono text-[10px] lowercase">
                              {msg.modelUsed}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Resposta do LLM */}
                      <div className="p-4 text-sm leading-relaxed text-neutral-900 whitespace-pre-line">
                        {msg.content}
                      </div>

                      {/* Trechos recuperados do PDF (provas do RAG) */}
                      {msg.sources && msg.sources.length > 0 && (
                        <details className="border-t-2 border-[var(--ink)] bg-neutral-100 px-4 py-2.5 text-xs">
                          <summary className="cursor-pointer font-extrabold text-neutral-800 uppercase select-none">
                            Ver trechos do manual ({msg.sources.length} fontes)
                          </summary>
                          <div className="mt-2.5 space-y-2">
                            {msg.sources.map((src, idx) => (
                              <div
                                key={idx}
                                className="rounded-lg border border-neutral-300 bg-white p-2.5 text-neutral-700"
                              >
                                <span className="mr-2 inline-block rounded border border-[var(--ink)] bg-[var(--board-bg)] px-1.5 py-0.5 text-[10px] font-black text-[var(--ink)]">
                                  PÁG. {src.page}
                                </span>
                                <span className="italic">
                                  &ldquo;{src.snippet}...&rdquo;
                                </span>
                              </div>
                            ))}
                          </div>
                        </details>
                      )}
                    </article>
                  )}
                </div>
              ))
            )}

            {isLoading && (
              <div className="inline-flex items-center gap-2 rounded-xl border-2 border-[var(--ink)] bg-white px-3.5 py-2 text-xs font-bold shadow-[3px_3px_0px_var(--ink)]">
                <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-[var(--monopoly-red)]" />
                Consultando o manual oficial...
              </div>
            )}

            {error && (
              <div className="rounded-xl border-2 border-[var(--ink)] bg-red-100 px-4 py-2.5 text-xs font-bold text-red-900 shadow-[3px_3px_0px_var(--ink)]">
                {error}
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Barra de envio */}
          <form
            onSubmit={handleSubmit}
            className="flex gap-2 border-t-2 border-[var(--ink)] bg-[var(--card-bg)] p-3 sm:p-4"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ex.: Posso usar Deal Breaker em um conjunto com coringa?"
              className="flex-1 rounded-xl border-2 border-[var(--ink)] bg-white px-3.5 py-2.5 text-sm font-medium placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[var(--monopoly-red)]"
            />
            <button
              type="submit"
              disabled={isLoading || !question.trim()}
              className="rounded-xl border-2 border-[var(--ink)] bg-[var(--monopoly-red)] px-5 py-2.5 text-sm font-black tracking-wide text-white uppercase shadow-[3px_3px_0px_var(--ink)] transition-transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50"
            >
              Perguntar
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
