import type { TipoLocal } from "../lib/tipos.ts";
/** Referências públicas para quem procura fora do que a PedalNexo já conferiu: nome, estado e página. O aplicativo usa a mesma lista (npm run revista:app). */
export const REFERENCIAS: Partial<Record<TipoLocal, [nome: string, regiao: string, url: string][]>> = {
  trilha: [
    ["Circuito Vale Europeu", "SC", "https://valeeuropeucatarinense.com.br/circuito-cicloturismo/"],
    ["Circuito Costa Verde e Mar", "SC", "https://www.clubedecicloturismo.com.br/o-clube"],
    ["Circuito das Araucárias", "SC", "https://www.clubedecicloturismo.com.br/o-clube"],
    ["Caminho da Fé", "SP / MG", "https://www.bikersriopardo.com.br/cicloviagem"],
    ["Serra da Canastra", "MG", "https://www.bikersriopardo.com.br/cicloviagem"],
  ],
  grupo: [
    ["Randonneur Cicloloucos", "RS", "https://www.cicloloucos.com.br/"],
    ["Audax Floripa", "SC", "https://audaxfloripa.com.br/"],
    ["Audax Curitiba", "PR", "https://www.randonneursbrasil.org/calendario-2027/"],
    ["Audax Minas", "MG", "https://www.randonneursbrasil.org/calendario-2027/"],
    ["Lagos Randonneurs", "RJ", "https://www.randonneursbrasil.org/calendario-2027/"],
    ["Randoneiro Cristal", "GO", "https://www.randonneursbrasil.org/calendario-2027/"],
    ["Randonneurs Litoral", "SP", "https://www.randonneursbrasil.org/calendario-2027/"],
    ["Audax Rota do Cacau", "BA", "https://www.randonneursbrasil.org/calendario-2027/"],
    ["Inconfidentes Pedalantes", "MG", "https://www.randonneursbrasil.org/calendario-2027/"],
    ["Urussanga Ciclismo", "SC", "https://www.randonneursbrasil.org/calendario-2027/"],
  ],
  evento: [
    ["BRM 200 km — Cicloloucos", "09/01/2027 · RS", "https://www.cicloloucos.com.br/"],
    ["BRM 300 km — Audax Curitiba", "16/01/2027 · PR", "https://www.randonneursbrasil.org/calendario-2027/"],
    ["BRM 200 km — Audax Rota do Cacau", "20/02/2027 · BA", "https://www.randonneursbrasil.org/calendario-2027/"],
    ["BRM 300 km — Audax Floripa", "28/02/2027 · SC", "https://audaxfloripa.com.br/"],
    ["BRM 400 km — Audax Floripa", "03/04/2027 · SC", "https://audaxfloripa.com.br/"],
  ],
  oficina: [
  ],
};
