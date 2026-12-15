import type { Metadata } from "next";
import Link from "next/link";
import { Cabeca } from "@/components/Cabeca";
import { ConsultaSerie } from "@/components/ConsultaSerie";
import { Furtos } from "@/components/Furtos";
import { furtos } from "@/lib/dados";
export const revalidate = 60;
export const metadata: Metadata = { title: "Bikes furtadas e roubadas", description: "Registre o furto da sua bike e consulte o número de série antes de comprar uma usada.", alternates: { canonical: "/furtos" } };
export default async function P() {
  const l = await furtos();
  return <><Cabeca t="Bikes furtadas">Registre o furto da sua bike. Antes de comprar uma usada, consulte o número de série.</Cabeca>
    <div className="larg secao dois"><section><h2 style={{ marginBottom: "1rem" }}>Esta bike tem registro?</h2><ConsultaSerie />
      <p className="pequeno" style={{ marginTop: "1rem" }}>Em São Paulo, consulte também a <a href="https://www.ssp.sp.gov.br/ConsultaBicicleta/" target="_blank" rel="noopener">base da Secretaria da Segurança Pública</a>.</p></section>
      <section className="pilha"><h2>Levaram a sua?</h2><ol><li>Registre o boletim de ocorrência com o número de série. Muitos estados aceitam pela internet.</li><li>Registre aqui. Um anúncio com a mesma série sai do ar nas usadas do site.</li><li>Compartilhe o link com os grupos da sua cidade.</li></ol><Link className="botao sinal" href="/furtos/registrar">Registrar furto ou roubo</Link></section></div>
    <section className="larg" style={{ paddingBottom: "4rem" }}><h2 style={{ marginBottom: "1rem" }}>Registros</h2>{!l ? <p className="aviso erro">Os registros não carregaram. Atualize a página em alguns minutos.</p> : l.length ? <Furtos itens={l} /> : <p className="vazio">Nenhum registro publicado ainda.</p>}</section></>;
}
