# Operação

## Publicar
Push na `main` publica na Vercel. Banco: migração pelo Supabase. Ordem: banco primeiro, site em seguida.

## Voltar atrás
Vercel: Deployments > versão anterior > Promote. Banco: nova migração que desfaz; o plano gratuito do Supabase **não tem backup automático** para restaurar.

## Parar tudo
`/ai4nexo` > Automações > Suspender tudo. Uma empresa só: painel dela > Automações.

## Integrações
| Integração | Situação |
|---|---|
| Supabase, Vercel, GitHub | em uso |
| Mercado Livre | API exige aplicação e autorização; link de afiliado é gerado na Central de Afiliados |
| Amazon, Shopee, Magalu, AliExpress | não pesquisadas |
| E-mail, IA, pagamentos | não contratados |

## Testes
- `npm test`: cálculos da PedalNexo e do grupo.
- Isolamento, em transação desfeita, em 15/12/2026: administrador de uma empresa não lê, grava, move, aprova nem resume dados de outra; visitante não vê empresas; suspensão geral para as rotinas. Repetir a cada tabela nova.
- Não testado: carga, recuperação de desastre, entrada real do fundador.

## Custos
Hoje zero. Previsto antes de ter links de afiliado: Vercel Pro, US$ 20 por mês. Domínio já pago por 5 anos.
