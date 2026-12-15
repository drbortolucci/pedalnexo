import type { Metadata } from "next";
import { Cabeca } from "@/components/Cabeca";
import { Texto } from "@/components/Texto";
export const metadata: Metadata = { title: "Termos de uso", alternates: { canonical: "/termos" } };
const T = `## O que o site faz

A PedalNexo reúne informação, ferramentas e indicações para ciclistas. Não vendemos produtos, não executamos serviços de oficina e não intermediamos seguros.

## Compras

Os links da loja levam a lojas parceiras, como Shopee e Mercado Livre. Preço, estoque, entrega, troca e garantia são responsabilidade do vendedor e da plataforma. Podemos receber comissão pela compra, e isso não altera o preço que você paga.

## Trilhas, calculadoras e guias

As informações são gerais e podem estar desatualizadas. Avalie as condições no local, respeite propriedades privadas e use equipamento de segurança. Nada aqui substitui orientação médica, nutricional ou mecânica profissional.

## O que você envia

Envie apenas o que é verdadeiro e que você pode publicar. Podemos recusar ou remover conteúdo falso, ofensivo, que exponha terceiros ou que leve a local sem acesso permitido.

## Avaliações

Uma avaliação por pessoa para cada lugar, baseada em experiência real. A oficina pode contestar pelo formulário de privacidade e contato.

Última atualização: 15 de dezembro de 2026.`;
export default function P() { return <><Cabeca t="Termos de uso" /><div className="larg secao"><div className="artigo"><Texto t={T} /></div></div></>; }
