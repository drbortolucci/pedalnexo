"use client";
import { normal, rotulo } from "@/lib/regiao";
import Link from "next/link";
import { useState } from "react";
import { dataBR, num } from "@/lib/calculos";
import type { Local, TipoLocal } from "@/lib/tipos";
export const NOMES: Record<TipoLocal, { um: string; varios: string; vazio: string }> = {
  oficina: { um: "oficina", varios: "oficinas", vazio: "Ainda não há oficinas publicadas. Começamos pelo Vale do Paraíba, Serra da Mantiqueira e Litoral Norte, e cada cadastro é conferido antes de aparecer aqui." },
  grupo: { um: "grupo", varios: "grupos", vazio: "Ainda não há grupos publicados. Organiza um? Cadastre e ele aparece aqui depois da conferência." },
  evento: { um: "evento", varios: "eventos", vazio: "Nenhum evento na agenda agora. Se você organiza um, cadastre com o link oficial de inscrição." },
  trilha: { um: "trilha", varios: "trilhas", vazio: "Ainda não há trilhas publicadas. Só entram rotas percorridas por alguém e com acesso permitido. Abra um GPX seu acima e envie a primeira." },
};
const txt = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v) : "");
export function Diretorio({ tipo, itens }: { tipo: TipoLocal; itens: Local[] | null }) {
  const [busca, setBusca] = useState(""), [uf, setUf] = useState("");
  if (!itens) return <p className="aviso erro">A lista não carregou. Atualize a página em alguns minutos.</p>;
  if (!itens.length) return <div className="vazio"><p>{NOMES[tipo].vazio}</p></div>;
  const b = normal(busca);
  const vis = itens.filter((i) => (!uf || i.uf === uf) && (!b || normal(`${i.nome} ${i.cidade} ${txt(i.detalhes.especialidades)} ${txt(i.detalhes.modalidade)}`).includes(b)));
  return <>
    <div className="filtros"><label className="campo"><span>Nome, cidade ou especialidade</span><input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} /></label>
      <label className="campo"><span>Estado</span><select value={uf} onChange={(e) => setUf(e.target.value)}><option value="">Todos</option>{[...new Set(itens.map((i) => i.uf))].sort().map((u) => <option key={u}>{u}</option>)}</select></label></div>
    <ul className="linhas">{vis.map((i) => <li key={i.id}><Link href={`/local/${i.id}`}><div><h3>{i.nome}</h3><p className="suave">{rotulo(i)}{txt(i.detalhes.modalidade) && `, ${txt(i.detalhes.modalidade)}`}{txt(i.detalhes.especialidades) && `, ${txt(i.detalhes.especialidades)}`}</p></div>
      <strong>{tipo === "evento" && i.data_evento ? dataBR(i.data_evento) : tipo === "trilha" && Number(i.detalhes.km) ? `${num(Number(i.detalhes.km), 1)} km` : i.nota ? `${num(i.nota, 1)} de 5 (${i.avaliacoes})` : ""}</strong></Link></li>)}</ul>
    {!vis.length && <p className="suave" style={{ marginTop: "1rem" }}>Nada encontrado com esse filtro. Tente outra cidade ou limpe a busca.</p>}
  </>;
}
