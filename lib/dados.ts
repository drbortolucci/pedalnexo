import { publicavel } from "./vitrine";
import { C_ANUNCIO, C_FURTO, C_POST, type Anuncio, type Furto, type Post } from "./comunidade";
import { EMPRESA, SB_KEY, SB_URL } from "./config";
import type { Local, Produto, TipoLocal } from "./tipos";

/** Leitura pública com cache de 5 minutos. Devolve null quando o banco não responde, para a página avisar em vez de mentir que está vazia. */
async function ler<T>(consulta: string, revalidate = 300): Promise<T[] | null> {
  try {
    const r = await fetch(`${SB_URL}/rest/v1/${consulta}`, { headers: { apikey: SB_KEY }, next: { revalidate }, signal: AbortSignal.timeout(8000) });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}
export const produtos = () =>
  ler<Produto>(`produtos?empresa_id=eq.${EMPRESA}&status=eq.ativo&select=status,id,slug,nome,categoria,marca,condicao,preco,imagem_url,resumo,preco_verificado_em,loja,vendas,avaliacao,link_afiliado&order=vendas.desc.nullslast,criado_em.desc&limit=1000`).then(itens => itens?.filter(publicavel) ?? null);
export const locais = (tipo: TipoLocal) =>
  ler<Local>(`locais?empresa_id=eq.${EMPRESA}&ativo=eq.true&tipo=eq.${tipo}&order=${tipo === "evento" ? "data_evento.asc" : "nota.desc.nullslast,nome.asc"}&limit=1000`);
export const local = async (id: string) => (/^\d{1,12}$/.test(id) ? (await ler<Local>(`locais?empresa_id=eq.${EMPRESA}&id=eq.${id}`))?.[0] ?? null : null);
const vale = () => `empresa_id=eq.${EMPRESA}&status=eq.ativo`, ehId = (id: string) => /^\d{1,12}$/.test(id);
export const usadas = () => ler<Anuncio>(`anuncios?${vale()}&select=${C_ANUNCIO}&order=criado_em.desc&limit=500`, 60);
export const usada = async (id: string) => (ehId(id) ? (await ler<Anuncio>(`anuncios?${vale()}&id=eq.${id}&select=${C_ANUNCIO}`, 60))?.[0] ?? null : null);
export const mural = () => ler<Post>(`posts?${vale()}&select=${C_POST}&order=criado_em.desc&limit=20`, 60);
export const publicacao = async (id: string) => (ehId(id) ? (await ler<Post>(`posts?${vale()}&id=eq.${id}&select=${C_POST}`, 60))?.[0] ?? null : null);
const abertos = `empresa_id=eq.${EMPRESA}&status=in.(ativo,recuperada)&select=${C_FURTO}`;
export const furtos = () => ler<Furto>(`furtos?${abertos}&order=status.asc,ocorrido_em.desc&limit=500`, 60);
export const furto = async (id: string) => (ehId(id) ? (await ler<Furto>(`furtos?${abertos}&id=eq.${id}`, 60))?.[0] ?? null : null);
export const historico = () => {
  const desde = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
  return ler<{ produto_id: number; preco: number; dia: string }>(`precos_historico?dia=gte.${desde}&select=produto_id,preco,dia&limit=5000`);
};
export async function rpc(nome: string, corpo: object) {
  const r = await fetch(`${SB_URL}/rest/v1/rpc/${nome}`, { method: "POST", headers: { apikey: SB_KEY, "content-type": "application/json" }, body: JSON.stringify({ ...corpo, p_empresa: EMPRESA }), cache: "no-store" });
  if (!r.ok) throw new Error(`rpc ${nome}: ${r.status}`);
  return r.status === 204 ? null : r.json();
}
