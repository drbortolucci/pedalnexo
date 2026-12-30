import Link from "next/link";
import type { Artigo } from "@/content/artigos";
import { dataBR } from "@/lib/calculos";
import { cena, minutosLeitura, montarCapa } from "@/lib/editorial";
import { Ilustracao } from "./Ilustracao";
import s from "./revista.module.css";

const Meta = ({ a }: { a: Artigo }) => <p className={s.meta}><time dateTime={a.data}>{dataBR(a.data)}</time> · {minutosLeitura(a.texto)} min de leitura</p>;
function Cartao({ a, pequeno }: { a: Artigo; pequeno?: boolean }) {
  return <article className={pequeno ? s.pequeno : s.cartao}><Link href={`/revista/${a.slug}`}>
    <Ilustracao cena={cena(a)} className={s.imagem} />
    <div><p className={s.tema}>{a.tema}</p><h3>{a.titulo}</h3>{!pequeno && <p className={s.resumo}>{a.resumo}</p>}<Meta a={a} /></div>
  </Link></article>;
}
export function CapaRevista({ artigos }: { artigos: Artigo[] }) {
  const { destaque: d, secundarias, demais } = montarCapa(artigos);
  return <section className={s.revista} aria-labelledby="titulo-revista"><div className="larg">
    <header className={s.cabeca}><div><p className={s.selo}>Revista PedalNexo</p><h1 id="titulo-revista">Inspiração para o seu próximo pedal</h1></div><Link className={s.todas} href="/revista">Ver todas as matérias</Link></header>
    {!d ? <p className="vazio">Novas histórias em breve.</p> : <>
      <div className={secundarias.length ? s.capa : undefined}>
        <article className={s.destaque}><Link href={`/revista/${d.slug}`}>
          <Ilustracao cena={cena(d)} className={s.imagem} />
          <div className={s.texto}><p className={s.tema}>{d.tema}</p><h2>{d.titulo}</h2><p className={s.resumo}>{d.resumo}</p><Meta a={d} /><span className={s.ler}>Ler matéria</span></div>
        </Link></article>
        {!!secundarias.length && <div className={s.lado}>{secundarias.map((a) => <Cartao key={a.slug} a={a} />)}</div>}
      </div>
      {!!demais.length && <div className={s.demais}>{demais.map((a) => <Cartao key={a.slug} a={a} pequeno />)}</div>}
      <p className={s.credito}>Textos da equipe PedalNexo, com apoio de inteligência artificial. Ilustrações originais PedalNexo.</p>
    </>}
  </div></section>;
}
