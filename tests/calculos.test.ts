import { test } from "node:test";
import assert from "node:assert/strict";
import { cenario, lerPreco, lerTabela, planejar, proximas, resumirRota, simular, velocidade, BASE } from "../lib/calculos.ts";

test("o cenário base reproduz o modelo de referência de cerca de R$ 50 mil", () => {
  const s = simular(BASE);
  assert.ok(Math.abs(s.total - 49990) < 50, String(s.total));
  assert.equal(s.linhas["Assinaturas de oficinas"], 9990);
  assert.equal(s.linhas["Comissão de serviços"], 6000);
  assert.equal(s.cliques, 41700);
  assert.ok(simular(cenario(0.4)).total < s.total && simular(cenario(1.5)).total > s.total);
});
test("comissão ou conversão zerada não gera divisão por zero", () => {
  const s = simular({ ...BASE, comissao: 0, conversao: 0 });
  assert.equal(s.cliques, 0); assert.equal(s.equilibrioVendas, 0);
});
test("planejador: calor pede mais água, pedal curto dispensa carboidrato", () => {
  assert.ok(planejar(40, 800, 33, "mtb").agua > planejar(40, 800, 15, "mtb").agua);
  assert.equal(planejar(10, 50, 22, "mtb").carbo, 0);
});
test("50x11 a 90 rpm em roda de 2,105 m dá cerca de 51,7 km/h", () => assert.ok(Math.abs(velocidade(50, 11, 90, 2.105) - 51.67) < 0.1));
test("rota: um grau de latitude tem cerca de 111 km e ruído de GPS não vira subida", () => {
  const r = resumirRota([{ lat: -23, lon: -45, ele: 600 }, { lat: -23.5, lon: -45, ele: 603 }, { lat: -24, lon: -45, ele: 600 }]);
  assert.ok(Math.abs(r.km - 111.2) < 0.2); assert.equal(r.subida, 0);
  assert.equal(resumirRota([{ lat: 0, lon: 0, ele: 100 }, { lat: 0, lon: 0.01, ele: 180 }, { lat: 0, lon: 0.02, ele: 90 }]).subida, 80);
});
test("manutenção vencida aparece primeiro", () => {
  const p = proximas(1200, { "corrente-lub": 1150 });
  assert.equal(p[0].estado, "vencida"); assert.equal(p.find((x) => x.id === "corrente-lub")!.falta, 150);
});
test("importação aceita preço brasileiro e colunas com acento", () => {
  assert.equal(lerPreco("R$ 1.299,90"), 1299.9); assert.equal(lerPreco("1299.90"), 1299.9);
  assert.deepEqual(lerTabela("Nome;Preço\nPneu;99,90"), [{ nome: "Pneu", preco: "99,90" }]);
});
