import { test } from "node:test";
import assert from "node:assert/strict";
import { celular, filtrarUsadas, haQuanto, type Anuncio } from "../lib/comunidade.ts";
test("celular aceita formatos comuns e recusa fixo", () => { for (const s of ["(12) 99123-4567", "+55 12 99123 4567", "12991234567"]) assert.equal(celular(s), "12991234567"); assert.equal(celular("(12) 3951-1234"), null); assert.equal(celular("999"), null); });
test("tempo em palavras", () => { const n = Date.parse("2026-12-15T12:00:00Z"); assert.equal(haQuanto("2026-12-15T11:59:40Z", n), "agora"); assert.equal(haQuanto("2026-12-15T09:00:00Z", n), "há 3 h"); assert.equal(haQuanto("2026-12-14T11:00:00Z", n), "ontem"); assert.equal(haQuanto("2026-12-10T11:00:00Z", n), "há 5 dias"); });
test("filtros das usadas", () => {
  const a = (id: number, categoria: string, uf: string, preco: number, criado_em: string) => ({ id, categoria, uf, preco, criado_em }) as Anuncio, l = [a(1, "mtb", "SP", 3000, "2026-12-01"), a(2, "gravel", "SP", 6000, "2026-12-10"), a(3, "gravel", "MG", 4000, "2026-12-05")];
  assert.deepEqual(filtrarUsadas(l, { tipo: "gravel", uf: "", max: 0, ordem: "barata" }).map((x) => x.id), [3, 2]);
  assert.deepEqual(filtrarUsadas(l, { tipo: "", uf: "SP", max: 5000, ordem: "nova" }).map((x) => x.id), [1]);
});
test("preço no jeito brasileiro", async () => { const { lerPreco } = await import("../lib/calculos.ts"); for (const [s, v] of [["4.500", 4500], ["R$ 12.345,90", 12345.9], ["4500", 4500], ["99.90", 99.9], ["99,90", 99.9]] as const) assert.equal(lerPreco(s), v); });
test("número de série", async () => { const { serie } = await import("../lib/comunidade.ts"); assert.equal(serie("abc-123 45"), "ABC12345"); for (const s of ["", "12", "0000000", "x".repeat(31)]) assert.equal(serie(s), null); });
