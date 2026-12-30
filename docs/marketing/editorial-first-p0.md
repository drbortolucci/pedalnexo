# P0 — Home editorial primeiro (#17)
Rascunho interno, substitui a hierarquia/copy de ciclista em launch-copy-and-qa.md. Não publicar. Direção CEO: #14 comentário 8217465681. Base observada UX b98aa22902aa1daafd6bae9868a62a7b515ec363; não é implementação.

## Copy e ordem visual
1. Revista PedalNexo — “Inspiração para o seu próximo pedal”. Destaque editorial com imagem licenciada, título, categoria, data e fonte; CTA “Ler matéria”. Leitura pública sem cadastro. Notícias reais ou exemplos marcados como demonstração; nunca inventar atualidade. Estado vazio: “Novas histórias em breve”.
2. “Bora pedalar?” CTA “Registrar pedal”. Explicar localização somente ao iniciar; recusa não bloqueia revista. Sem prometer mapa/sync antes de homologar.
3. “Minha garagem” — “Organize suas bikes e acompanhe os cuidados”. CTA “Adicionar bike” se disponível; manutenção contextual, sem induzir compra.
4. “Explore o ciclismo” — trilhas, agenda, grupos e desafios conforme disponibilidade comprovada. Não exibir CTA inoperante como recurso pronto.
5. “Quando precisar, encontre ajuda” — oficinas, peças e marketplace secundários, preço e condições transparentes. Identificar links externos. Sem oferta fictícia.

## Jornadas e aceite
Visitante sem intenção de compra: abrir app → ler matéria → voltar à home sem login/compra. Ciclista: home → iniciar pedal → negar/aceitar permissão → finalizar → garagem; testar persistência e estados vazios. Oficina: explorar → cadastro web → confirmação → retorno; não prometer leads. Capturar PNG/XML limpos por SHA, hash APK, API e passos; validar ausência de overlay e pacote correto. Testar texto ampliado, leitor de tela, contraste, alvos de toque e retorno. Sem dados reais de usuários, usar fixtures identificadas. Defeito alto se a home volta a priorizar compra/serviço ou bloqueia leitura pública. Nota ponderada: usabilidade 25%, identidade 20%, apelo 20%, conversão 20%, consistência/acessibilidade 15%; >=9, zero altos/críticos, todos critérios com evidência. Não confundir revisão automatizada com aceite humano.

## Growth
Hipóteses: leitura editorial aumenta retorno; registro de pedal aumenta frequência; garagem cria demanda contextual. Instrumentar, após aprovação LGPD, eventos article_open, article_complete, ride_start, ride_finish, garage_add, service_click, workshop_signup_complete e commission_confirmed; IDs deduplicados, sem GPS bruto em analytics. Medir D1/D7 por coorte, conclusão de leitura, ativação de pedal/garagem, conversão de oficina e comissão líquida. Sem metas de taxa inventadas; baseline inexistente. Meta R$20 mil/mês comissão, não previsão. Nenhuma publicação, gasto ou produção autorizados.
