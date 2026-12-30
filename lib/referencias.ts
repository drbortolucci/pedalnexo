import { agenda, clubes, revisao } from "./agenda-publica.ts"

export type Referencia = {
  id: string
  nome: string
  cidades: string[]
  uf: string
  data?: string
  url: string
  fonte: string
  revisao: string
}
const sjc = "https://www.sjc.sp.gov.br/noticias/2026/maio/08/sao-jose-lanca-programa-de-cicloturismo-neste-sabado/"
const sc = "https://www.setur.sc.gov.br/5-roteiros-de-cicloturismo-para-se-aventurar-pelo-estado-de-sc/"
const rotas: [string, string, string[], string, string, string][] = [
  ["pinheiros", "Ciclovia do Rio Pinheiros", ["São Paulo"], "SP", "Ciclovia Digital", "https://cicloviadigital.wesafer.com/"],
  ["jaguari", "Rota da Represa do Jaguari", ["São José dos Campos"], "SP", "Prefeitura de São José dos Campos", sjc],
  ["muriquis", "Rota dos Muriquis", ["São José dos Campos"], "SP", "Prefeitura de São José dos Campos", sjc],
  ["sjc", "Rota São José dos Campos", ["São José dos Campos"], "SP", "Prefeitura de São José dos Campos", sjc],
  ["campo-grande", "Campo Grande / Bom Jesus", ["Jacareí"], "SP", "Plano de turismo de Jacareí (PDF)", "https://www.jacarei.sp.gov.br/wp-content/uploads/2024/06/09.04.24-PlanoTurismo_aprovado.pdf#page=269"],
  ["fe", "Caminho da Fé • ramal principal", ["Águas da Prata", "Campos do Jordão", "Aparecida"], "SP", "Caminho da Fé (PDF)", "https://caminhodafe.com.br/ptbr/wp-content/uploads/2026/11/Planilha-15-Ramal-Principal-Aguas-da-Prata-Edicao-19.01.pdf#page=2"],
  ["europeu", "Circuito Vale Europeu", ["Timbó", "Pomerode", "Indaial"], "SC", "Setur SC", sc],
  ["costa", "Circuito Costa Verde e Mar", ["Bombinhas", "Porto Belo", "Itapema", "Itajaí", "Navegantes"], "SC", "Turismo de Bombinhas (PDF)", "https://turismo.bombinhas.sc.gov.br/uploads/sites/59/2023/08/1463155_Guia_de_Cicloturismo_Costa_Verde__Mar1.pdf#page=2"],
  ["araucarias", "Circuito das Araucárias", ["São Bento do Sul", "Corupá", "Campo Alegre", "Rio Negrinho"], "SC", "Setur SC", sc],
  ["caminho-araucarias", "Caminho das Araucárias", ["São Joaquim", "Urubici"], "SC", "Setur SC", sc],
  ["tropeiros", "Rota dos Tropeiros", ["Lages"], "SC", "Setur SC", sc],
  ["ilha", "Volta à Ilha", ["Florianópolis"], "SC", "Setur SC", sc],
]

const grupos: Referencia[] = clubes.map(([id, nome, cidade, uf]) => ({
  id: "acp-" + id, nome, cidades: [cidade], uf, revisao,
  fonte: "Randonneurs Brasil", url: "https://www.randonneursbrasil.org/clubes-organizadores/",
}))
const eventos: Referencia[] = grupos.flatMap(grupo =>
  (agenda[grupo.id.slice(4)] ?? []).map(([data, km]) => ({
    ...grupo, id: grupo.id + "-" + data + "-" + km, data,
    nome: "BRM " + km + " km • " + grupo.nome,
    url: "https://www.randonneursbrasil.org/calendario-2027/",
  }))
).sort((a, b) => a.data.localeCompare(b.data))
const trilhas: Referencia[] = rotas.map(([id, nome, cidades, uf, fonte, url]) => ({
  id: "rota-" + id, nome, cidades, uf, fonte, url, revisao,
}))

const normal = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().replace(/\s+/g, " ").toUpperCase()
export function diaBrasil(agora: Date) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(agora)
}
export function referencias(tipo: string, cidade = "", hoje = diaBrasil(new Date())) {
  const lista = tipo === "grupo" ? grupos : tipo === "trilha" ? trilhas :
    tipo === "evento" ? eventos.filter(e => e.data && e.data >= hoje) : []
  const q = normal(cidade)
  if (!q) return lista
  if (/^[A-Z]{2}$/.test(q)) return lista.filter(item => q === item.uf)
  const local = q.match(/^(.+?)\s*[,/\-]\s*([A-Z]{2})$/)
  const nome = local ? local[1] : q
  return lista.filter(item => (!local || item.uf === local[2]) &&
    item.cidades.some(c => normal(c) === nome))
}
