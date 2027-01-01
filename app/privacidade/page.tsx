import type { Metadata } from "next";
import { Cabeca } from "@/components/Cabeca";
import { Formulario } from "@/components/Formulario";
import { Texto } from "@/components/Texto";
export const metadata: Metadata = { title: "Política de privacidade", alternates: { canonical: "/privacidade" } };
const T = `## O que guardamos

- **Formulários:** o que você escreve, a data e a sua autorização. Usamos só para atender aquele pedido.
- **Conta:** e-mail e senha protegida por criptografia. Nem nós conseguimos ler a senha.
- **Garagem:** sem conta, fica apenas no seu aparelho. Com conta, é guardada também no nosso banco e só você tem acesso pelo site.
- **Comunidade e usadas:** apelido, cidade, estado, textos, fotos e curtidas. Ao publicar ou pedir um contato, registramos data, hora e endereço de internet por seis meses, como pede o Marco Civil da Internet.
- **Registro de furto:** dados da bike, data, bairro, cidade e fotos são públicos. O número do boletim e o número de série completo ficam só com a gente. Avisos de quem viu a bike vão apenas para o dono.
- **Fotos:** são reduzidas no seu aparelho antes do envio, e a localização gravada pela câmera é descartada.
- **Visitas:** contamos quantas vezes cada página foi aberta, sem cookie de rastreamento e sem identificar você.
- **Localização:** só se você tocar no botão e permitir. Arredondamos a posição para cerca de 1 km, usamos para calcular a distância das lojas e não guardamos.
- **Aplicativo:** o percurso do pedal é gravado só depois que você toca em iniciar, inclusive com a tela apagada, até você pausar ou finalizar. Sem conta, fica só no aparelho. Com conta, vai para o nosso banco e só você tem acesso. As fotos das bikes na garagem seguem a mesma regra e nunca são públicas.
- **Proteção contra abuso:** ao enviar um formulário, guardamos por até dois dias um código derivado do seu endereço de internet.

## O que fica público

Cadastros de oficinas, grupos, eventos e trilhas são publicados depois da conferência. O e-mail de quem enviou não aparece. Nas avaliações, seu nome e e-mail também não aparecem.

Na comunidade, apelido, cidade, estado, textos e fotos são públicos e podem aparecer em buscadores. O WhatsApp de um anúncio só aparece para quem tem conta e pede o contato. Se alguém publicou algo sobre você, denuncie ou use o formulário ao lado, mesmo sem conta.

## Com quem compartilhamos

Nossos dados ficam no Supabase, em São Paulo, e o site é hospedado na Vercel. Ao pedir um orçamento, os dados do pedido vão para a oficina escolhida. No aplicativo, o mapa vem do OpenFreeMap: para desenhá-lo, o aparelho pede a esse serviço a região que está na tela. O percurso gravado não é enviado a ele. Não vendemos dados. Dados para seguradoras só são enviados com uma nova autorização sua.

## Por quanto tempo

Envios e publicações recusados são apagados em 90 dias, e as fotos deles em até dois dias. Anúncios vencidos somem em 180 dias. Ao apagar seu perfil da comunidade, tudo o que você publicou sai do ar na hora e as fotos são apagadas em até dois dias. Os demais ficam enquanto forem necessários para o pedido ou até você pedir a exclusão.

## Seus direitos

A Lei Geral de Proteção de Dados garante acesso, correção, exclusão e cancelamento da autorização. Em Sua conta, no site e no aplicativo, você baixa seus dados e exclui a conta na hora. Para o resto, use o formulário ao lado. Você também pode reclamar à Autoridade Nacional de Proteção de Dados.

Última atualização: 1º de janeiro de 2027.`;
export default function P() { return <><Cabeca t="Política de privacidade" /><div className="larg secao dois"><div className="artigo"><Texto t={T} /></div><div className="pilha"><h2>Fazer um pedido</h2><Formulario tipo="privacidade" /></div></div></>; }
