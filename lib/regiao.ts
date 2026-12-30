export type Cidade = { cidade: string; uf: string; lojas: number; lat: number; lon: number };
export type Posicao = [number, number];

export function normal(valor: string) {
  return valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/\s+/g, " ");
}
export function municipio(nome: string, uf: string) {
  const limpo = nome.trim().replace(/\s*[,/-]\s*([a-z]{2})$/i, (todo, sigla: string) =>
    sigla.toUpperCase() === uf.trim().toUpperCase() ? "" : todo);
  return limpo.trim();
}
export function rotulo(c: { cidade: string; uf: string }) {
  return municipio(c.cidade, c.uf) + ", " + c.uf.trim().toUpperCase();
}
export function cidadesUnicas(dados: Cidade[]) {
  const mapa = new Map<string, Cidade>();
  for (const c of dados) {
    if (!c.cidade?.trim() || !c.uf?.trim() || !coordenadas(c.lat, c.lon)) continue;
    const chave = normal(rotulo(c));
    const anterior = mapa.get(chave);
    // O centro aproximado da variante com mais estabelecimentos é mais representativo.
    if (!anterior || Number(c.lojas) > Number(anterior.lojas)) {
      mapa.set(chave, { ...c, cidade: municipio(c.cidade, c.uf), uf: c.uf.trim().toUpperCase() });
    }
  }
  return [...mapa.values()].sort((a, b) => rotulo(a).localeCompare(rotulo(b), "pt-BR"));
}
export function partes(valor: string) {
  const texto = normal(valor);
  const sigla = texto.match(/^(.+?)\s*[,/-]\s*([a-z]{2})$/);
  return { cidade: sigla ? sigla[1].trim() : texto, uf: sigla ? sigla[2].toUpperCase() : "" };
}
export function corresponde(c: { cidade: string; uf: string }, valor: string, exato = false) {
  const { cidade, uf } = partes(valor);
  const nome = normal(municipio(c.cidade, c.uf));
  return (!uf && cidade === normal(c.uf)) ||
    ((!uf || normal(uf) === normal(c.uf)) && (exato ? nome === cidade : nome.startsWith(cidade)));
}
export function coordenadas(lat: number, lon: number) {
  return Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
}
export function cepValido(valor: string) {
  const cep = valor.trim();
  return /^\d{5}-?\d{3}$/.test(cep) ? cep.replace("-", "") : null;
}
export async function resolverCidade(valor: string, signal: AbortSignal) {
  const cep = cepValido(valor);
  if (!cep) {
    if (!/^[\p{L}][\p{L}\p{M}'’. -]*(?:\s*[,/]\s*[a-zA-Z]{2})?$/u.test(valor.trim()) || valor.trim().length < 2)
      throw Error("Informe o município, a UF ou um CEP com 8 dígitos.");
    return valor.trim().replace(/\s+/g, " ");
  }
  const r = await fetch("https://viacep.com.br/ws/" + cep + "/json/", { signal });
  if (!r.ok) throw Error("Não foi possível consultar o CEP. Digite o município.");
  const d = await r.json();
  if (d.erro || !d.localidade || !d.uf) throw Error("CEP não encontrado. Digite o município.");
  return rotulo({ cidade: d.localidade, uf: d.uf });
}
