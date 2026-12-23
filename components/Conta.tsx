"use client";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { sb } from "@/lib/supabase";
const MSG: Record<string, string> = { invalid_credentials: "E-mail ou senha não conferem.", email_not_confirmed: "Confirme seu e-mail pelo link que enviamos antes de entrar.", weak_password: "Escolha uma senha mais forte, com pelo menos 8 caracteres.", over_email_send_rate_limit: "Muitos e-mails enviados há pouco. Tente de novo em uma hora.", email_address_not_authorized: "O cadastro por e-mail ainda está sendo liberado. Sua garagem funciona sem conta neste aparelho.", user_already_exists: "Se necessário, entre ou solicite a recuperação de senha." };
export function Conta() {
  const [modo, setModo] = useState<"entrar" | "criar" | "esqueci" | "nova">("entrar"), [email, setEmail] = useState<string | null>(null), [admin, setAdmin] = useState(false), [msg, setMsg] = useState<{ t: string; erro?: boolean } | null>(null), [indo, setIndo] = useState(false), [volta, setVolta] = useState("");
  useEffect(() => {
    const v = new URLSearchParams(location.search).get("volta"); if (v && /^\/[a-z]/.test(v) && !/[\\\\\u0000-\u001f]/.test(v) && new URL(v, location.origin).origin === location.origin) setVolta(v);
    const ver = async () => { const { data } = await sb.auth.getUser(); setEmail(data.user?.email ?? null); setAdmin(data.user ? !!(await sb.rpc("sou_admin")).data : false); };
    ver();
    const { data } = sb.auth.onAuthStateChange((ev) => { if (ev === "PASSWORD_RECOVERY") setModo("nova"); setTimeout(ver, 0); });
    return () => data.subscription.unsubscribe();
  }, []);
  async function agir(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget), em = String(f.get("email") ?? "").trim(), senha = String(f.get("senha") ?? ""); if (indo) return; setIndo(true); setMsg(null);
    try {
    const destino = `${location.origin}/entrar${volta && `?volta=${encodeURIComponent(volta)}`}`;
    const { error } = modo === "entrar" ? await sb.auth.signInWithPassword({ email: em, password: senha }) : modo === "criar" ? await sb.auth.signUp({ email: em, password: senha, options: { emailRedirectTo: destino } }) : modo === "esqueci" ? await sb.auth.resetPasswordForEmail(em, { redirectTo: destino }) : await sb.auth.updateUser({ password: senha });
    if (error && modo === "esqueci") return setMsg({ t: "Se houver uma conta com este e-mail, o link para trocar a senha está a caminho." });
    if (error) return setMsg({ erro: true, t: MSG[error.code ?? ""] ?? "Não deu certo agora. Confira os dados e tente de novo." });
    if (modo === "criar") setMsg({ t: "Enviamos um link de confirmação ao seu e-mail. Abra o link e depois entre aqui." });
    if (modo === "esqueci") setMsg({ t: "Se houver uma conta com este e-mail, o link para trocar a senha está a caminho." });
    if (modo === "nova") { setModo("entrar"); setMsg({ t: "Senha trocada." }); }
    } catch { setMsg({ erro: true, t: "Não foi possível concluir. Tente novamente." }); } finally { setIndo(false); }
  }
  const aviso = msg && <p className={`aviso ${msg.erro ? "erro" : "certo"}`} role={msg.erro ? "alert" : "status"}>{msg.t}</p>;
  if (email && modo !== "nova") return <div className="pilha"><p>Você entrou como <strong>{email}</strong>.</p>{aviso}<div className="acoes">{volta && <Link className="botao sinal" href={volta}>Continuar</Link>}<Link className={`botao ${volta ? "claro" : "sinal"}`} href="/garagem">Abrir minha garagem</Link>{admin && <><Link className="botao" href="/controle">Abrir o controle</Link><Link className="botao claro" href="/ai4nexo">Grupo</Link></>}<Link className="botao claro" href="/oficinas">Encontrar oficinas</Link><button className="botao claro" onClick={() => sb.auth.signOut()}>Sair</button></div></div>;
  const rot = { entrar: "Entrar", criar: "Criar conta", esqueci: "Enviar link", nova: "Salvar senha" }[modo];
  return (
    <form onSubmit={agir} className="pilha" style={{ maxWidth: 420 }}>
      {modo !== "nova" && <label className="campo"><span>E-mail</span><input name="email" type="email" autoComplete="email" required /></label>}
      {modo !== "esqueci" && <label className="campo"><span>{modo === "nova" ? "Nova senha" : "Senha"}{modo !== "entrar" && " (mínimo de 8 caracteres)"}</span><input name="senha" type="password" minLength={modo === "entrar" ? 1 : 8} autoComplete={modo === "entrar" ? "current-password" : "new-password"} required /></label>}
      {modo === "criar" && <label className="aceite"><input type="checkbox" required /><span>Li os <Link href="/termos">termos de uso</Link> e a <Link href="/privacidade">política de privacidade</Link>.</span></label>}
      {aviso}<button className="botao sinal" disabled={indo}>{rot}</button>
      {modo !== "nova" && <div className="acoes">{(["entrar", "criar", "esqueci"] as const).filter((x) => x !== modo).map((x) => <button key={x} type="button" className="botao claro mini" onClick={() => { setModo(x); setMsg(null); }}>{{ entrar: "Já tenho conta", criar: "Criar uma conta", esqueci: "Esqueci a senha" }[x]}</button>)}</div>}
    </form>
  );
}
