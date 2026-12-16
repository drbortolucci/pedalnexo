export type Artigo = { slug: string; titulo: string; resumo: string; tema: string; data: string; tags?: string[]; texto: string };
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
{ slug: "primeiro-pedal-em-grupo", titulo: "Como escolher um grupo para o primeiro pedal", tema: "Iniciantes", data: "2026-12-16",
  tags: ["grupos", "ritmo", "iniciantes", "preparação"],
  resumo: "Duas voltas de 30 km podem exigir esforços muito diferentes. Saiba o que perguntar ao organizador antes de confirmar.",
  texto: `Imagine dois convites para domingo. O primeiro promete 30 km em duas horas, com café e paradas para fotos. O segundo anuncia 30 km em uma hora e meia, sem reagrupamento. Mesmo que os dois usem a palavra “leve”, a experiência muda bastante.

## Faça três perguntas no grupo

- Qual foi o tempo em movimento e o tempo total na última saída por esse trajeto?
- Há trechos de terra, areia ou subidas longas? Posso ver o percurso?
- Alguém acompanha o último ciclista ou cada um volta por conta própria?

## Compare com uma volta que você conhece

Se você costuma fazer 20 km em 80 minutos pedalando, sua média em movimento é de 15 km/h. Para manter essa média em 30 km de terreno parecido, seriam duas horas de pedal. Uma pausa de meia hora levaria o passeio a duas horas e meia. Por isso, confira se o horário de volta anunciado inclui as paradas.

## Uma mensagem para copiar

“Estou chegando agora. Costumo fazer 20 km no asfalto em 1h20 de movimento. A turma espera nos cruzamentos? Existe uma opção de retorno mais curto?”

Se a resposta ficar vaga, peça o contato de quem conduziu o último passeio. Antes de sair de casa, confirme o ponto exato e se o horário divulgado é o do encontro ou o da saída.` },
{ slug: "comprar-mtb-custo-total", titulo: "Quanto custa colocar uma MTB usada para rodar?", tema: "Compra", data: "2026-12-16",
  tags: ["MTB", "usada", "orçamento", "manutenção"],
  resumo: "Compare duas ofertas com uma conta que inclui revisão, transporte e peças, mesmo quando o vendedor não tem histórico.",
  texto: `Você encontrou uma mountain bike por R$ 4.000 e outra por R$ 4.400. A primeira parece mais barata. Antes de negociar, monte duas colunas com os mesmos itens em cada uma.

## Descubra o que já está no preço

Pergunte a data da última revisão e peça a ordem de serviço. “Revisada” pode significar uma regulagem de marchas ou uma lista extensa de peças substituídas. Confirme o que acompanha a bike, inclusive pedais, carregador quando aplicável e acessórios que aparecem nas fotos.

## Faça a conta com valores separados

Considere este exemplo fictício com orçamentos de oficina.

- Bike A — R$ 4.000 pela bike, R$ 450 em peças, R$ 180 de mão de obra e R$ 100 de transporte. Total de R$ 4.730.
- Bike B — R$ 4.400 pela bike, R$ 120 de mão de obra e retirada local gratuita. Total de R$ 4.520.

Nesse cenário, a segunda deixa R$ 210 a mais no bolso. Os preços são ilustrativos. Peça uma cotação específica para os componentes de cada bicicleta.

## Quando o histórico não existe

Anote “a confirmar” em cada linha sem orçamento. Peça ao vendedor para levar a bicicleta a uma oficina escolhida em conjunto. Combine antes quem paga a avaliação. Se houver uma despesa importante em aberto, deixe a proposta condicionada ao resultado da vistoria.` },
{ slug: "gpx-antes-de-compartilhar", titulo: "O que conferir antes de compartilhar um GPX", tema: "Tecnologia", data: "2026-12-16",
  tags: ["GPX", "trilhas", "privacidade", "cicloturismo"],
  resumo: "Revise início, chegada, horários e desvios para publicar um percurso útil sem divulgar sua rotina.",
  texto: `Uma trilha que começa na sua garagem pode levar outra pessoa direto à porta da sua casa. Para divulgar um passeio, prepare uma cópia do arquivo e preserve o original em local privado.

## Comece por um ponto público

Escolha uma referência fácil de identificar, como a entrada de uma praça. Em um editor de rotas, corte a ida e a volta entre casa e esse ponto. Revise o meio do trajeto também. Uma parada longa no endereço de um amigo costuma passar despercebida.

## Confira o arquivo que vai sair do seu aparelho

1. Exporte a cópia com outro nome.
2. Abra a cópia em um visualizador diferente e confira as duas pontas do traçado.
3. Revise nomes de pontos, notas e horários. Retire informações pessoais que ainda estejam presentes.
4. Compare distância e subida com a rota original e atualize a descrição do trecho público.

## Dê contexto a quem vai baixar

Informe a data do pedal, o tipo de piso observado e os trechos que exigem confirmação de acesso. Um arquivo registra uma passagem em determinado dia. Ele não garante acesso atual nem autorização para entrar em propriedade particular. Se houver dúvida sobre um trecho, consulte o responsável antes de divulgar.` },
{ slug: "cicloturismo-roteiro-dois-dias", titulo: "Como dividir uma viagem de bike em dois dias", tema: "Cicloturismo", data: "2026-12-16",
  tags: ["cicloturismo", "planejamento", "rotas", "gravel"],
  resumo: "Use o horário da hospedagem e os trechos mais lentos para escolher onde terminar a primeira etapa.",
  texto: `Metade dos quilômetros nem sempre corresponde à metade do tempo. Em uma viagem de 100 km, um primeiro dia de 40 km com subida e piso solto pode durar mais que os outros 60 km em asfalto.

## Planeje de trás para frente

Imagine que você queira chegar à pousada às 16h. Se o trecho exige quatro horas em movimento, uma hora de paradas e uma hora de margem, sua saída precisa acontecer até as 10h. Ajuste a margem ao itinerário e aos horários locais.

## Compare duas cidades para passar a noite

Monte uma ficha por opção com distância real até a hospedagem, subida acumulada, trechos de terra, horário de entrada, alimentação disponível e local para guardar a bicicleta. Confirme se a pousada recebe a bike e se o café começa antes da saída do segundo dia.

## Experimente antes de reservar

Faça uma volta curta com a bagagem prevista. Anote quanto tempo gastou para arrumar as bolsas e o que precisou retirar durante o trajeto. Transfira os itens mais usados para um compartimento acessível.

Guarde uma versão do roteiro que possa consultar sem internet. Inclua contatos das hospedagens e alternativas de transporte que aceitem a bicicleta, com as condições confirmadas para a data.` },
{ slug: "ir-de-bike-ao-trabalho", titulo: "De bike ao trabalho sem correr contra o relógio", tema: "Mobilidade urbana", data: "2026-12-16",
  tags: ["urbana", "iniciantes", "deslocamento", "planejamento"],
  resumo: "Meça o tempo da porta de casa até a mesa de trabalho e descubra onde o trajeto realmente demora.",
  texto: `O aplicativo registra 25 minutos de pedal. O relógio marca 45 minutos entre fechar a porta de casa e chegar à mesa. Para planejar uma rotina realista, separe o deslocamento em etapas.

## Cronometre o caminho inteiro

- Antes de sair — descer com a bike, prender a bolsa e abrir o portão.
- Na rua — tempo total com sinais e espera em travessias.
- Na chegada — entrar pelo acesso permitido, guardar a bike e trocar de roupa.

Uma saída com 5 minutos de preparação, 25 de deslocamento e 15 de chegada exige 45 minutos. Para estar na mesa às 9h com 10 minutos de folga, comece a se preparar às 8h05.

## Compare itinerários no mesmo horário

Teste uma rota por vez. Anote a qualidade do piso, as conexões entre ciclovias, a facilidade nas travessias e o movimento na volta. Uma diferença de cinco minutos pode compensar se a segunda opção for mais previsível e confortável.

## Resolva a chegada com antecedência

Pergunte à administração onde fica o bicicletário, se é preciso cadastro, quais são os horários de acesso e se há armário. Faça um primeiro teste em um dia com agenda flexível.` },
{ slug: "pedido-orcamento-oficina", titulo: "Como pedir um orçamento de oficina que dê para comparar", tema: "Manutenção", data: "2026-12-16",
  tags: ["oficina", "revisão", "orçamento", "garagem"],
  resumo: "Aprenda a descrever o problema, comparar propostas e combinar como autorizar despesas extras.",
  texto: `Uma oficina cobra R$ 180 por uma revisão. Outra cobra R$ 260. Antes de escolher, peça a lista de serviços incluídos em cada proposta. Um orçamento pode incluir a mão de obra de substituição de peças enquanto o outro prevê só ajustes.

## Descreva o sintoma sem fechar diagnóstico

“Ouço um estalo ao pedalar em pé na subida. Começou depois de uma viagem e acontece também com a bike sem bagagem.” Esse relato dá mais contexto à oficina que pedir a troca de uma peça por suspeita.

## Peça cinco informações por escrito

1. Quais serviços estão incluídos no valor inicial?
2. A avaliação é cobrada se eu decidir não fazer o serviço?
3. Quais peças serão usadas, com marca, modelo e quantidade?
4. Quanto custam as peças e a mão de obra separadamente?
5. Qual é a previsão de entrega e como funciona a garantia do serviço?

## Combine uma regra para imprevistos

Peça que qualquer gasto adicional seja informado com o motivo, o valor e o novo prazo antes de autorizar. Na retirada, confira a ordem de serviço e registre na garagem a data, a quilometragem e o que foi feito. Na próxima revisão você terá uma referência concreta.` },
];
