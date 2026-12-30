"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { maisUrgente, num, type Cuidado as Item } from "@/lib/calculos";

/** Quem já tem bike na garagem deste aparelho vê o próximo cuidado. Só lê o aparelho, não envia nada. */
export function Cuidado() {
  const [c, setC] = useState<Item | null>(null);
  useEffect(() => { try { setC(maisUrgente(JSON.parse(localStorage.getItem("pedalnexo.garagem") ?? "[]"))); } catch { /* sem armazenamento: fica o convite */ } }, []);
  return <>
    {c && <p style={{ marginBottom: "1.25rem", fontSize: "1.15rem" }}><strong>{c.bike}:</strong> {c.nome.toLowerCase()} {c.falta <= 0 ? (c.falta === 0 ? "vence agora" : `passou do ponto há ${num(-c.falta)} km`) : `em ${num(c.falta)} km`}.</p>}
    <Link className="botao sinal" href="/garagem">{c ? "Abrir minha garagem" : "Adicionar minha bike"}</Link>
  </>;
}
