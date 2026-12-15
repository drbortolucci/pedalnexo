import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { assinar, BUSCAS, buscar, filtrar } from "../supabase/functions/catalogo/index.ts";
import { CATEGORIAS } from "../lib/config.ts";
const n = (m: object) => ({ itemId: 1, productName: "Pneu Bicicleta MTB 29x2.25 Teste", offerLink: "https://s.shopee.com.br/abc", imageUrl: "https://cf.shopee.com.br/file/x", priceMin: "120.5", sales: 300, ratingStar: "4.9", shopName: "x", ...m });
const pneu = BUSCAS.find((b) => b.cat === "pneus")!;
test("toda busca aponta para uma categoria da loja", () => BUSCAS.forEach((b) => assert.ok(CATEGORIAS[b.cat], b.cat)));
test("a assinatura segue a fórmula da Shopee", async () => {
  const h = createHash("sha256").update('123' + 1700000000 + '{"a":"é"}' + "seg").digest("hex");
  assert.equal(await assinar("123", 1700000000, '{"a":"é"}', "seg"), `SHA256 Credential=123, Timestamp=1700000000, Signature=${h}`);
});
test("entra produto bom, com o link de afiliado", () => { const [p] = filtrar([n({})], pneu); assert.equal(p.preco, 120.5); assert.equal(p.slug, "pneu-bicicleta-mtb-29x2-25-teste-1"); assert.equal(p.link_afiliado, "https://s.shopee.com.br/abc"); });
test("fica fora: nota baixa, pouca venda, moto, réplica, outro produto, preço estranho, link de fora", () => {
  for (const m of [{ ratingStar: "4.2" }, { sales: 3 }, { productName: "Pneu Moto aro 18 pedal" }, { productName: "Pneu bicicleta réplica" }, { productName: "Selim bicicleta" }, { priceMin: "2" }, { offerLink: "https://evil.com/shopee.com.br/" }, { offerLink: null }]) assert.equal(filtrar([n(m) as never], pneu).length, 0, JSON.stringify(m));
});
test("erro da Shopee vira mensagem clara e interrompe quando é a chave", async () => {
  const resp = (b: object) => (async () => new Response(JSON.stringify(b))) as unknown as typeof fetch;
  await assert.rejects(buscar("1", "s", "x", resp({ errors: [{ message: "Invalid Signature", extensions: { code: 10020 } }] })), (e: Error & { fatal?: boolean }) => /recusou a chave/.test(e.message) && e.fatal === true);
  assert.equal((await buscar("1", "s", "x", resp({ data: { productOfferV2: { nodes: [n({})] } } }))).length, 1);
});
