import Link from "next/link";
import { Planejador } from "@/components/Planejador";
import { PreLancamento } from "@/components/PreLancamento";
import { CapaRevista } from "@/components/revista/CapaRevista";
import { Cuidado } from "@/components/revista/Cuidado";
import { ARTIGOS } from "@/content/artigos";
import { num, REVISOES } from "@/lib/calculos";
import { locais, produtos } from "@/lib/dados";
import type { TipoLocal } from "@/lib/tipos";
import s from "./home.module.css";
export const revalidate = 300;

const EXPLORAR: [TipoLocal, string, string, string][] = [
  ["trilha", "/trilhas", "Trilhas", "Abra um GPX e veja distância, subida e perfil antes de sair."],
  ["evento", "/eventos", "Agenda", "Provas, passeios e cicloturismo com link oficial de inscrição."],
  ["grupo", "/grupos", "Grupos de pedal", "Gente no seu ritmo e na sua cidade. Organiza um grupo? Cadastre."],
];
/** Ordem da home: ler, pedalar, cuidar, explorar e, por último, serviços. Detalhe em docs/marketing/editorial-first-p0.md. */
export default async function Home() {
  const [loja, ...qtd] = await Promise.all([produtos(), ...EXPLORAR.map(([t]) => locais(t))]);
  const AJUDA: [string, string, string][] = [
    ["/oficinas", "Oficinas", "Encontre assistência e peça orçamento"], ["/furtos", "Bikes furtadas", "Consulte o número de série"], ["/achar-bike", "Achar minha bike", "Tipo, tamanho e lojas próximas"],
    ["/usadas", "Bikes usadas", "Compre do dono ou anuncie de graça"], ["/aluguel", "Aluguel", "Projeto em preparação"], ["/protecao", "Proteção", "Conheça opções de seguro"],
    ...(loja?.length ? [["/loja", "Loja", "Equipamentos, com links de afiliado"] as [string, string, string]] : []), ["/parceiros", "Rede PedalNexo", "Para oficinas e bicicletarias"],
  ];
  return <>
    <CapaRevista artigos={ARTIGOS} atalhos={[["#pedal", "Planejar pedal"], ["/garagem", "Minha garagem"], ["/trilhas", "Trilhas"]]} />
    <PreLancamento />
    <Planejador titulo={<h2 id="pedal">Bora pedalar?</h2>} texto={<><p>Escolha a distância, a subida e o calor do dia. Você vê quanto tempo, água e comida o pedal pede.</p><p><Link href="/trilhas">Já tem a rota em GPX? Abra o arquivo.</Link></p></>} />
    <section className="estrada secao"><div className="larg">
      <h2>Minha garagem</h2>
      <p className="suave" style={{ marginTop: ".75rem" }}>Organize suas bikes e acompanhe os cuidados pela quilometragem. Não precisa de cadastro para começar.</p>
      <ol className="marcos">{REVISOES.map((r) => <li key={r.id}><span className="km">{num(r.km)}<small>km</small></span><h3>{r.nome}</h3><p className="pequeno suave">{r.dica}</p></li>)}</ol>
      <Cuidado />
    </div></section>
    <section className="secao"><div className="larg">
      <h2>Explore o ciclismo</h2>
      <ul className={s.explorar}>{EXPLORAR.map(([t, href, nome, texto], i) => <li key={t}><Link href={href}><h3>{nome}{!!qtd[i]?.length && <span className={s.qtd}>{num(qtd[i]!.length)}</span>}</h3><p>{texto}</p></Link></li>)}</ul>
    </div></section>
    <section className={s.ajuda}><div className="larg">
      <h2>Quando precisar, encontre ajuda</h2>
      <ul>{AJUDA.map(([href, nome, texto]) => <li key={href}><Link href={href}><strong>{nome}</strong><span>{texto}</span></Link></li>)}</ul>
    </div></section>
  </>;
}
