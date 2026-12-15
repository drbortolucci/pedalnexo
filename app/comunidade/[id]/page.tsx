import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Unica } from "@/components/Mural";
import { foto } from "@/lib/config";
import { publicacao } from "@/lib/dados";
export const revalidate = 60;
type P = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const p = await publicacao((await params).id); return p ? { title: p.texto.slice(0, 60), description: p.texto.slice(0, 155), alternates: { canonical: `/comunidade/${p.id}` }, openGraph: p.fotos[0] ? { images: [foto(p.fotos[0])] } : undefined } : {}; }
export default async function PaginaPublicacao({ params }: P) { const p = await publicacao((await params).id); if (!p) notFound(); return <div className="larg secao"><div style={{ maxWidth: 760 }}><h1 style={{ fontSize: "1.6rem", marginBottom: "1.5rem" }}><Link href="/comunidade">Comunidade</Link></h1><Unica p={p} /></div></div>; }
