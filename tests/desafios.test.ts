import { test } from "node:test";
import assert from "node:assert/strict";
import { desafiosDoMes } from "../lib/desafios.ts";
const p = (id: string, inicio: string, m: number) => ({ id, inicio, distancia_m: m }), agora = new Date("2027-01-15T12:00:00Z");
test("desafios: soma o mês de São Paulo, sem repetir nem contar futuro", () => {
  const r = desafiosDoMes([p("a", "2027-01-01T02:59:59Z", 9000), p("b", "2027-01-01T03:00:00Z", 30000), p("b", "2027-01-01T03:00:00Z", 30000), p("c", "2027-01-20T12:00:00Z", 9000), p("d", "2027-01-02T12:00:00Z", 25000), p("e", "2027-01-03T12:00:00Z", 900), p("f", "x", 5000)], agora);
  assert.deepEqual(r, [{ id: "distancia", feito: 55.9, meta: 100, completo: false }, { id: "dias", feito: 2, meta: 4, completo: false }]);
});
test("desafios: vazio, meta batida e completo", () => {
  assert.equal(desafiosDoMes([], agora)[0].meta, 50);
  assert.equal(desafiosDoMes([p("a", "2027-01-02T12:00:00Z", 50000)], agora)[0].meta, 100);
  assert.deepEqual(desafiosDoMes([p("a", "2027-01-02T12:00:00Z", 450000)], agora)[0], { id: "distancia", feito: 450, meta: 400, completo: true });
});
