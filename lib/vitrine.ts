import type { Produto } from "./tipos.ts";
import { CATEGORIAS } from "./config.ts";

// Códigos fornecidos pelo fundador no PR #1. Não alterar nem seguir automaticamente.
export const departamentos = [
  ["Mountain Bike","2M9BwVB"],
  ["Speed","1DwXF2G"],
  ["Elétricas","2oLoxJE"],
  ["Capacetes","1BPCmSH"],
  ["Vestuário","2cPhRHy"],
  ["Acessórios","1lK67Pu"],
  ["Componentes","2V1gmdn"],
  ["GPS e ciclocomputadores","1Bsre6u"],
  ["Ferramentas","2b4Ytpn"],
  ["Suplementos","1E9WV5o"],
] as const;

export const exibirDepartamentos = (flag?: string) => flag === "true";
const normalizar = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
export const condicaoNova = (s: string) => ["novo", "nova"].includes(normalizar(s));

export function linkMercadoLivre(link: string) {
  return /^https:\/\/([a-z0-9-]+\.)*(mercadolivre\.com(\.br)?|mercadolibre\.com|meli\.la)\/[^\s?#\\]+[^\s\\]*$/.test(link);
}
export function linkShopee(link: string) {
  return /^https:\/\/(s\.)?shopee\.com\.br\/[^\s?#\\]+[^\s\\]*$/.test(link);
}
export function publicavel(p: Produto) {
  if (p.status !== "ativo" || !Number.isFinite(p.preco) || p.preco <= 0 ||
      !Number.isFinite(Date.parse(p.preco_verificado_em)) || !p.slug || !p.nome?.trim()) return false;
  if (p.loja === "mercado_livre") return p.condicao === "novo" && linkMercadoLivre(p.link_afiliado);
  if (p.loja === "shopee") return linkShopee(p.link_afiliado);
  return false; // novos programas precisam de validação e integração próprias
}

export const inicial = { q: "", cat: "", cond: "", loja: "", teto: "", ord: "vendidos" };
export function filtrarCatalogo(itens: Produto[], f: typeof inicial) {
  const termos = normalizar(f.q).split(/\s+/);
  const teto = f.teto ? Number(f.teto.replace(",", ".")) : Infinity;
  const lista = itens.filter(p => {
    if ((f.cat && f.cat !== p.categoria) || (f.cond && f.cond !== p.condicao) ||
        (f.loja && f.loja !== p.loja) || !(p.preco <= teto)) return false;
    const texto = normalizar([p.nome, p.marca, p.categoria, CATEGORIAS[p.categoria]].join(" "));
    return termos.every(t => texto.includes(t));
  });
  return lista.sort((a, b) => f.ord === "menor" ? a.preco - b.preco :
    f.ord === "maior" ? b.preco - a.preco : (b.vendas ?? -1) - (a.vendas ?? -1));
}
