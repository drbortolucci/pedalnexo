import type { Metadata } from "next";
import Link from "next/link";
import { Cabeca } from "@/components/Cabeca";
import { Catalogo } from "@/components/Catalogo";
import { Formulario } from "@/components/Formulario";
import { produtos } from "@/lib/dados";
import { departamentos, exibirDepartamentos } from "@/lib/vitrine";

export const revalidate = 300;
export const metadata: Metadata = {
  title: "Loja de ciclismo",
  description: "Compare bicicletas e equipamentos de ciclismo, confira medidas e saiba o que avaliar antes da compra.",
  alternates: { canonical: "/loja" }
};

export default async function Loja() {
  const p = await produtos();
  return <>
    <Cabeca t="Loja">A compra acontece na loja parceira. Podemos receber comissão em compras elegíveis, sem custo adicional para você.</Cabeca>
    <div className="larg secao pilha">
      {!p ? <p className="aviso erro" role="alert">Não conseguimos consultar o catálogo. Tente novamente em alguns minutos.</p> :
        p.length ? <Catalogo itens={p} /> : <div className="dois">
          <div className="pilha">
            <h2>Como escolher sua bicicleta</h2>
            <p>Não há ofertas verificadas no catálogo agora. Compare modalidades e estime o tamanho do quadro pela sua altura.</p>
            <Link className="botao sinal" href="/achar-bike">Encontrar meu tamanho</Link>
          </div>
          <div className="pilha"><h3>Receba novidades da loja</h3><Formulario tipo="novidades" extra={{ assunto: "loja" }} /></div>
        </div>}
      {exibirDepartamentos(process.env.PEDALNEXO_ML_DEPARTAMENTOS) &&
        <section aria-labelledby="departamentos" className="pilha">
          <h2 id="departamentos">Departamentos do Mercado Livre</h2>
          <p>Publicidade · Links de afiliado. Consulte preços e disponibilidade no Mercado Livre.</p>
          <div className="produtos">{departamentos.map(([nome, codigo]) =>
            <div className="produto" key={nome}>
              <h3>{nome}</h3>
              <a href={`https://meli.la/${codigo}`} target="_blank" rel="sponsored nofollow noopener noreferrer"
                aria-label={`Ver ${nome} no Mercado Livre em nova aba`}>Ver no Mercado Livre ↗</a>
            </div>)}</div>
        </section>}
      <section className="vazio pilha" aria-labelledby="guias">
        <h2 id="guias">Antes de comprar</h2>
        <ul className="linhas">
          <li><Link href="/revista/tamanho-do-quadro">Como escolher o tamanho do quadro</Link></li>
          <li><Link href="/revista/quando-trocar-a-corrente">Como saber se a corrente precisa de troca</Link></li>
          <li><Link href="/revista/bicicleta-usada-o-que-conferir">O que conferir em uma bicicleta usada</Link></li>
        </ul>
      </section>
    </div>
  </>;
}
