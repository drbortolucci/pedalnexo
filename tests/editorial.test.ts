import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ARQUIVO, ARQUIVO_REFERENCIAS, gerar, gerarReferencias } from "../scripts/revista-app.ts";
import { ARTIGOS, type Artigo } from "../content/artigos.ts";
import { maisUrgente } from "../lib/calculos.ts";
import { cena, minutosLeitura, montarCapa } from "../lib/editorial.ts";
const a = (slug: string, tema: string, data = "2026-12-15"): Artigo => ({ slug, titulo: slug, resumo: "", tema, data, texto: "x" });
test("capa: a mais recente abre e compra não abre enquanto houver outro tema", () => {
  const r = montarCapa([a("compra-nova", "Compra", "2026-12-20"), a("velha", "Preparação"), a("nova", "Manutenção", "2026-12-18")], "2026-12-30");
  assert.equal(r.destaque?.slug, "nova"); assert.deepEqual(r.secundarias.map((x) => x.slug), ["compra-nova", "velha"]);
});
test("capa: só compra ainda abre, vazia não quebra, futura e inválida não aparecem", () => {
  assert.equal(montarCapa([a("c", "Compra")], "2026-12-30").destaque?.slug, "c");
  assert.deepEqual(montarCapa([]), { destaque: null, secundarias: [], demais: [] });
  assert.equal(montarCapa([a("f", "Ajuste", "2027-01-05"), a("i", "Ajuste", "ontem")], "2026-12-30").destaque, null);
});
test("capa com a revista real: seis matérias sem repetir", () => {
  const r = montarCapa(ARTIGOS, "2026-12-30"), l = [r.destaque!, ...r.secundarias, ...r.demais].map((x) => x.slug);
  assert.equal(l.length, 6); assert.equal(new Set(l).size, 6); assert.notEqual(r.destaque!.tema, "Compra");
});
test("ilustração: por matéria, por tema e reserva; leitura nunca é zero", () => {
  assert.equal(cena({ slug: "tamanho-do-quadro", tema: "Compra" }), "quadro"); assert.equal(cena({ slug: "x", tema: "Ajuste" }), "pneu"); assert.equal(cena({ slug: "x", tema: "Tema novo" }), "estrada");
  assert.equal(minutosLeitura(""), 1); assert.equal(minutosLeitura("a ".repeat(600)), 3);
});
test("garagem: mostra o cuidado mais atrasado e ignora dado estragado", () => {
  assert.equal(maisUrgente(null), null); assert.equal(maisUrgente([null, { nome: "x" }, { nome: "y", km: "10" }]), null);
  assert.deepEqual(maisUrgente([{ nome: "MTB", km: 100, feitas: {} }, { nome: "Speed", km: 260, feitas: {} }]), { bike: "Speed", nome: "Limpar e lubrificar a corrente", falta: -60 });
});
test("o aplicativo leva a mesma revista do site (se falhar: npm run revista:app)", () => { assert.equal(readFileSync(ARQUIVO, "utf8"), gerar()); assert.equal(readFileSync(ARQUIVO_REFERENCIAS, "utf8"), gerarReferencias()); });
