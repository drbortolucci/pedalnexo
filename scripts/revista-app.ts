/** Copia a revista e as referências do site para o aplicativo. Rode `npm run revista:app` ao mudar content/artigos.ts ou content/referencias.ts. */
import { writeFileSync } from "node:fs";
import { ARTIGOS } from "../content/artigos.ts";
import { REFERENCIAS } from "../content/referencias.ts";
import { cena, minutosLeitura, montarCapa } from "../lib/editorial.ts";

export const ARQUIVO = new URL("../mobile/app/src/main/assets/revista/revista.json", import.meta.url);
export const ARQUIVO_REFERENCIAS = new URL("../mobile/app/src/main/assets/referencias.json", import.meta.url);
export const gerarReferencias = () => JSON.stringify(REFERENCIAS, null, 1) + "\n";
export function gerar() {
  // Data distante: o app esconde sozinho o que ainda não foi publicado.
  const { destaque, secundarias } = montarCapa(ARTIGOS, "9999-12-31");
  const topo = [destaque, ...secundarias].filter((a) => a !== null);
  const ordem = [...topo, ...ARTIGOS.filter((a) => !topo.includes(a)).sort((a, b) => b.data.localeCompare(a.data) || Number(a.tema === "Compra") - Number(b.tema === "Compra") || a.titulo.localeCompare(b.titulo, "pt-BR"))];
  return JSON.stringify(ordem.map((a) => ({ slug: a.slug, titulo: a.titulo, resumo: a.resumo, tema: a.tema, data: a.data, minutos: minutosLeitura(a.texto), cena: cena(a), texto: a.texto })), null, 1) + "\n";
}
if (process.argv[1]?.endsWith("revista-app.ts")) { writeFileSync(ARQUIVO, gerar()); writeFileSync(ARQUIVO_REFERENCIAS, gerarReferencias()); }
