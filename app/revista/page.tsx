import type { Metadata } from "next";
import { Cabeca } from "@/components/Cabeca";
import { ARTIGOS } from "@/content/artigos";
import { BuscaRevista } from "./BuscaRevista";

const description = "Guias práticos de compra, manutenção, tecnologia e planejamento para quem pedala na cidade, na estrada e em trilhas.";
export const metadata: Metadata = {
  title: "Revista de ciclismo", description, alternates: { canonical: "/revista" },
  openGraph: { type: "website", siteName: "PedalNexo", locale: "pt_BR", title: "Revista de ciclismo", description, url: "/revista" },
};

export default function Revista() {
  const guias = ARTIGOS.map(({ slug, titulo, resumo, tema, data, tags }) => ({ slug, titulo, resumo, tema, data, tags }))
    .sort((a, b) => b.data.localeCompare(a.data));
  return <>
    <Cabeca t="Revista">Guias curtos para resolver uma dúvida de cada vez.</Cabeca>
    <div className="larg secao"><BuscaRevista guias={guias} /></div>
  </>;
}
