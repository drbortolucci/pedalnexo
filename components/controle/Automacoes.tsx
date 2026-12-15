"use client";
import { useState } from "react";
import { sb } from "@/lib/supabase";
import { useDados } from "./uso";
type A = { nome: string; titulo: string; descricao: string; agenda: string; ativa: boolean; situacao: "operando" | "aguardando"; depende_de: string | null };
type E = { id: number; automacao: string; inicio: string; resultado: string; detalhe: string | null };
export function Automacoes({ empresa, limites = true }: { empresa: string; limites?: boolean }) {
  const a = useDados<A[]>(() => sb.from("automacoes").select().eq("empresa_id", empresa).order("situacao", { ascending: false }).order("titulo")), x = useDados<E[]>(() => sb.from("execucoes").select("id,automacao,inicio,resultado,detalhe").eq("empresa_id", empresa).order("inicio", { ascending: false }).limit(200)), c = useDados<{ chave: string; valor: unknown }[]>(() => sb.from("config").select("chave,valor").eq("empresa_id", empresa));
  const [msg, setMsg] = useState(""), [rodando, setRodando] = useState("");
  const erro = a.erro || x.erro || c.erro;
  if (erro) return <p className="aviso erro">As automações não carregaram: {erro}</p>;
  if (!a.dados || !x.dados || !c.dados) return <p>Carregando</p>;
  const cfg = Object.fromEntries(c.dados.map((l) => [l.chave, l.valor])), susp = cfg.automacoes_suspensas === true;
  const config = async (chave: string, valor: unknown) => { const { error } = await sb.from("config").update({ valor, atualizado_em: new Date().toISOString() }).eq("empresa_id", empresa).eq("chave", chave); setMsg(error?.message ?? "Salvo."); c.recarregar(); };
  const ligar = async (n: string, ativa: boolean) => { const { error } = await sb.from("automacoes").update({ ativa }).eq("empresa_id", empresa).eq("nome", n); setMsg(error?.message ?? ""); a.recarregar(); };
  const rodar = async (n: string) => { setRodando(n); const { data, error } = await sb.rpc("rodar_automacao", { p_nome: n, p_empresa: empresa }); setRodando(""); setMsg(error?.message ?? String(data)); x.recarregar(); };
  return <div className="pilha">
    <div className={`emergencia${susp ? " ligada" : ""}`}><div><h3>{susp ? "Todas as automações estão suspensas" : "Automações em operação"}</h3><p>{susp ? "Nada roda até você retomar." : "O botão de emergência para tudo de uma vez. O site continua no ar."}</p></div><button className="botao" onClick={() => config("automacoes_suspensas", !susp)}>{susp ? "Retomar automações" : "Suspender tudo"}</button></div>
    {msg && <p className="aviso" role="status">{msg}</p>}
    <ul className="linhas">{a.dados.map((l) => { const u = x.dados!.find((e) => e.automacao === l.nome); return <li key={l.nome}><div className="item"><div><h3>{l.titulo} {l.situacao === "aguardando" ? <span className="sit perto">Aguardando</span> : u?.resultado === "aguardando" ? <span className="sit perto">Aguardando</span> : u?.resultado === "falha" ? <span className="sit vencida">Falhou</span> : !l.ativa && <span className="sit perto">Desligada</span>}</h3><p>{l.descricao}</p><p className="pequeno suave">{l.situacao === "aguardando" ? `Depende de: ${l.depende_de}` : `${l.agenda}. ${u ? `Última vez em ${new Date(u.inicio).toLocaleString("pt-BR")}: ${u.detalhe}` : "Ainda não rodou."}`}</p></div>
      {l.situacao === "operando" && <div className="acoes"><button className="botao mini" disabled={!!rodando || susp || !l.ativa} onClick={() => rodar(l.nome)}>{rodando === l.nome ? "Rodando" : "Rodar agora"}</button><button className="botao claro mini" onClick={() => ligar(l.nome, !l.ativa)}>{l.ativa ? "Desligar" : "Ligar"}</button></div>}</div></li>; })}</ul>
    {limites && <><h2 style={{ marginTop: "2.5rem" }}>Limites</h2><div className="campos">{([["meta_mensal", "Meta de receita do mês (R$)"], ["orcamento_custos", "Orçamento de custos do mês (R$)"], ["dias_validade_oferta", "Dias que um preço vale sem conferência"]] as const).map(([k, t]) => <form key={k} onSubmit={(e) => { e.preventDefault(); const v = Math.round(Number(new FormData(e.currentTarget).get("v"))); if (v > 0) config(k, v); }}><label className="campo"><span>{t}</span><input name="v" type="number" min={1} step={1} defaultValue={String(cfg[k])} /></label><button className="botao claro mini" style={{ marginTop: ".5rem" }}>Salvar</button></form>)}</div></>}
  </div>;
}
