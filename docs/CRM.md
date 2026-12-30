# CRM de parcerias

O painel em /controle → Parcerias usa oportunidades e as políticas existentes da empresa. A busca, as etapas e o indicador de conversão atual funcionam no esquema anterior. A taxa mostra a proporção de oportunidades em contratação concluída, onboarding ou ativas no recorte filtrado das últimas 500, não a conversão histórica de uma coorte.

Aplique a migração 20261216193000_crm_historico somente após comparar o esquema e as políticas do projeto com docs/BANCO.md. Confirme chave id inteira, etapa obrigatória, empresa_id, contato e proxima_acao. O projeto mantém as migrações-base no Supabase. Recupere o histórico completo antes de sincronizar. Valide primeiro em homologação com backup restaurável e duas contas de empresas distintas. Se o teste de política abortar a transação, revise o acesso de anon, sem ampliar permissões. O painel só mostra os novos controles nos registros que contêm as colunas da migração.

O pedido no formulário não dá autorização de marketing. Confira UF e plano na fila antes da aprovação. A propagação desses campos por decidir_envio depende da versão da RPC hospedada. Registre UF e origem no painel após a aprovação. A autorização exige identificação de evidência externa pelo protocolo. O registro de oposição é por oportunidade e exige análise individual para reconsentimento. Antes de qualquer campanha, concilie duplicidades e pedidos de privacidade por contato em todas as origens. Não há disparo de mensagens. O histórico registra mudanças de etapa, permissão e origem e se houve mudança de próxima ação, sem replicar endereço de contato ou notas. Remover a oportunidade remove também o histórico vinculado.

## Teste isolado

Em uma cópia temporária do projeto, instale @electric-sql/pglite@0.6.3 com npm install --no-save --package-lock=false e execute node supabase/tests/crm-local.mjs. O banco é efêmero e modela as políticas por empresa. Execute também npm test e npx tsc --noEmit. O teste local não atesta as políticas implantadas no Supabase.

## Reversão

Reverta o commit da interface e mantenha as colunas aditivas e o histórico. Se o gatilho interromper gravações, suspenda mudanças comerciais, preserve o histórico e faça a correção em uma migração posterior. Não descarte dados de consentimento.
