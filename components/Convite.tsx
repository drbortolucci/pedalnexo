"use client";
import { useEffect, useState } from "react";
import { lerConvite, type Convite as C } from "@/lib/convite";
/** O convite está depois do #, então o servidor nunca vê o nome nem o placar. */
export function Convite() {
  const [c, setC] = useState<C | null>(), [hash, setHash] = useState(""), [copiado, setCopiado] = useState(false);
  useEffect(() => { const ler = () => { setHash(location.hash); setC(lerConvite(location.hash)); }; ler(); addEventListener("hashchange", ler); return () => removeEventListener("hashchange", ler); }, []);
  if (c === undefined) return null;
  if (!c) return <p>Este endereço não traz um convite completo. Peça para quem enviou mandar de novo.</p>;
  return <div className="pilha"><p>{c.por ? `${c.por} desafia você` : "Você foi desafiado"}</p><h2>{c.nome}</h2><p><strong>{c.meta}</strong>, de {c.datas}.</p>
    {c.terminou ? <p>Este desafio já terminou.</p> : <div className="acoes"><a className="botao sinal" href={`pedalnexo://desafio${hash}`}>Abrir no aplicativo</a>
      <button className="botao claro" onClick={async () => { try { await navigator.clipboard.writeText(location.href); setCopiado(true); } catch { setCopiado(false); } }}>Copiar convite</button></div>}
    {copiado && <p role="status">Copiado. No aplicativo, toque em Tenho um convite.</p>}
    <p>O aplicativo PedalNexo para Android está em fase de testes. Ninguém vê seus percursos: só o placar que você decidir enviar.</p></div>;
}
