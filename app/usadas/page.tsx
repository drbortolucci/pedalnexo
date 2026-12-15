import type { Metadata } from "next";
import Link from "next/link";
import { Cabeca } from "@/components/Cabeca";
import { Usadas } from "@/components/Usadas";
import { usadas } from "@/lib/dados";
export const revalidate = 60;
export const metadata: Metadata = { title: "Bikes usadas", description: "Compre e venda bicicletas usadas direto com o dono. Anúncio grátis, sem comissão.", alternates: { canonical: "/usadas" } };
export default async function P() {
  const l = await usadas();
  return <><Cabeca t="Bikes usadas">Direto com o dono. Anunciar é grátis e não cobramos comissão.</Cabeca>
    <div className="larg secao"><div className="acoes" style={{ marginBottom: "2rem" }}><Link className="botao sinal" href="/usadas/anunciar">Anunciar minha bike</Link><Link href="/revista/bicicleta-usada-o-que-conferir">O que conferir antes de comprar</Link></div>
      {!l ? <p className="aviso erro">Os anúncios não carregaram. Atualize a página em alguns minutos.</p> : l.length ? <Usadas itens={l} /> : <div className="vazio"><h2>Nenhuma bike anunciada ainda</h2><p style={{ marginTop: ".6rem" }}>Tem uma parada em casa? Com fotos e preço ela pode voltar a rodar com outra pessoa.</p></div>}</div></>;
}
