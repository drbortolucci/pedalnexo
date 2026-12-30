import test from "node:test";
import assert from "node:assert/strict";
import { cidadesUnicas, corresponde, rotulo, cepValido, resolverCidade, normal } from "../lib/regiao.ts";

for (const [nome, uf] of [["São Paulo", "SP"], ["São José dos Campos", "SP"], ["Jacareí", "SP"], ["Rio de Janeiro", "RJ"], ["Belo Horizonte", "MG"], ["Curitiba", "PR"], ["Florianópolis", "SC"], ["Porto Alegre", "RS"], ["Brasília", "DF"], ["Salvador", "BA"], ["Recife", "PE"], ["Fortaleza", "CE"], ["Manaus", "AM"], ["Belém", "PA"]]) {
  test("Busca regional sem acentos e com espaços: " + nome, () => {
    const cidade = { cidade: nome, uf };
    assert.ok(corresponde(cidade, " " + normal(nome).toUpperCase() + " ", true));
    assert.ok(corresponde(cidade, nome.slice(0, 3)));
    assert.equal(corresponde(cidade, nome + ", XX"), false);
  });
}
test("Uma opção por município e estado, preservando homônimos", () => {
  const base = { cidade: "São José dos Campos", uf: "SP", lojas: 20, lat: -23.2, lon: -45.9 };
  const cidades = cidadesUnicas([{ ...base, cidade: base.cidade + "/SP", lojas: 1 }, base, { ...base, uf: "XX" }]);
  assert.equal(cidades.length, 2);
  assert.equal(rotulo(cidades[0]), "São José dos Campos, SP");
  assert.equal(cidades[0].lojas, 20);
  assert.ok(corresponde(base, "Sao Jose dos Campos/SP", true));
  assert.ok(!corresponde(base, "Jacareí, SP"));
});
test("CEP formatado e entradas inválidas", async () => {
  assert.equal(cepValido("01001-000"), "01001000");
  assert.equal(cepValido("01001000"), "01001000");
  for (const q of ["", "!", "123", "01001-00A", "000000000", "X"]) {
    await assert.rejects(resolverCidade(q, new AbortController().signal));
  }
});
