"use client";
import { useState } from "react";
import { erroDe } from "@/lib/comunidade";
import { sb } from "@/lib/supabase";
import { Compartilhar, Denunciar } from "./Denunciar";
import { useEu } from "./Participar";
import Link from "next/link";
export function Contato({ id, titulo }: { id: number; titulo: string }) {
  const { eu } = useEu(), [zap, setZap] = useState(""), [erro, setErro] = useState("");
  async function abrir() { const { data, error } = await sb.rpc("contato_anuncio", { p_id: id }); if (error) setErro(erroDe(error)); else setZap(String(data)); }
  return <div className="pilha">
    {zap ? <><p><strong style={{ fontSize: "1.4rem" }}>({zap.slice(0, 2)}) {zap.slice(2, 7)}-{zap.slice(7)}</strong></p><a className="botao sinal" href={`https://wa.me/55${zap}?text=${encodeURIComponent(`Oi! Vi seu anúncio na PedalNexo: ${titulo}. Ainda está à venda?`)}`} target="_blank" rel="noopener nofollow">Chamar no WhatsApp</a></>
      : !eu ? <p>Conferindo sua conta</p> : eu.uid ? <button className="botao sinal" onClick={abrir}>Ver contato do vendedor</button> : <><p>O contato aparece para quem tem conta. Isso protege o vendedor de robôs.</p><Link className="botao sinal" href={`/entrar?volta=/usadas/${id}`}>Entrar para ver o contato</Link></>}
    {erro && <p className="aviso erro" role="alert">{erro}</p>}
    <div className="acoes"><Compartilhar caminho={`/usadas/${id}`} titulo={titulo} /></div><Denunciar alvo="anuncios" id={id} logado={!!eu?.uid} /></div>;
}
