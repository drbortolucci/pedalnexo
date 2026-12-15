import Link from "next/link";
import { Planejador } from "@/components/Planejador";
import { ARTIGOS } from "@/content/artigos";
import { num, REVISOES } from "@/lib/calculos";
import { CATEGORIAS } from "@/lib/config";
import { locais } from "@/lib/dados";
import type { TipoLocal } from "@/lib/tipos";
export const revalidate = 300;
const PERTO: [TipoLocal, string, string, string][] = [
  ["trilha", "/trilhas", "Trilhas", "Abra um GPX, veja a altimetria e publique rotas com acesso permitido."],
  ["oficina", "/oficinas", "Oficinas", "Peça orçamento e avalie o serviço depois de usar."],
  ["grupo", "/grupos", "Grupos de pedal", "Encontre gente no seu ritmo e na sua cidade."],
  ["evento", "/eventos", "Eventos", "Provas, passeios e cicloturismo com link oficial de inscrição."],
];
export default async function Home() {
  const qtd = await Promise.all(PERTO.map(([t]) => locais(t)));
  return <>
    <Planejador titulo={<h1>Quanto de água, comida e tempo pede o seu próximo pedal?</h1>} texto={<p>Ajuste a rota e o calor do dia. A faixa abaixo sobe junto com o seu percurso.</p>} />
    <section className="estrada secao"><div className="larg">
      <h2>Sua bike avisa a hora de cada cuidado</h2>
      <p className="suave" style={{ marginTop: ".75rem" }}>Cadastre a bicicleta na garagem, atualize a quilometragem e veja o que está vencendo. Estes são os intervalos de partida:</p>
      <ol className="marcos">{REVISOES.map((r) => <li key={r.id}><span className="km">{num(r.km)}<small>km</small></span><h3>{r.nome}</h3><p className="pequeno suave">{r.dica}</p></li>)}</ol>
      <Link className="botao sinal" href="/garagem">Cadastrar minha bike</Link>
    </div></section>
    <section className="secao"><div className="larg dois">
      <div><h2>Da revista</h2><ul className="linhas">{ARTIGOS.slice(0, 4).map((a) => <li key={a.slug}><Link href={`/revista/${a.slug}`}><div><h3>{a.titulo}</h3><p className="suave">{a.resumo}</p></div></Link></li>)}</ul></div>
      <div><h2>Perto de você</h2><ul className="linhas">{PERTO.map(([t, h, nome, txt], i) => <li key={t}><Link href={h}><div><h3>{nome}</h3><p className="suave pequeno">{txt}</p></div>{!!qtd[i]?.length && <strong>{qtd[i]!.length}</strong>}</Link></li>)}</ul></div>
    </div></section>
    <section className="secao" style={{ background: "var(--concreto)" }}><div className="larg">
      <h2>Loja por categoria</h2><p style={{ marginTop: ".75rem" }}>Produtos do Mercado Livre escolhidos um a um, com a data em que o preço foi conferido.</p>
      <ul className="lista-cat">{Object.entries(CATEGORIAS).map(([k, v]) => <li key={k}><Link href={`/loja?categoria=${k}`}>{v}</Link></li>)}</ul>
    </div></section>
  </>;
}
