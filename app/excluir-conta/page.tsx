import type { Metadata } from "next";
import Link from "next/link";
import { Cabeca } from "@/components/Cabeca";
import { Conta } from "@/components/Conta";
export const metadata: Metadata = { title: "Excluir conta", description: "Como excluir sua conta do PedalNexo e o que é apagado.", alternates: { canonical: "/excluir-conta" } };
export default function P() {
  return <><Cabeca t="Excluir sua conta">Vale para o site e para o aplicativo PedalNexo. Entre e escolha Excluir minha conta.</Cabeca><div className="larg secao dois"><div className="artigo">
    <h2>O que é apagado</h2><p>A conta, as pedaladas com os percursos, as bikes, as avaliações e tudo o que você publicou na comunidade, nas usadas e nos furtos. As fotos saem do armazenamento em até dois dias.</p>
    <h2>O que pode ficar</h2><p>Registros de acesso que a lei manda guardar por seis meses. Envios feitos por formulário sem conta: peça pela <Link href="/privacidade">página de privacidade</Link>.</p>
    <h2>No aplicativo</h2><p>Abra Minha conta e toque em Excluir minha conta. Não precisa instalar o aplicativo de novo: por aqui dá no mesmo.</p></div><div><Conta /></div></div></>;
}
