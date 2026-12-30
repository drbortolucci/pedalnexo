/** Tudo o que distingue este negócio dos outros do grupo. Uma nova marca começa por aqui. */
export const EMPRESA = "pedalnexo";
export const MARCA = {
  nome: "PedalNexo",
  titulo: "PedalNexo: planeje o pedal e cuide da sua bike",
  descricao: "Planeje o pedal, cuide da bike e encontre trilhas, oficinas, grupos e ofertas de ciclismo no Brasil.",
  cor: "#b5302b",
  // Conteúdo e pedal primeiro; compra e serviço depois (direção de produto de 30/12/2026).
  menu: [["/revista", "Revista"], ["/trilhas", "Trilhas"], ["/grupos", "Grupos"], ["/eventos", "Eventos"], ["/comunidade", "Comunidade"], ["/oficinas", "Oficinas"], ["/usadas", "Usadas"], ["/furtos", "Furtos"], ["/loja", "Loja"]],
  acao: ["/garagem", "Minha garagem"],
} as const;
export const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://www.pedalnexo.com.br";
// Chave publicável: foi feita para ir ao navegador. O acesso aos dados é controlado pelas regras do banco (RLS).
export const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://gotxjatjajvtwzpfsmwl.supabase.co";
export const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_KEY || "sb_publishable_ZR4iaQ8wwsHL6-Zfk-X7LQ_phDNEm_x";

/** Endereço público de uma foto da comunidade. */
export const foto = (caminho: string) => `${SB_URL}/storage/v1/object/public/${EMPRESA}/${caminho}`;

export const LOJAS = { mercado_livre: "no Mercado Livre", shopee: "na Shopee", amazon: "na Amazon", awin: "na loja" } as const;

export const CATEGORIAS: Record<string, string> = {
  "mtb": "Mountain bike", "speed": "Speed", "gravel": "Gravel", "eletricas": "Elétricas", "urbanas": "Urbanas", "infantis": "Infantis",
  "transmissao": "Transmissão", "suspensao": "Suspensão", "rodas": "Rodas", "pneus": "Pneus", "freios": "Freios", "componentes": "Outros componentes",
  "capacetes": "Capacetes", "vestuario": "Vestuário", "sapatilhas": "Sapatilhas", "oculos": "Óculos", "acessorios": "Acessórios",
  "nutricao": "Nutrição e hidratação", "tecnologia": "Tecnologia", "ferramentas": "Ferramentas e manutenção", "transporte": "Transporte", "bikepacking": "Bikepacking",
};
export const UFS = "AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO".split(" ");
