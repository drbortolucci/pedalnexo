import type { MetadataRoute } from "next";
import { ARTIGOS } from "@/content/artigos";
import { SITE } from "@/lib/config";
import { locais } from "@/lib/dados";
export const revalidate = 3600;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const l = (await Promise.all((["oficina", "grupo", "evento", "trilha"] as const).map(locais))).flatMap((x) => x ?? []);
  return [...["", "/achar-bike", "/loja", "/radar", "/oficinas", "/trilhas", "/grupos", "/eventos", "/revista", "/garagem", "/calculadoras", "/protecao", "/parceiros", "/privacidade", "/termos"].map((u) => ({ url: SITE + u })),
    ...ARTIGOS.map((a) => ({ url: `${SITE}/revista/${a.slug}`, lastModified: a.data })), ...l.map((x) => ({ url: `${SITE}/local/${x.id}`, lastModified: x.verificado_em }))];
}
