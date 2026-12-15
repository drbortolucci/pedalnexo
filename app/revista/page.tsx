import type { Metadata } from "next";
import Link from "next/link";
import { Cabeca } from "@/components/Cabeca";
import { ARTIGOS } from "@/content/artigos";
export const metadata: Metadata = { title: "Revista", description: "Guias práticos de manutenção, compra e preparação para ciclistas.", alternates: { canonical: "/revista" } };
export default function Revista() {
  return <><Cabeca t="Revista">Guias curtos para resolver uma dúvida de cada vez.</Cabeca>
    <div className="larg secao"><ul className="linhas" style={{ marginTop: 0 }}>{ARTIGOS.map((a) => <li key={a.slug}><Link href={`/revista/${a.slug}`}><div><h3>{a.titulo}</h3><p className="suave">{a.resumo}</p></div><span className="suave">{a.tema}</span></Link></li>)}</ul></div></>;
}
