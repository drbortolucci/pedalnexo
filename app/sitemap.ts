import type { MetadataRoute } from "next";
import { ARTIGOS } from "@/content/artigos";
import { SITE } from "@/lib/config";
import { furtos, locais, usadas } from "@/lib/dados";
export const revalidate = 3600;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const l = (await Promise.all((["oficina", "grupo", "evento", "trilha"] as const).map(locais))).flatMap((x) => x ?? []);
  const [u, f] = await Promise.all([usadas(), furtos()]);
  return [...["", "/achar-bike", "/usadas", "/usadas/anunciar", "/furtos", "/furtos/registrar", "/loja", "/radar", "/oficinas", "/trilhas", "/grupos", "/eventos", "/revista", "/garagem", "/calculadoras", "/protecao", "/parceiros", "/founders", "/aluguel", "/privacidade", "/termos", "/excluir-conta"].map((u) => ({ url: SITE + u })),
    ...ARTIGOS.map((a) => ({ url: `${SITE}/revista/${a.slug}`, lastModified: a.data })), ...l.map((x) => ({ url: `${SITE}/local/${x.id}`, lastModified: x.verificado_em })),
    ...(u ?? []).map((x) => ({ url: `${SITE}/usadas/${x.id}`, lastModified: x.criado_em })), ...(f ?? []).map((x) => ({ url: `${SITE}/furtos/${x.id}`, lastModified: x.criado_em }))];
}
