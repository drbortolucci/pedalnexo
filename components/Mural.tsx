"use client";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ASSUNTOS, C_COMENTARIO, C_POST, erroDe, haQuanto, type Assunto, type Comentario, type Post } from "@/lib/comunidade";
import { EMPRESA } from "@/lib/config";
import { sb } from "@/lib/supabase";
import { Compartilhar, Denunciar } from "./Denunciar";
import { EscolherFotos, Galeria, subirFotos } from "./Fotos";
import { Portao, useEu, type Eu } from "./Participar";
const PAG = 20, nome = (x: { pessoas: { apelido: string } | null }) => x.pessoas?.apelido ?? "Ciclista";
function Conversa({ post, eu, ver, contar }: { post: Post; eu: Eu | null; ver: () => Promise<void>; contar: (n: number) => void }) {
  const [l, setL] = useState<Comentario[] | null>(null), [erro, setErro] = useState("");
  const carregar = useCallback(async () => { const { data, error } = await sb.from("comentarios").select(C_COMENTARIO).eq("empresa_id", EMPRESA).eq("post_id", post.id).order("criado_em").limit(300); if (error) setErro(erroDe(error)); else { const v = data as unknown as Comentario[]; setL(v); contar(v.filter((c) => c.status === "ativo").length); } /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [post.id]);
  useEffect(() => { carregar(); }, [carregar]);
  async function enviar(e: FormEvent<HTMLFormElement>) { e.preventDefault(); const form = e.currentTarget, texto = String(new FormData(form).get("texto")).trim(); if (!texto) return; const { error } = await sb.from("comentarios").insert({ post_id: post.id, texto }); setErro(error ? erroDe(error) : ""); if (!error) { form.reset(); carregar(); } }
  return <div className="conversa pilha">{!l ? !erro && <p>Carregando</p> : !l.length ? <p className="suave">Ninguém comentou ainda.</p> : <ul>{l.map((c) => <li key={c.id}><p><strong>{nome(c)}</strong> <span className="pequeno suave">{haQuanto(c.criado_em)}{c.status !== "ativo" && ", em análise"}</span></p><p className="texto">{c.texto}</p>{eu?.uid === c.usuario_id ? <button className="ligacao pequeno" onClick={async () => { await sb.from("comentarios").delete().eq("id", c.id); carregar(); }}>Apagar</button> : <Denunciar alvo="comentarios" id={c.id} logado={!!eu?.uid} />}</li>)}</ul>}
    {erro && <p className="aviso erro" role="alert">{erro}</p>}
    {post.status === "ativo" && <Portao eu={eu} ver={ver} para="comentar"><form onSubmit={enviar} className="pilha"><label className="campo"><span>Seu comentário</span><textarea name="texto" required maxLength={1000} style={{ minHeight: 70 }} /></label><button className="botao mini">Comentar</button></form></Portao>}</div>;
}
export function Publicacao({ p, eu, ver, curti, aberto = false, apagou }: { p: Post; eu: Eu | null; ver: () => Promise<void>; curti: boolean; aberto?: boolean; apagou: () => void }) {
  const [abre, setAbre] = useState(aberto), [meu, setMeu] = useState(curti), [n, setN] = useState(p.curtidas), [qc, setQc] = useState(p.comentarios), [erro, setErro] = useState("");
  useEffect(() => setMeu(curti), [curti]);
  async function curtir() {
    if (!eu?.perfil) { setAbre(true); return setErro("Entre e crie seu perfil para curtir."); }
    const vai = !meu; setMeu(vai); setN(n + (vai ? 1 : -1));
    const { error } = vai ? await sb.from("curtidas").insert({ post_id: p.id }) : await sb.from("curtidas").delete().eq("post_id", p.id).eq("usuario_id", eu.uid!);
    if (error && error.code !== "23505") { setMeu(!vai); setN(n); setErro(erroDe(error)); }
  }
  return <article className="publicacao"><header><p><strong>{nome(p)}</strong> <span className="suave">em {ASSUNTOS[p.assunto]}, {aberto ? haQuanto(p.criado_em) : <Link href={`/comunidade/${p.id}`}>{haQuanto(p.criado_em)}</Link>}</span></p>{p.status !== "ativo" && <span className="sit perto">{p.status === "pendente" ? "Em análise, só você vê" : "Recusada"}</span>}</header>
    <p className="texto">{p.texto}</p><Galeria fotos={p.fotos} alt={`Foto de ${nome(p)}`} />
    {p.status === "ativo" && <div className="acoes"><button className={`botao mini${meu ? "" : " claro"}`} aria-pressed={meu} onClick={curtir}>{meu ? "Curtiu" : "Curtir"}{n > 0 && ` (${n})`}</button><button className="botao claro mini" aria-expanded={abre} onClick={() => setAbre(!abre)}>Comentários{qc > 0 && ` (${qc})`}</button><Compartilhar caminho={`/comunidade/${p.id}`} titulo={p.texto.slice(0, 60)} /></div>}
    {erro && <p className="aviso" role="alert">{erro}</p>}
    {abre && p.status === "ativo" && <Conversa post={p} eu={eu} ver={ver} contar={setQc} />}
    {eu?.uid === p.usuario_id ? <details className="pequeno discreto"><summary>Apagar</summary><button className="botao mini" onClick={async () => { const { error } = await sb.from("posts").delete().eq("id", p.id); if (error) setErro(erroDe(error)); else apagou(); }}>Apagar publicação e fotos</button></details> : <Denunciar alvo="posts" id={p.id} logado={!!eu?.uid} />}</article>;
}
export function Mural({ inicial }: { inicial: Post[] }) {
  const { eu, ver } = useEu(), [l, setL] = useState(inicial), [as, setAs] = useState<Assunto | "">(""), [curtidos, setCurtidos] = useState<Set<number>>(new Set()), [mais, setMais] = useState(inicial.length === PAG), [erro, setErro] = useState(""), [fotos, setFotos] = useState<Blob[]>([]), [msg, setMsg] = useState<{ t: string; erro?: boolean } | null>(null), [indo, setIndo] = useState(false), [escreve, setEscreve] = useState(false), uid = eu?.uid;
  const buscar = useCallback(async (a: Assunto | "", antes?: string) => {
    let q = sb.from("posts").select(C_POST).eq("empresa_id", EMPRESA).neq("status", "recusado").order("criado_em", { ascending: false }).limit(PAG);
    if (a) q = q.eq("assunto", a); if (antes) q = q.lt("criado_em", antes);
    const { data, error } = await q; if (error) return setErro("O mural não carregou. Atualize a página em alguns minutos.");
    const v = data as unknown as Post[]; setErro(""); setMais(v.length === PAG); setL((x) => (antes ? [...x, ...v] : v));
  }, []);
  useEffect(() => { if (eu) buscar(as); }, [eu, as, buscar]);
  useEffect(() => { if (uid) sb.from("curtidas").select("post_id").eq("usuario_id", uid).order("post_id", { ascending: false }).limit(1000).then(({ data }) => setCurtidos(new Set((data ?? []).map((c) => c.post_id as number)))); }, [uid]);
  async function publicar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget, f = new FormData(form); setIndo(true); setMsg(null);
    try {
      const { data, error } = await sb.from("posts").insert({ assunto: f.get("assunto"), texto: String(f.get("texto")).trim(), fotos: await subirFotos(uid!, fotos) }).select("status").single();
      if (error) throw new Error(erroDe(error));
      setMsg({ t: data.status === "ativo" ? "Publicado." : "Recebido. A primeira publicação de cada pessoa passa por uma conferência; as próximas saem na hora." }); form.reset(); setFotos([]); setAs(""); buscar("");
    } catch (x) { setMsg({ erro: true, t: (x as Error).message }); }
    setIndo(false);
  }
  return <div className="dois"><div><div className="abas" role="group" aria-label="Assunto">{(["", ...Object.keys(ASSUNTOS)] as (Assunto | "")[]).map((k) => <button key={k} aria-pressed={as === k} onClick={() => setAs(k)}>{k ? ASSUNTOS[k] : "Tudo"}</button>)}</div>
    {erro ? <p className="aviso erro" role="alert">{erro}</p> : l.length ? l.map((p) => <Publicacao key={p.id} p={p} eu={eu} ver={ver} curti={curtidos.has(p.id)} apagou={() => buscar(as)} />) : <div className="vazio"><h3>{as ? `Nada em ${ASSUNTOS[as]} ainda` : "O mural está começando"}</h3><p>Conte como foi o último pedal ou pergunte algo. A primeira publicação pode ser a sua.</p></div>}
    {mais && l.length > 0 && <button className="botao claro" style={{ marginTop: "1.5rem" }} onClick={() => buscar(as, l[l.length - 1].criado_em)}>Ver mais antigas</button>}</div>
    <div className={`pilha escrever${escreve ? " aberta" : ""}`}><button className="botao sinal so-celular" aria-expanded={escreve} onClick={() => setEscreve(!escreve)}>{escreve ? "Fechar" : "Publicar no mural"}</button><h2>Publicar</h2><Portao eu={eu} ver={ver} para="publicar no mural"><form onSubmit={publicar} className="pilha"><label className="campo"><span>Assunto</span><select name="assunto">{Object.entries(ASSUNTOS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
      <label className="campo"><span>O que você quer contar</span><textarea name="texto" required minLength={3} maxLength={3000} placeholder="Por onde foi, quantos km, como estava o caminho" /></label><EscolherFotos fotos={fotos} mudar={setFotos} /><p className="pequeno suave">Tiramos da foto a localização gravada pela câmera. Só publique fotos de outras pessoas com a permissão delas.</p>
      {msg && <p className={`aviso ${msg.erro ? "erro" : "certo"}`} role={msg.erro ? "alert" : "status"}>{msg.t}</p>}<button className="botao sinal" disabled={indo}>{indo ? "Publicando" : "Publicar"}</button></form><SairDaComunidade uid={uid!} /></Portao></div></div>;
}
function SairDaComunidade({ uid }: { uid: string }) {
  const [erro, setErro] = useState("");
  return <details className="pequeno discreto" style={{ marginTop: "1.5rem" }}><summary>Apagar meu perfil</summary><p style={{ margin: ".5rem 0" }}>Some tudo o que você publicou: anúncios, fotos, textos e comentários. Não dá para desfazer.</p><button className="botao mini" onClick={async () => { const { error } = await sb.from("pessoas").delete().eq("empresa_id", EMPRESA).eq("usuario_id", uid); if (error) setErro(erroDe(error)); else location.reload(); }}>Apagar perfil e publicações</button>{erro && <p role="alert">{erro}</p>}</details>;
}
/** Uma publicação sozinha, com a conversa aberta. É o endereço que as pessoas compartilham. */
export function Unica({ p }: { p: Post }) {
  const { eu, ver } = useEu(), [curti, setCurti] = useState(false), [foi, setFoi] = useState(false), uid = eu?.uid;
  useEffect(() => { if (uid) sb.from("curtidas").select("post_id").eq("usuario_id", uid).eq("post_id", p.id).then(({ data }) => setCurti(!!data?.length)); }, [uid, p.id]);
  return foi ? <p role="status">Publicação apagada. <Link href="/comunidade">Voltar ao mural</Link></p> : <Publicacao p={p} eu={eu} ver={ver} curti={curti} aberto apagou={() => setFoi(true)} />;
}
