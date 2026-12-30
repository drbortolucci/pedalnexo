import type { Ponto } from "./tipos";

export const real = (n: number, casas = 2) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: casas, maximumFractionDigits: casas });
export const num = (n: number, casas = 0) => n.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
export const dataBR = (s: string) => new Date(s.length === 10 ? s + "T12:00:00" : s).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
export const slug = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

export const MODALIDADES = { mtb: { nome: "MTB", v: 17 }, gravel: { nome: "Gravel", v: 21 }, speed: { nome: "Speed", v: 26 }, urbana: { nome: "Urbana", v: 16 } };
export type Modalidade = keyof typeof MODALIDADES;

/** Estimativa de pedal. Tempo: plano na velocidade da modalidade + 1 h a cada 800 m de subida. Água: 0,4 a 0,8 L/h conforme o calor. Carboidrato: 30 a 60 g/h. */
export function planejar(km: number, subida: number, temp: number, m: Modalidade) {
  const horas = km / MODALIDADES[m].v + subida / 800;
  const porHora = 0.4 + 0.4 * Math.min(1, Math.max(0, (temp - 15) / 18));
  const carboHora = horas < 1.25 ? 0 : horas < 2.5 ? 30 : 60;
  return { horas, agua: horas * porHora, carbo: Math.round((carboHora * horas) / 5) * 5, inclinacao: km ? subida / (km * 10) : 0 };
}
export const duracao = (h: number) => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, "0")}`; };

export const velocidade = (coroa: number, pinhao: number, cadencia: number, circ: number) => (coroa / pinhao) * cadencia * circ * 0.06;

export function distanciaKm(a: [number, number], b: [number, number]) {
  const r = Math.PI / 180, dLat = (b[0] - a[0]) * r, dLon = (b[1] - a[1]) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
/** Resume um percurso. A subida só conta variações de 5 m ou mais, para descartar o ruído do GPS. */
export function resumirRota(pts: { lat: number; lon: number; ele: number | null }[]) {
  let km = 0, subida = 0, ref: number | null = null;
  const perfil: Ponto[] = [], tracado: [number, number][] = [];
  pts.forEach((p, i) => {
    if (i) km += distanciaKm([pts[i - 1].lat, pts[i - 1].lon], [p.lat, p.lon]);
    if (p.ele !== null) {
      if (ref === null) ref = p.ele;
      else if (Math.abs(p.ele - ref) >= 5) { if (p.ele > ref) subida += p.ele - ref; ref = p.ele; }
      perfil.push([+km.toFixed(2), Math.round(p.ele)]);
    }
    tracado.push([+p.lat.toFixed(5), +p.lon.toFixed(5)]);
  });
  return { km: +km.toFixed(1), subida: Math.round(subida), perfil: reduzir(perfil, 160), tracado: reduzir(tracado, 300) };
}
export function reduzir<T>(v: T[], max: number): T[] {
  if (v.length <= max) return v;
  return Array.from({ length: max }, (_, i) => v[Math.round((i * (v.length - 1)) / (max - 1))]);
}
export const dificuldade = (km: number, subida: number) => { const e = km + subida / 25; return e < 30 ? "Leve" : e < 70 ? "Moderado" : e < 120 ? "Difícil" : "Muito difícil"; };

export type Premissas = { vendas: number; ticket: number; comissao: number; conversao: number; oficinas: number; plano: number; servicos: number; valorServico: number; taxaServico: number; leads: number; valorLead: number; outras: number; custos: number };
export const BASE: Premissas = { vendas: 834, ticket: 300, comissao: 8, conversao: 2, oficinas: 100, plano: 99.9, servicos: 200, valorServico: 300, taxaServico: 10, leads: 100, valorLead: 80, outras: 6000, custos: 500 };
export function cenario(fator: number): Premissas {
  const f = (n: number) => Math.round(n * fator);
  return { ...BASE, vendas: f(BASE.vendas), oficinas: f(BASE.oficinas), servicos: f(BASE.servicos), leads: f(BASE.leads), outras: f(BASE.outras) };
}
export function simular(p: Premissas) {
  const porVenda = (p.ticket * p.comissao) / 100;
  const linhas = { "Produtos afiliados": p.vendas * porVenda, "Assinaturas de oficinas": p.oficinas * p.plano, "Comissão de serviços": (p.servicos * p.valorServico * p.taxaServico) / 100, "Indicações de seguros": p.leads * p.valorLead, "Eventos, publicidade e outras": p.outras };
  const total = Object.values(linhas).reduce((a, b) => a + b, 0);
  const taxa = p.conversao / 100;
  return { linhas, total, resultado: total - p.custos, cliques: taxa ? Math.ceil(p.vendas / taxa) : 0, equilibrioVendas: porVenda ? Math.ceil(p.custos / porVenda) : 0, equilibrioCliques: porVenda && taxa ? Math.ceil(p.custos / porVenda / taxa) : 0 };
}

export type Plano = { id: string; nome: string; km: number; dica: string };
export const REVISOES: Plano[] = [
  { id: "corrente-lub", nome: "Limpar e lubrificar a corrente", km: 200, dica: "Antes disso se pegou chuva ou lama." },
  { id: "corrente-med", nome: "Medir o desgaste da corrente", km: 500, dica: "Com um medidor de corrente, leva um minuto." },
  { id: "freios", nome: "Conferir pastilhas e cabos", km: 1000, dica: "Pastilha fina demais estraga o disco." },
  { id: "revisao", nome: "Revisão geral na oficina", km: 2500, dica: "Centragem das rodas, folgas e apertos." },
  { id: "rolamentos", nome: "Rolamentos, cubos e movimento central", km: 5000, dica: "Antes se houver ruído ou folga." },
];
/** Intervalos são ponto de partida; o manual do fabricante vale mais. */
export function proximas(km: number, feitas: Record<string, number>) {
  return REVISOES.map((r) => { const falta = (feitas[r.id] ?? 0) + r.km - km; return { ...r, falta, estado: falta <= 0 ? "vencida" : falta <= r.km * 0.2 ? "perto" : "ok" } as const; }).sort((a, b) => a.falta - b.falta);
}
export type Cuidado = { bike: string; nome: string; falta: number };
/** O cuidado mais atrasado entre todas as bikes. Vem do aparelho da pessoa, então item estragado é ignorado. */
export function maisUrgente(bikes: unknown): Cuidado | null {
  if (!Array.isArray(bikes)) return null;
  const l = bikes.flatMap((b) => {
    if (!b || typeof b !== "object" || typeof b.nome !== "string" || !Number.isFinite(b.km) || b.km < 0) return [];
    const r = proximas(b.km, b.feitas && typeof b.feitas === "object" ? b.feitas : {})[0];
    return Number.isFinite(r.falta) ? [{ bike: b.nome as string, nome: r.nome, falta: r.falta }] : [];
  });
  return l.sort((a, b) => a.falta - b.falta)[0] ?? null;
}
export function lerTabela(texto: string) {
  const linhas = texto.replace(/\r/g, "").split("\n").filter((l) => l.trim());
  if (linhas.length < 2) return [];
  const sep = linhas[0].includes("\t") ? "\t" : ";";
  const cab = linhas[0].split(sep).map((c) => slug(c));
  return linhas.slice(1).map((l) => { const v = l.split(sep); return Object.fromEntries(cab.map((c, i) => [c, (v[i] ?? "").trim().replace(/^"|"$/g, "")])); });
}
export const lerPreco = (s: string) => { const t = s.replace(/[^\d.,]/g, ""); return Number(t.includes(",") || /^\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, "").replace(",", ".") : t); };
