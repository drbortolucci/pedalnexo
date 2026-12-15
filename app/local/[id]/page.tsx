import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Avaliar } from "@/components/Avaliar";
import { Cabeca } from "@/components/Cabeca";
import { Formulario } from "@/components/Formulario";
import { lerPontos, Perfil, Tracado } from "@/components/Perfil";
import { dataBR, dificuldade, num } from "@/lib/calculos";
import { local } from "@/lib/dados";
export const revalidate = 300;
type P = { params: Promise<{ id: string }> };
const ROT: Record<string, string> = { endereco: "Endereço", contato: "Contato", especialidades: "Especialidades", modalidade: "Modalidade", ritmo: "Ritmo", dias: "Dias", encontro: "Encontro", distancias: "Distâncias", acesso: "Acesso", percorrida: "Percorrida em" };
export async function generateMetadata({ params }: P): Promise<Metadata> { const l = await local((await params).id); return l ? { title: `${l.nome}, ${l.cidade}`, description: l.descricao?.slice(0, 155) } : {}; }
export default async function PaginaLocal({ params }: P) {
  const l = await local((await params).id);
  if (!l) notFound();
  const d = l.detalhes, km = Number(d.km), sub = Number(d.subida);
  return <><Cabeca t={l.nome}>{l.cidade}, {l.uf}{l.data_evento && `, ${dataBR(l.data_evento)}`}</Cabeca>
    <div className="larg secao dois"><div className="pilha">
      {l.tipo === "trilha" && km > 0 && <dl className="numeros"><div><dt>Distância</dt><dd>{num(km, 1)} km</dd></div>{sub > 0 && <div><dt>Subida</dt><dd>{num(sub)} m</dd></div>}<div><dt>Esforço estimado</dt><dd>{dificuldade(km, sub || 0)}</dd></div></dl>}
      <Perfil pontos={lerPontos(d.perfil)} />
      {l.descricao && <p style={{ whiteSpace: "pre-line" }}>{l.descricao}</p>}
      <dl className="ficha">{Object.entries(ROT).filter(([k]) => typeof d[k] === "string" && d[k]).map(([k, r]) => <div key={k} style={{ display: "contents" }}><dt>{r}</dt><dd>{k === "percorrida" ? dataBR(String(d[k])) : String(d[k])}</dd></div>)}<dt>Conferido em</dt><dd>{dataBR(l.verificado_em)}</dd></dl>
      {l.site && <p><a className="botao" href={l.site} target="_blank" rel="nofollow noopener ugc">{l.tipo === "evento" ? "Ir para a inscrição" : "Abrir canal oficial"}</a></p>}
      <Tracado pontos={lerPontos(d.tracado)} />
    </div><div className="pilha">
      {l.tipo === "oficina" ? <><h2>Pedir orçamento</h2><Formulario tipo="orcamento" extra={{ local_id: l.id, oficina: l.nome }} /><h2 style={{ marginTop: "2.5rem" }}>Avaliações</h2><p>{l.nota ? `${num(l.nota, 1)} de 5, com ${l.avaliacoes} ${l.avaliacoes === 1 ? "avaliação" : "avaliações"}.` : "Ainda sem avaliações."}</p><Avaliar id={l.id} /></>
        : <><h2>Algo mudou?</h2><p>Se a informação está errada ou você representa este cadastro, escreva para nós.</p><Formulario tipo="privacidade" extra={{ local_id: l.id }} /></>}
    </div></div></>;
}
