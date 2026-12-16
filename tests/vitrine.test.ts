import { test } from "node:test";
import assert from "node:assert/strict";
import type { Produto } from "../lib/tipos.ts";
import { condicaoNova, departamentos, exibirDepartamentos, filtrarCatalogo, inicial, linkShopee, publicavel } from "../lib/vitrine.ts";

const a: Produto = {
  id: 1, nome: "Óculos para ciclismo", categoria: "oculos", marca: "Exemplo", slug: "oculos",
  loja: "mercado_livre", link_afiliado: "https://meli.la/amostra", status: "ativo", condicao: "novo",
  preco: 119.90, preco_verificado_em: "2026-12-16T10:00:00Z", vendas: 100, avaliacao: null,
  imagem_url: null, resumo: null
};
const b: Produto = { ...a, id: 2, slug: "ar", nome: "Bomba de ar", categoria: "ferramentas", loja: "shopee", link_afiliado: "https://s.shopee.com.br/amostra", preco: 80, vendas: 200 };
const ids = (f: Partial<typeof inicial>) => filtrarCatalogo([a, b], { ...inicial, ...f }).map(p => p.id);

test("departamentos permanecem desativados até configuração explícita", () => {
  assert.equal(departamentos.length, 10);
  assert.equal(new Set(departamentos.map(([, c]) => c)).size, 10);
  for (const [, c] of departamentos) assert.match(c, /^[A-Za-z0-9]{7}$/);
  for (const v of [undefined, "", "false", "1"]) assert.equal(exibirDepartamentos(v), false);
  assert.equal(exibirDepartamentos("true"), true);
});
test("Mercado Livre aceita apenas novos e recusa condição ambígua informada", () => {
  assert.ok(publicavel(a));
  assert.ok(!publicavel({ ...a, condicao: "usado" }));
  for (const c of ["", "usado", "Seminova", "recondicionado"]) assert.ok(!condicaoNova(c));
  assert.ok(condicaoNova(" NOVA "));
});
test("itens inativos, sem preço ou sem data válida não são exibidos", () => {
  assert.ok(publicavel(b));
  for (const patch of [{ status: "revalidar" }, { status: "inativo" }, { preco: 0 }, { preco: NaN }, { preco_verificado_em: "" }] as const)
    assert.ok(!publicavel({ ...b, ...patch }));
});
test("destino deve corresponder à loja e usar HTTPS", () => {
  assert.ok(!publicavel({ ...a, link_afiliado: b.link_afiliado }));
  assert.ok(!publicavel({ ...b, link_afiliado: a.link_afiliado }));
  assert.ok(!linkShopee("http://shopee.com.br/amostra"));
  assert.ok(!linkShopee("https://outra.example/shopee.com.br/amostra"));
});
test("busca aceita termos em qualquer ordem, espaços e acentos", () => {
  assert.deepEqual(ids({ q: " exemplo  OCULOS " }), [1]);
  assert.deepEqual(ids({ q: "manutencao" }), [2]);
  assert.deepEqual(ids({ q: "sem resultado" }), []);
});
test("categoria, orçamento inclusivo, loja e ordem combinam sem alterar a fonte", () => {
  assert.deepEqual(ids({ cat: "oculos", teto: "119,90" }), [1]);
  assert.deepEqual(ids({ teto: "119.89", loja: "mercado_livre" }), []);
  assert.deepEqual(ids({ teto: "0" }), []);
  assert.deepEqual(ids({ ord: "maior" }), [1, 2]);
  assert.deepEqual(ids({ ord: "menor" }), [2, 1]);
  assert.deepEqual(ids({}), [2, 1]);
});
