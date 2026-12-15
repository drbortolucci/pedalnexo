export type Artigo = { slug: string; titulo: string; resumo: string; tema: string; data: string; texto: string };
export const ARTIGOS: Artigo[] = [
{ slug: "quando-trocar-a-corrente", titulo: "Quando trocar a corrente da bicicleta", tema: "Manutenção", data: "2026-12-15",
  resumo: "Um medidor simples mostra a hora certa, e trocar cedo poupa o cassete.",
  texto: `A corrente não estica como um elástico. Os pinos e buchas se gastam, a distância entre os elos aumenta e ela passa a apoiar mal nos dentes. O cassete e as coroas se gastam para acompanhar, e aí a conta cresce.

## Como medir

O jeito mais fácil é usar um medidor de corrente, ferramenta barata que encaixa entre os elos e mostra o desgaste em porcentagem.

- **11 ou 12 velocidades:** em geral, troque ao chegar a 0,5%. Algumas linhas da SRAM admitem mais, então confira o manual.
- **Até 10 velocidades:** troque perto de 0,75%.
- **Passou de 1%:** é provável que o cassete também precise ser trocado.

Sem medidor, use uma régua: 12 elos completos medem 304,8 mm (12 polegadas) numa corrente nova. Com 306,3 mm, ela está em 0,5%.

## O que encurta a vida da corrente

Areia e lama misturadas ao óleo viram uma pasta abrasiva. Por isso, lubrificar corrente suja piora o problema. Limpe com pano e desengraxante, seque, aplique uma gota de lubrificante por elo e tire o excesso com pano seco.

Rodar com a corrente cruzada, na coroa maior com o pinhão maior, também acelera o desgaste.

## Depois da troca

Se a corrente nova pular sob força em algum pinhão, aquele pinhão já está gasto. Confira também a compatibilidade: número de velocidades e sistema precisam bater com o câmbio. O manual do fabricante tem a palavra final.` },
{ slug: "bicicleta-usada-o-que-conferir", titulo: "Bicicleta usada: o que conferir antes de pagar", tema: "Compra", data: "2026-12-15",
  resumo: "Uma ordem de checagem para fazer na frente do vendedor, do número de série ao test ride.",
  texto: `Bike usada pode ser ótimo negócio. O risco está em dois pontos: origem e quadro. Comece por eles, porque o resto tem conserto.

## Origem

- Peça a nota fiscal ou outro comprovante de compra.
- Leia o número de série, quase sempre gravado embaixo do movimento central, e veja se bate com o documento.
- Desconfie de número raspado, coberto por tinta ou adesivo. Se encontrar isso, não compre.
- Pesquise o número em cadastros de bicicletas roubadas.

## Quadro

Com a bike limpa e boa luz, examine as soldas, a região atrás da caixa de direção, o movimento central e as gancheiras. Procure trincas, amassados e pintura rachada em linha.

Em quadro de carbono, um dano interno pode não aparecer por fora. Peça a avaliação de uma oficina com experiência no material antes de fechar.

## Peças que custam caro

- **Transmissão:** meça a corrente. Dentes em forma de barbatana de tubarão indicam troca.
- **Suspensão:** pergunte a data da última revisão. Óleo escorrendo ou risco na haste é sinal de gasto à vista.
- **Rodas:** gire e observe se balançam. Aperte os raios aos pares e procure algum solto.
- **Freios:** a alavanca deve ficar firme, sem afundar até o guidão.

## Na hora de pedalar

Ande pelo menos dez minutos, passe todas as marchas e freie forte em lugar seguro. Estalos sob carga merecem explicação.

Some o custo do que precisa ser trocado e use esse número na negociação. Uma inspeção paga em oficina costuma sair bem mais barata que um quadro trincado.` },
{ slug: "pressao-do-pneu-mtb", titulo: "Pressão do pneu de MTB: como achar a sua", tema: "Ajuste", data: "2026-12-15",
  resumo: "Não existe número mágico. Existe um ponto de partida e um teste de 15 minutos.",
  texto: `Pneu cheio demais quica na pedra e perde aderência. Vazio demais bate o aro e dobra na curva. O ponto certo depende do seu peso, da largura do pneu, do aro e do terreno.

## De onde partir

Para pneus de 2.2 a 2.4 polegadas em aro 29, sem câmara, a maioria dos ciclistas acaba entre 18 e 30 psi. Quem é mais pesado fica na parte de cima. Com câmara, acrescente de 3 a 5 psi para evitar o furo por esmagamento.

O traseiro carrega mais peso e costuma levar de 2 a 3 psi a mais que o dianteiro.

Antes de tudo, leia os limites gravados na lateral do pneu e no aro. **Nunca passe do menor valor máximo entre os dois.**

## O teste

1. Escolha um trecho curto com curva, raiz e pedra.
2. Comece no alto da sua faixa e faça o trecho.
3. Tire 1 psi de cada pneu e repita.
4. Quando sentir o aro bater ou o pneu dobrar na curva, devolva 2 psi.
5. Anote o resultado com o modelo do pneu.

## Detalhes que mudam tudo

Use sempre o mesmo medidor, porque a diferença entre dois aparelhos pode passar de 2 psi. Meça antes de cada pedal: o pneu perde ar mesmo parado. Na lama, um pouco menos de pressão ajuda. Em estradão longo, um pouco mais faz render.` },
{ slug: "tamanho-do-quadro", titulo: "Como escolher o tamanho do quadro", tema: "Compra", data: "2026-12-15",
  resumo: "A tabela do fabricante resolve quase tudo. Entre dois tamanhos, o alcance decide.",
  texto: `Comprar o tamanho errado é o engano mais caro de quem compra bike pela internet. Dá para ajustar selim e mesa, mas não dá para transformar um quadro em outro.

## Meça duas coisas

**Altura:** descalço, encostado na parede.

**Entrepernas, ou cavalo:** descalço, com um livro entre as pernas simulando o selim. Meça do chão até o topo do livro.

## Use a tabela daquele modelo

O "M" de uma marca pode ser o "L" de outra, e a numeração em polegadas mede só o tubo do selim, que diz pouco nas bikes atuais. Procure a tabela do modelo exato, no site do fabricante.

## Ficou entre dois tamanhos?

Compare o **reach**, a distância horizontal do movimento central ao topo da caixa de direção. Ele define o quanto você se estica pedalando em pé.

- Prefere agilidade e trilha travada: tamanho menor.
- Prefere estabilidade em descida e pedal longo: tamanho maior.
- Tem tronco e braços compridos: o maior tende a servir melhor.

Confira também a folga acima do tubo superior, com os dois pés no chão.

## Depois da compra

O tamanho certo é o começo. Altura do selim, recuo e comprimento da mesa fazem o ajuste fino. Se aparecer dor no joelho, dormência nas mãos ou dor lombar que não passa, pare de mexer por tentativa e procure um profissional de bike fit e, se persistir, um profissional de saúde.` },
{ slug: "antes-de-sair-para-a-trilha", titulo: "Cinco minutos de checagem antes da trilha", tema: "Segurança", data: "2026-12-15",
  resumo: "Uma volta ao redor da bike evita a maior parte dos problemas que encerram o pedal cedo.",
  texto: `A checagem abaixo cabe no tempo de esperar o grupo chegar. Faça sempre na mesma ordem, para não pular nada.

## Na bike

1. **Rodas:** eixos presos e firmes. Balance cada roda para os lados e sinta se há folga.
2. **Pneus:** pressão, cortes e, no tubeless, selante ainda líquido.
3. **Freios:** aperte as duas alavancas. Elas não podem encostar no guidão.
4. **Direção:** freie a dianteira e empurre a bike para a frente e para trás. Um toque seco indica folga na caixa.
5. **Transmissão:** passe algumas marchas e ouça.

## Na mochila ou no bolso

- Câmara de ar, espátulas e bomba ou CO2
- Canivete com chave de corrente e um elo rápido compatível
- Água e comida para uma hora a mais do que o previsto
- Documento, contato de emergência e algum dinheiro
- Farol e luz traseira se houver chance de escurecer
- Apito e manta térmica em trilha remota

## Fora da bike

Conte a alguém o trajeto e a hora de volta. Baixe o mapa no celular, porque na serra o sinal some. Confira a previsão e desista se houver tempestade com raios.

Confirme se o acesso está liberado. Muitas trilhas passam por propriedade particular, e fechar a porteira que você abriu é o que mantém o caminho aberto para todos.

Em emergência, ligue 192 para o SAMU ou 193 para os Bombeiros.` },
{ slug: "primeiro-pedal-longo", titulo: "Seu primeiro pedal de 50 km", tema: "Preparação", data: "2026-12-15",
  resumo: "Ritmo, comida e água: o que costuma dar errado e como evitar.",
  texto: `Cinquenta quilômetros assustam no papel. Para quem já pedala 20 ou 25 km com conforto, o que separa uma distância da outra é ritmo e comida.

## Chegue até lá aos poucos

Aumente o pedal mais longo da semana em 5 a 10 km por vez e tenha uma semana leve a cada três ou quatro. Quando 35 a 40 km ficarem tranquilos, 50 está ao alcance.

## Saia devagar

O erro mais comum é gastar tudo na primeira hora. Nos primeiros 15 km, você deve conseguir conversar em frases completas. Se não consegue, reduza.

## Coma antes da fome

Em pedais acima de uma hora e meia, a orientação geral da medicina esportiva fica entre 30 e 60 g de carboidrato por hora. Uma banana média tem cerca de 25 g. Comece a comer por volta dos 40 minutos e siga em porções pequenas. Teste tudo em treino, nunca no dia.

## Beba aos poucos

A necessidade varia muito com o calor e com a pessoa. Muita gente fica entre 400 e 800 ml por hora. Beba conforme a sede, leve uma caramanhola a mais no calor e planeje onde reabastecer. Beber muito além da sede também faz mal.

## Quando parar

Tontura, dor no peito, calafrio no calor ou confusão não são cansaço normal. Pare, procure sombra e peça ajuda pelo 192.

Se você tem alguma condição de saúde, usa medicação contínua ou está parado há muito tempo, converse com seu médico antes de aumentar a distância.` },
];
