/** Convite de desafio do aplicativo. Mesmo formato de mobile/.../Dare.kt. Vem de fora: tudo é conferido. */
export type Convite = { nome: string; por: string; meta: string; datas: string; terminou: boolean };
const UNIDADES = { km: 2000, dias: 366, horas: 300 } as const;
const limpar = (s: string, n: number) => s.replace(/[\p{C}\s]+/gu, " ").trim().slice(0, n);
const data = (s: string) => { if (!/^\d{4}-\d\d-\d\d$/.test(s)) return null; const d = new Date(`${s}T12:00:00-03:00`); return Number.isNaN(+d) || d.toISOString().slice(0, 10) !== s ? null : d; };
export function lerConvite(hash: string, agora = new Date()): Convite | null {
  const p = new URLSearchParams(hash.replace(/^#/, "").slice(0, 1500)), t = p.get("t") as keyof typeof UNIDADES, m = Number(p.get("m")), i = data(p.get("i") ?? ""), f = data(p.get("f") ?? ""), nome = limpar(p.get("n") ?? "", 40);
  if (p.get("v") !== "1" || !Object.hasOwn(UNIDADES, t ?? "") || !Number.isInteger(m) || m < 1 || m > UNIDADES[t] || !i || !f || f < i || +f - +i > 366 * 864e5 || !nome) return null;
  const c = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", timeZone: "America/Sao_Paulo" }), hoje = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(agora);
  return { nome, por: limpar(p.get("c") ?? "", 24), meta: `${m} ${m === 1 && t !== "km" ? t.slice(0, -1) : t}`, datas: `${c.format(i)} a ${c.format(f)}`.replace(/\./g, ""), terminou: hoje > p.get("f")! };
}
