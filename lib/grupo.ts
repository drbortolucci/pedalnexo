export type Estagio = "em_estudo" | "em_validacao" | "em_desenvolvimento" | "em_operacao" | "em_expansao" | "pausada" | "descontinuada";
export const ESTAGIOS: Record<Estagio, string> = { em_estudo: "Em estudo", em_validacao: "Em validação", em_desenvolvimento: "Em desenvolvimento", em_operacao: "Em operação", em_expansao: "Em expansão", pausada: "Pausada", descontinuada: "Descontinuada" };
export const GATES = ["", "Descoberta", "Validação", "Produto mínimo", "Lançamento", "Encaixe no mercado", "Escala", "Gestão de portfólio"];
export const MODELOS: Record<string, string> = { marketplace_afiliado: "Loja de afiliados", marketplace_servicos: "Marketplace de serviços", saas_b2b: "SaaS para empresas", diretorio: "Diretório", comunidade: "Comunidade", editorial: "Conteúdo", hibrido: "Híbrido" };
/** pronto = existe e roda na PedalNexo; parcial = existe só uma parte; falta = não existe. */
export const MOTORES: Record<string, { nome: string; estado: "pronto" | "parcial" | "falta" }> = {
  comercio: { nome: "Comércio", estado: "pronto" }, servicos: { nome: "Serviços", estado: "parcial" }, parceiros: { nome: "Parceiros", estado: "parcial" }, conteudo: { nome: "Conteúdo", estado: "parcial" },
  comunidade: { nome: "Comunidade", estado: "parcial" }, financeiro: { nome: "Financeiro", estado: "pronto" }, governanca: { nome: "Governança", estado: "pronto" },
  geo: { nome: "Geográfico", estado: "falta" }, inteligencia: { nome: "Inteligência", estado: "falta" }, assinaturas: { nome: "Assinaturas", estado: "falta" },
};
export const reuso = (m: string[]) => (m.length ? Math.round((m.reduce((a, k) => a + ({ pronto: 1, parcial: 0.5, falta: 0 }[MOTORES[k]?.estado ?? "falta"]), 0) / m.length) * 100) : 0);

export const CRITERIOS = {
  receita: ["Potencial de receita", 20], recorrencia: ["Receita recorrente", 15], automacao: ["Capacidade de automação", 15], demanda: ["Demanda comprovada", 15], reuso: ["Reaproveitamento de tecnologia", 10],
  investimento: ["Baixo investimento inicial", 10], velocidade: ["Velocidade de lançamento", 5], diferenciacao: ["Diferenciação", 5], risco: ["Risco regulatório e operacional", 5],
} as const;
export type Criterio = keyof typeof CRITERIOS;
export type Nota = { criterio: Criterio; nota: number; base: "verificado" | "estimativa" | "hipotese"; evidencia: string };
/** 0 a 100. Só existe com todas as notas: pontuação parcial enganaria na comparação. Risco alto tira pontos. */
export function pontuar(notas: Nota[]) {
  const ks = Object.keys(CRITERIOS) as Criterio[], m = new Map(notas.map((n) => [n.criterio, n])), faltam = ks.filter((k) => !m.has(k));
  if (faltam.length) return { total: null, confianca: null, faltam: faltam.length };
  let total = 0, conf = 0;
  for (const k of ks) { const n = m.get(k)!, p = CRITERIOS[k][1]; total += (p * (k === "risco" ? 10 - n.nota : n.nota)) / 10; conf += p * { verificado: 1, estimativa: 0.5, hipotese: 0.15 }[n.base]; }
  return { total: Math.round(total), confianca: conf >= 75 ? "Alta" : conf >= 45 ? "Média" : "Baixa", faltam: 0 };
}

export type Plano = { receita: number; ticket: number; churn: number; variavel: number; fixo: number; investimento: number; cac: number; rampa: number };
/** Tudo zerado de propósito: premissa genérica gera payback e ROI que parecem reais e não são. */
export const PLANO: Plano = { receita: 0, ticket: 0, churn: 0, variavel: 0, fixo: 0, investimento: 0, cac: 0, rampa: 0 };
export const preenchido = (p: Partial<Plano>) => [p.receita, p.ticket, p.fixo, p.investimento, p.rampa].every((v) => Number(v) > 0);
export const CENARIOS = { Conservador: { receita: 0.4, fixo: 1 }, Base: { receita: 1, fixo: 1 }, Agressivo: { receita: 1.5, fixo: 1.2 }, "Expansão internacional": { receita: 2, fixo: 2 } } as const;
export type Cenario = keyof typeof CENARIOS;
export function projetar(p: Plano, c: Cenario = "Base") {
  const f = CENARIOS[c], alvo = p.receita * f.receita, fixo = p.fixo * f.fixo, mc = 1 - p.variavel / 100, ch = p.churn / 100, meta = p.ticket > 0 ? alvo / p.ticket : 0;
  const maduro = alvo * mc - fixo - meta * ch * p.cac;
  const sobra = mc - (p.ticket > 0 ? (ch * p.cac) / p.ticket : 0);
  let caixa = -p.investimento, fundo = caixa, payback: number | null = null, antes = 0, em36 = 0;
  for (let m = 1; m <= 60; m++) {
    const cl = meta * Math.min(1, m / Math.max(1, p.rampa)), novos = Math.max(0, cl - antes * (1 - ch));
    caixa += cl * p.ticket * mc - fixo - novos * p.cac; antes = cl; fundo = Math.min(fundo, caixa);
    if (payback === null && caixa >= 0) payback = m; else if (caixa < 0) payback = null;
    if (m === 36) em36 = caixa;
  }
  const capital = Math.max(0, -fundo);
  return { receita: alvo, resultado: maduro, margem: alvo ? maduro / alvo : 0, clientes: Math.ceil(meta), equilibrio: sobra > 0 ? fixo / sobra : null, ltv: ch ? (p.ticket * mc) / ch : null, capital, payback, roi36: capital ? em36 / capital : null };
}
export const MARCOS = [5000, 10000, 20000, 50000, 100000, 250000, 500000, 1000000];
/** Quantas empresas maduras, na ordem do roadmap, somam cada marco. null = o portfólio inteiro não alcança. */
export function empresasPara(alvo: number, receitas: number[]) { let s = 0; for (let i = 0; i < receitas.length; i++) { s += receitas[i]; if (s >= alvo) return i + 1; } return null; }
export function fluxoDescontado(caixaAno: number, cresc: number, desconto: number, perpetuo: number, anos = 5) {
  if (desconto <= perpetuo) return null;
  let v = 0, c = caixaAno; for (let a = 1; a <= anos; a++) { c *= 1 + cresc / 100; v += c / (1 + desconto / 100) ** a; }
  return v + (c * (1 + perpetuo / 100)) / ((desconto - perpetuo) / 100) / (1 + desconto / 100) ** anos;
}
