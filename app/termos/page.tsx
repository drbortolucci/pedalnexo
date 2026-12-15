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

## Bikes usadas

Anunciar é grátis. A PedalNexo publica o anúncio, mas não participa da venda, não recebe o pagamento e não confere a bike. Quem anuncia declara que é o dono e responde pelo que escreveu. É proibido anunciar bike roubada, sem procedência ou que não existe.

## Registro de furtos

O registro exige boletim de ocorrência e não o substitui. Não somos a polícia e não garantimos que a bike será encontrada. Registrar furto que não aconteceu é crime e leva à suspensão. Não publique nome, foto ou acusação contra ninguém. A consulta por número de série mostra só o que foi registrado aqui, e a falta de registro não comprova a origem da bike.

## Regras da comunidade

- Participa quem tem 18 anos ou mais.
- Publique fotos suas ou com permissão de quem aparece nelas. Não publique fotos de crianças.
- Não vale ofensa, assédio, discriminação, nudez, violência, golpe, propaganda repetida ou dado pessoal de outra pessoa.
- Não divulgue trilha em área privada sem autorização.
- A primeira publicação de cada pessoa passa por conferência. Denúncias podem tirar um conteúdo do ar até ele ser analisado.
- Quem descumpre pode ter o conteúdo removido e a participação suspensa. Para contestar, use o formulário de privacidade e contato.

O que você publica continua sendo seu. Você nos autoriza a mostrar no site e apaga quando quiser.

## Avaliações

Uma avaliação por pessoa para cada lugar, baseada em experiência real. A oficina pode contestar pelo formulário de privacidade e contato.

Última atualização: 15 de dezembro de 2026.`;
export default function P() { return <><Cabeca t="Termos de uso" /><div className="larg secao"><div className="artigo"><Texto t={T} /></div></div></>; }
