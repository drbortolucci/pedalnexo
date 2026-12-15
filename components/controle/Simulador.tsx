"use client";
import { useState } from "react";
import { BASE, cenario, num, real, simular, type Premissas } from "@/lib/calculos";
const ROT: Record<keyof Premissas, string> = { vendas: "Vendas afiliadas por mês", ticket: "Valor médio da compra (R$)", comissao: "Comissão média (%)", conversao: "Cliques que viram compra (%)", oficinas: "Oficinas assinantes", plano: "Plano da oficina (R$)", servicos: "Serviços por mês", valorServico: "Valor médio do serviço (R$)", taxaServico: "Comissão por serviço (%)", leads: "Indicações de seguro", valorLead: "Valor por indicação (R$)", outras: "Outras receitas (R$)", custos: "Custos do mês (R$)" };
export function Simulador() {
  const [p, setP] = useState(BASE), r = simular(p);
  return <div className="pilha"><h2>Simulador</h2><p className="aviso">Tudo aqui é hipótese. Comissão, conversão e valor médio são premissas para você ajustar. Receita de seguro depende de parceiro habilitado e validação jurídica.</p>
    <div className="acoes">{([["Conservador", 0.4], ["Base", 1], ["Agressivo", 1.5]] as const).map(([t, f]) => <button key={t} className="botao claro mini" onClick={() => setP(cenario(f))}>{t}</button>)}</div>
    <div className="dois"><div className="campos">{(Object.keys(ROT) as (keyof Premissas)[]).map((k) => <label className="campo" key={k}><span>{ROT[k]}</span><input type="number" min={0} step="any" value={p[k]} onChange={(e) => setP({ ...p, [k]: Math.max(0, Number(e.target.value) || 0) })} /></label>)}</div>
      <div aria-live="polite"><dl className="numeros" style={{ marginTop: 0 }}><div><dt>Receita por mês</dt><dd>{real(r.total, 0)}</dd></div><div><dt>Resultado</dt><dd>{real(r.resultado, 0)}</dd></div></dl>
        <table className="revisoes"><tbody>{Object.entries(r.linhas).map(([k, v]) => <tr key={k}><td>{k}</td><td className="num">{real(v, 0)}</td></tr>)}<tr><td>Cliques necessários para essas vendas</td><td className="num">{num(r.cliques)}</td></tr><tr><td>Vendas afiliadas que pagam os custos</td><td className="num">{num(r.equilibrioVendas)}</td></tr><tr><td>Cliques que pagam os custos</td><td className="num">{num(r.equilibrioCliques)}</td></tr></tbody></table></div></div>
  </div>;
}
