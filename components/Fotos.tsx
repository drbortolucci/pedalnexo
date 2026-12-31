"use client";
import { useEffect, useRef, useState } from "react";
import { foto } from "@/lib/config";
import { sb } from "@/lib/supabase";
const MAX = 6;
/** Redesenha a foto menor. O arquivo novo não leva os dados da câmera, então o local onde foi tirada não vai junto. */
export async function reduzir(f: File): Promise<Blob> {
  const b = await createImageBitmap(f), e = Math.min(1, 1600 / Math.max(b.width, b.height)), c = document.createElement("canvas");
  c.width = Math.round(b.width * e); c.height = Math.round(b.height * e); c.getContext("2d")!.drawImage(b, 0, 0, c.width, c.height); b.close();
  const gerar = (t: string, q: number) => new Promise<Blob | null>((r) => c.toBlob(r, t, q));
  for (const q of [0.82, 0.65, 0.45]) { let r = await gerar("image/webp", q); if (r?.type !== "image/webp") r = await gerar("image/jpeg", q); if (r && r.size <= 1048576) return r; }
  throw new Error();
}
export async function subirFotos(uid: string, l: Blob[]) {
  return Promise.all(l.map(async (b) => {
    const nome = `${uid}/${crypto.randomUUID()}.${b.type === "image/webp" ? "webp" : "jpg"}`, { error } = await sb.storage.from("pedalnexo").upload(nome, b, { contentType: b.type, cacheControl: "31536000" });
    if (error) throw new Error("As fotos não subiram. Confira a internet e tente de novo."); return nome;
  }));
}
export function EscolherFotos({ fotos, mudar }: { fotos: Blob[]; mudar: (l: Blob[]) => void }) {
  const [erro, setErro] = useState(""), [lendo, setLendo] = useState(false), [urls, setUrls] = useState<string[]>([]), campo = useRef<HTMLInputElement>(null);
  useEffect(() => { const u = fotos.map((b) => URL.createObjectURL(b)); setUrls(u); return () => u.forEach(URL.revokeObjectURL); }, [fotos]);
  async function ler(l: FileList | null) {
    if (!l?.length) return; setLendo(true); setErro(""); const nova = [...fotos]; let ruim = 0;
    for (const f of [...l].slice(0, MAX - fotos.length)) try { nova.push(await reduzir(f)); } catch { ruim++; }
    if (ruim) setErro("Uma das fotos não abriu. Use JPG ou PNG."); else if (l.length > MAX - fotos.length) setErro(`São no máximo ${MAX} fotos.`);
    mudar(nova); setLendo(false); if (campo.current) campo.current.value = "";
  }
  return <div>
    <input ref={campo} id="fotos" type="file" accept="image/*" multiple className="mel" onChange={(e) => ler(e.target.files)} tabIndex={-1} aria-label="Escolher fotos" />
    <button type="button" className="botao claro" disabled={lendo || fotos.length >= MAX} onClick={() => campo.current?.click()}>{lendo ? "Preparando as fotos" : fotos.length ? "Adicionar mais fotos" : "Adicionar fotos"}</button>
    {erro && <p className="aviso erro" role="alert" style={{ marginTop: ".75rem" }}>{erro}</p>}
    {!!urls.length && <ul className="previas">{urls.map((u, i) => <li key={u}><img src={u} alt={`Foto ${i + 1}`} /><button type="button" className="botao claro mini" onClick={() => mudar(fotos.filter((_, j) => j !== i))} aria-label={`Tirar foto ${i + 1}`}>Tirar</button></li>)}</ul>}
  </div>;
}
export const Galeria = ({ fotos, alt }: { fotos: string[]; alt: string }) => !fotos.length ? null : <div className={`galeria${fotos.length > 1 ? " varias" : ""}`}>{fotos.map((f, i) => <a key={f} href={foto(f)} target="_blank" rel="noopener"><img src={foto(f)} alt={fotos.length > 1 ? `${alt}, foto ${i + 1}` : alt} loading={i ? "lazy" : undefined} /></a>)}</div>;
