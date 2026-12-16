import type { Metadata } from "next";
import Link from "next/link";
import { Cabeca } from "@/components/Cabeca";
import { Formulario } from "@/components/Formulario";
export const metadata: Metadata = { title: "Rede PedalNexo — Seja parceiro", description: "Aliança comercial para bicicletarias, oficinas e marcas de ciclismo.", alternates: { canonical: "/parceiros" } };
const planos = [
 {nome:"Presença",preco:"Grátis",itens:["Cadastro comercial sujeito a revisão","Endereço e contato público","Presença no diretório"]},
 {nome:"Parceiro",preco:"R$ 29,90/mês",itens:["Perfil comercial próprio","Blog da bicicletaria","Promoções e contato direto","Material de divulgação e QR Code"]},
 {nome:"Parceiro PRO",preco:"R$ 59,90/mês",itens:["Benefícios do Parceiro","Vitrine de bicicletas","Publicidade identificada","Indicadores de visitas"]}
];
export default function P(){return <><Cabeca t="Rede PedalNexo">Uma aliança para conectar sua empresa a quem vive o ciclismo.</Cabeca><section className="larg secao pilha"><h2>Seja um parceiro fundador</h2><p>Divulgue a PedalNexo em sua loja e ajude a construir uma rede nacional de ciclistas e empresas. Conheça os planos previstos e manifeste interesse sem compromisso.</p><div className="portal-links">{planos.map(p=><article key={p.nome} style={{border:"1px solid #ccc",padding:"1.2rem",borderRadius:12}}><h3>{p.nome}</h3><h2>{p.preco}</h2><ul>{p.itens.map(i=><li key={i}>{i}</li>)}</ul></article>)}</div><p className="aviso">Pré-lançamento dos planos pagos: recursos em desenvolvimento, valores propostos e nenhuma cobrança nesta etapa. Publicidade será identificada e não altera rankings orgânicos.</p><Link href="/oficinas">Cadastrar gratuitamente minha oficina ou bicicletaria</Link></section><section className="larg secao dois"><div className="pilha"><h2>Vamos crescer juntos</h2><p>Conte sobre sua empresa, o plano de interesse e como gostaria de divulgar a PedalNexo. Nossa equipe entrará em contato após análise.</p><p>Marcas, distribuidores, seguradoras, organizadores e guias também podem participar.</p></div><div className="pilha"><h2>Quero participar</h2><Formulario tipo="parceiro" /></div></section></>}
