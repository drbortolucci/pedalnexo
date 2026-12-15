import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Contato } from "@/components/Contato";
import { Galeria } from "@/components/Fotos";
import { dataBR, real } from "@/lib/calculos";
import { CATEGORIAS, foto } from "@/lib/config";
import { usada } from "@/lib/dados";
export const revalidate = 60;
type P = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const a = await usada((await params).id); return a ? { title: `${a.titulo}, ${a.cidade}`, description: `${real(Number(a.preco), 0)}. ${a.descricao.slice(0, 130)}`, alternates: { canonical: `/usadas/${a.id}` }, openGraph: { images: [foto(a.fotos[0])] } } : {}; }
export default async function PaginaUsada({ params }: P) {
  const a = await usada((await params).id);
  if (!a) notFound();
  const f: [string, string | number | null][] = [["Tipo", CATEGORIAS[a.categoria]], ["Marca", a.marca], ["Ano", a.ano], ["Tamanho", a.tamanho], ["Conservação", a.estado], ["Nota fiscal", a.nota_fiscal ? "O vendedor diz que tem" : "Não informada"], ["Número de série", a.tem_serie ? "Informado, sem registro de furto no site" : "Não informado"], ["Anunciada em", dataBR(a.criado_em)]];
  return <div className="larg secao dois"><div className="pilha"><p><Link href="/usadas">Bikes usadas</Link></p><Galeria fotos={a.fotos} alt={a.titulo} /><h2>Descrição</h2><p className="texto">{a.descricao}</p></div>
    <div className="pilha"><h1 style={{ fontSize: "2.1rem" }}>{a.titulo}</h1><p style={{ fontWeight: 900, fontSize: "2.4rem", lineHeight: 1 }}>{real(Number(a.preco), 0)}</p><p>{a.cidade}, {a.uf}. Vendida por {a.pessoas?.apelido ?? "ciclista"}.</p>
      <dl className="ficha">{f.filter(([, v]) => v).map(([k, v]) => <div key={k} style={{ display: "contents" }}><dt>{k}</dt><dd>{v}</dd></div>)}</dl><Contato id={a.id} titulo={a.titulo} />
      <div className="vazio pilha"><h3>Compre com segurança</h3><ul><li>Veja a bike pessoalmente, em lugar público e movimentado.</li><li>Não pague sinal antes de ver.</li><li>Peça a nota fiscal e <Link href="/furtos">consulte o número de série</Link> do quadro.</li><li>Desconfie de preço muito abaixo dos outros.</li></ul><p className="pequeno">A PedalNexo só publica o anúncio. A venda é entre vocês dois.</p></div></div></div>;
}
