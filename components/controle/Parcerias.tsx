"use client";
import { useState, type FormEvent } from "react";
import { UFS } from "@/lib/config";
import { filtrarCRM, resumoCRM } from "@/lib/crm";
import { HistoricoCRM } from "./HistoricoCRM";
import { real } from "@/lib/calculos";
import { sb } from "@/lib/supabase";
import { useDados } from "./uso";
const ETAPAS: Record<string, string> = { identificada: "Identificada", qualificada: "Qualificada", aguardando_aprovacao: "Aguardando aprovação", contatada: "Contatada", em_negociacao: "Em negociação", proposta_enviada: "Proposta enviada", contrato_em_analise: "Contrato em análise", contratada: "Contratada", onboarding: "Onboarding", ativa: "Ativa", inativa: "Inativa" };
type Op = { crm_uf?: string | null; crm_origem?: string; crm_permissao?: string; crm_protocolo?: string | null; id: number; empresa: string; segmento: string; cidade: string | null; contato: string | null; etapa: string; valor_mensal: number | null; proxima_acao: string | null; notas: string | null };
export function Parcerias({ empresa }: { empresa: string }) {
  const { dados, erro, recarregar } = useDados<Op[]>(() => sb.from("oportunidades").select().eq("empresa_id", empresa).order("criado_em", { ascending: false }).limit(500)), [msg, setMsg] = useState("");
  const [termo, setTermo] = useState(""), [uf, setUF] = useState(""), [etapa, setEtapa] = useState("");
  const [aberto, setAberto] = useState<number | null>(null);
  const lista = filtrarCRM(dados ?? [], termo, uf, etapa);
  const resumo = resumoCRM(lista);
  async function criar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget, f = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const { error } = await sb.from("oportunidades").insert({ empresa_id: empresa, empresa: f.empresa.trim(), segmento: f.segmento, cidade: f.cidade || null, contato: f.contato || null, valor_mensal: f.valor ? Number(f.valor) : null, proxima_acao: f.acao || null });
    setMsg(error?.message ?? ""); if (!error) { form.reset(); recarregar(); }
  }
  const mudar = async (id: number, m: Partial<Op>) => { setMsg("");
    const { error } = await sb.from("oportunidades").update(m).eq("empresa_id",empresa).eq("id", id).select("id").single();
    if (error) { setMsg("Alteração não confirmada. Verifique os campos e suas permissões."); return; }
    setAberto(null); await recarregar(); };
  return <div className="pilha"><h2>Nova oportunidade</h2>{msg && <p className="aviso erro" role="alert">{msg}</p>}
    <form onSubmit={criar} className="pilha"><div className="campos"><label className="campo"><span>Empresa</span><input name="empresa" required pattern=".*\S.*" maxLength={150} /></label><label className="campo"><span>Segmento</span><select name="segmento">{["Oficina", "Seguradora ou corretora", "Marca", "Distribuidor", "Evento", "Guia", "Outro"].map((s) => <option key={s}>{s}</option>)}</select></label><label className="campo"><span>Cidade</span><input name="cidade" /></label><label className="campo"><span>Contato comercial</span><input name="contato" /></label><label className="campo"><span>Receita mensal possível (R$)</span><input name="valor" type="number" min={0} step="0.01" /></label><label className="campo"><span>Próxima ação</span><input name="acao" /></label></div><button className="botao">Adicionar</button></form>
    <h2 style={{ marginTop: "2.5rem" }}>Em andamento</h2>{erro ? <p className="aviso erro">{erro}</p> : !dados ? <p>Carregando</p> : !dados.length ? <p>Nenhuma oportunidade ainda. Propostas aprovadas na fila chegam aqui.</p> :
      <>
      <div className="campos">
        <label className="campo">Empresa, cidade, segmento ou origem<input type="search" value={termo} onChange={e => setTermo(e.target.value)} /></label>
        {dados[0]?.crm_origem && <label className="campo">Estado<select value={uf} onChange={e => setUF(e.target.value)}><option value="">Todos</option>{UFS.map(u => <option key={u}>{u}</option>)}</select></label>}
        <label className="campo">Etapa<select value={etapa} onChange={e => setEtapa(e.target.value)}><option value="">Todas</option>{Object.entries(ETAPAS).map(([k,v]) => <option value={k} key={k}>{v}</option>)}</select></label>
      </div>
      <p role="status">{lista.length} oportunidades · {resumo.convertidas} contratadas, em onboarding ou ativas ({resumo.taxa.toLocaleString("pt-BR")}%) {dados[0]?.crm_origem && <>· {resumo.oposicoes} com oposição</>}</p>
      {dados.length === 500 && <p>Filtros e indicadores consideram as últimas 500 oportunidades.</p>}
      {!dados[0]?.crm_origem && <p>Histórico e consentimento indisponíveis até atualizar o banco. Não faça campanhas.</p>}
      <ul className="linhas">{lista.map((o) => <li key={o.id}><div className="item"><div><h3>{o.empresa}</h3><p className="suave">{[o.segmento, o.cidade, o.crm_uf, o.crm_permissao === "oposicao" ? "Não contatar" : o.contato, o.valor_mensal ? `${real(o.valor_mensal)} por mês` : ""].filter(Boolean).join(", ")}</p>{o.notas && <p className="pequeno">{o.notas}</p>}
        <label className="campo pequeno" style={{ marginTop: ".5rem" }}><span>Próxima ação</span><input defaultValue={o.proxima_acao ?? ""} onBlur={(e) => e.target.value !== (o.proxima_acao ?? "") && mudar(o.id, { proxima_acao: e.target.value || null })} /></label></div>
        <select aria-label={`Etapa de ${o.empresa}`} value={o.etapa} onChange={(e) => mudar(o.id, { etapa: e.target.value })} style={{ width: 190 }}>{Object.entries(ETAPAS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
      {o.crm_origem && <>
        <p className="pequeno">Origem {o.crm_origem} · {o.crm_permissao === "oposicao" ? "Oposição registrada" : o.crm_permissao === "autorizada" ? "Autorização documentada" : "Sem autorização de marketing"}</p>
        <button type="button" className="botao" aria-expanded={aberto===o.id} onClick={()=>setAberto(aberto===o.id ? null : o.id)}>Detalhes de {o.empresa}</button>
        {aberto===o.id && <div className="pilha">
          <form className="pilha" onSubmit={e=>{
            e.preventDefault();
            const d=Object.fromEntries(new FormData(e.currentTarget)) as Record<string,string>;
            if (d.permissao==="oposicao" && o.crm_permissao!=="oposicao" && !window.confirm("Registrar oposição? Esta opção fica bloqueada para edição.")) return;
            void mudar(o.id,{crm_uf:d.uf || null,crm_origem:d.origem,crm_permissao:d.permissao || o.crm_permissao,crm_protocolo:d.permissao==="autorizada" ? d.protocolo.trim() : null});
          }}>
            <label className="campo">Estado<select name="uf" defaultValue={o.crm_uf || ""}><option value="">Sem estado</option>{UFS.map(u=><option key={u}>{u}</option>)}</select></label>
            <label className="campo">Origem<select name="origem" defaultValue={o.crm_origem}><option value="indefinida">Indefinida</option><option value="manual">Manual</option><option value="formulario">Formulário</option><option value="indicacao">Indicação</option><option value="evento">Evento</option></select></label>
            <label className="campo">Marketing<select name="permissao" disabled={o.crm_permissao==="oposicao"} defaultValue={o.crm_permissao}><option value="sem_autorizacao">Sem autorização</option><option value="oposicao">Oposição</option><option value="autorizada">Autorização documentada</option></select></label>
            {o.crm_permissao!=="oposicao" && <label className="campo">Protocolo da autorização (3 a 64 letras, números, hífen ou sublinhado)<input name="protocolo" defaultValue={o.crm_protocolo || ""} maxLength={64} /></label>}
            <p>O pedido de parceria não autoriza marketing. Registre apenas um protocolo verificável, sem dados pessoais. Nenhuma mensagem será enviada.</p>
            <button className="botao">Salvar dados comerciais</button>
          </form>
          <h4>Últimas 30 alterações</h4><HistoricoCRM id={o.id} empresa={empresa} />
        </div>}
      </>}
      </li>)}</ul></>}
  </div>;
}
