import type { Pedalada } from "./pedaladas";
/** Desafios pessoais do mês, calculados das próprias pedaladas. Sem ranking, sem prêmio e sem pontuar velocidade. Mesma regra em mobile/.../Challenges.kt. */
export const METAS = { distancia: [50, 100, 200, 400], dias: [4, 8, 12, 20] } as const;
export type Desafio = { id: keyof typeof METAS; feito: number; meta: number; completo: boolean };
const dia = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" });
export function desafiosDoMes(pedaladas: Pick<Pedalada, "id" | "inicio" | "distancia_m">[], agora = new Date()): Desafio[] {
  const mes = dia.format(agora).slice(0, 7), dias = new Set<string>(), vistas = new Set<string>();
  let metros = 0;
  for (const p of pedaladas) {
    const t = new Date(p.inicio), m = Number(p.distancia_m);
    if (vistas.has(p.id) || Number.isNaN(+t) || t > agora || !dia.format(t).startsWith(mes) || !(m > 0)) continue;
    vistas.add(p.id); metros += m;
    // Um dia conta a partir de 1 km, para um toque sem querer não virar pedal.
    if (m >= 1000) dias.add(dia.format(t));
  }
  const montar = (id: Desafio["id"], feito: number): Desafio => { const l = METAS[id], meta = l.find((x) => feito < x) ?? l[l.length - 1]; return { id, feito, meta, completo: feito >= l[l.length - 1] }; };
  return [montar("distancia", Math.floor(metros / 100) / 10), montar("dias", dias.size)];
}
