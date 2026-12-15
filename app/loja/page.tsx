import type { Metadata } from "next";
import Link from "next/link";
import { Cabeca } from "@/components/Cabeca";
import { Catalogo } from "@/components/Catalogo";
import { Formulario } from "@/components/Formulario";
import { produtos } from "@/lib/dados";
export const revalidate = 300;
export const metadata: Metadata = { title: "Loja de ciclismo", description: "Bicicletas, peças, vestuário e acessórios com preço conferido e link oficial do Mercado Livre.", alternates: { canonical: "/loja" } };
export default async function Loja() {
  const p = await produtos();
  return <><Cabeca t="Loja">A compra acontece no Mercado Livre. Podemos receber comissão, sem custo para você.</Cabeca>
    <div className="larg secao">{!p ? <p className="aviso erro">A loja não carregou. Atualize a página em alguns minutos.</p> : p.length ? <Catalogo itens={p} /> :
      <div className="dois"><div className="pilha"><h2>Estamos montando a primeira seleção</h2><p>Só entra produto com link oficial e preço conferido. Enquanto isso, os guias da revista ajudam a decidir o que comprar.</p><p><Link href="/revista/tamanho-do-quadro">Como escolher o tamanho do quadro</Link></p><p><Link href="/revista/bicicleta-usada-o-que-conferir">Bicicleta usada: o que conferir antes de pagar</Link></p></div>
        <div className="pilha"><h3>Avise quando abrir</h3><Formulario tipo="novidades" extra={{ assunto: "loja" }} /></div></div>}</div></>;
}
