import type { Metadata } from "next";
import { BuscaPublica } from "@/components/BuscaPublica";
import { Cabeca } from "@/components/Cabeca";
import { Diretorio } from "@/components/Diretorio";
import { Formulario } from "@/components/Formulario";
import { locais } from "@/lib/dados";
export const revalidate = 300;
export const metadata: Metadata = { title: "Eventos de ciclismo", description: "Provas, passeios e cicloturismo. A inscrição é feita na página do organizador.", alternates: { canonical: "/eventos" } };
export default async function Eventos() {
  const itens = await locais("evento");
  return <><Cabeca t="Eventos">Provas, passeios e cicloturismo. A inscrição é feita na página do organizador.</Cabeca>
    <div className="larg secao"><BuscaPublica tipo="evento" /></div>
    <div className="larg secao dois"><div><Diretorio tipo="evento" itens={itens} /></div>
      <div className="pilha"><h2>Organiza um evento?</h2><p>Depois da data, ele sai do ar sozinho.</p><Formulario tipo="evento" /></div></div></>;
}
