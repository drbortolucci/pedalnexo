"use client";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { erroDe } from "@/lib/comunidade";
import { EMPRESA, UFS } from "@/lib/config";
import { sb } from "@/lib/supabase";
export type Eu = { uid: string | null; perfil: { apelido: string; cidade: string; uf: string } | null };
export function useEu() {
  const [eu, setEu] = useState<Eu | null>(null);
  const ver = useCallback(async () => {
    const { data } = await sb.auth.getSession(), uid = data.session?.user.id ?? null;
    const p = uid ? (await sb.from("pessoas").select("apelido,cidade,uf").eq("empresa_id", EMPRESA).eq("usuario_id", uid).maybeSingle()).data : null;
    setEu({ uid, perfil: p as Eu["perfil"] });
  }, []);
  useEffect(() => { ver().catch(() => setEu({ uid: null, perfil: null })); }, [ver]);
  return { eu, ver };
}
/** Mostra o conteúdo só para quem tem conta e perfil. Quem não tem, resolve ali mesmo. */
export function Portao({ eu, ver, para, children }: { eu: Eu | null; ver: () => Promise<void>; para: string; children: ReactNode }) {
  const [erro, setErro] = useState("");
  if (!eu) return <p>Conferindo sua conta</p>;
  if (!eu.uid) return <div className="vazio pilha"><p>Para {para}, entre na sua conta. É grátis.</p><Link className="botao sinal" href={`/entrar?volta=${encodeURIComponent(typeof location === "undefined" ? "/" : location.pathname)}`}>Entrar ou criar conta</Link></div>;
  if (eu.perfil) return <>{children}</>;
  async function criar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget), v = (n: string) => String(f.get(n) ?? "").trim();
    const { error } = await sb.from("pessoas").insert({ apelido: v("apelido"), cidade: v("cidade"), uf: v("uf"), maior: true });
    if (error) return setErro(error.code === "23505" ? "Este apelido já está em uso. Escolha outro." : error.code === "23514" ? "Use de 3 a 30 letras ou números no apelido." : erroDe(error));
    await ver();
  }
  return <form onSubmit={criar} className="vazio pilha"><h3>Seu perfil na comunidade</h3><p>Falta só isto para {para}. O apelido, a cidade e o estado ficam públicos. Seu e-mail, não.</p>
    <div className="campos"><label className="campo"><span>Apelido</span><input name="apelido" required minLength={3} maxLength={30} autoComplete="nickname" /></label><label className="campo"><span>Cidade</span><input name="cidade" required minLength={2} maxLength={80} /></label>
      <label className="campo"><span>Estado</span><select name="uf" required defaultValue=""><option value="">Escolha</option>{UFS.map((u) => <option key={u}>{u}</option>)}</select></label></div>
    <label className="aceite"><input type="checkbox" required /><span>Tenho 18 anos ou mais e aceito as <Link href="/termos">regras da comunidade</Link>.</span></label>
    {erro && <p className="aviso erro" role="alert">{erro}</p>}<button className="botao sinal">Criar perfil</button></form>;
}
