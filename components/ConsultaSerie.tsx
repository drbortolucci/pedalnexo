"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { dataBR } from "@/lib/calculos";
import { erroDe, serie, type Achado } from "@/lib/comunidade";
import { EMPRESA } from "@/lib/config";
import { sb } from "@/lib/supabase";
export function ConsultaSerie() {
  const [r, setR] = useState<Achado[] | null>(null), [erro, setErro] = useState(""), [indo, setIndo] = useState(false);
  async function ver(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const s = serie(String(new FormData(e.currentTarget).get("serie"))); setR(null); setErro("");
    if (!s) return setErro("O número de série tem de 4 a 30 letras e números.");
    setIndo(true); const { data, error } = await sb.rpc("consultar_serie", { p_serie: s, p_empresa: EMPRESA }); setIndo(false);
    if (error) setErro(erroDe(error)); else setR(data as Achado[]);
  }
  return <div className="pilha"><form onSubmit={ver} className="consulta"><label className="campo"><span>Número de série do quadro</span><input name="serie" required maxLength={40} autoComplete="off" autoCapitalize="characters" /></label><button className="botao sinal" disabled={indo}>{indo ? "Consultando" : "Consultar"}</button></form>
    <p className="pequeno suave">Costuma estar gravado embaixo do quadro, perto dos pedais, e também na nota fiscal.</p>
    {erro && <p className="aviso erro" role="alert">{erro}</p>}
    {r && (r.length ? <div className="aviso erro" role="alert"><p><strong>Há registro de furto ou roubo com este número.</strong></p><ul>{r.map((a) => <li key={a.id}><Link href={`/furtos/${a.id}`}>{a.titulo}, {a.cor}</Link>. {a.cidade}, {a.uf}, em {dataBR(a.ocorrido_em)}.</li>)}</ul><p>Não compre e não confronte o vendedor. Avise a polícia.</p></div>
      : <div className="aviso" role="status"><p><strong>Nada no nosso registro.</strong> Isso não garante a origem da bike: muita gente não registra. Peça a nota fiscal e consulte também a base da polícia.</p></div>)}
  </div>;
}
