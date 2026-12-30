# Sincronização Web e Android: contrato v1

Estado em 30/12/2026: migração escrita e testada em banco descartável. Aplicada no projeto Supabase `pedalnexo-homologacao` em 30/12/2026. **Não aplicada em produção.** O Android já grava a pedalada neste formato, mas ainda não entra na conta nem envia.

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

## Privacidade
O trajeto mostra onde a pessoa mora. Só o dono lê, não há acesso pelo painel do fundador, e apagar a conta apaga tudo.

## Testes
`npm run test:banco` com um Postgres local. A base é uma réplica mínima da estrutura de produção.

Em `pedalnexo-homologacao` há só `empresas`, `bicicletas` e `pedaladas`. Em 30/12/2026, 15 verificações passaram lá, com contas fictícias desfeitas no fim. A identidade foi simulada no banco: falta testar com login real. As demais tabelas da produção ainda não foram replicadas. Só contas fictícias nesse projeto.
