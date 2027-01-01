# Próximas ações

Atualizado em 01/01/2027.

## Desafio entre amigos (01/01/2027, branch `claude/desafios`, draft)
- `Dare.kt`: o convite leva o desafio inteiro depois do `#`, então funciona sem conta e sem servidor, e o site não recebe nome nem placar. Conta distância, dias ou tempo; velocidade não.
- Cada aparelho faz a própria conta. O placar junta o que cada amigo enviar; é a palavra dele.
- `/desafio` no site abre o aplicativo. **Não publicada:** até lá, o endereço do convite não abre página, e o caminho é copiar a mensagem e tocar em Tenho um convite.
- Depois de publicar: `assetlinks.json` com a chave da loja, para o endereço abrir o app direto.
- Placar ao vivo precisa de conta para todos, e isso depende do SMTP.
- As manchas vermelhas nos nomes de rua eram do emulador: com `-gpu swangle_indirect` os nomes aparecem certos.

## Redes sociais, voz, meta e evolução (01/01/2027, branch `claude/redes`, draft)
- Compartilhar em três formatos: cartaz, story e vídeo de 5,5 s feito no aparelho (`Video.kt`). Botão direto para Stories depende de identificador da Meta; para o TikTok, do app já publicado.
- `Voice.kt`: voz por quilômetro e por volta, inclusive com a tela apagada. Falta ouvir em aparelho real.
- Aviso do pedal na tela bloqueada, com distância, tempo e pausa.
- `Evolution.kt`: 12 semanas ou meses e meta semanal. A meta fica só no aparelho.
- Ainda não feito de propósito: pausa automática, que espera o teste de GPS na rua.

## Música, percursos e dados da pessoa (01/01/2027, branch `claude/percursos`, draft)
- `Music.kt`: teclas de mídia para o app de música que a pessoa já usa. Sem permissão nem licença.
- `Course.kt`: marcar volta ou repetir pedal, diferença ao vivo e recorde. Só no aparelho; não sincroniza. O tempo inclui paradas.
- Excluir conta e baixar dados: migração `20270101170000_excluir_conta.sql`. **Falta aplicar na homologação e na produção.** O Google Play exige exclusão de conta no app e uma página pública, que é `/excluir-conta`.
- Apagar pedal e exportar GPX na página do pedal.
- Prioridades do produto: `docs/ROADMAP_PRODUTO.md`.

## Android premium (01/01/2027, branch `claude/premium`, draft)
- Pedido do fundador: parecer app, não site, e gravar sem rolar a tela.
- `Shell.kt`: casca, início, explorar, boas-vindas e o botão Pedalar, fixo no centro da barra. Um toque abre a contagem e começa a gravar.
- `Cockpit.kt`: pedal em tela cheia. Os números têm tamanho tirado da tela, então nunca empurram os botões. Pausar e iniciar ficam no mesmo lugar; finalizar é segurar, ou tocar e confirmar.
- `Poster.kt`: o cartaz de cada pedal (percurso, altitude, hora). O mesmo desenho serve tela, miniatura e imagem compartilhada.
- `Progress.kt`: semana, sequência e conquistas, só com fatos das pedaladas gravadas.
- `assets/mapa.json`: cartografia própria sobre OpenFreeMap, com ciclovias em destaque. `mobile/qa/mapa.py` prova no navegador, porque o emulador desenha os nomes das ruas como manchas vermelhas. **Conferir os nomes em aparelho real.**
- Falta: teste na rua, som ou voz por quilômetro, apagar pedal feito sem querer, e levar a mesma identidade ao site.

## Android completo (31/12/2026, branch `claude/android-mapa`, PR #21, draft)
- Pronto: mapa, pausa e métricas; garagem com várias bikes, foto e cuidados; login e sincronização; revista dentro do app. Paridade em `docs/PARIDADE.md`.
- Mudou `content/artigos.ts`? Rode `npm run revista:app`; um teste cobra. Tema novo com desenho novo exige também o `.webp` em `mobile/app/src/main/assets/revista/`.
- Telas por SHA na branch `evidencias/android`, publicadas pelo CI.
- Também pronto: foto da bike na conta, desafios pessoais do mês, trilhas, agenda, grupos e oficinas dentro do app. `content/referencias.ts` também entra em `npm run revista:app`.
- Garagem do site com conta aberta: `tests/e2e/garagem_web.py`, no CI. Telas em `evidencias/android/<SHA>-web`.
- Falta: aparelho físico, publicar a função `fotos`, topo do site mostrar "Entrar" mesmo com a conta aberta, assinatura e ficha da loja. Desafios em grupo, seguidores e ranking ficam para depois do lançamento, salvo decisão do fundador.

## Integração P0 (30/12/2026, branch `claude/integracao-p0`, PR #20, draft)
- Reúne #12, #16, #18, #19 e a especificação de marketing. Não fazer merge: a `main` publica em produção.
- Pronto: contrato de pedaladas (`docs/SINCRONIZACAO.md`), trajeto e histórico no Android, histórico na garagem Web, captura Android com GPS simulado. Paridade em `docs/PARIDADE.md`.
- Próximo: várias bikes no Android, depois login e envio das pedaladas.
- `npm run test:banco` testa as migrações em Postgres local. As 11 migrações anteriores ainda não estão no repositório.
- Homologação: projeto `pedalnexo-homologacao` (gratuito, São Paulo), com o recorte da sincronização. Falta replicar o resto da estrutura.
- Depende do fundador: aparelho e testador de GPS, revisor independente, SMTP.

## Home editorial (30/12/2026, branch `claude/home-editorial-web`, aguarda revisão)
- Ordem: revista, pedal, garagem, explorar, serviços. A escolha da capa está em `lib/editorial.ts`; os desenhos, em `components/revista/Ilustracao.tsx`.
- Matéria nova em `content/artigos.ts` entra na capa sozinha pela data. Tema "Compra" só abre se não houver outro.
- Falta: conteúdo novo (as seis matérias são de 15/12) e fotografia licenciada, se o fundador quiser foto no lugar de ilustração.
- Data oficial: 20/01/2027, pela ordem executiva de 30/12/2026.

## Depende do fundador
1. ~~DNS no Registro.br~~ Feito: www.pedalnexo.com.br abre o site (conferido em 16/12/2026).
2. **Endereço do site no Supabase** (Authentication > URL Configuration): Site URL `https://www.pedalnexo.com.br` e redirect `https://www.pedalnexo.com.br/entrar`. Sem isso o link do e-mail de confirmação aponta para o lugar errado.
3. **Criar a conta do fundador** em `/entrar` com o e-mail autorizado e abrir `/controle`.
4. **Chaves da Shopee:** afiliado aprovado em https://affiliate.shopee.com.br, menu Open API. Colar em Supabase > Edge Functions > Secrets como `SHOPEE_APP_ID` e `SHOPEE_SECRET`. A loja enche sozinha na rodada seguinte.
   **Mercado Livre:** conta criada em 16/12/2026, site cadastrado como canal, etiqueta `pedalnexo` criada. Termos (https://www.mercadolivre.com.br/ajuda/30228, lidos em 16/12/2026):
   - 4.4(c): proibido coletar dados do site por meio automatizado. Nome, preço e link entram à mão pelo fundador. Não usar agente nem script para isso.
   - 1.8: link como foi gerado, com o Mercado Livre identificado no botão.
   - 1.5: não promover usado nem seminovo. Perguntar ao suporte se a área `/usadas` do site é problema antes de publicar o primeiro link.
   - 2.2: sem licença geral para usar imagens deles. Publicar sem foto do anúncio até haver autorização.
   - 5.4: só informação que está no anúncio. Compra precisa ocorrer em 24 horas.
5. **Serviço de e-mail (SMTP) com o domínio verificado.** Trava a comunidade e as usadas: sem isso só o fundador consegue confirmar conta. NÃO desligar a confirmação de e-mail no Supabase para contornar: o painel reconhece o fundador pelo e-mail confirmado, e qualquer pessoa poderia se cadastrar com o e-mail dele.
6. **Razão social ou nome do responsável** na política de privacidade, exigência da LGPD.
7. Pesquisa de marca no INPI.
8. **Plano Pro da Vercel (US$ 20/mês) antes de ativar links de afiliado.** O plano Hobby só permite uso não comercial.
9. Dar ao conector da Vercel acesso ao projeto `pedalnexo`; hoje ele só enxerga o `emporio-dom-cunha`.

DNS: `pedalnexo.com.br` A 76.76.21.21; `www` CNAME cname.vercel-dns.com.

## Buscador de bike (`/achar-bike`)
- Pronto: tipo, orçamento, altura, tamanho, busca de bicicletarias por localização ou cidade.
- Ofertas aparecem quando o catálogo tiver bicicletas, o que depende das chaves da Shopee. Hoje a única loja com adaptador é a Shopee.
- Bicicletarias vêm do OpenStreetMap pela instância da Private.coffee. A rotina tenta de hora em hora até conseguir, depois uma vez por semana. Conferir `execucoes` e `select count(*) from pontos`.
- Não usar o servidor overpass-api.de: ele pede que rotinas automáticas não o usem.

## Comunidade (`/comunidade`) e usadas (`/usadas`)
- Pronto: perfil, mural com fotos, curtida, comentário, anúncio grátis de 60 dias, denúncia, fila de moderação em `/controle` > Comunidade, limpeza de fotos.
- Regras no banco testadas em transação desfeita (24 verificações). Telas testadas com dados simulados. Falta o teste real com uma conta, que depende do SMTP.
- Armazenamento grátis do Supabase: 1 GB. Acompanhar.
- Pedir a um advogado a revisão dos termos, por causa do Marco Civil, da LGPD e do ECA Digital.

## Furtos (`/furtos`)
- Pronto: registro com boletim, consulta por número de série, aviso ao dono, bike recuperada, ligação com as usadas e com a garagem.
- Depois do SMTP: avisar o dono por e-mail quando alguém viu a bike. Hoje ele só vê ao entrar em `/furtos/registrar`.

## Próximo passo técnico
Adaptador do Mercado Livre (preço e disponibilidade) assim que houver credencial; depois e-mail transacional; depois MFA na conta do fundador.

## Testes
- No ar em 15/12/2026, em pedalnexo.vercel.app: 19 endereços respondem 200, inexistentes dão 404, formulário grava no banco, painel fechado para visitante, 7 rotinas executadas sem falha.
- Ainda não testado no ar: entrada do fundador no painel e confirmação de conta por e-mail.
- `npm test`: 29 testes, aprovados.
- Banco: permissões de visitante, usuário e fundador, limite de envios, consentimento, oferta vencida e emergência, aprovados em transação desfeita.
- Interface: planejador, garagem, GPX, formulário, conta e todas as abas do painel, com dados simulados.
