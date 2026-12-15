"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Automacoes } from "@/components/controle/Automacoes";
import { useDados } from "@/components/controle/uso";
import { num, real } from "@/lib/calculos";
import { ESTAGIOS, GATES } from "@/lib/grupo";
import { sb } from "@/lib/supabase";
import { Ficha } from "./Ficha";
import { Nova } from "./Nova";
import { Projecao } from "./Projecao";
import type { Empresa, Resumo } from "./tipos";
const ABAS = { hoje: "Consolidado", portfolio: "Portfólio", nova: "Nova empresa", projecao: "Projeções", automacoes: "Automações" };
type Aba = keyof typeof ABAS;
export function Grupo() {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => { sb.auth.getUser().then(async ({ data }) => setOk(data.user ? !!(await sb.rpc("sou_grupo")).data : false)).catch(() => setOk(false)); }, []);
  if (ok === null) return <p>Conferindo seu acesso</p>;
  if (!ok) return <div className="pilha"><h1>Área do grupo</h1><p>Entre com a conta do fundador.</p><Link className="botao sinal" href="/entrar">Entrar</Link></div>;
  return <Painel />;
}
function Painel() {
  const [aba, setAba] = useState<Aba>("hoje"), [sel, setSel] = useState<string | null>(null);
  const e = useDados<Empresa[]>(() => sb.from("empresas").select().order("ordem")), r = useDados<Resumo[]>(() => sb.rpc("resumo_grupo"));
  if (e.erro || r.erro) return <p className="aviso erro">O painel não carregou: {e.erro || r.erro}</p>;
  if (!e.dados || !r.dados) return <p>Carregando</p>;
  const neg = e.dados.filter((x) => x.tipo === "negocio"), res = new Map(r.dados.map((x) => [x.id, x])), atual = neg.find((x) => x.id === sel), grupo = e.dados.find((x) => x.tipo === "grupo");
  const soma = (f: (x: Resumo) => number) => r.dados!.reduce((a, x) => a + Number(f(x)), 0);
  const rec = soma((x) => x.financeiro.recebida), cus = soma((x) => x.financeiro.custos), inv = soma((x) => x.acumulado.custos), ret = soma((x) => x.acumulado.recebida);
  return <>
    <h1 style={{ fontSize: "2.2rem", marginBottom: "1.25rem" }}>AI4NEXO</h1>
    <div className="abas" role="tablist" aria-label="Áreas do grupo">{(Object.keys(ABAS) as Aba[]).map((k) => <button key={k} role="tab" id={`aba-${k}`} aria-controls="painel" aria-selected={aba === k} onClick={() => { setAba(k); setSel(null); }}>{ABAS[k]}</button>)}</div>
    <div role="tabpanel" id="painel" aria-labelledby={`aba-${aba}`}>
      {aba === "hoje" && <div className="pilha"><h2>Mês atual</h2>
        <dl className="numeros"><div><dt>Recebido</dt><dd>{real(rec)}</dd></div><div><dt>Custos</dt><dd>{real(cus)}</dd></div><div><dt>Resultado de caixa</dt><dd>{real(rec - cus)}</dd></div><div><dt>Gasto desde o início</dt><dd>{real(inv)}</dd></div><div><dt>Retorno sobre o gasto</dt><dd>{inv ? `${num(((ret - inv) / inv) * 100)}%` : "Sem dados"}</dd></div><div><dt>Decisões pendentes</dt><dd>{num(soma((x) => x.pendencias))}</dd></div></dl>
        <p className="pequeno suave">Só lançamentos reais. Nenhum dado pessoal de clientes chega a esta visão.</p>
        <h2 style={{ marginTop: "2.5rem" }}>Por empresa</h2><div className="rola"><table className="revisoes"><thead><tr><th>Empresa</th><th className="num">Recebido</th><th className="num">Custos</th><th className="num">Resultado</th><th className="num">Visitas ontem</th><th>Situação</th><th></th></tr></thead><tbody>
          {neg.filter((x) => x.gate >= 2 || Number(res.get(x.id)?.financeiro.custos)).map((x) => { const y = res.get(x.id)!; return <tr key={x.id}><td><strong>{x.nome}</strong></td><td className="num">{real(y.financeiro.recebida)}</td><td className="num">{real(y.financeiro.custos)}</td><td className="num">{real(y.financeiro.recebida - y.financeiro.custos)}</td><td className="num">{num(y.indicadores?.visitas ?? 0)}</td>
            <td><span className={`sit ${y.falhas ? "vencida" : y.suspensa || y.pendencias ? "perto" : ""}`}>{y.falhas ? `${y.falhas} falhas` : y.suspensa ? "Suspensa" : y.pendencias ? `${y.pendencias} pendências` : "Normal"}</span></td><td className="num"><Link className="botao mini" href={`/controle?empresa=${x.id}`}>Abrir painel</Link></td></tr>; })}</tbody></table></div>
        <p className="pequeno suave">Empresas ainda em estudo ficam só no portfólio.</p></div>}
      {aba === "portfolio" && (atual ? <Ficha key={atual.id} empresa={atual} voltar={() => setSel(null)} recarregar={e.recarregar} /> :
        <><h2>Portfólio na ordem do roadmap</h2><ul className="linhas">{neg.map((x) => <li key={x.id}><div className="item"><div><h3>{x.nome}</h3><p className="suave">{x.proposta ?? x.segmento}</p><p className="pequeno" style={{ marginTop: ".35rem" }}><span className={`sit ${x.estagio === "em_estudo" ? "perto" : ""}`}>{ESTAGIOS[x.estagio]}</span> Fase {x.gate} de 7, {GATES[x.gate].toLowerCase()}</p></div><button className="botao claro mini" onClick={() => setSel(x.id)} aria-label={`Ver ${x.nome}`}>Ver</button></div></li>)}</ul></>)}
      {aba === "nova" && <Nova proxima={neg.length + 1} pronto={async (id) => { await e.recarregar(); await r.recarregar(); setAba("portfolio"); setSel(id); }} />}
      {aba === "projecao" && <Projecao empresas={neg} recarregar={e.recarregar} />}
      {aba === "automacoes" && grupo && <><p className="aviso" style={{ marginBottom: "1.5rem" }}>Suspender aqui para as rotinas de todas as empresas. Para parar só uma, use o painel dela.</p><Automacoes empresa={grupo.id} limites={false} /></>}
    </div>
  </>;
}
