import type { Artigo } from "../content/artigos.ts";

/** Lugar de cada tema quando duas matérias têm a mesma data. Compra fica por último: a capa é para pedalar, não para vender. */
const ORDEM = ["Preparação", "Segurança", "Trilhas", "Ajuste", "Manutenção"];
const peso = (tema: string) => { const i = ORDEM.indexOf(tema); return i >= 0 ? i : tema === "Compra" ? ORDEM.length + 1 : ORDEM.length; };

/** Capa da home: a mais recente abre. "Compra" só abre se não houver outro tema. Data futura ou inválida não aparece. */
export function montarCapa(artigos: Artigo[], hoje = new Date().toISOString().slice(0, 10)) {
  const l = artigos.filter((a) => /^\d{4}-\d{2}-\d{2}$/.test(a.data) && a.data <= hoje)
    .sort((a, b) => b.data.localeCompare(a.data) || peso(a.tema) - peso(b.tema) || a.titulo.localeCompare(b.titulo, "pt-BR"));
  const destaque = l.find((a) => a.tema !== "Compra") ?? l[0] ?? null;
  const resto = l.filter((a) => a !== destaque);
  return { destaque, secundarias: resto.slice(0, 2), demais: resto.slice(2, 5) };
}

/** 200 palavras por minuto, no mínimo 1. */
export const minutosLeitura = (texto: string) => Math.max(1, Math.round(texto.split(/\s+/).filter(Boolean).length / 200));

export type Cena = "estrada" | "floresta" | "pneu" | "corrente" | "quadro" | "usada";
const POR_ARTIGO: Record<string, Cena> = { "tamanho-do-quadro": "quadro", "bicicleta-usada-o-que-conferir": "usada" };
const POR_TEMA: Record<string, Cena> = { "Preparação": "estrada", "Segurança": "floresta", "Trilhas": "floresta", "Ajuste": "pneu", "Manutenção": "corrente", "Compra": "quadro" };
/** Matéria nova sem desenho próprio usa o do tema; tema novo usa a estrada. */
export const cena = (a: Pick<Artigo, "slug" | "tema">): Cena => POR_ARTIGO[a.slug] ?? POR_TEMA[a.tema] ?? "estrada";
