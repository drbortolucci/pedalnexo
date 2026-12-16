import type { Metadata } from "next";
import { BuscaPublica } from "@/components/BuscaPublica";
import { Cabeca } from "@/components/Cabeca";
import { Gpx } from "@/components/Gpx";
import { locais } from "@/lib/dados";
export const revalidate = 300;
export const metadata: Metadata = { title: "Trilhas e leitor de GPX", description: "Abra um arquivo GPX, veja distância e altimetria e encontre trilhas com acesso permitido.", alternates: { canonical: "/trilhas" } };
export default async function Trilhas() {
  const itens = await locais("trilha");
  return <><Cabeca t="Trilhas">Abra um GPX para ver distância, subida e perfil. Se a rota pode ser pública, envie para a comunidade.</Cabeca>
    <div className="larg secao"><BuscaPublica tipo="trilha" itens={itens} /></div>
    <div className="larg secao pilha"><Gpx /></div>
  </>;
}
