"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useDados } from "@/components/controle/uso";
import { CRITERIOS, ESTAGIOS, GATES, MODELOS, MOTORES, pontuar, reuso, type Criterio, type Estagio, type Nota } from "@/lib/grupo";
import { sb } from "@/lib/supabase";
import type { Empresa } from "./tipos";
type Crit = { id: number; gate: number; descricao: string; cumprido: boolean; evidencia: string | null };
export function Ficha({ empresa: e, voltar, recarregar }: { empresa: Empresa; voltar: () => void; recarregar: () => Promise<void> }) {
  const c = useDados<Crit[]>(() => sb.from("criterios").select("id,gate,descricao,cumprido,evidencia").eq("empresa_id", e.id).order("id")), n = useDados<Nota[]>(() => sb.from("notas_score").select("criterio,nota,base,evidencia").eq("empresa_id", e.id));
  const [msg, setMsg] = useState<{ t: string; erro?: boolean } | null>(null);
  if (c.erro || n.erro) return <p className="aviso erro">A ficha não carregou: {c.erro || n.erro}</p>;
  if (!c.dados || !n.dados) return <p>Carregando</p>;
  const s = pontuar(n.dados), desta = c.dados.filter((x) => x.gate === e.gate), faltam = desta.filter((x) => !x.cumprido).length;
  const diz = (error: { message: string } | null, certo: string) => setMsg(error ? { t: error.message, erro: true } : { t: certo });
  async function criterio(ev: FormEvent<HTMLFormElement>, x: Crit) {
    ev.preventDefault(); const evidencia = String(new FormData(ev.currentTarget).get("ev")).trim();
    if (!x.cumprido && evidencia.length < 5) return setMsg({ t: "Descreva a evidência: link, número ou data.", erro: true });
    const { error } = await sb.from("criterios").update({ cumprido: !x.cumprido, evidencia: evidencia || null }).eq("id", x.id); diz(error, "Critério salvo."); c.recarregar();
  }
  async function avancar() { const { data, error } = await sb.rpc("avancar_gate", { p_empresa: e.id }); diz(error, `${e.nome} passou para a fase ${data}.`); if (!error) await recarregar(); }
  async function estagio(v: string) { const { error } = await sb.from("empresas").update({ estagio: v }).eq("id", e.id); diz(error, "Estágio salvo."); if (!error) await recarregar(); }
  async function nota(ev: FormEvent<HTMLFormElement>, k: Criterio) {
    ev.preventDefault(); const f = new FormData(ev.currentTarget);
    const { error } = await sb.from("notas_score").upsert({ empresa_id: e.id, criterio: k, nota: Number(f.get("nota")), base: f.get("base"), evidencia: String(f.get("ev")).trim(), atualizado_em: new Date().toISOString() }); diz(error, "Nota salva."); n.recarregar();
  }
  return <div className="pilha">
    <button className="botao claro mini" onClick={voltar}>Voltar ao portfólio</button>
    <div className="acoes" style={{ justifyContent: "space-between" }}><h2>{e.nome}</h2><Link className="botao mini" href={`/controle?empresa=${e.id}`}>Abrir painel</Link></div>
    <p>{e.proposta}</p>{msg && <p className={`aviso ${msg.erro ? "erro" : "certo"}`} role={msg.erro ? "alert" : "status"}>{msg.t}</p>}
    <dl className="ficha"><dt>Segmento</dt><dd>{e.segmento}</dd><dt>Modelo</dt><dd>{MODELOS[e.modelo] ?? e.modelo}</dd><dt>Motores</dt><dd>{e.motores.map((m) => MOTORES[m]?.nome ?? m).join(", ") || "Nenhum"}</dd><dt>Base já pronta</dt><dd>{reuso(e.motores)}%</dd><dt>Domínio</dt><dd>{e.dominio ?? "Não definido"}</dd><dt>Cuidado legal</dt><dd>{e.regulatorio ?? "Não avaliado"}</dd></dl>
    <label className="campo" style={{ maxWidth: 280 }}><span>Estágio</span><select value={e.estagio} onChange={(v) => estagio(v.target.value)}>{(Object.keys(ESTAGIOS) as Estagio[]).map((k) => <option key={k} value={k}>{ESTAGIOS[k]}</option>)}</select></label>
    <h2 style={{ marginTop: "2.5rem" }}>Fase {e.gate}: {GATES[e.gate]}</h2>
    {e.gate < 7 ? <><p>{faltam ? `${faltam === 1 ? "Falta" : "Faltam"} ${faltam} de ${desta.length} critérios. Cada um precisa de evidência.` : "Todos os critérios foram cumpridos."}</p>
      <ul className="linhas">{desta.map((x) => <li key={x.id}><form className="item" onSubmit={(ev) => criterio(ev, x)}><div><h3>{x.descricao}</h3><label className="campo pequeno" style={{ marginTop: ".4rem" }}><span>Evidência</span><input name="ev" defaultValue={x.evidencia ?? ""} readOnly={x.cumprido} /></label></div><button className={`botao mini ${x.cumprido ? "claro" : ""}`}>{x.cumprido ? "Desfazer" : "Cumprido"}</button></form></li>)}</ul>
      <button className="botao sinal" disabled={!!faltam} onClick={avancar}>Passar para a fase {e.gate + 1}</button></> : <p>Última fase. Use o estágio para registrar a decisão sobre a empresa.</p>}
    <h2 style={{ marginTop: "2.5rem" }}>Venture Score</h2>
    <p>{s.total === null ? `Faltam ${s.faltam} notas. A pontuação só aparece completa.` : <><strong style={{ fontSize: "1.8rem" }}>{s.total} de 100</strong>, confiança {s.confianca!.toLowerCase()}. Não substitui a conversa com clientes.</>}</p>
    <ul className="linhas">{(Object.keys(CRITERIOS) as Criterio[]).map((k) => { const a = n.dados!.find((x) => x.criterio === k); return <li key={k}><form key={a ? `${a.nota}${a.base}${a.evidencia}` : "n"} className="pilha" style={{ padding: "1rem 0" }} onSubmit={(ev) => nota(ev, k)}><h3>{CRITERIOS[k][0]} <span className="suave pequeno">peso {CRITERIOS[k][1]}%{k === "risco" && ", nota alta tira pontos"}</span></h3>
      <div className="filtros"><label className="campo" style={{ flex: "0 1 90px" }}><span>Nota</span><input name="nota" type="number" min={0} max={10} required defaultValue={a?.nota} /></label><label className="campo" style={{ flex: "0 1 160px" }}><span>Base</span><select name="base" defaultValue={a?.base ?? "hipotese"}><option value="verificado">Verificado</option><option value="estimativa">Estimativa</option><option value="hipotese">Hipótese</option></select></label><label className="campo" style={{ flex: "3 1 260px" }}><span>Evidência</span><input name="ev" required minLength={5} defaultValue={a?.evidencia} /></label><button className="botao claro" style={{ flex: "0 0 auto", alignSelf: "end" }}>Salvar</button></div></form></li>; })}</ul>
  </div>;
}
