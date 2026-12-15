import type { Metadata } from "next";
import Link from "next/link";
import { Cabeca } from "@/components/Cabeca";
import { Formulario } from "@/components/Formulario";
export const metadata: Metadata = { title: "Proteção e seguro de bicicleta", description: "O que perguntar antes de contratar um seguro de bike e como registrar a sua.", alternates: { canonical: "/protecao" } };
export default function P() {
  return <><Cabeca t="Proteção da bike">A PedalNexo não vende seguro nem é corretora. Aqui você se prepara para comparar propostas.</Cabeca>
    <div className="larg secao dois"><div className="artigo"><h2 style={{ marginTop: 0 }}>Perguntas para fazer à seguradora</h2>
      <ul><li>Cobre furto simples, quando ninguém vê, ou só roubo e furto com arrombamento?</li><li>Vale em competição, em trilha e durante o transporte no carro?</li><li>Qual é a franquia para roubo e para dano acidental?</li><li>Cobre bike usada, sem nota fiscal ou com peças trocadas?</li><li>A indenização segue o valor de mercado ou o valor declarado?</li><li>Que cadeado ou local de guarda o contrato exige?</li></ul>
      <p>Antes de assinar, confirme na <a href="https://www.gov.br/susep" rel="noopener" target="_blank">Susep</a> se a seguradora e o corretor estão autorizados.</p>
      <h2>O que fazer hoje, sem gastar nada</h2><ul><li>Fotografe a bike inteira, o número de série e as peças principais.</li><li>Guarde a nota fiscal em um lugar com cópia na nuvem.</li><li>Anote o número de série na <Link href="/garagem">sua garagem</Link>.</li></ul></div>
      <div className="pilha"><h2>Avise quando houver cotação</h2><p>Ainda não temos parceiro habilitado. Quando houver, avisamos você, e seus dados só serão compartilhados se você autorizar de novo.</p><Formulario tipo="protecao" /></div></div></>;
}
