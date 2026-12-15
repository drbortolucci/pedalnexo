import type { Metadata } from "next";
import { Cabeca } from "@/components/Cabeca";
import { Diretorio } from "@/components/Diretorio";
import { Formulario } from "@/components/Formulario";
import { locais } from "@/lib/dados";
export const revalidate = 300;
export const metadata: Metadata = { title: "Grupos de pedal", description: "Grupos abertos a novos ciclistas, cadastrados por quem organiza.", alternates: { canonical: "/grupos" } };
export default async function Grupos() {
  const itens = await locais("grupo");
  return <><Cabeca t="Grupos de pedal">Grupos abertos a novos ciclistas, cadastrados por quem organiza.</Cabeca>
    <div className="larg secao dois"><div><Diretorio tipo="grupo" itens={itens} /></div>
      <div className="pilha"><h2>Organiza um grupo?</h2><p>Cadastre só canais que podem ser públicos. Não publique o telefone de outras pessoas.</p><Formulario tipo="grupo" /></div></div></>;
}
