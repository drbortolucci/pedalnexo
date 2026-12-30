import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Cabeca } from "@/components/Cabeca";
import { Texto } from "@/components/Texto";
import { ARTIGOS } from "@/content/artigos";
import { dataBR } from "@/lib/calculos";
import { relacionados } from "@/lib/revista";
import { SITE } from "@/lib/config";
type P = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => ARTIGOS.map(({ slug }) => ({ slug }));
export async function generateMetadata({ params }: P): Promise<Metadata> { const { slug } = await params, a = ARTIGOS.find((x) => x.slug === slug); return a ? { title: a.titulo, description: a.resumo, alternates: { canonical: `/revista/${slug}` }, openGraph: { type: "article", title: a.titulo, description: a.resumo, publishedTime: a.data, url: `/revista/${slug}`, locale: "pt_BR", siteName: "PedalNexo", section: a.tema, tags: a.tags } } : {}; }
export default async function PaginaArtigo({ params }: P) {
  const { slug } = await params, a = ARTIGOS.find((x) => x.slug === slug);
  if (!a) notFound();
  const ld = { "@context": "https://schema.org", "@type": "Article", articleSection: a.tema, keywords: a.tags, headline: a.titulo, description: a.resumo, datePublished: a.data, inLanguage: "pt-BR", mainEntityOfPage: `${SITE}/revista/${slug}`, author: { "@type": "Organization", name: "PedalNexo" }, publisher: { "@type": "Organization", name: "PedalNexo" } };
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
    <Cabeca t={a.titulo}>{a.resumo}</Cabeca>
    <div className="larg secao dois"><article className="artigo"><Texto t={a.texto} /><p className="pequeno suave" style={{ marginTop: "2rem" }}>{a.tema}. Publicado em {dataBR(a.data)} pela equipe PedalNexo, com apoio de inteligência artificial na redação.</p><p><Link href="/revista">Todos os guias</Link> · <a href={`https://wa.me/?text=${encodeURIComponent(a.titulo + " " + SITE + "/revista/" + slug)}`} target="_blank" rel="noopener noreferrer">Compartilhar no WhatsApp</a></p></article>
      <aside><h2 style={{ fontSize: "1.4rem" }}>Continue lendo</h2><ul className="linhas">{relacionados(ARTIGOS, a).map((x) => <li key={x.slug}><Link href={`/revista/${x.slug}`}><h3>{x.titulo}</h3></Link></li>)}</ul></aside></div></>;
}

