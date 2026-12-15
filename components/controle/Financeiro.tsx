"use client";
import { useState, type FormEvent } from "react";
import { dataBR, lerPreco, real } from "@/lib/calculos";
import { sb } from "@/lib/supabase";
import { useDados } from "./uso";
type L = { id: number; natureza: "receita" | "custo"; unidade: string; descricao: string | null; valor: number; dia: string; status: string };
const REC = ["Produtos afiliados", "Comissão de oficinas", "Assinaturas", "Leads", "Seguros", "Eventos", "Publicidade", "Patrocínio", "Outras receitas"], CUS = ["Infraestrutura", "Inteligência artificial", "APIs e serviços", "Marketing", "Ferramentas", "Impostos", "Administrativo"];
const ST = ["prevista", "reportada", "aprovada", "faturada", "recebida", "cancelada", "contestada"], VALE = new Set(["reportada", "aprovada", "faturada", "recebida"]);
const hojeSP = () => new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
export function Financeiro({ empresa }: { empresa: string }) {
  const { dados, erro, recarregar } = useDados<L[]>(() => sb.from("lancamentos").select().eq("empresa_id", empresa).order("dia", { ascending: false }).limit(1000)), [nat, setNat] = useState<L["natureza"]>("receita"), [msg, setMsg] = useState("");
  async function criar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget, f = Object.fromEntries(new FormData(form)) as Record<string, string>, valor = lerPreco(f.valor);
    if (!(valor > 0)) return setMsg("Informe um valor maior que zero.");
    const { error } = await sb.from("lancamentos").insert({ empresa_id: empresa, natureza: nat, unidade: f.unidade, descricao: f.descricao || null, valor, dia: f.dia, status: f.status });
    setMsg(error?.message ?? ""); if (!error) { form.reset(); recarregar(); }
  }
  const mudar = async (id: number, status: string) => { const { error } = await sb.from("lancamentos").update({ status }).eq("id", id); setMsg(error?.message ?? ""); recarregar(); };
  const meses = [...new Set((dados ?? []).map((l) => l.dia.slice(0, 7)))].slice(0, 12);
  const soma = (m: string, n: L["natureza"], st?: string) => (dados ?? []).filter((l) => l.dia.startsWith(m) && l.natureza === n && (st ? l.status === st : VALE.has(l.status))).reduce((a, l) => a + Number(l.valor), 0);
  return <div className="pilha"><h2>Novo lançamento</h2>{msg && <p className="aviso erro" role="alert">{msg}</p>}
    <form onSubmit={criar} className="pilha"><div className="campos"><label className="campo"><span>Tipo</span><select value={nat} onChange={(e) => setNat(e.target.value as L["natureza"])}><option value="receita">Receita</option><option value="custo">Custo</option></select></label><label className="campo"><span>Origem</span><select name="unidade">{(nat === "receita" ? REC : CUS).map((u) => <option key={u}>{u}</option>)}</select></label><label className="campo"><span>Valor</span><input name="valor" inputMode="decimal" required placeholder="0,00" /></label><label className="campo"><span>Data</span><input name="dia" type="date" required defaultValue={hojeSP()} /></label><label className="campo"><span>Situação</span><select name="status" defaultValue="reportada">{ST.map((s) => <option key={s}>{s}</option>)}</select></label><label className="campo"><span>Descrição</span><input name="descricao" /></label></div><button className="botao">Lançar</button></form>
    {erro ? <p className="aviso erro">{erro}</p> : !dados ? <p>Carregando</p> : !dados.length ? <p>Nenhum lançamento ainda. Comissões entram aqui a partir do relatório da Central de Afiliados.</p> : <>
      <h2 style={{ marginTop: "2.5rem" }}>DRE por mês</h2><div className="rola"><table className="revisoes"><thead><tr><th>Mês</th><th className="num">Receita</th><th className="num">Já recebida</th><th className="num">Custos</th><th className="num">Resultado</th></tr></thead><tbody>{meses.map((m) => <tr key={m}><td>{m.split("-").reverse().join("/")}</td><td className="num">{real(soma(m, "receita"))}</td><td className="num">{real(soma(m, "receita", "recebida"))}</td><td className="num">{real(soma(m, "custo"))}</td><td className="num"><strong>{real(soma(m, "receita") - soma(m, "custo"))}</strong></td></tr>)}</tbody></table></div><p className="pequeno suave">Receita prevista, cancelada ou contestada não entra na conta.</p>
      <h2 style={{ marginTop: "2.5rem" }}>Lançamentos</h2><div className="rola"><table className="revisoes"><tbody>{dados.slice(0, 100).map((l) => <tr key={l.id}><td>{dataBR(l.dia)}</td><td>{l.unidade}{l.descricao && <><br /><span className="pequeno suave">{l.descricao}</span></>}</td><td className="num">{l.natureza === "custo" && "- "}{real(l.valor)}</td><td><select aria-label="Situação" value={l.status} onChange={(e) => mudar(l.id, e.target.value)}>{ST.map((s) => <option key={s}>{s}</option>)}</select></td></tr>)}</tbody></table></div></>}
  </div>;
}
