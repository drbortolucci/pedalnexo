import type { Artigo } from "../content/artigos.ts";

const normalizar = (valor: string) => valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export type Guia = Omit<Artigo, "texto">;

export function filtrar(guias: Guia[], busca: string, tema: string) {
  const termos = normalizar(busca).trim().split(/\s+/);
  return guias.filter((a) => {
    if (tema && tema !== a.tema) return false;
    const indice = normalizar([a.titulo, a.tema, a.resumo, ...(a.tags ?? [])].join(" "));
    return termos.every((termo) => indice.includes(termo));
  });
}

export function relacionados(guias: Guia[], atual: Guia) {
  const termos = new Set(normalizar([atual.tema, ...(atual.tags ?? []), atual.titulo].join(" ")).split(/\W+/).filter(t => t.length >= 3));
  function pontos(a: Guia) {
    const palavras = new Set(normalizar([a.tema, ...(a.tags ?? []), a.titulo].join(" ")).split(/\W+/));
    return (atual.tema === a.tema ? 5 : 0) + [...termos].filter(t => palavras.has(t)).length;
  }
  return guias.filter(a => a.slug !== atual.slug).sort((a,b) => pontos(b) - pontos(a)).slice(0, 3);
}
