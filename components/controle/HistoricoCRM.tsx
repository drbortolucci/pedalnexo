"use client";
import { sb } from "@/lib/supabase";
import { useDados } from "./uso";

type Evento = { id: number; registrado_em: string; etapa: string; permissao: string; origem: string; acao_alterada: boolean };
export function HistoricoCRM({ id, empresa }: { id: number; empresa: string }) {
  const { dados, erro } = useDados<Evento[]>(() => sb.from("crm_historico")
    .select("id,registrado_em,etapa,permissao,origem,acao_alterada").eq("empresa_id",empresa)
    .eq("oportunidade_id",id).order("id", {ascending:false}).limit(30));
  if (erro) return <p role="alert">Não foi possível consultar o histórico.</p>;
  if (!dados) return <p role="status">Consultando histórico…</p>;
  if (!dados.length) return <p>Sem alterações desde a migração.</p>;
  return <ol>{dados.map(e => <li key={e.id}>{new Date(e.registrado_em).toLocaleString("pt-BR")} · {[e.etapa,e.permissao,e.origem].join(" · ").replaceAll("_"," ")}{e.acao_alterada && " · próxima ação alterada"}</li>)}</ol>;
}
