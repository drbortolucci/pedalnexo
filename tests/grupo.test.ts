import { test } from "node:test";
import assert from "node:assert/strict";
import { CRITERIOS, empresasPara, fluxoDescontado, pontuar, preenchido, projetar, reuso, type Criterio, type Nota } from "../lib/grupo.ts";
const PLANO = { receita: 0, ticket: 100, churn: 5, variavel: 20, fixo: 2000, investimento: 5000, cac: 60, rampa: 24 };
const todas = (nota: number, risco: number, base: Nota["base"] = "verificado") => (Object.keys(CRITERIOS) as Criterio[]).map((criterio) => ({ criterio, nota: criterio === "risco" ? risco : nota, base, evidencia: "teste" }));
test("os pesos do Venture Score somam 100", () => assert.equal(Object.values(CRITERIOS).reduce((a, c) => a + c[1], 0), 100));
test("risco alto reduz a pontuação e hipótese derruba a confiança", () => {
  assert.equal(pontuar(todas(10, 0)).total, 100); assert.equal(pontuar(todas(10, 10)).total, 95);
  assert.equal(pontuar(todas(8, 2)).confianca, "Alta"); assert.equal(pontuar(todas(8, 2, "hipotese")).confianca, "Baixa");
});
test("sem todas as notas não há pontuação", () => assert.deepEqual(pontuar(todas(9, 1).slice(1)), { total: null, confianca: null, faltam: 1 }));
test("projeção: conta de padaria confere", () => {
  const r = projetar({ ...PLANO, receita: 10000, ticket: 100, churn: 5, variavel: 20, fixo: 2000, cac: 60 });
  assert.equal(r.clientes, 100); assert.equal(Math.round(r.resultado), 10000 * 0.8 - 2000 - 100 * 0.05 * 60);
  assert.equal(Math.round(r.equilibrio!), Math.round(2000 / 0.77)); assert.equal(r.ltv, 1600); assert.ok(r.capital >= 5000 && r.payback! > 1);
});
test("negócio que perde dinheiro não tem payback nem equilíbrio falso", () => {
  assert.equal(projetar({ ...PLANO, receita: 500 }).payback, null);
  assert.equal(projetar({ ...PLANO, receita: 10000, ticket: 10, cac: 400 }).equilibrio, null);
});
test("marcos: portfólio hipotético soma 380 mil e não chega a 500 mil", () => {
  const p = [50, 50, 40, 40, 40, 30, 30, 30, 30, 20, 20].map((x) => x * 1000);
  assert.equal(p.reduce((a, b) => a + b), 380000); assert.equal(empresasPara(50000, p), 1); assert.equal(empresasPara(100000, p), 2); assert.equal(empresasPara(500000, p), null);
});
test("fluxo descontado sem crescimento equivale à perpetuidade", () => { assert.equal(Math.round(fluxoDescontado(100, 0, 20, 0)!), 500); assert.equal(fluxoDescontado(100, 0, 5, 5), null); });
test("reuso conta motor parcial pela metade", () => { assert.equal(reuso(["comercio", "servicos"]), 75); assert.equal(reuso(["inteligencia"]), 0); });
test("empresa só com a receita imaginada não é projetada", () => { assert.equal(preenchido({ receita: 50000 }), false); assert.equal(preenchido({ ...PLANO, receita: 50000 }), true); });
