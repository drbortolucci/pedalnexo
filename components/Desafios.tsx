import { num } from "@/lib/calculos";
import { desafiosDoMes } from "@/lib/desafios";
import type { Pedalada } from "@/lib/pedaladas";
const TEXTO = { distancia: { nome: "Distância", un: "km" }, dias: { nome: "Dias pedalando", un: "dias" } };
export function Desafios({ pedaladas }: { pedaladas: Pedalada[] }) {
  const mes = new Date().toLocaleDateString("pt-BR", { month: "long", timeZone: "America/Sao_Paulo" });
  return <section aria-labelledby="desafios" style={{ marginTop: "2.5rem" }}><h2 id="desafios">Desafios de {mes}</h2>
    <p className="suave" style={{ margin: ".5rem 0 1rem" }}>Só seus: contam as pedaladas gravadas no aplicativo. Ninguém mais vê.</p>
    <div className="campos">{desafiosDoMes(pedaladas).map((d) => <div key={d.id}><p><strong>{TEXTO[d.id].nome}</strong></p>
      <progress value={Math.min(d.feito, d.meta)} max={d.meta} aria-label={TEXTO[d.id].nome} style={{ width: "100%", height: "1rem", accentColor: "var(--placa)" }} />
      <p className="pequeno">{num(d.feito, d.id === "distancia" ? 1 : 0)} de {d.meta} {TEXTO[d.id].un}{d.completo && ", desafio do mês completo"}</p></div>)}</div></section>;
}
