"use client";
import { useEffect, useState, useMemo } from "react";
import { dataBR, num, real } from "@/lib/calculos";
import { CATEGORIAS, EMPRESA, LOJAS, SB_KEY, SB_URL } from "@/lib/config";
import type { Produto } from "@/lib/tipos";
import { filtrarCatalogo, inicial } from "@/lib/vitrine";
/** O Mercado Livre não aceita link escondido atrás de outro endereço: o botão leva direto e o clique é contado à parte. */
const contar = (slug: string) => { fetch(`${SB_URL}/rest/v1/rpc/abrir_oferta`, { method: "POST", keepalive: true, headers: { apikey: SB_KEY, "content-type": "application/json" }, body: JSON.stringify({ p_slug: slug, p_empresa: EMPRESA }) }).catch(() => {}); };
export function CartaoProduto({ p, queda }: { p: Produto; queda?: { de: number; pct: number } }) {
  const direto = p.loja === "mercado_livre", clique = direto ? () => contar(p.slug) : undefined;
  return (
    <article className="produto">
      {!direto && p.imagem_url && <img src={p.imagem_url} alt={p.nome} loading="lazy" referrerPolicy="no-referrer" />}
      <h3>{p.nome}</h3>
      <p className="pequeno suave">{CATEGORIAS[p.categoria] ?? p.categoria}{p.condicao === "usado" ? ", usado" : ""}{p.avaliacao ? `, nota ${num(p.avaliacao, 1)}` : ""}{p.vendas ? `, ${num(p.vendas)} vendidos` : ""}</p>
      {p.resumo && <p className="pequeno">{p.resumo}</p>}
      <p className="preco">{real(p.preco)}</p>
      {queda && <p className="pequeno"><strong>{num(queda.pct)}% abaixo</strong> do maior preço que registramos em 30 dias ({real(queda.de)}).</p>}
      <p className="pequeno suave">Preço conferido em {dataBR(p.preco_verificado_em)}. Pode mudar na loja.</p>
      <p className="pequeno suave">Publicidade: link de afiliado</p>
      <a className="botao sinal" href={direto ? p.link_afiliado : `/ir/${p.slug}`} onClick={clique} onAuxClick={e => { if (e.button === 1) clique?.(); }} target="_blank" rel="sponsored nofollow noopener">Ver {LOJAS[p.loja]}</a>
    </article>
  );
}
const lote = 24;
export function Catalogo({ itens }: { itens: Produto[] }) {
  const [f, setF] = useState(inicial);
  const [limite, setLimite] = useState(lote);
  const alterar = (valores: Partial<typeof inicial>) => {
    setF(anterior => ({ ...anterior, ...valores }));
    setLimite(lote);
  };
  useEffect(() => {
    const c = new URLSearchParams(location.search).get("categoria");
    if (c && Object.hasOwn(CATEGORIAS, c)) setF(v => ({ ...v, cat: c }));
  }, []);
  const vis = useMemo(() => filtrarCatalogo(itens, f), [itens, f]);
  const qtd = new Map<string, number>();
  itens.forEach(p => qtd.set(p.categoria, (qtd.get(p.categoria) ?? 0) + 1));
  const lojas = [...new Set(itens.map(p => p.loja))];
  return <>
    <div className="filtros" role="search" aria-label="Pesquisar ofertas">
      <label className="campo"><span>Produto ou marca</span><input type="search" value={f.q} maxLength={100} onChange={e => alterar({ q: e.target.value })} /></label>
      <label className="campo"><span>Categoria</span><select value={f.cat} onChange={e => alterar({ cat: e.target.value })}>
        <option value="">Todas</option>{Object.entries(CATEGORIAS).filter(([k]) => qtd.has(k) || k === f.cat).map(([k, v]) => <option key={k} value={k}>{v} ({qtd.get(k) ?? 0})</option>)}
      </select></label>
      <label className="campo"><span>Até (R$)</span><input type="number" min="0" step="0.01" inputMode="decimal" value={f.teto} placeholder="Sem limite" onChange={e => alterar({ teto: e.target.value })} /></label>
      {itens.some(p => p.condicao === "usado") && <label className="campo"><span>Condição</span><select value={f.cond} onChange={e => alterar({ cond: e.target.value })}><option value="">Novos e usados</option><option value="novo">Novos</option><option value="usado">Usados</option></select></label>}
      {lojas.length > 1 && <label className="campo"><span>Loja</span><select value={f.loja} onChange={e => alterar({ loja: e.target.value })}>
        <option value="">Todas</option>{lojas.map(k => <option key={k} value={k}>{LOJAS[k].replace(/^(na|no) /, "")}</option>)}
      </select></label>}
      <label className="campo"><span>Ordem</span><select value={f.ord} onChange={e => alterar({ ord: e.target.value })}><option value="vendidos">Mais vendidos</option><option value="menor">Menor preço</option><option value="maior">Maior preço</option></select></label>
    </div>
    <p role="status">{Number(f.teto) < 0 ? "Informe um preço máximo a partir de zero." : vis.length ? `Exibindo ${Math.min(limite, vis.length)} de ${vis.length} ${vis.length === 1 ? "oferta" : "ofertas"}.` : "Nenhuma oferta com estes filtros. Tente outra busca."}</p>
    <button type="button" className="botao claro" onClick={() => alterar(inicial)}>Limpar filtros</button>
    {!!vis.length && <div className="produtos">{vis.slice(0, limite).map(p => <CartaoProduto key={p.id} p={p} />)}</div>}
    {vis.length > limite && <button type="button" className="botao" onClick={() => setLimite(n => n + lote)}>Mostrar mais ofertas</button>}
  </>;
}
