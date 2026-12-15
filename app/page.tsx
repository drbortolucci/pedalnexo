import Link from "next/link";
import { Planejador } from "@/components/Planejador";
import { CartaoProduto } from "@/components/Catalogo";
import { ARTIGOS } from "@/content/artigos";
import { num, REVISOES } from "@/lib/calculos";
import { CATEGORIAS } from "@/lib/config";
import { locais, produtos } from "@/lib/dados";
import type { Produto, TipoLocal } from "@/lib/tipos";
export const revalidate = 300;
const PERTO: [TipoLocal, string, string, string][] = [
  ["trilha", "/trilhas", "Trilhas", "Abra um GPX, veja a altimetria e publique rotas com acesso permitido."],
  ["oficina", "/oficinas", "Oficinas", "Peça orçamento e avalie o serviço depois de usar."],
  ["grupo", "/grupos", "Grupos de pedal", "Encontre gente no seu ritmo e na sua cidade."],
  ["evento", "/eventos", "Eventos", "Provas, passeios e cicloturismo com link oficial de inscrição."],
];
/** Vitrine com uma categoria por vez, para não sair tudo pneu. A lista já vem por vendas. */
function variar(p: Produto[], n: number) {
  const f = new Map<string, Produto[]>(); p.forEach((x) => f.set(x.categoria, [...(f.get(x.categoria) ?? []), x]));
  const s: Produto[] = []; for (let i = 0; s.length < n && i < 10; i++) for (const l of f.values()) if (l[i] && s.length < n) s.push(l[i]);
  return s;
}
export default async function Home() {
  const [loja, ...qtd] = await Promise.all([produtos(), ...PERTO.map(([t]) => locais(t))]);
  const vitrine = variar(loja ?? [], 8), cats = [...new Set((loja ?? []).map((p) => p.categoria))];
  return <>
    <Planejador titulo={<h1>Quanto de água, comida e tempo pede o seu próximo pedal?</h1>} texto={<p>Ajuste a rota e o calor do dia. A faixa abaixo sobe junto com o seu percurso.</p>} />
    {!!vitrine.length && <section className="secao"><div className="larg">
      <div className="acoes" style={{ justifyContent: "space-between" }}><h2>Mais vendidos para pedalar</h2><Link className="botao" href="/loja">Ver todos os {loja!.length}</Link></div>
      <ul className="etiquetas">{cats.map((c) => <li key={c}><Link href={`/loja?categoria=${c}`}>{CATEGORIAS[c] ?? c}</Link></li>)}</ul>
      <div className="produtos">{vitrine.map((p) => <CartaoProduto key={p.id} p={p} />)}</div>
    </div></section>}
    <section className="estrada secao"><div className="larg">
      <h2>Sua bike avisa a hora de cada cuidado</h2>
      <p className="suave" style={{ marginTop: ".75rem" }}>Cadastre a bicicleta na garagem, atualize a quilometragem e veja o que está vencendo. Estes são os intervalos de partida:</p>
      <ol className="marcos">{REVISOES.map((r) => <li key={r.id}><span className="km">{num(r.km)}<small>km</small></span><h3>{r.nome}</h3><p className="pequeno suave">{r.dica}</p></li>)}</ol>
      <Link className="botao sinal" href="/garagem">Cadastrar minha bike</Link>
    </div></section>
    <section className="secao"><div className="larg dois">
      <div><h2>Da revista</h2><ul className="linhas">{ARTIGOS.slice(0, 4).map((a) => <li key={a.slug}><Link href={`/revista/${a.slug}`}><div><h3>{a.titulo}</h3><p className="suave">{a.resumo}</p></div></Link></li>)}</ul></div>
      <div><h2>Perto de você</h2><ul className="linhas"><li><Link href="/achar-bike"><div><h3>Achar minha bike</h3><p className="suave pequeno">Diga o tipo e o orçamento. Veja tamanho, ofertas e lojas próximas.</p></div></Link></li><li><Link href="/usadas"><div><h3>Bikes usadas</h3><p className="suave pequeno">Compre direto do dono ou anuncie a sua de graça.</p></div></Link></li><li><Link href="/furtos"><div><h3>Bikes furtadas</h3><p className="suave pequeno">Registre um furto ou consulte o número de série antes de comprar.</p></div></Link></li><li><Link href="/comunidade"><div><h3>Comunidade</h3><p className="suave pequeno">Poste a foto do rolê e tire dúvidas com outros ciclistas.</p></div></Link></li>{PERTO.map(([t, h, nome, txt], i) => <li key={t}><Link href={h}><div><h3>{nome}</h3><p className="suave pequeno">{txt}</p></div>{!!qtd[i]?.length && <strong>{qtd[i]!.length}</strong>}</Link></li>)}</ul></div>
    </div></section>
  </>;
}
