// Apaga do armazenamento as fotos que nenhum anúncio, publicação ou bike usa mais.
declare const Deno: { env: { get(k: string): string | undefined }; serve(f: (r: Request) => Promise<Response>): void };
const k = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, base = Deno.env.get("SUPABASE_URL")!, h = { apikey: k, authorization: `Bearer ${k}`, "content-type": "application/json" };
const rpc = (n: string, c: object) => fetch(`${base}/rest/v1/rpc/${n}`, { method: "POST", headers: h, body: JSON.stringify(c) });
Deno.serve(async (req) => {
  const { empresa, chave } = await req.json().catch(() => ({}));
  const ok = await rpc("catalogo_chave", { p_chave: String(chave ?? "") });
  if (!ok.ok || (await ok.json()) !== true) return new Response("negado", { status: 401 });
  const fim = async (resultado: string, detalhe: string) => { await rpc("registrar_execucao", { p_empresa: empresa, p_nome: "fotos_sem_uso", p_resultado: resultado, p_detalhe: detalhe }); return Response.json({ resultado, detalhe }); };
  // Comunidade e garagem são armazenamentos separados: falha em um não impede o outro.
  const limpar = async (nome: string, corpo: object, bucket: string) => {
    const r = await rpc(nome, corpo);
    if (r.status === 404) return { ok: true, n: 0 }; // migração ainda não aplicada neste ambiente
    if (!r.ok) return { ok: false, n: 0, erro: (await r.text()).slice(0, 200) };
    const nomes: string[] = await r.json();
    if (!nomes.length) return { ok: true, n: 0 };
    const d = await fetch(`${base}/storage/v1/object/${bucket}`, { method: "DELETE", headers: h, body: JSON.stringify({ prefixes: nomes }) });
    return d.ok ? { ok: true, n: nomes.length } : { ok: false, n: 0, erro: (await d.text()).slice(0, 200) };
  };
  const partes = [await limpar("fotos_sem_uso", { p_empresa: empresa }, empresa), ...(empresa === "pedalnexo" ? [await limpar("fotos_garagem_sem_uso", {}, "garagem")] : [])];
  const n = partes.reduce((t, x) => t + x.n, 0), erros = partes.flatMap((x) => (x.erro ? [x.erro] : []));
  return partes.every((x) => x.ok) ? fim("ok", n ? `${n} fotos apagadas` : "Nenhuma foto para apagar") : fim("falha", erros.join(" | ") || "sem detalhe");
});
