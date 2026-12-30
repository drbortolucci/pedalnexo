import type { Metadata, Viewport } from "next";
import { Overpass } from "next/font/google";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/Marca";
import { Topo } from "@/components/Topo";
import { PreLancamentoTopo } from "@/components/PreLancamento";
import { MARCA, SITE } from "@/lib/config";
import { produtos } from "@/lib/dados";
import "./globals.css";

// Overpass descende da Highway Gothic, a letra das placas de estrada.
const fonte = Overpass({ subsets: ["latin"], variable: "--fonte", display: "swap" });
export const metadata: Metadata = {
  metadataBase: new URL(SITE), title: { default: MARCA.titulo, template: `%s | ${MARCA.nome}` }, description: MARCA.descricao,
  openGraph: { type: "website", locale: "pt_BR", siteName: MARCA.nome, description: MARCA.descricao },
};
export const viewport: Viewport = { themeColor: MARCA.cor };
export default async function Layout({ children }: { children: ReactNode }) {
  const temLoja = !!(await produtos())?.length; // loja vazia não aparece no menu

  return (
    <html lang="pt-BR" className={fonte.variable}><body>
      <Topo temLoja={temLoja} />
      <PreLancamentoTopo />
      <main id="conteudo">{children}</main>
      <footer className="rodape"><div className="larg">
        <div className="pilha"><p className="marca"><Logo /></p><p className="pequeno">Links para lojas são de afiliado: podemos receber comissão pela compra, sem custo para você. Comissão não muda a posição de nenhum produto ou oficina.</p></div>
        <ul>{temLoja && <li><Link href="/radar">Radar de ofertas</Link></li>}<li><Link href="/achar-bike">Achar minha bike</Link></li><li><Link href="/usadas/anunciar">Anunciar minha bike</Link></li><li><Link href="/aluguel">Aluguel de bikes</Link></li><li><Link href="/calculadoras">Calculadoras</Link></li><li><Link href="/protecao">Proteção e seguro</Link></li><li><Link href="/parceiros">Seja parceiro</Link></li><li><Link href="/entrar">Entrar</Link></li></ul>
        <ul><li><Link href="/privacidade">Privacidade</Link></li><li><Link href="/termos">Termos de uso</Link></li></ul>
      </div></footer>
    </body></html>
  );
}
