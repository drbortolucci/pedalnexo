# Arquitetura

## Diagnóstico da PedalNexo
- **Bom:** páginas leves, banco com acesso por linha, rotinas fora do computador do fundador, testes de cálculo.
- **Limites:** sem lockfile (o ambiente de construção não acessa o npm), sem ambiente de homologação, tela testada com dados simulados, sem e-mail.

## Motores
| Motor | Existe | Falta |
|---|---|---|
| Comércio | catálogo, importação, preço, histórico, clique, derrubada de oferta vencida | conversão e comissão automáticas, outros marketplaces |
| Serviços | diretório, orçamento, avaliação, nota | agenda, conciliação |
| Parceiros | proposta, CRM | portal, contrato |
| Conteúdo | guias no código | editor, rascunho com IA, newsletter |
| Comunidade | conta, grupos, eventos, moderação | perfil, notificação |
| Financeiro | lançamentos, DRE, projeção, consolidado | conciliação por arquivo |
| Governança | permissão por empresa, auditoria, aprovação, emergência | MFA |
| Geográfico, Inteligência, Assinaturas | nada | tudo |
| Growth | contagem de visitas | funil, teste A/B |

## Multiempresa
- Tabela `empresas`; `empresa_id` em todo dado de negócio.
- `empresas_permitidas()` diz quais empresas a pessoa administra. As políticas do banco usam essa lista para ler e gravar.
- Membro de `ai4nexo` alcança todas. Os membros ficam em `interno.membros`, fora da API.
- O consolidado do grupo só recebe somas e contagens, nunca dado pessoal.

## Decisões
1. **Um banco para negócios irmãos de consumo; banco próprio para LicitaAI, SeniorNexo e qualquer um com dado de cliente empresarial ou de saúde.** Custo baixo onde o risco é baixo.
2. **Login:** no banco compartilhado, o cadastro de usuários do Supabase é único. Antes de a segunda marca de consumo aceitar contas, decidir entre projeto separado ou conta única informada ao usuário. Até lá, não abrir cadastro em outra marca.
3. **Sem monorepo agora.** Há um aplicativo só. A migração acontece quando a segunda empresa passar da fase 2: `apps/pedalnexo`, `apps/<nova>` e `packages/` com `components/controle`, `components/grupo`, `lib` e os formulários.
4. **Painel do grupo dentro do app da PedalNexo**, em `/ai4nexo`, fechado e fora dos buscadores. Muda de casa junto com o monorepo.
5. **Marca em um lugar só:** `EMPRESA` e `MARCA`, em `lib/config.ts`.
6. **`empresa_id` tem valor padrão `pedalnexo`** para não quebrar o site no ar. Remover esse padrão antes do segundo aplicativo, para nenhum dado cair na empresa errada.
