"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { sb } from "@/lib/supabase";
import { Aprovacoes } from "./Aprovacoes";
import { Automacoes } from "./Automacoes";
import { Financeiro } from "./Financeiro";
import { Hoje } from "./Hoje";
import { Parcerias } from "./Parcerias";
import { Produtos } from "./Produtos";
import { Simulador } from "./Simulador";
const ABAS = { hoje: "Hoje", aprovacoes: "Aprovações", produtos: "Produtos", parcerias: "Parcerias", financeiro: "Financeiro", simulador: "Simulador", automacoes: "Automações" };
export type Aba = keyof typeof ABAS;
export function Controle() {
  const [ok, setOk] = useState<boolean | null>(null), [aba, setAba] = useState<Aba>("hoje");
  useEffect(() => { sb.auth.getUser().then(async ({ data }) => setOk(data.user ? !!(await sb.rpc("sou_admin")).data : false)).catch(() => setOk(false)); }, []);
  if (ok === null) return <p>Conferindo seu acesso</p>;
  if (!ok) return <div className="pilha"><h1>Área do fundador</h1><p>Entre com a conta autorizada para abrir o controle.</p><Link className="botao sinal" href="/entrar">Entrar</Link></div>;
  return <>
    <h1 style={{ fontSize: "2.2rem", marginBottom: "1.25rem" }}>Controle</h1>
    <div className="abas" role="tablist" aria-label="Áreas do controle">{(Object.keys(ABAS) as Aba[]).map((k) => <button key={k} role="tab" id={`aba-${k}`} aria-controls="painel" aria-selected={aba === k} onClick={() => setAba(k)}>{ABAS[k]}</button>)}</div>
    <div role="tabpanel" id="painel" aria-labelledby={`aba-${aba}`}>{{ hoje: <Hoje ir={setAba} />, aprovacoes: <Aprovacoes />, produtos: <Produtos />, parcerias: <Parcerias />, financeiro: <Financeiro />, simulador: <Simulador />, automacoes: <Automacoes /> }[aba]}</div>
  </>;
}
