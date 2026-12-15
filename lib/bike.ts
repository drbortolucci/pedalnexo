import type { Produto } from "./tipos";
export type TipoBike = "gravel" | "mtb" | "speed" | "urbanas" | "eletricas";
export const TIPOS: Record<TipoBike, { nome: string; para: string; confira: string[] }> = {
  gravel: { nome: "Gravel", para: "Asfalto e estrada de terra na mesma volta.", confira: ["Espaço no quadro para pneu de 40 mm ou mais", "Freio a disco, de preferência hidráulico", "Eixo passante nas duas rodas", "Marcha leve para subir na terra: cassete com pinhão de 34 dentes ou mais"] },
  mtb: { nome: "MTB", para: "Trilha, terra solta e descida.", confira: ["Aro 29 e pneu a partir de 2.1", "Freio hidráulico a disco", "Suspensão a ar com trava, se o orçamento permitir", "Coroa única na frente e 11 ou 12 marchas atrás"] },
  speed: { nome: "Speed", para: "Asfalto, velocidade e pedal em grupo.", confira: ["Espaço para pneu de 28 mm ou mais", "Trocador de marcha integrado ao freio", "Garfo de carbono, que filtra a vibração", "Marcha leve o bastante para a serra da sua região"] },
  urbanas: { nome: "Urbana", para: "Trabalho, mercado e ciclovia.", confira: ["Furação para bagageiro e para-lama", "Pneu de 35 mm ou mais, com proteção contra furo", "Posição confortável, com guidão alto", "Peso que você consegue carregar na escada"] },
  eletricas: { nome: "Elétrica", para: "Subida sem suor e distância maior.", confira: ["Motor de até 1.000 W e 32 km/h, com assistência só ao pedalar", "Bateria com certificação e preço de reposição informado", "Assistência técnica na sua cidade", "Peso total e autonomia medida com o seu peso"] },
};
/** Ponto de partida geral. A tabela do fabricante para aquele modelo vale mais. */
export function tamanho(cm: number) {
  const f: [number, string][] = [[158, "XS"], [168, "S"], [177, "M"], [186, "L"], [195, "XL"], [999, "XXL"]];
  const i = f.findIndex(([m]) => cm < m), t = f[i][1], perto = i < f.length - 1 && f[i][0] - cm <= 2 ? f[i + 1][1] : i > 0 && cm - f[i - 1][0] < 2 ? f[i - 1][1] : null;
  return { t, perto };
}
/** Nota com peso das vendas: um 5,0 com 20 vendas não passa na frente de um 4,9 com 2.000. Comissão não entra. */
export const pontos = (p: Pick<Produto, "avaliacao" | "vendas">) => { const v = p.vendas ?? 0; return ((p.avaliacao ?? 4.5) * v + 4.5 * 200) / (v + 200); };
export const melhores = (itens: Produto[], tipo: TipoBike, max: number) => itens.filter((p) => p.categoria === tipo && Number(p.preco) <= max).sort((a, b) => pontos(b) - pontos(a) || a.preco - b.preco);
