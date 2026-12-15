import { rpc } from "@/lib/dados";
/** Saída para a loja: registra o clique e redireciona. O banco só aceita links do Mercado Livre, então não vira redirecionador aberto. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const h = { "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" };
  let url: string | null = null;
  try { url = await rpc("abrir_oferta", { p_slug: (await params).slug }); } catch { /* cai na loja */ }
  return new Response(null, { status: 302, headers: { ...h, location: url ?? new URL("/loja", req.url).href } });
}
