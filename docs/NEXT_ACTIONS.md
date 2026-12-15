# Próximas ações

Atualizado em 15/12/2026.

## Depende do fundador
1. **Domínio na Vercel e no Registro.br:** no projeto `pedalnexo`, Settings > Domains, adicionar `pedalnexo.com.br` e copiar os registros pedidos para o DNS do Registro.br. Sem isso só `pedalnexo.vercel.app` funciona.
2. **Endereço do site no Supabase** (Authentication > URL Configuration): Site URL `https://pedalnexo.com.br` e redirect `https://pedalnexo.com.br/entrar`. Sem isso o link do e-mail de confirmação aponta para o lugar errado.
3. **Criar a conta do fundador** em `/entrar` com o e-mail autorizado e abrir `/controle`.
4. **Programa de afiliados do Mercado Livre:** https://www.mercadolivre.com.br/l/afiliados-home. Sem isso não há comissão.
5. **Serviço de e-mail (SMTP) com o domínio verificado.** Sem isso só o fundador consegue confirmar conta, e o relatório não sai por e-mail.
6. **Razão social ou nome do responsável** na política de privacidade, exigência da LGPD.
7. Pesquisa de marca no INPI.
8. **Plano Pro da Vercel (US$ 20/mês) antes de ativar links de afiliado.** O plano Hobby só permite uso não comercial.
9. Dar ao conector da Vercel acesso ao projeto `pedalnexo`; hoje ele só enxerga o `emporio-dom-cunha`.

DNS: `pedalnexo.com.br` A 76.76.21.21; `www` CNAME cname.vercel-dns.com.

## Próximo passo técnico
Adaptador do Mercado Livre (preço e disponibilidade) assim que houver credencial; depois e-mail transacional; depois MFA na conta do fundador.

## Testes
- No ar em 15/12/2026, em pedalnexo.vercel.app: 19 endereços respondem 200, inexistentes dão 404, formulário grava no banco, painel fechado para visitante, 7 rotinas executadas sem falha.
- Ainda não testado no ar: entrada do fundador no painel e confirmação de conta por e-mail.
- `npm test`: 7 testes de cálculo, aprovados.
- Banco: permissões de visitante, usuário e fundador, limite de envios, consentimento, oferta vencida e emergência, aprovados em transação desfeita.
- Interface: planejador, garagem, GPX, formulário, conta e todas as abas do painel, com dados simulados.
