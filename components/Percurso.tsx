"use client";
import { useState } from "react";
import { tracar } from "@/lib/pedaladas";
import { sb } from "@/lib/supabase";

/** Desenho do percurso, buscado só quando a pessoa abre. Sem mapa de fundo: o trajeto não sai do nosso banco para um serviço de mapas. */
export function Percurso({ id }: { id: string }) {
  const [t, setT] = useState<ReturnType<typeof tracar> | "erro" | undefined>();
  async function abrir(aberto: boolean) {
    if (!aberto || (t !== undefined && t !== "erro")) return;
    const { data, error } = await sb.from("pedaladas").select("trajeto").eq("id", id).maybeSingle();
    setT(error ? "erro" : tracar(data?.trajeto));
  }
  return <details onToggle={(e) => abrir(e.currentTarget.open)}><summary>Ver percurso</summary>
    {t === undefined ? <p>Carregando</p> : t === "erro" ? <p role="alert">Não foi possível carregar agora. Feche e abra de novo.</p> : !t ? <p>Esta pedalada não tem percurso.</p> :
      <svg viewBox="0 0 320 200" role="img" aria-label="Desenho do percurso, com o norte para cima" style={{ display: "block", width: "100%", maxWidth: 480, background: "var(--concreto)", borderRadius: 10, margin: ".5rem 0 1rem" }}>
        <path d={t.d} fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" /><path d={t.d} fill="none" stroke="var(--ciclofaixa)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={t.inicio[0]} cy={t.inicio[1]} r="5" fill="var(--sinal)" stroke="var(--texto)" strokeWidth="2" /><circle cx={t.fim[0]} cy={t.fim[1]} r="6" fill="var(--placa)" stroke="#fff" strokeWidth="2.5" /></svg>}
  </details>;
}
