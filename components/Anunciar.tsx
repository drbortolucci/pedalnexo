"use client";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { lerPreco, real } from "@/lib/calculos";
import { C_ANUNCIO, celular, erroDe, ESTADOS, serie, TIPOS_USADA, type Anuncio } from "@/lib/comunidade";
import { CATEGORIAS, EMPRESA, UFS, foto } from "@/lib/config";
import { sb } from "@/lib/supabase";
import { EscolherFotos, subirFotos } from "./Fotos";
import { Portao, useEu } from "./Participar";
const SIT = { pendente: ["Em análise", "perto"], ativo: ["No ar", ""], vendido: ["Vendida", "perto"], recusado: ["Recusado", "vencida"] } as const;
export function Anunciar() {
  const { eu, ver } = useEu(), [meus, setMeus] = useState<Anuncio[] | null>(null), [fotos, setFotos] = useState<Blob[]>([]), [msg, setMsg] = useState<{ t: string; erro?: boolean } | null>(null), [indo, setIndo] = useState(false), uid = eu?.uid;
  const carregar = useCallback(async () => { if (uid) setMeus(((await sb.from("anuncios").select(C_ANUNCIO).eq("empresa_id", EMPRESA).eq("usuario_id", uid).order("criado_em", { ascending: false })).data as unknown as Anuncio[]) ?? []); }, [uid]);
  useEffect(() => { carregar(); }, [carregar]);
  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget, f = new FormData(form), v = (n: string) => String(f.get(n) ?? "").trim(), zap = celular(v("whatsapp")), preco = lerPreco(v("preco")), s = v("serie") ? serie(v("serie")) : null;
    const falta = !fotos.length ? "Coloque pelo menos uma foto da bike." : !zap ? "Confira o WhatsApp: DDD e nove dígitos." : v("serie") && !s ? "Confira o número de série ou deixe em branco." : !(preco >= 50) ? "Confira o preço." : "";
    if (falta) return setMsg({ erro: true, t: falta });
    setIndo(true); setMsg(null);
    try {
      const { data, error } = await sb.from("anuncios").insert({ categoria: v("categoria"), titulo: v("titulo"), preco, marca: v("marca") || null, ano: Number(v("ano")) || null, tamanho: v("tamanho") || null, estado: v("estado"), nota_fiscal: f.get("nota") === "on", descricao: v("descricao"), cidade: v("cidade"), uf: v("uf"), fotos: await subirFotos(uid!, fotos), whatsapp: zap, serie: s, dono: true }).select("status").single();
      if (error) throw new Error(erroDe(error));
      setMsg({ t: data.status === "ativo" ? "Anúncio no ar. Na lista, ele aparece em até um minuto." : "Anúncio recebido. Ele passa por uma conferência antes de aparecer." }); form.reset(); setFotos([]); carregar();
    } catch (x) { setMsg({ erro: true, t: (x as Error).message }); }
    setIndo(false);
  }
  const fazer = async (q: PromiseLike<{ error: { code?: string; message: string } | null }>) => { const { error } = await q; setMsg(error ? { erro: true, t: erroDe(error) } : null); carregar(); };
  const mudar = (a: Anuncio, p_acao: string, p_preco?: number) => fazer(sb.rpc("anuncio_mudar", { p_id: a.id, p_acao, p_preco }));
  return <Portao eu={eu} ver={ver} para="anunciar sua bike"><div className="pilha">
    {!!meus?.length && <section style={{ marginBottom: "2.5rem" }}><h2>Seus anúncios</h2><ul className="linhas">{meus.map((a) => { const velho = a.status === "ativo" && Date.parse(a.expira_em) < Date.now(); return <li key={a.id}><div className="item meu"><img src={foto(a.fotos[0])} alt="" /><div><h3>{a.status === "ativo" && !velho ? <Link href={`/usadas/${a.id}`}>{a.titulo}</Link> : a.titulo}</h3><p>{real(Number(a.preco), 0)} <span className={`sit ${velho ? "perto" : SIT[a.status][1]}`}>{velho ? "Prazo acabou" : SIT[a.status][0]}</span></p>
      <div className="acoes" style={{ marginTop: ".6rem" }}>{a.status === "ativo" && !velho && <button className="botao mini" onClick={() => mudar(a, "vendido")}>Já vendi</button>}{(velho || a.status === "vendido") && <button className="botao mini" onClick={() => mudar(a, "renovar")}>Anunciar de novo</button>}
        {a.status === "ativo" && <details className="discreto"><summary>Mudar preço</summary><form className="acoes" onSubmit={(e) => { e.preventDefault(); const p = lerPreco(String(new FormData(e.currentTarget).get("p"))); if (p >= 50) mudar(a, "preco", p); }}><input name="p" aria-label="Novo preço" inputMode="decimal" defaultValue={Number(a.preco)} style={{ width: 120 }} /><button className="botao mini">Salvar</button></form></details>}
        <details className="discreto"><summary>Apagar</summary><button className="botao mini" onClick={() => fazer(sb.from("anuncios").delete().eq("id", a.id))}>Apagar anúncio e fotos</button></details></div></div></div></li>; })}</ul></section>}
    <h2>Novo anúncio</h2>
    <form onSubmit={enviar} className="pilha"><EscolherFotos fotos={fotos} mudar={setFotos} /><p className="pequeno suave">Até 6 fotos. Mostre a bike inteira pelo lado da corrente, a transmissão e qualquer dano.</p>
      <div className="campos"><label className="campo todo"><span>Título</span><input name="titulo" required minLength={5} maxLength={80} placeholder="Marca, modelo e ano" /></label>
        <label className="campo"><span>Tipo</span><select name="categoria" required defaultValue=""><option value="">Escolha</option>{TIPOS_USADA.map((t) => <option key={t} value={t}>{CATEGORIAS[t]}</option>)}</select></label>
        <label className="campo"><span>Preço (R$)</span><input name="preco" required inputMode="decimal" placeholder="4.500" /></label>
        <label className="campo"><span>Conservação</span><select name="estado" required defaultValue=""><option value="">Escolha</option>{ESTADOS.map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className="campo"><span>Marca (opcional)</span><input name="marca" maxLength={40} /></label>
        <label className="campo"><span>Ano (opcional)</span><input name="ano" type="number" min={1950} max={new Date().getFullYear() + 1} /></label>
        <label className="campo"><span>Tamanho do quadro (opcional)</span><input name="tamanho" maxLength={20} placeholder="M, 17 ou 54" /></label>
        <label className="campo"><span>Número de série (opcional, não aparece)</span><input name="serie" maxLength={40} autoComplete="off" /></label>
        <label className="campo"><span>Cidade</span><input name="cidade" required minLength={2} maxLength={80} defaultValue={eu?.perfil?.cidade} /></label>
        <label className="campo"><span>Estado</span><select name="uf" required defaultValue={eu?.perfil?.uf}>{UFS.map((u) => <option key={u}>{u}</option>)}</select></label>
        <label className="campo"><span>Seu WhatsApp</span><input name="whatsapp" type="tel" required autoComplete="tel-national" placeholder="(11) 91234-5678" /></label>
        <label className="campo todo"><span>Descrição</span><textarea name="descricao" required minLength={20} maxLength={2000} placeholder="Peças, revisões, defeitos e o motivo da venda" /></label></div>
      <label className="aceite"><input type="checkbox" name="nota" /><span>Tenho a nota fiscal.</span></label>
      <label className="aceite"><input type="checkbox" required /><span>A bike é minha e posso vender. O WhatsApp aparece para quem tem conta e pede o contato.</span></label>
      {msg && <p className={`aviso ${msg.erro ? "erro" : "certo"}`} role={msg.erro ? "alert" : "status"}>{msg.t}</p>}
      <button className="botao sinal" disabled={indo}>{indo ? "Enviando" : "Publicar anúncio grátis"}</button></form></div></Portao>;
}
