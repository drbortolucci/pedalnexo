import type { Metadata } from "next";
import { BuscaPublica } from "@/components/BuscaPublica";
import { Cabeca } from "@/components/Cabeca";
import { Formulario } from "@/components/Formulario";
import { locais } from "@/lib/dados";
export const revalidate = 300;
export const metadata: Metadata = { title: "Oficinas", description: "Nota calculada só com avaliações de quem tem conta. Ninguém compra posição.", alternates: { canonical: "/oficinas" } };
export default async function Oficinas() {
  const itens = await locais("oficina");
  return <><Cabeca t="Oficinas e bicicletarias">Nota calculada só com avaliações de quem tem conta. Ninguém compra posição.</Cabeca>
    <div className="larg secao dois"><div><BuscaPublica tipo="oficina" itens={itens} /></div>
      <div className="pilha"><h2>Tem uma oficina?</h2><p>O cadastro é gratuito.</p><Formulario tipo="oficina" /></div></div></>;
}
