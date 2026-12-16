type Registro = { empresa: string; cidade: string | null; etapa: string; segmento: string;
  crm_uf?: string | null; crm_origem?: string; crm_permissao?: string };

function normalizar(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export function filtrarCRM<T extends Registro>(dados: T[], termo: string, uf: string, etapa: string) {
  const alvo = normalizar(termo);
  return dados.filter(o => (!uf || o.crm_uf === uf) && (!etapa || o.etapa === etapa)
    && [o.empresa, o.cidade, o.segmento, o.crm_origem].some(s => normalizar(s || "").includes(alvo)));
}

export function resumoCRM(dados: Registro[]) {
  const convertidas = dados.filter(o => ["contratada", "onboarding", "ativa"].includes(o.etapa)).length;
  const oposicoes = dados.filter(o => o.crm_permissao === "oposicao").length;
  return { convertidas, oposicoes, taxa: dados.length ? Math.round(1000 * convertidas / dados.length) / 10 : 0 };
}
