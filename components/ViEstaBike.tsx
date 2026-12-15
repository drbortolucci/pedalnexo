"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { erroDe } from "@/lib/comunidade";
import { sb } from "@/lib/supabase";
import { Compartilhar, Denunciar } from "./Denunciar";
import { useEu } from "./Participar";
export function ViEstaBike({ id, titulo, aberto }: { id: number; titulo: string; aberto: boolean }) {
  const { eu } = useEu(), [msg, setMsg] = useState<{ t: string; erro?: boolean } | null>(null);
  async function enviar(e: FormEvent<HTMLFormElement>) { e.preventDefault(); const form = e.currentTarget, f = new FormData(form), { error } = await sb.rpc("avisar_dono", { p_id: id, p_texto: String(f.get("texto")), p_contato: String(f.get("contato")) }); setMsg(error ? { erro: true, t: erroDe(error) } : { t: "O dono já pode ler seu aviso. Obrigado por ajudar." }); if (!error) form.reset(); }
  return <div className="pilha">{aberto && <><h2>Viu esta bike?</h2><p>Não se aproxime e não confronte ninguém. Se for agora, ligue 190.</p>
    {!eu ? <p>Conferindo sua conta</p> : !eu.uid ? <Link className="botao sinal" href={`/entrar?volta=/furtos/${id}`}>Entrar para avisar o dono</Link> : <form onSubmit={enviar} className="pilha"><label className="campo"><span>Onde e quando você viu</span><textarea name="texto" required minLength={10} maxLength={1000} /></label><label className="campo"><span>Seu contato, se quiser (só o dono vê)</span><input name="contato" maxLength={120} /></label><button className="botao sinal">Avisar o dono</button></form>}
    {msg && <p className={`aviso ${msg.erro ? "erro" : "certo"}`} role={msg.erro ? "alert" : "status"}>{msg.t}</p>}</>}
    <div className="acoes"><Compartilhar caminho={`/furtos/${id}`} titulo={titulo} /></div><Denunciar alvo="furtos" id={id} logado={!!eu?.uid} /></div>;
}
