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

/** Traços do percurso em coordenadas de tela, com o norte para cima. Mais de um minuto sem ponto é pausa ou falta de sinal: vira um vão, não uma reta. */
export function tracar(trajeto: unknown, largura = 320, altura = 200, margem = 14) {
  const p = (Array.isArray(trajeto) ? trajeto : []).filter((x): x is [number, number, number] => Array.isArray(x) && x.length >= 3 && x.every(Number.isFinite) && Math.abs(x[0]) <= 90 && Math.abs(x[1]) <= 180);
  if (p.length < 2) return null;
  const lats = p.map((x) => x[0]), min = (v: number[]) => v.reduce((a, b) => Math.min(a, b)), max = (v: number[]) => v.reduce((a, b) => Math.max(a, b));
  const enc = Math.cos(((min(lats) + max(lats)) / 2) * (Math.PI / 180)), xs = p.map((x) => x[1] * enc);
  const x0 = min(xs), y1 = max(lats), dx = max(xs) - x0, dy = y1 - min(lats);
  if (!dx && !dy) return null;
  const e = Math.min(dx ? (largura - 2 * margem) / dx : Infinity, dy ? (altura - 2 * margem) / dy : Infinity);
  const ox = (largura - dx * e) / 2, oy = (altura - dy * e) / 2;
  const pt = (i: number): [number, number] => [+(ox + (xs[i] - x0) * e).toFixed(1), +(oy + (y1 - lats[i]) * e).toFixed(1)];
  return { d: p.map((x, i) => `${i && x[2] - p[i - 1][2] <= 60 ? "L" : "M"}${pt(i).join(" ")}`).join(""), inicio: pt(0), fim: pt(p.length - 1) };
}
