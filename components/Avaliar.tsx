"use client";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { sb } from "@/lib/supabase";
export function Avaliar({ id }: { id: number }) {
  const [logado, setLogado] = useState<boolean | null>(null), [msg, setMsg] = useState("");
  useEffect(() => { sb.auth.getSession().then(({ data }) => setLogado(!!data.session)); }, []);
  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    const { error } = await sb.from("avaliacoes").insert({ local_id: id, nota: Number(f.get("nota")), comentario: String(f.get("comentario")).trim() || null });
    setMsg(!error ? "Avaliação recebida. Ela entra na nota depois da moderação." : error.code === "23505" ? "Você já avaliou este lugar." : "A avaliação não foi enviada. Tente de novo.");
  }
  if (msg) return <p className="aviso" role="status">{msg}</p>;
  if (!logado) return <p>Para avaliar, <Link href="/entrar">entre na sua conta</Link>. Isso evita avaliações falsas.</p>;
  return <form onSubmit={enviar} className="pilha"><label className="campo"><span>Nota</span><select name="nota" required defaultValue=""><option value="">Escolha</option>{["5, excelente", "4, boa", "3, regular", "2, ruim", "1, péssima"].map((t) => <option key={t} value={t[0]}>{t}</option>)}</select></label>
    <label className="campo"><span>Como foi o serviço (opcional)</span><textarea name="comentario" maxLength={1000} /></label><button className="botao">Enviar avaliação</button></form>;
}
