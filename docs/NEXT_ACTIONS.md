# Próximas ações

Atualizado em 15/12/2026.

## Depende do fundador
1. **DNS do domínio** no Registro.br: registros que a Vercel pede (ver abaixo). Sem isso o domínio não abre o site.
2. **Endereço do site no Supabase** (Authentication > URL Configuration): Site URL `https://pedalnexo.com.br` e redirect `https://pedalnexo.com.br/entrar`. Sem isso o link do e-mail de confirmação aponta para o lugar errado.
3. **Criar a conta do fundador** em `/entrar` com o e-mail autorizado e abrir `/controle`.
4. **Programa de afiliados do Mercado Livre:** https://www.mercadolivre.com.br/l/afiliados-home. Sem isso não há comissão.
5. **Serviço de e-mail (SMTP) com o domínio verificado.** Sem isso só o fundador consegue confirmar conta, e o relatório não sai por e-mail.
6. **Razão social ou nome do responsável** na política de privacidade, exigência da LGPD.
7. Pesquisa de marca no INPI.

DNS: `pedalnexo.com.br` A 76.76.21.21; `www` CNAME cname.vercel-dns.com.

## Próximo passo técnico
Adaptador do Mercado Livre (preço e disponibilidade) assim que houver credencial; depois e-mail transacional; depois MFA na conta do fundador.

## Testes
- `npm test`: 7 testes de cálculo, aprovados.
- Banco: permissões de visitante, usuário e fundador, limite de envios, consentimento, oferta vencida e emergência, aprovados em transação desfeita.
- Interface: planejador, garagem, GPX, formulário, conta e todas as abas do painel, com dados simulados.
