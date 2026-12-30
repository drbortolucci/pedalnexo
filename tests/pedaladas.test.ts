import { test } from "node:test";
import assert from "node:assert/strict";
import { kmAtual, velocidadeMedia, type Pedalada } from "../lib/pedaladas.ts";
const b = { id: "b1", km: 100, kmEm: "2026-12-30T10:00:00Z", em: "2026-12-30T12:00:00Z" };
const p = (id: string, x: Partial<Pedalada> = {}): Pedalada => ({ id, bicicleta_id: "b1", inicio: "2026-12-30T11:00:00Z", duracao_s: 3600, distancia_m: 20000, ...x });
test("odômetro: soma só o que veio depois da leitura, da própria bike e uma vez", () => {
  assert.equal(kmAtual(b, []), 100);
  assert.equal(kmAtual(b, [p("1"), p("1"), p("2", { distancia_m: 5250 })]), 125.3);
  assert.equal(kmAtual(b, [p("1", { inicio: "2026-12-30T09:59:00Z" }), p("2", { bicicleta_id: "b2" }), p("3", { bicicleta_id: null })]), 100);
});
test("odômetro: bike antiga sem data de leitura usa a última edição; data ruim não soma", () => {
  assert.equal(kmAtual({ id: "b1", km: 100, em: b.em }, [p("1"), p("2", { inicio: "2026-12-30T13:00:00Z" })]), 120);
  assert.equal(kmAtual({ id: "b1", km: 100, em: "" }, [p("1")]), 100);
  assert.equal(kmAtual(b, [p("1", { inicio: "ontem" }), p("2", { distancia_m: Number.NaN })]), 100);
});
test("velocidade média não divide por zero", () => { assert.equal(velocidadeMedia(p("1")), 20); assert.equal(velocidadeMedia(p("1", { duracao_s: 0 })), 0); });
