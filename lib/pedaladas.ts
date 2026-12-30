/** Leitura das pedaladas sincronizadas. O contrato está em docs/SINCRONIZACAO.md. */
export type Pedalada = { id: string; bicicleta_id: string | null; inicio: string; duracao_s: number; distancia_m: number };
export type Odometro = { id: string; km: number; kmEm?: string; em: string };

const ms = (s: string | undefined) => { const t = Date.parse(s ?? ""); return Number.isFinite(t) ? t : null; };
/** Quilometragem de hoje: o que a pessoa leu no odômetro mais as pedaladas que começaram depois da leitura.
 * É conta, não soma gravada: receber a mesma pedalada de novo, editar ou excluir nunca deixa o número errado. */
export function kmAtual(b: Odometro, pedaladas: Pedalada[]) {
  const desde = ms(b.kmEm) ?? ms(b.em) ?? Infinity;
  const vistas = new Set<string>();
  const metros = pedaladas.reduce((t, p) => {
    if (p.bicicleta_id !== b.id || vistas.has(p.id) || (ms(p.inicio) ?? -Infinity) < desde || !(Number(p.distancia_m) > 0)) return t;
    vistas.add(p.id); return t + Number(p.distancia_m);
  }, 0);
  return Math.round((b.km + metros / 1000) * 10) / 10;
}
export const velocidadeMedia = (p: Pick<Pedalada, "duracao_s" | "distancia_m">) => (p.duracao_s > 0 ? (Number(p.distancia_m) / p.duracao_s) * 3.6 : 0);
