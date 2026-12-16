"use client";
import { useEffect, useState } from "react";
import { dataBR, num, real } from "@/lib/calculos";
import { CATEGORIAS, EMPRESA, LOJAS, SB_KEY, SB_URL } from "@/lib/config";
import type { Produto } from "@/lib/tipos";
/** O Mercado Livre não aceita link escondido atrás de outro endereço: o botão leva direto e o clique é contado à parte. */
const contar = (slug: string) => { fetch(`${SB_URL}/rest/v1/rpc/abrir_oferta`, { method: "POST", keepalive: true, headers: { apikey: SB_KEY, "content-type": "application/json" }, body: JSON.stringify({ p_slug: slug, p_empresa: EMPRESA }) }).catch(() => {}); };
export function CartaoProduto({ p, queda }: { p: Produto; queda?: { de: number; pct: number } }) {
  const direto = p.loja === "mercado_livre", clique = direto ? () => contar(p.slug) : undefined;
  return (
    <article className="produto">
      {p.imagem_url && <img src={p.imagem_url} alt={p.nome} loading="lazy" referrerPolicy="no-referrer" />}
      <h3>{p.nome}</h3>
      <p className="pequeno suave">{CATEGORIAS[p.categoria] ?? p.categoria}{p.condicao === "usado" ? ", usado" : ""}{p.avaliacao ? `, nota ${num(p.avaliacao, 1)}` : ""}{p.vendas ? `, ${num(p.vendas)} vendidos` : ""}</p>
      {p.resumo && <p className="pequeno">{p.resumo}</p>}
      <p className="preco">{real(p.preco)}</p>
      {queda && <p className="pequeno"><strong>{num(queda.pct)}% abaixo</strong> do maior preço que registramos em 30 dias ({real(queda.de)}).</p>}
      <p className="pequeno suave">Preço conferido em {dataBR(p.preco_verificado_em)}. Pode mudar na loja.</p>
      <p className="pequeno suave">Publicidade: link de afiliado</p>
      <a className="botao sinal" href={direto ? p.link_afiliado : `/ir/${p.slug}`} onClick={clique} onAuxClick={clique} target="_blank" rel="sponsored nofollow noopener">Ver {LOJAS[p.loja]}</a>
    </article>
  );
}
export function Catalogo({ itens }: { itens: Produto[] }) {
  const [q, setQ] = useState(""), [cat, setCat] = useState(""), [cond, setCond] = useState(""), [ord, setOrd] = useState("vendidos");
  useEffect(() => { const c = new URLSearchParams(location.search).get("categoria"); if (c && CATEGORIAS[c]) setCat(c); }, []);
  const b = q.toLowerCase();
  const vis = itens.filter((p) => (!cat || p.categoria === cat) && (!cond || p.condicao === cond) && (!b || `${p.nome} ${p.marca ?? ""}`.toLowerCase().includes(b)));
  if (ord !== "vendidos") vis.sort((x, y) => (ord === "menor" ? x.preco - y.preco : y.preco - x.preco));
  const qtd = new Map<string, number>(); itens.forEach((p) => qtd.set(p.categoria, (qtd.get(p.categoria) ?? 0) + 1));
  return <>
    <div className="filtros">
      <label className="campo"><span>Buscar</span><input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      <label className="campo"><span>Categoria</span><select value={cat} onChange={(e) => setCat(e.target.value)}><option value="">Todas</option>{Object.entries(CATEGORIAS).filter(([k]) => qtd.has(k)).map(([k, v]) => <option key={k} value={k}>{v} ({qtd.get(k)})</option>)}</select></label>
      <label className="campo"><span>Condição</span><select value={cond} onChange={(e) => setCond(e.target.value)}><option value="">Novos e usados</option><option value="novo">Novos</option><option value="usado">Usados</option></select></label>
      <label className="campo"><span>Ordem</span><select value={ord} onChange={(e) => setOrd(e.target.value)}><option value="vendidos">Mais vendidos</option><option value="menor">Menor preço</option><option value="maior">Maior preço</option></select></label>
    </div>
    {vis.length ? <div className="produtos">{vis.map((p) => <CartaoProduto key={p.id} p={p} />)}</div> : <p style={{ marginTop: "1.5rem" }}>Nenhum produto com esse filtro. Tente outra categoria.</p>}
  </>;
}
