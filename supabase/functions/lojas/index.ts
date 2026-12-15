// Bicicletarias do Brasil a partir do OpenStreetMap (licença ODbL, com crédito no site).
// Instância da Private.coffee: aceita uso comercial e automático. Uma consulta por semana.
type El = { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> };
const SERVIDOR = "https://overpass.private.coffee/api/interpreter";
// Percorre os estados para saber a UF de cada loja: cada área vem antes das lojas dela.
const CONSULTA = `[out:json][timeout:130];area["ISO3166-2"~"^BR-"][admin_level=4]->.e;foreach.e->.a(.a out tags;nwr[shop=bicycle](area.a);out center tags;);`;
export function ler(els: El[]) {
  let uf: string | null = null; const m = new Map<string, Record<string, unknown>>();
  for (const e of els) {
    const t = e.tags ?? {};
    if (e.type === "area") { uf = /^BR-([A-Z]{2})$/.exec(t["ISO3166-2"] ?? "")?.[1] ?? null; continue; }
    const lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon, nome = (t.name ?? "").trim();
    if (!nome || lat == null || lon == null) continue;
    const site = t.website ?? t["contact:website"] ?? null;
    m.set(`${e.type}/${e.id}`, { osm_id: `${e.type}/${e.id}`, nome, uf, cidade: t["addr:city"]?.trim() || null, endereco: [t["addr:street"], t["addr:housenumber"], t["addr:suburb"]].filter(Boolean).join(", ") || null,
      telefone: t.phone ?? t["contact:phone"] ?? t["contact:whatsapp"] ?? null, site: site && !/^https?:/.test(site) ? `https://${site}` : site, horario: t.opening_hours ?? null, lat, lon,
      conserta: t["service:bicycle:repair"] === "yes" ? true : t["service:bicycle:repair"] === "no" ? false : null });
  }
  return [...m.values()];
}
declare const Deno: { env: { get(k: string): string | undefined }; serve(f: (r: Request) => Promise<Response>): void } | undefined;
if (typeof Deno !== "undefined") {
  const D = Deno, k = D.env.get("SUPABASE_SERVICE_ROLE_KEY")!, rpc = (n: string, c: object) => fetch(`${D.env.get("SUPABASE_URL")}/rest/v1/rpc/${n}`, { method: "POST", headers: { apikey: k, authorization: `Bearer ${k}`, "content-type": "application/json" }, body: JSON.stringify(c) });
  D.serve(async (req) => {
    const { empresa, chave } = await req.json().catch(() => ({}));
    const ok = await rpc("catalogo_chave", { p_chave: String(chave ?? "") });
    if (!ok.ok || (await ok.json()) !== true) return new Response("negado", { status: 401 });
    const fim = async (resultado: string, detalhe: string) => { await rpc("registrar_execucao", { p_empresa: empresa, p_nome: "lojas_fisicas", p_resultado: resultado, p_detalhe: detalhe }); return Response.json({ resultado, detalhe }); };
    try {
      const r = await fetch(SERVIDOR, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": "PedalNexo/1.0 (https://www.pedalnexo.com.br)" }, body: "data=" + encodeURIComponent(CONSULTA), signal: AbortSignal.timeout(135000) });
      const x = await r.text();
      if (!r.ok || !x.trimStart().startsWith("{")) return fim("aguardando", "O servidor do mapa está fora do ar. Nova tentativa em uma hora.");
      const g = await rpc("pontos_gravar", { p_empresa: empresa, p_itens: ler(JSON.parse(x).elements ?? []) });
      return g.ok ? fim("ok", `${await g.json()} bicicletarias atualizadas`) : fim("falha", (await g.text()).slice(0, 200));
    } catch (e) { return fim("aguardando", `O mapa não respondeu: ${(e as Error).message}. Nova tentativa em uma hora.`); }
  });
}
