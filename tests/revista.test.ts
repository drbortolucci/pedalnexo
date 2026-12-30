import test from "node:test";
import assert from "node:assert/strict";
import { ARTIGOS } from "../content/artigos.ts";
import { filtrar, relacionados } from "../lib/revista.ts";

test("rotas únicas, resumos, estrutura editorial e relacionados", () => {
  assert.equal(new Set(ARTIGOS.map(a => a.slug)).size, ARTIGOS.length);
  for (const a of ARTIGOS) {
    assert.match(a.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(a.resumo && a.texto.includes("## "));
    const outros = relacionados(ARTIGOS, a);
    assert.equal(outros.length, 3);
    assert.ok(outros.every(x => x.slug !== a.slug));
  }
});
test("busca ignora acentos, ordem, caixa e espaços extras", () => {
  assert.deepEqual(filtrar(ARTIGOS, "  OFICINA  orcamento  ", "Manutenção").map(a => a.slug), ["pedido-orcamento-oficina"]);
  assert.ok(filtrar(ARTIGOS, "manutencao", "").length >= 2);
});
test("tema, tags, busca vazia e sem resultado", () => {
  assert.equal(filtrar(ARTIGOS, "   ", "").length, ARTIGOS.length);
  assert.equal(filtrar(ARTIGOS, "GPX", "Compra").length, 0);
  assert.equal(filtrar(ARTIGOS, "privacidade", "Tecnologia")[0].slug, "gpx-antes-de-compartilhar");
  assert.equal(filtrar(ARTIGOS, "xxxxx", "").length, 0);
});
