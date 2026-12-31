# Sincronização Web e Android: contrato v1

Estado em 30/12/2026: migração escrita e testada em banco descartável. Aplicada no projeto Supabase `pedalnexo-homologacao` em 30/12/2026. **Não aplicada em produção.** O Android entra na conta, envia e recebe (`mobile/.../Sync.kt`). O APK de teste aponta para a homologação; a versão final fica sem conta até receber o endereço de produção (`-PsupabaseUrl`, `-PsupabaseKey`).

## Identidade
- Conta: a mesma do site (Supabase Auth). O aplicativo usa a chave publicável e o token da pessoa, nunca `service_role`.
- Bicicleta: `bicicletas.id`, criado no aparelho. Pedalada: `pedaladas.id`, criado no aparelho ao iniciar.

## Envio
`sincronizar_pedaladas(p_itens, p_empresa)`, até 100 por vez. Exemplo de item em `mobile/.../RideStore.kt`.

| Resposta | O que o aparelho faz |
|---|---|
| gravada, igual | marca como enviada |
| antiga | baixa a versão do servidor |
| excluida | apaga a cópia local |
| bicicleta_ausente | envia a bicicleta e repete |
| invalida | guarda e avisa, não repete sozinho |
| recusada | o identificador é de outra conta: não repete |

- Repetir o envio é seguro. Vale a versão com `atualizado_em` mais novo; a data não passa do relógio do servidor.
- Excluir manda `excluida: true` com os mesmos campos obrigatórios. Apaga trajeto e distância e é definitivo.
- Ordem: bicicletas antes de pedaladas.

## Quilometragem da bike
Não é somada no banco. `kmAtual` (`lib/pedaladas.ts`) = leitura do odômetro (`dados.km`, feita em `dados.kmEm`) + pedaladas iniciadas depois dela. O Android deve usar a mesma conta.

## No Android
- Bicicletas: vale o maior `em`. Uma bike que já esteve na conta e sumiu de lá foi removida em outro aparelho, então sai daqui também. A pedalada fica, sem bike.
- Cada conta tem sua pasta no aparelho. Ao entrar, o que foi feito sem conta passa para ela. Sair não apaga: os dados voltam ao entrar de novo.
- Entrar e sair ficam bloqueados durante o pedal.
- Sincroniza ao entrar, ao finalizar, ao mudar a garagem, ao abrir o app (a cada 5 minutos) e pelo botão. Não sincroniza com o app fechado.

## Foto da bike
- Armazenamento privado `garagem`, migração `20261231130000_fotos_da_garagem.sql`. Aplicada na homologação em 31/12/2026, **não em produção**.
- `dados.fotoEm` guarda a data da foto. O arquivo fica em `<usuário>/<bike>/<dígitos de fotoEm>`: versão nova tem nome novo, então dois aparelhos nunca trocam uma foto pela outra.
- O arquivo sobe por último no Android, e a bike continua sincronizada se a foto falhar. Até 1 MB, 1600 px, sem metadados da câmera, até 10 versões por bike. As antigas são apagadas após o envio.
- Apagar a conta ou a bike deixa o arquivo para a limpeza diária: `fotos_garagem_sem_uso()` lista o que tem mais de um dia sem uso e a função `supabase/functions/fotos` apaga. **Antes de produção:** aplicar as duas migrações de fotos e publicar essa função. O SQL está testado; a função publicada ainda não rodou em nenhum ambiente.
- `pode_guardar_foto` aparece no consultor de segurança por ser SECURITY DEFINER. É esperado: só responde sobre a própria conta.

## Privacidade
O trajeto mostra onde a pessoa mora. Só o dono lê, não há acesso pelo painel do fundador, e apagar a conta apaga tudo.

## Testes
`.github/workflows/android-sync-e2e.yml` roda o app no emulador contra um Supabase local, com login real e duas contas fictícias.

`npm run test:banco` com um Postgres local. A base é uma réplica mínima da estrutura de produção.

Em `pedalnexo-homologacao` há só `empresas`, `bicicletas` e `pedaladas`. Em 30/12/2026, 15 verificações passaram lá, com contas fictícias desfeitas no fim. A identidade foi simulada no banco: falta testar com login real. As demais tabelas da produção ainda não foram replicadas. Só contas fictícias nesse projeto.
