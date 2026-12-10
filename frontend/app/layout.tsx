import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Monopoly Deal Referee | Árbitro Oficial de Regras com IA",
    template: "%s | Monopoly Deal Referee",
  },
  description:
    "Tire dúvidas de regras do Monopoly Deal em segundos. Assistente baseado em RAG (Retrieval-Augmented Generation), ChromaDB e Gemini que responde com citações diretas do manual.",
  keywords: [
    "Monopoly Deal",
    "Regras Monopoly Deal",
    "RAG",
    "AI Engineering",
    "LangChain",
    "ChromaDB",
    "Gemini",
    "Next.js",
  ],
  authors: [{ name: "Manu" }],
  openGraph: {
    title: "Monopoly Deal Referee — Árbitro de Regras com RAG + Gemini",
    description:
      "Consultas instantâneas e fundamentadas no manual oficial de Monopoly Deal, com fontes por página e fallback automático de modelos.",
    type: "website",
    locale: "pt_BR",
  },
  twitter: {
    card: "summary",
    title: "Monopoly Deal Referee — Árbitro de Regras com IA",
    description:
      "Tire dúvidas de regras do Monopoly Deal com respostas diretas do manual via RAG + ChromaDB + Gemini.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
