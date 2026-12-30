"use client";
import Link from "next/link";
import { useState } from "react";
import { melhores, tamanho, TIPOS, type TipoBike } from "@/lib/bike";
import { num, real } from "@/lib/calculos";
import type { Produto } from "@/lib/tipos";
import { CartaoProduto } from "./Catalogo";
import type { Anuncio } from "@/lib/comunidade";
import { CartaoUsada } from "./Usadas";
import { Formulario } from "./Formulario";
import { Perto } from "./Perto";
export function AcharBike({ itens, usadas, indisponivel }: { indisponivel?: boolean; itens: Produto[]; usadas: Anuncio[] }) {
  const [tipo, setTipo] = useState<TipoBike>("gravel"), [max, setMax] = useState(6000), [alt, setAlt] = useState(172);
  const t = TIPOS[tipo], s = tamanho(alt), of = melhores(itens, tipo, max), us = usadas.filter((a) => a.categoria === tipo && Number(a.preco) <= max);
  return <>
    <div className="cabeca"><div className="larg plano-topo" style={{ paddingTop: 0 }}><div><h1>Que bike você procura?</h1><p>Escolha o tipo e o orçamento. Estime o tamanho e veja onde testar uma bicicleta. Ofertas aparecem quando disponíveis.</p></div>
      <div className="controles"><div className="modos" role="radiogroup" aria-label="Tipo de bicicleta">{(Object.keys(TIPOS) as TipoBike[]).map((k) => <label key={k}><input type="radio" name="tipo" checked={k === tipo} onChange={() => setTipo(k)} /><span>{TIPOS[k].nome}</span></label>)}</div>
        <label><span className="linha"><span>Orçamento</span><output>até {real(max, 0)}</output></span><input type="range" min={1000} max={25000} step={500} value={max} onChange={(e) => setMax(+e.target.value)} aria-label="Orçamento em reais" /></label>
        <label><span className="linha"><span>Sua altura</span><output>{num(alt / 100, 2)} m</output></span><input type="range" min={145} max={205} value={alt} onChange={(e) => setAlt(+e.target.value)} aria-label="Altura em centímetros" /></label></div></div></div>
    <div className="larg secao dois"><section><h2>{t.nome}: o que conferir</h2><p style={{ margin: ".6rem 0 1rem" }}>{t.para}</p><ul>{t.confira.map((c) => <li key={c} style={{ marginBottom: ".4rem" }}>{c}</li>)}</ul></section>
      <section aria-live="polite"><h2>Seu tamanho</h2><p style={{ fontWeight: 900, fontSize: "3rem", lineHeight: 1.1, marginTop: ".4rem" }}>{s.t}{s.perto && <span style={{ fontSize: "1.3rem" }}> ou {s.perto}</span>}</p><p className="pequeno suave">Ponto de partida pela altura. Cada marca mede de um jeito, então confira a tabela do modelo. <Link href="/revista/tamanho-do-quadro">Como escolher</Link></p></section></div>
    <section className="larg" style={{ paddingBottom: "4rem" }}><h2>Ofertas para o seu perfil</h2>
      {indisponivel ? <p className="aviso erro" role="alert">O catálogo não respondeu. Tente novamente mais tarde.</p> : of.length ? <><p className="suave" style={{ marginTop: ".5rem" }}>{of.length} {of.length === 1 ? "opção" : "opções"} até {real(max, 0)}, da melhor avaliada para a pior, com peso para quem vendeu mais. Comissão não conta.</p><div className="produtos">{of.slice(0, 12).map((p) => <CartaoProduto key={p.id} p={p} />)}</div></>
        : <div className="dois" style={{ marginTop: "1rem" }}><div className="pilha"><p role="status">{itens.some(p => p.categoria === tipo) ? <>Não há ofertas de {t.nome} até {real(max, 0)}. Experimente ajustar o orçamento.</> : <>Ainda não temos ofertas verificadas de {t.nome} no catálogo. Você pode usar a estimativa de tamanho e consultar bicicletarias abaixo.</>}</p><p>Pensando em uma usada? <Link href="/revista/bicicleta-usada-o-que-conferir">O que conferir antes de pagar</Link>. <Link href="/usadas">Ver as usadas</Link></p></div>
          <div className="pilha"><h3>Avise quando aparecer</h3><Formulario key={tipo} tipo="novidades" extra={{ assunto: "achar-bike", tipo, orcamento: max, altura: alt }} /></div></div>}</section>
    {!!us.length && <section className="larg" style={{ paddingBottom: "4rem" }}><h2>Usadas, direto com o dono</h2><div className="produtos">{us.slice(0, 8).map((a) => <CartaoUsada key={a.id} a={a} />)}</div></section>}
    <section className="secao" style={{ background: "var(--concreto)" }}><div className="larg"><h2>Ver de perto</h2><p style={{ margin: ".6rem 0 1.25rem" }}>Bicicletarias próximas. Ligue e pergunte se têm {t.nome.toLowerCase()} no tamanho {s.t} para testar.</p><Perto busca={`bicicletaria ${t.nome.toLowerCase()}`} /></div></section>
  </>;
}
