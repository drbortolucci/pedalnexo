// Apaga do armazenamento as fotos que nenhum anúncio ou publicação usa mais.
declare const Deno: { env: { get(k: string): string | undefined }; serve(f: (r: Request) => Promise<Response>): void };
const k = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, base = Deno.env.get("SUPABASE_URL")!, h = { apikey: k, authorization: `Bearer ${k}`, "content-type": "application/json" };
const rpc = (n: string, c: object) => fetch(`${base}/rest/v1/rpc/${n}`, { method: "POST", headers: h, body: JSON.stringify(c) });
Deno.serve(async (req) => {
  const { empresa, chave } = await req.json().catch(() => ({}));
  const ok = await rpc("catalogo_chave", { p_chave: String(chave ?? "") });
  if (!ok.ok || (await ok.json()) !== true) return new Response("negado", { status: 401 });
  const fim = async (resultado: string, detalhe: string) => { await rpc("registrar_execucao", { p_empresa: empresa, p_nome: "fotos_sem_uso", p_resultado: resultado, p_detalhe: detalhe }); return Response.json({ resultado, detalhe }); };
  const r = await rpc("fotos_sem_uso", { p_empresa: empresa });
  if (!r.ok) return fim("falha", (await r.text()).slice(0, 200));
  const nomes: string[] = await r.json();
  if (!nomes.length) return fim("ok", "Nenhuma foto para apagar");
  const d = await fetch(`${base}/storage/v1/object/${empresa}`, { method: "DELETE", headers: h, body: JSON.stringify({ prefixes: nomes }) });
  return d.ok ? fim("ok", `${nomes.length} fotos apagadas`) : fim("falha", (await d.text()).slice(0, 200));
});
