"use client";
import { useState } from "react";
import { num } from "@/lib/calculos";
import { sb } from "@/lib/supabase";
import { useDados } from "./uso";
type Envio = { id: number; tipo: string; dados: Record<string, unknown>; criado_em: string };
type Aval = { id: number; nota: number; comentario: string | null; criado_em: string; locais: { nome: string } | null };
const T: Record<string, string> = { oficina: "Oficina", grupo: "Grupo", evento: "Evento", trilha: "Trilha", orcamento: "Pedido de orçamento", protecao: "Lista de proteção", parceiro: "Proposta de parceria", novidades: "Aviso de novidades", privacidade: "Privacidade e contato" };
const publica = (t: string) => ["oficina", "grupo", "evento", "trilha"].includes(t);
export function Aprovacoes({ empresa }: { empresa: string }) {
  const e = useDados<Envio[]>(() => sb.from("envios").select("id,tipo,dados,criado_em").eq("empresa_id", empresa).eq("status", "pendente").order("criado_em").limit(200)), a = useDados<Aval[]>(() => sb.from("avaliacoes").select("id,nota,comentario,criado_em,locais(nome)").eq("empresa_id", empresa).eq("status", "pendente").order("criado_em").limit(200));
  const [erro, setErro] = useState("");
  const decidir = async (id: number, sim: boolean) => { const { error } = await sb.rpc("decidir_envio", { p_id: id, p_aprovar: sim }); setErro(error?.message ?? ""); e.recarregar(); };
  const moderar = async (id: number, status: string) => { const { error } = await sb.from("avaliacoes").update({ status }).eq("id", id); setErro(error?.message ?? ""); a.recarregar(); };
  if (e.erro || a.erro) return <p className="aviso erro">A fila não carregou: {e.erro || a.erro}</p>;
  if (!e.dados || !a.dados) return <p>Carregando</p>;
  return <div className="pilha">{erro && <p className="aviso erro" role="alert">{erro}</p>}
    <h2>Cadastros e pedidos</h2>{!e.dados.length && <p>Fila vazia.</p>}
    <ul className="linhas">{e.dados.map((x) => <li key={x.id}><div className="item"><div><h3>{T[x.tipo] ?? x.tipo}{typeof x.dados.nome === "string" && `: ${x.dados.nome}`}</h3>
      <p className="pequeno suave">{new Date(x.criado_em).toLocaleString("pt-BR")}</p>
      <dl className="ficha pequeno" style={{ marginTop: ".6rem" }}>{Object.entries(x.dados).filter(([k]) => k !== "nome").map(([k, v]) => <div key={k} style={{ display: "contents" }}><dt>{k}</dt><dd>{Array.isArray(v) ? `${num(v.length)} pontos` : String(v)}</dd></div>)}</dl></div>
      <div className="acoes"><button className="botao mini" onClick={() => decidir(x.id, true)}>{publica(x.tipo) ? "Publicar" : x.tipo === "parceiro" ? "Levar às parcerias" : "Marcar como atendido"}</button><button className="botao claro mini" onClick={() => decidir(x.id, false)}>Recusar</button></div></div></li>)}</ul>
    <h2 style={{ marginTop: "2.5rem" }}>Avaliações</h2>{!a.dados.length && <p>Nenhuma avaliação para moderar.</p>}
    <ul className="linhas">{a.dados.map((x) => <li key={x.id}><div className="item"><div><h3>{x.locais?.nome}: nota {x.nota}</h3><p>{x.comentario ?? "Sem comentário."}</p></div><div className="acoes"><button className="botao mini" onClick={() => moderar(x.id, "aprovada")}>Aprovar</button><button className="botao claro mini" onClick={() => moderar(x.id, "rejeitada")}>Recusar</button></div></div></li>)}</ul>
  </div>;
}
