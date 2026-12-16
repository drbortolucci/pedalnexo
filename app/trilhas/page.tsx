import type { Metadata } from "next";
import { BuscaPublica } from "@/components/BuscaPublica";
import { Cabeca } from "@/components/Cabeca";
import { Diretorio } from "@/components/Diretorio";
import { ExplorarTrilhas } from "@/components/ExplorarTrilhas";
import { Gpx } from "@/components/Gpx";
import { locais } from "@/lib/dados";
export const revalidate = 300;
export const metadata: Metadata = { title: "Trilhas e leitor de GPX", description: "Abra um arquivo GPX, veja distância e altimetria e encontre trilhas com acesso permitido.", alternates: { canonical: "/trilhas" } };
export default async function Trilhas() {
  const itens = await locais("trilha");
  return <><Cabeca t="Trilhas">Abra um GPX para ver distância, subida e perfil. Se a rota pode ser pública, envie para a comunidade.</Cabeca>
    <div className="larg secao"><BuscaPublica tipo="trilha" /></div>
    <div className="larg secao pilha"><ExplorarTrilhas /><Gpx /></div>
    <div className="larg" style={{ paddingBottom: "4rem" }}><h2>Trilhas publicadas</h2><p className="suave" style={{ margin: ".6rem 0 1rem" }}>Condições mudam com chuva, obra e temporada. Confirme o acesso antes de sair: estar nesta lista não garante que a trilha é segura.</p><Diretorio tipo="trilha" itens={itens} /></div></>;
}
