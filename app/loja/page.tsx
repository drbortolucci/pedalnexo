import type { Metadata } from "next";
import Link from "next/link";
import { Cabeca } from "@/components/Cabeca";
import { Catalogo } from "@/components/Catalogo";
import { Formulario } from "@/components/Formulario";
import { produtos } from "@/lib/dados";
// Links oficiais gerados pelo fundador. Conferir destinos e elegibilidade antes de ativar.
const departamentos = [["Mountain Bike","2M9BwVB"],["Speed","1DwXF2G"],["Elétricas","2oLoxJE"],["Capacetes","1BPCmSH"],["Vestuário","2cPhRHy"],["Acessórios","1lK67Pu"],["Componentes","2V1gmdn"],["GPS e ciclocomputadores","1Bsre6u"],["Ferramentas","2b4Ytpn"],["Suplementos","1E9WV5o"]] as const;
export const revalidate = 300;
export const metadata: Metadata = { title: "Loja de ciclismo", description: "Bicicletas, peças, vestuário e acessórios com preço atualizado e link oficial da loja.", alternates: { canonical: "/loja" } };
export default async function Loja() {
  const p = await produtos();
  return <><Cabeca t="Loja">Os mais vendidos e bem avaliados para pedalar. A compra acontece na loja parceira e podemos receber comissão, sem custo para você.</Cabeca>
    {process.env.PEDALNEXO_ML_DEPARTAMENTOS === "true" && <section className="larg secao" aria-labelledby="departamentos"><h2 id="departamentos">Explore por departamento</h2><p>Consulte ofertas, preços e disponibilidade diretamente no Mercado Livre. Podemos receber comissão por compras elegíveis.</p><div className="dois">{departamentos.map(([nome, codigo]) => <div className="pilha" key={nome}><h3>{nome}</h3><a href={`https://meli.la/${codigo}`} target="_blank" rel="sponsored noopener noreferrer">Ver ofertas no Mercado Livre</a></div>)}</div></section>}
    <div className="larg secao">{!p ? <p className="aviso erro">A loja não carregou. Atualize a página em alguns minutos.</p> : p.length ? <Catalogo itens={p} /> :
      <div className="dois"><div className="pilha"><h2>Estamos montando a primeira seleção</h2><p>Só entra produto com link oficial e preço conferido. Enquanto isso, os guias da revista ajudam a decidir o que comprar.</p><p><Link href="/revista/tamanho-do-quadro">Como escolher o tamanho do quadro</Link></p><p><Link href="/revista/bicicleta-usada-o-que-conferir">Bicicleta usada: o que conferir antes de pagar</Link></p></div>
        <div className="pilha"><h3>Avise quando abrir</h3><Formulario tipo="novidades" extra={{ assunto: "loja" }} /></div></div>}</div></>;
}
