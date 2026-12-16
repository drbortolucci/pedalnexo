import type { Metadata } from "next";
import { BuscaPublica } from "@/components/BuscaPublica";
import { Cabeca } from "@/components/Cabeca";
import { Perto } from "@/components/Perto";
import { Diretorio } from "@/components/Diretorio";
import { Formulario } from "@/components/Formulario";
import { locais } from "@/lib/dados";
export const revalidate = 300;
export const metadata: Metadata = { title: "Oficinas", description: "Nota calculada só com avaliações de quem tem conta. Ninguém compra posição.", alternates: { canonical: "/oficinas" } };
export default async function Oficinas() {
  const itens = await locais("oficina");
  return <><Cabeca t="Oficinas e bicicletarias">Nota calculada só com avaliações de quem tem conta. Ninguém compra posição.</Cabeca>
    <div className="larg secao"><BuscaPublica tipo="oficina" /></div>
    <div className="larg" style={{ paddingTop: "3rem" }}><h2>Bicicletarias perto de você</h2><div style={{ marginTop: "1rem" }}><Perto busca="bicicletaria" /></div></div>
    <div className="larg secao dois"><div><h2 style={{ marginBottom: "1rem" }}>Oficinas cadastradas</h2><Diretorio tipo="oficina" itens={itens} /></div>
      <div className="pilha"><h2>Tem uma oficina?</h2><p>O cadastro é gratuito.</p><Formulario tipo="oficina" /></div></div></>;
}
