import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Galeria } from "@/components/Fotos";
import { ViEstaBike } from "@/components/ViEstaBike";
import { dataBR } from "@/lib/calculos";
import { CATEGORIAS, foto } from "@/lib/config";
import { furto } from "@/lib/dados";
export const revalidate = 60;
type P = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const f = await furto((await params).id); return f ? { title: `${f.status === "recuperada" ? "Recuperada" : f.ocorrencia === "furto" ? "Furtada" : "Roubada"}: ${f.titulo}, ${f.cidade}`, description: `${f.titulo}, ${f.cor}. ${f.descricao.slice(0, 120)}`, alternates: { canonical: `/furtos/${f.id}` }, openGraph: f.fotos[0] ? { images: [foto(f.fotos[0])] } : undefined } : {}; }
export default async function PaginaFurto({ params }: P) {
  const f = await furto((await params).id);
  if (!f) notFound();
  const d: [string, string | null][] = [["Cor", f.cor], ["Tipo", CATEGORIAS[f.categoria]], ["Quando", dataBR(f.ocorrido_em)], ["Onde", [f.bairro, f.cidade, f.uf].filter(Boolean).join(", ")], ["Número de série", f.serie_fim ? `Termina em ${f.serie_fim}` : "Não informado"]], rec = f.status === "recuperada";
  return <div className="larg secao dois"><div className="pilha"><p><Link href="/furtos">Bikes furtadas</Link></p><h1 style={{ fontSize: "2.1rem" }}>{f.titulo}</h1><p><span className={`sit ${rec ? "" : "vencida"}`}>{rec ? "Recuperada" : f.ocorrencia === "furto" ? "Furtada" : "Roubada"}</span></p><Galeria fotos={f.fotos} alt={f.titulo} /><dl className="ficha">{d.map(([k, v]) => <div key={k} style={{ display: "contents" }}><dt>{k}</dt><dd>{v}</dd></div>)}</dl><h2>Como reconhecer</h2><p className="texto">{f.descricao}</p></div><ViEstaBike id={f.id} titulo={`Bike ${f.ocorrencia === "furto" ? "furtada" : "roubada"}: ${f.titulo}`} aberto={!rec} /></div>;
}
