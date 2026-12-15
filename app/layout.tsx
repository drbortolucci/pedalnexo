import type { Metadata, Viewport } from "next";
import { Overpass } from "next/font/google";
import Link from "next/link";
import type { ReactNode } from "react";
import { Elo } from "@/components/Marca";
import { Topo } from "@/components/Topo";
import { SITE } from "@/lib/config";
import "./globals.css";

// Overpass descende da Highway Gothic, a letra das placas de estrada.
const fonte = Overpass({ subsets: ["latin"], variable: "--fonte", display: "swap" });
const descricao = "Planeje o pedal, cuide da bike e encontre trilhas, oficinas, grupos e ofertas de ciclismo no Brasil.";
export const metadata: Metadata = {
  metadataBase: new URL(SITE), title: { default: "PedalNexo: planeje o pedal e cuide da sua bike", template: "%s | PedalNexo" }, description: descricao,
  openGraph: { type: "website", locale: "pt_BR", siteName: "PedalNexo", description: descricao },
};
export const viewport: Viewport = { themeColor: "#b5302b" };
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={fonte.variable}><body>
      <Topo />
      <main id="conteudo">{children}</main>
      <footer className="rodape"><div className="larg">
        <div className="pilha"><p className="marca"><Elo />PedalNexo</p><p className="pequeno">Links para lojas são de afiliado: podemos receber comissão pela compra, sem custo para você. Comissão não muda a posição de nenhum produto ou oficina.</p></div>
        <ul><li><Link href="/calculadoras">Calculadoras</Link></li><li><Link href="/protecao">Proteção e seguro</Link></li><li><Link href="/parceiros">Seja parceiro</Link></li><li><Link href="/entrar">Entrar</Link></li></ul>
        <ul><li><Link href="/privacidade">Privacidade</Link></li><li><Link href="/termos">Termos de uso</Link></li></ul>
      </div></footer>
    </body></html>
  );
}
