"use client"
import { useEffect, useState } from "react"
import { diaBrasil, referencias } from "../lib/referencias"

export function ReferenciasRegionais({ tipo, cidade }: { tipo: string; cidade: string }) {
  return <Lista key={tipo + ":" + cidade} tipo={tipo} cidade={cidade} />
}

function Lista({ tipo, cidade }: { tipo: string; cidade: string }) {
  const [limite, mostrar] = useState(6)
  const [uf, filtrar] = useState("")
  // Adia a data local até a hidratação, inclusive em páginas pré-renderizadas.
  const [hoje, atualizar] = useState("")
  useEffect(() => {
    if (tipo !== "evento") return
    const conferir = () => atualizar(diaBrasil(new Date()))
    conferir()
    const relogio = setInterval(conferir, 60000)
    return () => clearInterval(relogio)
  }, [tipo])
  if (!["grupo", "evento", "trilha"].includes(tipo)) return null
  if (tipo === "evento" && !hoje) return <p role="status">Atualizando agenda…</p>
  const todas = referencias(tipo, "", hoje)
  const itens = referencias(tipo, uf || cidade, hoje)
  const titulo = tipo === "evento" ? "Agenda de longa distância" : tipo === "grupo" ? "Clubes de longa distância" : "Rotas de cicloturismo"
  return <section>
    <h3>{titulo}</h3>
    <p className="suave">{tipo === "evento" ? "Filtro pela sede do clube. Confirme a cidade de largada, a data e a inscrição com o organizador." :
      tipo === "grupo" ? "Clubes organizadores de brevets. Consulte cada clube sobre participação." :
      "Referências de planejamento. Confira acesso e condições antes de sair. Percursos sem vistoria da PedalNexo."}</p>
    <label className="campo"><span>Explorar referências por estado</span>
      <select value={uf} onChange={e => { filtrar(e.target.value); mostrar(6) }}>
        <option value="">{cidade.trim() || "Todo o Brasil"}</option>
        {[...new Set(todas.map(i => i.uf))].sort().map(u => <option key={u} value={u}>{u}</option>)}
      </select>
    </label>
    <p role="status">{itens.length ? "Referências públicas em " + (uf || cidade.trim() || "todo o Brasil") + " • " + itens.length : "Sem referências para esta busca. Escolha um estado para ampliar."}</p>
    <ul className="linhas">{itens.slice(0, limite).map(i => <li key={i.id}>
      <a href={i.url} target="_blank" rel="noopener noreferrer">
        <div><h4>{i.data && <time dateTime={i.data}>{i.data.split("-").reverse().join("/")} • </time>}{i.nome}</h4>
          <p className="suave">{tipo === "evento" && "Clube em "}{i.cidades.join(", ")} ({i.uf})</p>
          <small>Fonte • {i.fonte} ↗ · Consulta em {i.revisao.split("-").reverse().join("/")}</small>
        </div>
      </a>
    </li>)}</ul>
    {itens.length > limite && <button type="button" className="btn" onClick={() => mostrar(limite + 12)}>Mostrar mais referências</button>}
  </section>
}
