"use client";
import Link from "next/link";
import { useState } from "react";
import { erroDe, MOTIVOS } from "@/lib/comunidade";
import { sb } from "@/lib/supabase";
export function Denunciar({ alvo, id, logado }: { alvo: "anuncios" | "posts" | "comentarios" | "furtos"; id: number; logado: boolean }) {
  const [msg, setMsg] = useState("");
  if (msg) return <p className="pequeno" role="status">{msg}</p>;
  return <details className="pequeno discreto"><summary>Denunciar</summary>{logado ? <form className="acoes" style={{ marginTop: ".5rem" }} onSubmit={async (e) => {
    e.preventDefault(); const { error } = await sb.from("denuncias").insert({ alvo, alvo_id: id, motivo: new FormData(e.currentTarget).get("motivo") });
    setMsg(!error ? "Denúncia recebida. Vamos olhar." : error.code === "23505" ? "Você já denunciou." : erroDe(error));
  }}><select name="motivo" aria-label="Motivo" required defaultValue="" style={{ width: "auto", maxWidth: "100%" }}><option value="">Motivo</option>{MOTIVOS.map((m) => <option key={m}>{m}</option>)}</select><button className="botao mini">Enviar</button></form>
    : <p style={{ marginTop: ".5rem" }}><Link href="/entrar">Entre na sua conta</Link> ou use o <Link href="/privacidade">formulário de contato</Link>.</p>}</details>;
}
export function Compartilhar({ caminho, titulo }: { caminho: string; titulo: string }) {
  const [ok, setOk] = useState(false);
  return <button className="botao claro mini" onClick={async () => { const url = location.origin + caminho; try { if (navigator.share) await navigator.share({ title: titulo, url }); else { await navigator.clipboard.writeText(url); setOk(true); setTimeout(() => setOk(false), 2500); } } catch { /* a pessoa fechou */ } }}>{ok ? "Link copiado" : "Compartilhar"}</button>;
}
