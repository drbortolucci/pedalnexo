import { test } from "node:test";
import assert from "node:assert/strict";
import { melhores, tamanho } from "../lib/bike.ts";
import { ler } from "../supabase/functions/lojas/index.ts";
import type { Produto } from "../lib/tipos.ts";
const p = (m: object) => ({ categoria: "gravel", preco: 5000, avaliacao: 4.9, vendas: 100, ...m }) as Produto;
test("a melhor oferta respeita tipo, orçamento e peso das vendas", () => {
  const r = melhores([p({ id: 1, avaliacao: 5, vendas: 20 }), p({ id: 2, avaliacao: 4.9, vendas: 2000 }), p({ id: 3, preco: 9000 }), p({ id: 4, categoria: "mtb" })], "gravel", 6000);
  assert.deepEqual(r.map((x) => x.id), [2, 1]);
});
test("tamanho: meio da faixa dá um, beirada dá dois", () => { assert.deepEqual(tamanho(172), { t: "M", perto: null }); assert.deepEqual(tamanho(176), { t: "M", perto: "L" }); assert.deepEqual(tamanho(168), { t: "M", perto: "S" }); assert.equal(tamanho(205).t, "XXL"); });
test("mapa: cada loja herda o estado da área e loja sem nome fica fora", () => {
  const r = ler([{ type: "area", id: 1, tags: { "ISO3166-2": "BR-SP" } }, { type: "node", id: 5, lat: -23, lon: -45, tags: { name: "Loja A", website: "lojaa.com.br" } }, { type: "node", id: 6, lat: 1, lon: 1, tags: {} }, { type: "area", id: 2, tags: { "ISO3166-2": "BR-MG" } }, { type: "way", id: 7, center: { lat: -22, lon: -46 }, tags: { name: "Loja B", "service:bicycle:repair": "yes" } }]);
  assert.deepEqual(r.map((x) => [x.nome, x.uf, x.site, x.conserta]), [["Loja A", "SP", "https://lojaa.com.br", null], ["Loja B", "MG", null, true]]);
});
