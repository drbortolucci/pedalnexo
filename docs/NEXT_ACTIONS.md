# Próximas ações

Atualizado em 15/12/2026.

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

## Candidato integrado de 16/12/2026

- Base f313cff. Instalar com npm ci. Rodar npm test, npm run test:crm, npx tsc --noEmit, npm run build, npx playwright install --with-deps chromium firefox webkit e npm run e2e. Testes de rede regional simulam respostas locais, inclusive falha e troca rápida. Conferir também a prévia com o diretório real.
- A revisão de referências está em lib/agenda-publica.ts e lib/referencias.ts. Revalidar datas, distâncias e clubes na fonte antes de cada atualização. A sede não indica largada. As referências não são parceiros. Continuam pendentes a sincronização autorizada com o banco e a atualização automática a partir da fonte.
- CRM em docs/CRM.md. Validar em projeto de homologação antes de aplicar o SQL. Confirmar SMTP, DKIM, SPF, MX e DMARC e testar cadastro e recuperação com dois usuários de teste. Manter links comerciais desligados até concluir os itens do fundador.
- Sem aprovação para lançamento comercial enquanto houver dependências abertas. Para voltar, reimplantar a versão anterior na Vercel ou reverter o merge via PR. A migração é independente do deploy. Não apagar histórico nem dados reais.
