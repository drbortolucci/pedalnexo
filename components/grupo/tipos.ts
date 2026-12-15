import type { Estagio, Plano } from "@/lib/grupo";
export type Empresa = { id: string; tipo: "grupo" | "negocio"; nome: string; segmento: string; proposta: string | null; publico: string | null; modelo: string; estagio: Estagio; gate: number; ordem: number; motores: string[]; monetizacao: string[]; dominio: string | null; regulatorio: string | null; premissas: Partial<Plano> };
export type Fin = { recebida: number; aprovada: number; pendente: number; custos: number; meta: number; orcamento: number };
export type Resumo = { id: string; financeiro: Fin; acumulado: { recebida: number; custos: number }; indicadores: Record<string, number> | null; pendencias: number; falhas: number; suspensa: boolean };
