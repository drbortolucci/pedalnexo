"use client";
import Link from "next/link";
import { useState } from "react";
import { real } from "@/lib/calculos";
import { filtrarUsadas, haQuanto, TIPOS_USADA, type Anuncio, type Filtro } from "@/lib/comunidade";
import { CATEGORIAS, foto } from "@/lib/config";
export const CartaoUsada = ({ a }: { a: Anuncio }) => <article className="produto usada"><Link href={`/usadas/${a.id}`}><img src={foto(a.fotos[0])} alt="" loading="lazy" /><h3>{a.titulo}</h3></Link><p className="pequeno suave">{[CATEGORIAS[a.categoria], a.tamanho && `tamanho ${a.tamanho}`, a.ano].filter(Boolean).join(", ")}</p><p className="preco">{real(Number(a.preco), 0)}</p><p className="pequeno suave">{a.cidade}, {a.uf}. Anunciada {haQuanto(a.criado_em)}.</p></article>;
export function Usadas({ itens }: { itens: Anuncio[] }) {
  const [f, setF] = useState<Filtro>({ tipo: "", uf: "", max: 0, ordem: "nova" }), l = filtrarUsadas(itens, f), p = (x: Partial<Filtro>) => setF({ ...f, ...x }), ufs = [...new Set(itens.map((a) => a.uf))].sort();
  return <><div className="filtros">
    <label className="campo"><span>Tipo</span><select value={f.tipo} onChange={(e) => p({ tipo: e.target.value })}><option value="">Todos</option>{TIPOS_USADA.map((t) => <option key={t} value={t}>{CATEGORIAS[t]}</option>)}</select></label>
    <label className="campo"><span>Estado</span><select value={f.uf} onChange={(e) => p({ uf: e.target.value })}><option value="">Brasil</option>{ufs.map((u) => <option key={u}>{u}</option>)}</select></label>
    <label className="campo"><span>Preço até</span><select value={f.max} onChange={(e) => p({ max: +e.target.value })}><option value={0}>Qualquer</option>{[1000, 2500, 5000, 10000, 20000].map((v) => <option key={v} value={v}>{real(v, 0)}</option>)}</select></label>
    <label className="campo"><span>Ordem</span><select value={f.ordem} onChange={(e) => p({ ordem: e.target.value })}><option value="nova">Mais recentes</option><option value="barata">Menor preço</option><option value="cara">Maior preço</option></select></label></div>
    {l.length ? <div className="produtos">{l.map((a) => <CartaoUsada key={a.id} a={a} />)}</div> : <p className="vazio" role="status">Nenhuma bike com esses filtros. Tire um deles para ver mais.</p>}</>;
}
