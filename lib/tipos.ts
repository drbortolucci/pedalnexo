export type Produto = {
  id: number; slug: string; nome: string; categoria: string; marca: string | null; condicao: "novo" | "usado"; preco: number;
  loja: "mercado_livre" | "shopee" | "amazon" | "awin"; vendas: number | null; avaliacao: number | null; automatico?: boolean;
  imagem_url: string | null; link_afiliado: string; resumo: string | null; status: "ativo" | "revalidar" | "inativo"; preco_verificado_em: string;
};
export type TipoLocal = "oficina" | "grupo" | "evento" | "trilha";
export type Local = {
  id: number; tipo: TipoLocal; nome: string; cidade: string; uf: string; descricao: string | null; site: string | null;
  detalhes: Record<string, unknown>; data_evento: string | null; nota: number | null; avaliacoes: number; verificado_em: string;
};
export type Ponto = [km: number, ele: number];
