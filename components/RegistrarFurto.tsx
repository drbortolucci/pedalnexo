"use client";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { C_FURTO, CHAVE_FURTO, erroDe, haQuanto, serie, TIPOS_USADA, type Furto } from "@/lib/comunidade";
import { CATEGORIAS, EMPRESA, UFS } from "@/lib/config";
import { sb } from "@/lib/supabase";
import { EscolherFotos, subirFotos } from "./Fotos";
import { Portao, useEu } from "./Participar";
type Aviso = { id: number; furto_id: number; texto: string; contato: string | null; criado_em: string };
const SIT = { pendente: ["Em análise", "perto"], ativo: ["Publicado", "vencida"], recuperada: ["Recuperada", ""], recusado: ["Recusado", "perto"] } as const;
const TIPO: Record<string, string> = { MTB: "mtb", Speed: "speed", Gravel: "gravel", Urbana: "urbanas", "Elétrica": "eletricas", Infantil: "infantis" };
export function RegistrarFurto() {
  const { eu, ver } = useEu(), [meus, setMeus] = useState<Furto[]>([]), [avisos, setAvisos] = useState<Aviso[]>([]), [fotos, setFotos] = useState<Blob[]>([]), [msg, setMsg] = useState<{ t: string; erro?: boolean } | null>(null), [indo, setIndo] = useState(false), [ini, setIni] = useState<{ nome?: string; tipo?: string; serie?: string } | null>(null), uid = eu?.uid;
  // A garagem deixa os dados da bike aqui, para a pessoa não digitar de novo.
  useEffect(() => { let v = {}; try { v = JSON.parse(sessionStorage.getItem(CHAVE_FURTO) ?? "{}"); } catch { /* segue em branco */ } setIni(v); }, []);
  const carregar = useCallback(async () => { if (!uid) return; const [a, b] = await Promise.all([sb.from("furtos").select(C_FURTO).eq("empresa_id", EMPRESA).eq("usuario_id", uid).order("criado_em", { ascending: false }), sb.from("avistamentos").select("id,furto_id,texto,contato,criado_em").eq("empresa_id", EMPRESA).order("criado_em", { ascending: false })]); setMeus((a.data as Furto[]) ?? []); setAvisos((b.data as Aviso[]) ?? []); }, [uid]);
  useEffect(() => { carregar(); }, [carregar]);
  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget, f = new FormData(form), v = (n: string) => String(f.get(n) ?? "").trim(), s = v("serie") ? serie(v("serie")) : null;
    if (v("serie") && !s) return setMsg({ erro: true, t: "Confira o número de série: de 4 a 30 letras e números. Se não souber, deixe em branco." });
    setIndo(true); setMsg(null);
    try {
      const { error } = await sb.from("furtos").insert({ ocorrencia: v("ocorrencia"), categoria: v("categoria"), titulo: v("titulo"), cor: v("cor"), serie: s, boletim: v("boletim"), ocorrido_em: v("data"), bairro: v("bairro") || null, cidade: v("cidade"), uf: v("uf"), descricao: v("descricao"), fotos: fotos.length ? await subirFotos(uid!, fotos) : [], dono: true });
      if (error) throw new Error(erroDe(error));
      setMsg({ t: "Registro recebido. Conferimos o boletim antes de publicar." }); form.reset(); setFotos([]); setIni({}); try { sessionStorage.removeItem(CHAVE_FURTO); } catch { /* nada a limpar */ } carregar();
    } catch (x) { setMsg({ erro: true, t: (x as Error).message }); }
    setIndo(false);
  }
  const fazer = async (q: PromiseLike<{ error: { code?: string; message: string } | null }>) => { const { error } = await q; setMsg(error ? { erro: true, t: erroDe(error) } : null); carregar(); };
  return <Portao eu={eu} ver={ver} para="registrar o furto"><div className="pilha">
    {!!meus.length && <section style={{ marginBottom: "2.5rem" }}><h2>Seus registros</h2><ul className="linhas">{meus.map((f) => { const av = avisos.filter((a) => a.furto_id === f.id); return <li key={f.id}><div className="item" style={{ display: "block" }}><h3>{f.status === "ativo" || f.status === "recuperada" ? <Link href={`/furtos/${f.id}`}>{f.titulo}</Link> : f.titulo} <span className={`sit ${SIT[f.status][1]}`}>{SIT[f.status][0]}</span></h3>
      {!!av.length && <div className="conversa" style={{ margin: "1rem 0" }}><p><strong>{av.length === 1 ? "1 aviso de quem viu" : `${av.length} avisos de quem viu`}</strong></p><ul style={{ marginTop: ".6rem" }}>{av.map((a) => <li key={a.id}><p className="texto">{a.texto}</p><p className="pequeno suave">{a.contato && `Contato: ${a.contato}. `}{haQuanto(a.criado_em)}</p><button className="ligacao pequeno" onClick={() => fazer(sb.from("avistamentos").delete().eq("id", a.id))}>Apagar aviso</button></li>)}</ul><p className="pequeno" style={{ marginTop: ".75rem" }}>Leve a informação à polícia. Não vá buscar a bike sozinho e não pague para tê-la de volta.</p></div>}
      <div className="acoes" style={{ marginTop: ".6rem" }}>{f.status === "ativo" && <button className="botao mini" onClick={() => fazer(sb.rpc("furto_recuperada", { p_id: f.id }))}>Recuperei a bike</button>}<details className="discreto"><summary>Apagar</summary><button className="botao mini" onClick={() => fazer(sb.from("furtos").delete().eq("id", f.id))}>Apagar registro e fotos</button></details></div></div></li>; })}</ul></section>}
    <h2>Novo registro</h2>
    {ini && <form key={ini.nome ?? ""} onSubmit={enviar} className="pilha"><div className="campos">
      <label className="campo"><span>O que aconteceu</span><select name="ocorrencia" required defaultValue=""><option value="">Escolha</option><option value="furto">Furto, sem ameaça</option><option value="roubo">Roubo, com ameaça ou violência</option></select></label>
      <label className="campo"><span>Data</span><input name="data" type="date" required max={new Date().toLocaleDateString("sv-SE")} /></label>
      <label className="campo"><span>Número do boletim de ocorrência</span><input name="boletim" required minLength={4} maxLength={40} /></label>
      <label className="campo"><span>Marca e modelo</span><input name="titulo" required minLength={3} maxLength={80} defaultValue={ini.nome} /></label>
      <label className="campo"><span>Cor</span><input name="cor" required minLength={2} maxLength={60} /></label>
      <label className="campo"><span>Tipo</span><select name="categoria" required defaultValue={TIPO[ini.tipo ?? ""] ?? ""}><option value="">Escolha</option>{TIPOS_USADA.map((t) => <option key={t} value={t}>{CATEGORIAS[t]}</option>)}</select></label>
      <label className="campo"><span>Número de série (se souber)</span><input name="serie" maxLength={40} autoComplete="off" defaultValue={ini.serie} /></label>
      <label className="campo"><span>Cidade</span><input name="cidade" required minLength={2} maxLength={80} defaultValue={eu?.perfil?.cidade} /></label>
      <label className="campo"><span>UF</span><select name="uf" required defaultValue={eu?.perfil?.uf}>{UFS.map((u) => <option key={u}>{u}</option>)}</select></label>
      <label className="campo"><span>Bairro (opcional)</span><input name="bairro" maxLength={80} /></label>
      <label className="campo todo"><span>Como reconhecer a bike</span><textarea name="descricao" required minLength={10} maxLength={2000} placeholder="Adesivos, riscos, peças trocadas, acessórios" /></label></div>
      <EscolherFotos fotos={fotos} mudar={setFotos} />
      <p className="pequeno suave">O boletim fica só com a gente. Do número de série, mostramos apenas os três últimos caracteres. Não escreva nome nem publique foto de suspeito: isso vai para a polícia.</p>
      <label className="aceite"><input type="checkbox" required /><span>A bike é minha, o boletim foi registrado e as informações são verdadeiras.</span></label>
      {msg && <p className={`aviso ${msg.erro ? "erro" : "certo"}`} role={msg.erro ? "alert" : "status"}>{msg.t}</p>}
      <button className="botao sinal" disabled={indo}>{indo ? "Enviando" : "Registrar"}</button></form>}</div></Portao>;
}
