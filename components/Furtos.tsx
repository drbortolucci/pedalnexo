"use client";
import Link from "next/link";
import { useState } from "react";
import { dataBR } from "@/lib/calculos";
import { TIPOS_USADA, type Furto } from "@/lib/comunidade";
import { CATEGORIAS, foto } from "@/lib/config";
export function Furtos({ itens }: { itens: Furto[] }) {
  const [tipo, setTipo] = useState(""), [uf, setUf] = useState(""), [q, setQ] = useState(""), ufs = [...new Set(itens.map((f) => f.uf))].sort(), b = q.trim().toLowerCase();
  const l = itens.filter((f) => (!tipo || f.categoria === tipo) && (!uf || f.uf === uf) && (!b || `${f.titulo} ${f.cor} ${f.cidade} ${f.bairro ?? ""}`.toLowerCase().includes(b)));
  return <><div className="filtros"><label className="campo"><span>Marca, cor ou cidade</span><input value={q} onChange={(e) => setQ(e.target.value)} type="search" /></label><label className="campo"><span>Tipo</span><select value={tipo} onChange={(e) => setTipo(e.target.value)}><option value="">Todos</option>{TIPOS_USADA.map((t) => <option key={t} value={t}>{CATEGORIAS[t]}</option>)}</select></label><label className="campo"><span>UF</span><select value={uf} onChange={(e) => setUf(e.target.value)}><option value="">Brasil</option>{ufs.map((u) => <option key={u}>{u}</option>)}</select></label></div>
    {l.length ? <div className="produtos">{l.map((f) => <article className="produto usada" key={f.id}><Link href={`/furtos/${f.id}`}>{f.fotos[0] ? <img src={foto(f.fotos[0])} alt="" loading="lazy" /> : <span className="semfoto">Sem foto</span>}<h3>{f.titulo}, {f.cor}</h3></Link><p className="pequeno">{f.ocorrencia === "furto" ? "Furtada" : "Roubada"} em {dataBR(f.ocorrido_em)}. {f.bairro && `${f.bairro}, `}{f.cidade}, {f.uf}.</p>{f.status === "recuperada" && <p><span className="sit">Recuperada</span></p>}</article>)}</div> : <p className="vazio" role="status">Nenhum registro com esses filtros.</p>}</>;
}
