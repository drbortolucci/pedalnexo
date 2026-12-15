export type Autor = { apelido: string } | null;
export type Anuncio = { id: number; usuario_id: string; categoria: string; titulo: string; preco: number; marca: string | null; ano: number | null; tamanho: string | null; estado: string; nota_fiscal: boolean; tem_serie: boolean; descricao: string; cidade: string; uf: string; fotos: string[]; status: "pendente" | "ativo" | "vendido" | "recusado"; criado_em: string; expira_em: string; pessoas: Autor };
export type Post = { id: number; usuario_id: string; assunto: Assunto; texto: string; fotos: string[]; curtidas: number; comentarios: number; status: string; criado_em: string; pessoas: Autor };
export type Comentario = { id: number; usuario_id: string; texto: string; status: string; criado_em: string; pessoas: Autor };
export const ASSUNTOS = { role: "Rolê", duvida: "Dúvida", mecanica: "Mecânica", conversa: "Conversa" } as const;
export type Assunto = keyof typeof ASSUNTOS;
export const TIPOS_USADA = ["mtb", "speed", "gravel", "urbanas", "eletricas", "infantis"];
export const ESTADOS = ["Como nova", "Bem cuidada", "Com marcas de uso", "Precisa de conserto"];
export const MOTIVOS = ["Bike roubada", "Golpe ou anúncio falso", "Ofensa ou assédio", "Nudez ou violência", "Expõe outra pessoa", "Propaganda", "Outro"];
// Colunas pelo nome: o WhatsApp do vendedor não é legível e "*" seria recusado.
export const C_ANUNCIO = "id,usuario_id,categoria,titulo,preco,marca,ano,tamanho,estado,nota_fiscal,tem_serie,descricao,cidade,uf,fotos,status,criado_em,expira_em,pessoas!anuncios_empresa_id_usuario_id_fkey(apelido)";
export const C_POST = "id,usuario_id,assunto,texto,fotos,curtidas,comentarios,status,criado_em,pessoas!posts_empresa_id_usuario_id_fkey(apelido)";
export const C_COMENTARIO = "id,usuario_id,texto,status,criado_em,pessoas!comentarios_empresa_id_usuario_id_fkey(apelido)";
export function haQuanto(iso: string, agora = Date.now()) {
  const m = Math.max(0, Math.floor((agora - Date.parse(iso)) / 6e4));
  if (m < 1) return "agora"; if (m < 60) return `há ${m} min`; if (m < 1440) return `há ${Math.floor(m / 60)} h`;
  const d = Math.floor(m / 1440); return d === 1 ? "ontem" : d < 30 ? `há ${d} dias` : new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
}
/** Aceita (12) 99123-4567, +55 12 99123 4567. Devolve 11 dígitos ou null. */
export function celular(s: string) { const d = s.replace(/\D/g, "").replace(/^55(?=\d{11}$)/, ""); return /^[1-9][0-9]9\d{8}$/.test(d) ? d : null; }
export type Filtro = { tipo: string; uf: string; max: number; ordem: string };
export const filtrarUsadas = (l: Anuncio[], f: Filtro) => l.filter((a) => (!f.tipo || a.categoria === f.tipo) && (!f.uf || a.uf === f.uf) && (!f.max || Number(a.preco) <= f.max))
  .sort((a, b) => (f.ordem === "barata" ? a.preco - b.preco : f.ordem === "cara" ? b.preco - a.preco : b.criado_em.localeCompare(a.criado_em)));
/** O banco escreve as mensagens de regra em português (P0001). O resto vira um texto genérico. */
export const erroDe = (e: { code?: string; message: string }) => (e.code === "P0001" ? e.message : e.code === "23505" ? "Você já fez isso antes." : e.code === "23514" ? "Algum campo está fora do formato. Confira e tente de novo." : "Não deu certo agora. Confira a internet e tente de novo.");
export type Furto = { id: number; usuario_id: string; ocorrencia: "furto" | "roubo"; categoria: string; titulo: string; cor: string; serie_fim: string | null; ocorrido_em: string; bairro: string | null; cidade: string; uf: string; descricao: string; fotos: string[]; status: "pendente" | "ativo" | "recuperada" | "recusado"; criado_em: string };
export type Achado = { id: number; titulo: string; cor: string; cidade: string; uf: string; ocorrido_em: string };
export const C_FURTO = "id,usuario_id,ocorrencia,categoria,titulo,cor,serie_fim,ocorrido_em,bairro,cidade,uf,descricao,fotos,status,criado_em";
export const CHAVE_FURTO = "pedalnexo.furto";
/** Deixa só letras e números em maiúscula. Devolve null se não serve como número de série. */
export function serie(s: string) { const t = s.toUpperCase().replace(/[^A-Z0-9]/g, ""); return /^[A-Z0-9]{4,30}$/.test(t) && !/^(.)\1+$/.test(t) ? t : null; }
