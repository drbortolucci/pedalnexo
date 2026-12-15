# Banco e automações

Projeto Supabase `pedalnext` (ref `gotxjatjajvtwzpfsmwl`, São Paulo). Migrações no histórico do projeto: `fundacao_pedalnexo`, `automacoes_pedalnexo`, `visitas_fuso_sao_paulo`, `multiempresa_estrutura`, `multiempresa_funcoes`, `catalogo_automatico`, `catalogo_preserva_cliques`, `lojas_fisicas_osm`, `lojas_tentar_de_hora_em_hora`, `comunidade_e_usadas`, `registro_de_furtos`.

Cada negócio tem `empresa_id`. `empresas`, `criterios` e `notas_score` são do grupo.

| Tabela | Uso | Quem lê |
|---|---|---|
| produtos, precos_historico | catálogo e radar | todos, só itens ativos |
| locais | oficinas, grupos, eventos, trilhas | todos, só ativos |
| envios | formulários à espera de decisão | fundador |
| avaliacoes | notas, moderadas antes de valer | autor e fundador |
| bicicletas | garagem | dono |
| pessoas, posts, comentarios, curtidas | comunidade | todos veem o que está ativo; curtida só o autor |
| anuncios | bikes usadas. A coluna `whatsapp` não é legível pela API: sai por `contato_anuncio`, até 20 por dia | todos, só ativos e no prazo |
| furtos | sempre moderados. `serie` e `boletim` não são legíveis pela API; consulta por `consultar_serie` (30 por hora por IP) | todos, ativos e recuperadas |
| avistamentos | avisos ao dono, por `avisar_dono` | só o dono do registro |
| denuncias | três pendentes tiram do ar | fundador, por `fila_comunidade` |
| oportunidades, lancamentos | CRM e financeiro | fundador |
| visitas, cliques, indicadores, relatorios | medição | fundador |
| automacoes, execucoes, auditoria, config | operação | fundador |

Administrador = e-mail confirmado que consta em `interno.membros` (esquema fora da API). Membro de `ai4nexo` alcança todas as empresas.

## Rotinas (pg_cron, em UTC; horário abaixo de São Paulo)
| Rotina | Quando | Nível |
|---|---|---|
| consolidar | 00h05 | 3 |
| rankings | 00h20 | 3 |
| eventos | 00h30 | 3 |
| privacidade | 02h00 | 3 |
| ofertas | a cada 6 h | 3 |
| lojas_fisicas | semanal, com nova tentativa a cada hora se falhar (função `supabase/functions/lojas`, OpenStreetMap) | 3 |
| fotos_sem_uso | 02h20 (função `supabase/functions/fotos`) | 3 |
| catalogo | a cada 6 h (função `supabase/functions/catalogo`, API oficial da Shopee) | 3 |
| otimizacao | segunda 05h00 | 3 |
| relatorio | 06h00 | 3 |
| grupo_diario | 06h05 | 3 |
| grupo_comite | segunda 06h10 | 3 |

Todas passam por `interno.rodar`, que respeita o botão de emergência, o liga/desliga de cada uma e registra o resultado.
Os avisos de "SECURITY DEFINER" do Supabase são esperados: as funções públicas validam a entrada e as do fundador conferem `sou_admin()`.

## Comunidade
- Primeira publicação de cada pessoa fica `pendente`. Aprovada por `moderar`, a pessoa vira `confiavel` e as próximas saem na hora. Recusa desfaz.
- Anúncio com `serie` igual à de um furto aberto vai para a fila, mesmo de pessoa confiável. Aprovar um furto tira do ar o anúncio com a mesma série.
- Bloqueio fica em `interno.bloqueados` e vale mesmo se a pessoa apagar e recriar o perfil.
- Fotos no bucket público `pedalnexo`, pasta = id do usuário, até 1 MB, 60 por dia.
- `interno.comunidade_log` guarda IP por seis meses (Marco Civil, art. 15).

## Nota das oficinas
Média bayesiana: (5 × média geral + soma das notas) ÷ (5 + quantidade). Só contam avaliações aprovadas.
