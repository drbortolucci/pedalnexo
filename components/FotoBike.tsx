"use client";
import { useEffect, useRef, useState } from "react";
import { reduzir } from "@/components/Fotos";
import { sb } from "@/lib/supabase";

/** Nome da versão no armazenamento privado, igual ao do aplicativo (Sync.kt). */
const versao = (em: string) => em.replace(/\D/g, "").slice(0, 20);
/** Foto da bike na conta. A imagem sobe antes de a bike apontar para ela. */
export function FotoBike({ id, nome, fotoEm, mudar }: { id: string; nome: string; fotoEm?: string; mudar: (em: string) => Promise<boolean> }) {
  const [url, setUrl] = useState<string | null>(null), [indo, setIndo] = useState(false), [erro, setErro] = useState(""), campo = useRef<HTMLInputElement>(null);
  useEffect(() => {
    let vivo = true, u = ""; setUrl(null);
    if (fotoEm) sb.auth.getSession().then(async ({ data }) => {
      const { data: b } = data.session ? await sb.storage.from("garagem").download(`${data.session.user.id}/${id}/${versao(fotoEm)}`) : { data: null };
      if (b && vivo) setUrl((u = URL.createObjectURL(b)));
    }).catch(() => {});
    return () => { vivo = false; if (u) URL.revokeObjectURL(u); };
  }, [id, fotoEm]);
  async function trocar(f: File | null) {
    setIndo(true); setErro("");
    try {
      const { data } = await sb.auth.getSession(); if (!data.session) throw new Error();
      const pasta = `${data.session.user.id}/${id}`, em = f ? new Date().toISOString() : "", loja = sb.storage.from("garagem");
      if (f) { const b = await reduzir(f), { error } = await loja.upload(`${pasta}/${versao(em)}`, b, { contentType: b.type, cacheControl: "31536000" }); if (error) throw error; }
      if (!(await mudar(em))) throw new Error();
      const { data: l } = await loja.list(pasta), velhas = (l ?? []).filter((x) => !f || x.name !== versao(em)).map((x) => `${pasta}/${x.name}`);
      if (velhas.length) await loja.remove(velhas);
    } catch { setErro(f ? "A foto não foi guardada. Confira a internet e use JPG ou PNG." : "Não foi possível tirar a foto agora."); }
    setIndo(false); if (campo.current) campo.current.value = "";
  }
  return <div style={{ marginBottom: "1rem" }}>
    {url && <img src={url} alt={`Foto de ${nome}`} style={{ display: "block", width: "100%", maxWidth: 480, aspectRatio: "3 / 2", objectFit: "cover", borderRadius: 10, marginBottom: ".75rem" }} />}
    <input ref={campo} type="file" accept="image/*" className="mel" tabIndex={-1} aria-label={`Escolher foto de ${nome}`} onChange={(e) => e.target.files?.[0] && trocar(e.target.files[0])} />
    <div className="acoes"><button className="botao claro mini" disabled={indo} onClick={() => campo.current?.click()}>{indo ? "Guardando" : fotoEm ? "Trocar foto" : "Adicionar foto"}</button>{fotoEm && <button className="botao claro mini" disabled={indo} onClick={() => trocar(null)}>Tirar foto</button>}</div>
    {erro && <p className="aviso erro" role="alert" style={{ marginTop: ".75rem" }}>{erro}</p>}
  </div>;
}
