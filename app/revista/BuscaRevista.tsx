"use client";

import { useState } from "react";
import Link from "next/link";
import { filtrar, type Guia } from "@/lib/revista";

export function BuscaRevista({ guias }: { guias: Guia[] }) {
  const [busca, setBusca] = useState("");
  const [tema, setTema] = useState("");
  const temas = [...new Set(guias.map(a => a.tema))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const resultados = filtrar(guias, busca, tema);
  return <div className="pilha">
    <form role="search" aria-label="Revista" onSubmit={e => e.preventDefault()}
      style={{ display: "flex", alignItems: "end", flexWrap: "wrap", gap: "1rem" }}>
      <label style={{ flex: "3 1 18rem", minWidth: 0 }}>Buscar guias
        <input type="search" value={busca} maxLength={120} placeholder="Ex.: revisão, MTB ou GPX"
          onChange={e => setBusca(e.target.value)} />
      </label>
      <label style={{ flex: "1 1 12rem", minWidth: 0 }}>Tema
        <select value={tema} onChange={e => setTema(e.target.value)}>
          <option value="">Todos os temas</option>
          {temas.map(t => <option key={t}>{t}</option>)}
        </select>
      </label>
      <button type="button" className="botao claro" disabled={!busca && !tema}
        onClick={() => { setBusca(""); setTema(""); }}>Limpar filtros</button>
    </form>
    <p role="status">{resultados.length === 0 ? "Nenhum guia encontrado. Tente outra palavra ou limpe os filtros."
      : resultados.length === 1 ? "1 guia encontrado" : resultados.length + " guias encontrados"}</p>
    <ul className="linhas">
      {resultados.map(a => <li key={a.slug}>
        <Link href={`/revista/${a.slug}`} style={{ display: "block" }}>
          <span className="pequeno suave">{a.tema}</span>
          <h2 style={{ fontSize: "1.35rem" }}>{a.titulo}</h2>
          <p className="suave">{a.resumo}</p>
        </Link>
      </li>)}
    </ul>
  </div>;
}
