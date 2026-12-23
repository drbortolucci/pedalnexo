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
    <section className="portal-hero"><div className="larg portal-grid">
      <div className="pilha"><p className="portal-kicker">PEDALNEXO • O UNIVERSO DO CICLISMO</p><h1>Tudo o que move você sobre duas rodas.</h1><p>Compre, venda, alugue, cuide e pedale. Descubra trilhas, oficinas e novas possibilidades para sua bike.</p></div>
      <div className="portal-card pilha"><h2>Qual é sua próxima bike?</h2><p className="suave">Encontre opções de acordo com seu perfil, altura e orçamento.</p><Link className="botao sinal" href="/achar-bike">Encontrar minha bike</Link><div className="acoes"><Link className="botao claro" href="/usadas">Ver bikes usadas</Link><Link className="botao claro" href="/usadas/anunciar">Anunciar minha bike</Link></div></div>
    </div></section>
    <section className="secao"><div className="larg"><h2>Explore o universo do pedal</h2><nav className="portal-links" aria-label="Serviços de ciclismo">{[
      ["/aluguel","Aluguel de bikes","Sua bike pode virar renda"],["/loja","Shopping","Equipamentos e acessórios"],["/oficinas","Oficinas","Encontre assistência"],["/trilhas","Trilhas","Descubra novos caminhos"],["/grupos","Grupos","Pedale em companhia"],["/eventos","Eventos","Provas e passeios"],["/garagem","Garagem","Cuide da sua bike"],["/protecao","Proteção","Conheça opções de seguro"],["/furtos","Bikes furtadas","Consulte o número de série"],["/parceiros","Rede PedalNexo","Seja um parceiro comercial"],["/revista","Revista","Aprenda mais sobre ciclismo"]
    ].map(([href,nome,descricao])=><Link key={href} href={href}><h3>{nome}</h3><p className="suave pequeno">{descricao}</p></Link>)}</nav></div></section>
    <section className="founders-hero"><div className="larg founders-grid"><div className="pilha"><p className="founders-kicker">PEDALNEXO RENT · EM BREVE</p><h2>Sua bike está parada?</h2><p>Transforme o tempo em que você não pedala em uma oportunidade de renda. Conheça nosso projeto de locação de bicicletas.</p></div><div className="pilha"><Link className="botao sinal" href="/aluguel#proprietario">Quero disponibilizar minha bike</Link><Link className="botao claro" href="/aluguel#ciclista">Quero alugar uma bike</Link></div></div></section>
    {!!vitrine.length && <section className="secao"><div className="larg">
      <div className="acoes" style={{ justifyContent: "space-between" }}><h2>Mais vendidos para pedalar</h2><Link className="botao" href="/loja">Ver todos os {loja!.length}</Link></div>
      <ul className="etiquetas">{cats.map((c) => <li key={c}><Link href={`/loja?categoria=${c}`}>{CATEGORIAS[c] ?? c}</Link></li>)}</ul>
      <div className="produtos">{vitrine.map((p) => <CartaoProduto key={p.id} p={p} />)}</div>
    </div></section>}
    <section className="estrada secao"><div className="larg pilha"><h2>Tem uma bicicletaria ou oficina?</h2><p>Faça parte da Rede PedalNexo. Conheça nosso modelo de geração de demanda e cadastre sua empresa gratuitamente.</p><div><div className="acoes"><Link className="botao sinal" href="/parceiros">Conhecer a Rede PedalNexo</Link><Link className="botao" href="/founders">Evento Founders 2027</Link></div></div></div></section>
    <Planejador titulo={<h2>Quanto de água, comida e tempo pede o seu próximo pedal?</h2>} texto={<p>Ajuste a rota e o calor do dia. A faixa abaixo sobe junto com o seu percurso.</p>} />
    <section className="estrada secao"><div className="larg">
      <h2>Sua bike avisa a hora de cada cuidado</h2>
      <p className="suave" style={{ marginTop: ".75rem" }}>Cadastre a bicicleta na garagem, atualize a quilometragem e veja o que está vencendo. Estes são os intervalos de partida:</p>
      <ol className="marcos">{REVISOES.map((r) => <li key={r.id}><span className="km">{num(r.km)}<small>km</small></span><h3>{r.nome}</h3><p className="pequeno suave">{r.dica}</p></li>)}</ol>
      <Link className="botao sinal" href="/garagem">Cadastrar minha bike</Link>
    </div></section>
    <section className="secao"><div className="larg dois">
      <div><h2>Da revista</h2><ul className="linhas">{ARTIGOS.slice(0, 4).map((a) => <li key={a.slug}><Link href={`/revista/${a.slug}`}><div><h3>{a.titulo}</h3><p className="suave">{a.resumo}</p></div></Link></li>)}</ul></div>
      <div><h2>Perto de você</h2><ul className="linhas"><li><Link href="/achar-bike"><div><h3>Achar minha bike</h3><p className="suave pequeno">Diga o tipo e o orçamento. Veja tamanho, ofertas e lojas próximas.</p></div></Link></li><li><Link href="/usadas"><div><h3>Bikes usadas</h3><p className="suave pequeno">Compre direto do dono ou anuncie a sua de graça.</p></div></Link></li><li><Link href="/furtos"><div><h3>Bikes furtadas</h3><p className="suave pequeno">Registre um furto ou consulte o número de série antes de comprar.</p></div></Link></li>{PERTO.map(([t, h, nome, txt], i) => <li key={t}><Link href={h}><div><h3>{nome}</h3><p className="suave pequeno">{txt}</p></div>{!!qtd[i]?.length && <strong>{qtd[i]!.length}</strong>}</Link></li>)}</ul></div>
    </div></section>
  </>;
}
