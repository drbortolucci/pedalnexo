// Catálogo automático: busca ofertas na API oficial de afiliados da Shopee e grava com o link que já traz a comissão.
// Segredos (painel do Supabase > Edge Functions > Secrets): SHOPEE_APP_ID e SHOPEE_SECRET.
const API = "https://open-api.affiliate.shopee.com.br/graphql";
type No = { itemId: string | number; productName: string; offerLink: string; imageUrl: string; priceMin: string; sales: number; ratingStar: string; shopName: string };
type Busca = { cat: string; q: string; tem: RegExp; min: number; max: number };
// "tem" é o que o nome do produto precisa dizer. A busca da loja devolve muita coisa parecida.
export const BUSCAS: Busca[] = [
  { cat: "mtb", q: "bicicleta mtb aro 29", tem: /^(?=.*(bicicleta|bike))(?=.*(29|mtb|mountain))/, min: 600, max: 30000 },
  { cat: "gravel", q: "bicicleta gravel", tem: /^(?=.*(bicicleta|bike))(?=.*gravel)/, min: 1500, max: 40000 },
  { cat: "speed", q: "bicicleta speed aro 700", tem: /^(?=.*(bicicleta|bike))(?=.*(speed|road|aro ?700))/, min: 900, max: 40000 },
  { cat: "eletricas", q: "bicicleta eletrica", tem: /^(?=.*(bicicleta|bike))(?=.*el[eé]tric)/, min: 2000, max: 30000 },
  { cat: "urbanas", q: "bicicleta urbana retro aro 26", tem: /^(?=.*(bicicleta|bike))(?=.*(urbana|retr[oô]|passeio|dobr[aá]vel))/, min: 400, max: 10000 },
  { cat: "infantis", q: "bicicleta infantil aro 16", tem: /^(?=.*(bicicleta|bike))(?=.*(infantil|aro ?(12|16|20)))/, min: 200, max: 3000 },
  { cat: "pneus", q: "pneu bicicleta mtb 29", tem: /pneu/, min: 35, max: 900 },
  { cat: "pneus", q: "camara de ar bicicleta", tem: /c[aâ]mara/, min: 12, max: 200 },
  { cat: "transmissao", q: "corrente bicicleta 12v", tem: /corrente/, min: 30, max: 900 },
  { cat: "transmissao", q: "cassete bicicleta 11v 12v", tem: /cassete|k7/, min: 60, max: 2500 },
  { cat: "freios", q: "pastilha freio bicicleta disco", tem: /pastilha/, min: 10, max: 300 },
  { cat: "freios", q: "freio hidraulico bicicleta", tem: /freio/, min: 100, max: 2500 },
  { cat: "componentes", q: "pedal bicicleta mtb aluminio", tem: /pedal|pedais/, min: 35, max: 1200 },
  { cat: "componentes", q: "selim bicicleta vazado", tem: /selim|banco/, min: 40, max: 1200 },
  { cat: "capacetes", q: "capacete ciclismo", tem: /capacete/, min: 70, max: 2500 },
  { cat: "vestuario", q: "bermuda ciclismo gel", tem: /bermuda|bretelle/, min: 45, max: 900 },
  { cat: "vestuario", q: "camisa ciclismo manga", tem: /camisa|jersey/, min: 40, max: 900 },
  { cat: "vestuario", q: "luva ciclismo", tem: /luva/, min: 20, max: 400 },
  { cat: "sapatilhas", q: "sapatilha ciclismo mtb", tem: /sapatilha/, min: 150, max: 3000 },
  { cat: "oculos", q: "oculos ciclismo", tem: /[oó]culos/, min: 35, max: 1500 },
  { cat: "acessorios", q: "farol bicicleta recarregavel usb", tem: /farol|lanterna|luz/, min: 25, max: 900 },
  { cat: "acessorios", q: "cadeado bicicleta", tem: /cadeado|trava/, min: 25, max: 700 },
  { cat: "acessorios", q: "garrafa termica caramanhola bicicleta", tem: /garrafa|caramanhola|squeeze/, min: 15, max: 400 },
  { cat: "tecnologia", q: "ciclocomputador gps bicicleta", tem: /ciclocomputador|veloc[ií]metro|gps/, min: 40, max: 5000 },
  { cat: "ferramentas", q: "kit ferramentas bicicleta", tem: /ferramenta|chave|medidor|extrator/, min: 20, max: 900 },
  { cat: "ferramentas", q: "lubrificante corrente bicicleta", tem: /lubrificante|[oó]leo|desengraxante|cera/, min: 12, max: 250 },
  { cat: "ferramentas", q: "bomba de ar bicicleta", tem: /bomba|inflador/, min: 25, max: 900 },
  { cat: "transporte", q: "suporte bicicleta carro transbike", tem: /transbike|suporte|rack/, min: 60, max: 3000 },
  { cat: "bikepacking", q: "bolsa quadro bicicleta bikepacking", tem: /bolsa|alforje/, min: 30, max: 900 },
];
const CICLISMO = /biciclet|\bbikes?\b|cicl[io]|mtb|speed|pedal|caramanhola|aro ?\d\d|transbike/;
// Imitação, brinquedo, moto e lote não entram.
const FORA = /r[eé]plica|similar|inspirad|primeira linha|1:1|miniatura|brinquedo|adesivo|chaveiro|\bmotos?\b|motocicl|carrinho|patinete|ergom[eé]tric|spinning|atacado|revenda|usad[oa]|defeito|fantasia/;

const slug = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60).replace(/-$/, "");
export function filtrar(nos: No[], b: Busca) {
  return nos.filter((n) => {
    const t = (n.productName ?? "").toLowerCase(), p = Number(n.priceMin);
    return b.tem.test(t) && CICLISMO.test(t) && !FORA.test(t) && p >= b.min && p <= b.max && Number(n.ratingStar) >= 4.5 && Number(n.sales) >= 20
      && /^https:\/\/(s\.)?shopee\.com\.br\//.test(n.offerLink ?? "") && /^https:\/\//.test(n.imageUrl ?? "");
  }).slice(0, 10).map((n) => ({
    externo_id: String(n.itemId), slug: `${slug(n.productName)}-${n.itemId}`, nome: n.productName.replace(/\s+/g, " ").trim().slice(0, 140), categoria: b.cat,
    preco: Number(n.priceMin), imagem_url: n.imageUrl, link_afiliado: n.offerLink, vendas: Math.round(Number(n.sales)), avaliacao: Number(Number(n.ratingStar).toFixed(1)),
  }));
}
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
export async function assinar(id: string, t: number, corpo: string, segredo: string) {
  return `SHA256 Credential=${id}, Timestamp=${t}, Signature=${hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(id + t + corpo + segredo)))}`;
}
const ERROS: Record<string, string> = { "10020": "A Shopee recusou a chave: confira SHOPEE_APP_ID e SHOPEE_SECRET.", "10030": "A Shopee pediu para reduzir o ritmo. Tenta de novo na próxima rodada.", "10035": "Sua conta de afiliado ainda não tem acesso à Open API." };
export async function buscar(id: string, segredo: string, q: string, pedir = fetch): Promise<No[]> {
  // sortType 2 = mais vendidos. A comissão não entra na escolha.
  const corpo = JSON.stringify({ query: `{productOfferV2(keyword:${JSON.stringify(q)},sortType:2,page:1,limit:50){nodes{itemId productName offerLink imageUrl priceMin sales ratingStar shopName}}}` });
  const r = await pedir(API, { method: "POST", headers: { "content-type": "application/json", authorization: await assinar(id, Math.floor(Date.now() / 1000), corpo, segredo) }, body: corpo, signal: AbortSignal.timeout(15000) });
  const j = await r.json().catch(() => null), e = j?.errors?.[0];
  if (e) { const c = String(e.extensions?.code ?? ""); throw Object.assign(new Error(ERROS[c] ?? `Shopee: ${String(e.message).slice(0, 160)}`), { fatal: c === "10020" || c === "10035" || c === "10030" }); }
  if (!r.ok || !j?.data) throw new Error(`A Shopee respondeu ${r.status}`);
  return j.data.productOfferV2?.nodes ?? [];
}

declare const Deno: { env: { get(k: string): string | undefined }; serve(f: (r: Request) => Promise<Response>): void } | undefined;
if (typeof Deno !== "undefined") {
  const D = Deno, rpc = (n: string, c: object) => fetch(`${D.env.get("SUPABASE_URL")}/rest/v1/rpc/${n}`, { method: "POST", headers: { apikey: D.env.get("SUPABASE_SERVICE_ROLE_KEY")!, authorization: `Bearer ${D.env.get("SUPABASE_SERVICE_ROLE_KEY")}`, "content-type": "application/json" }, body: JSON.stringify(c) });
  D.serve(async (req) => {
    const { empresa, chave } = await req.json().catch(() => ({}));
    const ok = await rpc("catalogo_chave", { p_chave: String(chave ?? "") });
    if (!ok.ok || (await ok.json()) !== true) return new Response("negado", { status: 401 });
    const fim = async (resultado: string, detalhe: string) => { await rpc("catalogo_registrar", { p_empresa: empresa, p_resultado: resultado, p_detalhe: detalhe }); return Response.json({ resultado, detalhe }); };
    const id = D.env.get("SHOPEE_APP_ID")?.trim(), segredo = D.env.get("SHOPEE_SECRET")?.trim();
    if (!id || !segredo) return fim("aguardando", "Faltam as chaves da Shopee");
    const itens = new Map<string, object>(), falhas: string[] = [];
    for (const b of BUSCAS) {
      try { for (const i of filtrar(await buscar(id, segredo, b.q), b)) if (!itens.has(i.externo_id)) itens.set(i.externo_id, i); }
      catch (e) { falhas.push((e as Error).message); if ((e as { fatal?: boolean }).fatal) break; }
      await new Promise((r) => setTimeout(r, 400));
    }
    if (!itens.size) return fim("falha", falhas[0] ?? "A Shopee não devolveu produtos que passem nos filtros");
    const g = await rpc("catalogo_gravar", { p_empresa: empresa, p_loja: "shopee", p_itens: [...itens.values()] });
    if (!g.ok) return fim("falha", `O banco recusou: ${(await g.text()).slice(0, 200)}`);
    return fim("ok", `${await g.json()} produtos da Shopee atualizados${falhas.length ? `; ${falhas.length} buscas falharam: ${falhas[0]}` : ""}`);
  });
}
