"use client";
import { useState, type FormEvent } from "react";
import { real } from "@/lib/calculos";
import { sb } from "@/lib/supabase";
import { useDados } from "./uso";
const ETAPAS: Record<string, string> = { identificada: "Identificada", qualificada: "Qualificada", aguardando_aprovacao: "Aguardando aprovação", contatada: "Contatada", em_negociacao: "Em negociação", proposta_enviada: "Proposta enviada", contrato_em_analise: "Contrato em análise", contratada: "Contratada", onboarding: "Onboarding", ativa: "Ativa", inativa: "Inativa" };
type Op = { id: number; empresa: string; segmento: string; cidade: string | null; contato: string | null; etapa: string; valor_mensal: number | null; proxima_acao: string | null; notas: string | null };
export function Parcerias({ empresa }: { empresa: string }) {
  const { dados, erro, recarregar } = useDados<Op[]>(() => sb.from("oportunidades").select().eq("empresa_id", empresa).order("criado_em", { ascending: false }).limit(500)), [msg, setMsg] = useState("");
  async function criar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget, f = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const { error } = await sb.from("oportunidades").insert({ empresa_id: empresa, empresa: f.empresa, segmento: f.segmento, cidade: f.cidade || null, contato: f.contato || null, valor_mensal: f.valor ? Number(f.valor) : null, proxima_acao: f.acao || null });
    setMsg(error?.message ?? ""); if (!error) { form.reset(); recarregar(); }
  }
  const mudar = async (id: number, m: Partial<Op>) => { const { error } = await sb.from("oportunidades").update(m).eq("id", id); setMsg(error?.message ?? ""); recarregar(); };
  return <div className="pilha"><h2>Nova oportunidade</h2>{msg && <p className="aviso erro" role="alert">{msg}</p>}
    <form onSubmit={criar} className="pilha"><div className="campos"><label className="campo"><span>Empresa</span><input name="empresa" required /></label><label className="campo"><span>Segmento</span><select name="segmento">{["Oficina", "Seguradora ou corretora", "Marca", "Distribuidor", "Evento", "Guia", "Outro"].map((s) => <option key={s}>{s}</option>)}</select></label><label className="campo"><span>Cidade</span><input name="cidade" /></label><label className="campo"><span>Contato comercial</span><input name="contato" /></label><label className="campo"><span>Receita mensal possível (R$)</span><input name="valor" type="number" min={0} step="0.01" /></label><label className="campo"><span>Próxima ação</span><input name="acao" /></label></div><button className="botao">Adicionar</button></form>
    <h2 style={{ marginTop: "2.5rem" }}>Em andamento</h2>{erro ? <p className="aviso erro">{erro}</p> : !dados ? <p>Carregando</p> : !dados.length ? <p>Nenhuma oportunidade ainda. Propostas aprovadas na fila chegam aqui.</p> :
      <ul className="linhas">{dados.map((o) => <li key={o.id}><div className="item"><div><h3>{o.empresa}</h3><p className="suave">{[o.segmento, o.cidade, o.contato, o.valor_mensal ? `${real(o.valor_mensal)} por mês` : ""].filter(Boolean).join(", ")}</p>{o.notas && <p className="pequeno">{o.notas}</p>}
        <label className="campo pequeno" style={{ marginTop: ".5rem" }}><span>Próxima ação</span><input defaultValue={o.proxima_acao ?? ""} onBlur={(e) => e.target.value !== (o.proxima_acao ?? "") && mudar(o.id, { proxima_acao: e.target.value || null })} /></label></div>
        <select aria-label={`Etapa de ${o.empresa}`} value={o.etapa} onChange={(e) => mudar(o.id, { etapa: e.target.value })} style={{ width: 190 }}>{Object.entries(ETAPAS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div></li>)}</ul>}
  </div>;
}
