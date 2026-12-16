"use client";
import { useEffect, useRef, useState } from "react";
import { num } from "@/lib/calculos";
import { EMPRESA, SB_KEY, SB_URL } from "@/lib/config";
import { cidadesUnicas, coordenadas, corresponde, normal, partes, resolverCidade, rotulo, type Cidade, type Posicao } from "@/lib/regiao";
import type { TipoLocal } from "@/lib/tipos";

type Loja = { osm_id: string; nome: string; uf?: string | null; cidade?: string | null; endereco?: string | null; telefone?: string | null; site?: string | null; lat: number; lon: number; conserta?: boolean | null; km?: number; origem?: string };
type Elemento = { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> };

async function rpc<T>(n: string, c: object, signal: AbortSignal): Promise<T[]> {
  const r = await fetch(`${SB_URL}/rest/v1/rpc/${n}`, {
    method: "POST", headers: { apikey: SB_KEY, "content-type": "application/json" },
    body: JSON.stringify({ ...c, p_empresa: EMPRESA }), signal
  });
  if (!r.ok) throw Error("O diretório não respondeu. Tente de novo.");
  return r.json();
}

// Apenas buscas explícitas. Nenhuma chamada externa durante a digitação.
async function osm(consulta: string, signal: AbortSignal): Promise<Elemento[]> {
  const res = await fetch("https://overpass.private.coffee/api/interpreter", {
    method: "POST", signal, body: new URLSearchParams({ data: "[out:json][timeout:15];" + consulta })
  });
  if (!res.ok) throw Error("O mapa público não respondeu. Tente novamente.");
  const resposta = await res.json();
  if (resposta.remark || !Array.isArray(resposta.elements)) throw Error("O mapa público não concluiu a pesquisa.");
  return resposta.elements;
}
async function centro(texto: string, signal: AbortSignal): Promise<Posicao> {
  const { uf } = partes(texto);
  const nome = texto.replace(/\s*[,/-]\s*[a-z]{2}$/i, "").trim();
  if (nome.length < 3) throw Error("Informe o nome completo do município.");
  const area = uf ? 'area["ISO3166-2"="BR-' + uf + '"];' : 'area["ISO3166-1"="BR"]["admin_level"="2"];';
  // Texto validado em resolverCidade. Não aceitar operadores da linguagem de consulta.
  const seguro = nome.replace(/[^\p{L}\p{M} '’-]/gu, ".").replace(/\./g, "\\.");
  const pontos = await osm(area + 'node(area)["place"~"^(city|town|village)$"]["name"~"^' + seguro + '$",i];out 10;', signal);
  if (pontos.length > 1) throw Error("Há mais de uma cidade com esse nome. Informe também a UF.");
  const p = pontos[0];
  if (!p || !coordenadas(Number(p.lat), Number(p.lon))) throw Error("Cidade não localizada no mapa. Confira a grafia e a UF ou use o GPS.");
  return [Number(p.lat), Number(p.lon)];
}

async function pontosOsm(pos: Posicao, raio: number, trilha: boolean, signal: AbortSignal) {
  const a = "(around:" + raio * 1000 + "," + pos.join(",") + ");";
  const q = trilha ? 'rel["route"~"^(bicycle|mtb)$"]' + a + 'way["mtb:scale"]["name"]' + a
    : 'nwr["shop"="bicycle"]' + a + 'nwr["service:bicycle:repair"="yes"]' + a;
  const itens = await osm("(" + q + ");out center 100;", signal);
  const pontos: Loja[] = [];
  for (const i of itens) {
    const lat = Number(i.lat ?? i.center?.lat), lon = Number(i.lon ?? i.center?.lon);
    if (!i.tags?.name || !coordenadas(lat, lon)) continue;
    pontos.push({ osm_id: i.type + i.id, lat, lon, nome: i.tags.name, cidade: i.tags["addr:city"],
      endereco: [i.tags["addr:street"], i.tags["addr:housenumber"]].filter(Boolean).join(", "),
      origem: "https://www.openstreetmap.org/" + i.type + "/" + i.id });
  }
  return pontos;
}

function Mapa({ ponto }: { ponto: Loja }) {
  const [aberto, abrir] = useState(false);
  const { lat, lon } = ponto;
  const parametros = new URLSearchParams({
    bbox: [lon - 0.02, lat - 0.012, lon + 0.02, lat + 0.012].join(","), layer: "mapnik", marker: lat + "," + lon
  });
  return <>
    <button type="button" className="botao claro" aria-expanded={aberto} onClick={() => abrir(!aberto)}>
      {aberto ? "Fechar mapa" : "Ver mapa"}
    </button>
    {aberto && <iframe title={"Mapa de " + ponto.nome} width="100%" height="300" loading="lazy"
      src={"https://www.openstreetmap.org/export/embed.html?" + parametros} />}
  </>;
}

type Props = { busca: string; tipo?: TipoLocal; onFiltro?: (cidade: string) => void };
export function Perto({ busca, tipo = "oficina", onFiltro }: Props) {
  const [pronto, iniciar] = useState(false);
  const [cidades, setCidades] = useState<Cidade[] | null>(null);
  const [resultado, mostrar] = useState<Loja[] | null>(null);
  const [texto, editar] = useState(""), [filtro, aplicar] = useState(""), [msg, avisar] = useState("");
  const [raio, distancia] = useState(30), [ocupado, aguardar] = useState(false);
  const [origem, definirOrigem] = useState<Posicao | null>(null);
  const atual = useRef<AbortController | null>(null);
  const indice = useRef<Promise<Cidade[]> | null>(null);
  const mapa = tipo === "oficina" || tipo === "trilha";
  const trilha = tipo === "trilha";

  useEffect(() => {
    iniciar(true);
    if (mapa) {
      const pedido = rpc<Cidade>("cidades_com_lojas", {}, AbortSignal.timeout(8000)).then(cidadesUnicas).catch(() => []);
      indice.current = pedido;
      pedido.then(lista => { if (indice.current === pedido) setCidades(lista); });
    }
    return () => { atual.current?.abort(); indice.current = null; };
  }, [mapa]);

  function limpar(valor = "") {
    atual.current?.abort();
    editar(valor); aplicar(""); onFiltro?.(""); definirOrigem(null); mostrar(null); avisar(""); aguardar(false);
  }

  async function pesquisar(valor: string, r: number, gps = false, ponto?: Posicao) {
    limpar(valor);
    const ctrl = new AbortController();
    atual.current = ctrl;
    const signal = AbortSignal.any([ctrl.signal, AbortSignal.timeout(30000)]);
    aguardar(true);
    try {
      const termo = gps ? "" : await resolverCidade(valor, signal);
      if (ctrl.signal.aborted) return;
      editar(termo); aplicar(termo); onFiltro?.(termo);
      if (!mapa) return;
      let pos = ponto;
      if (!pos && gps) {
        if (!navigator.geolocation) throw Error("Seu navegador não informa a localização. Digite sua cidade.");
        avisar("Localizando…");
        const g = await new Promise<GeolocationPosition>((ok, erro) => navigator.geolocation.getCurrentPosition(ok,
          () => erro(Error("Localização indisponível. Digite sua cidade.")), { timeout: 10000, maximumAge: 60000 }));
        pos = [+g.coords.latitude.toFixed(2), +g.coords.longitude.toFixed(2)];
      }
      if (!pos) {
        avisar("Localizando município…");
        const lista = cidades ?? await indice.current ?? [];
        if (ctrl.signal.aborted) return;
        const exatas = lista.filter(c => corresponde(c, termo, true));
        if (exatas.length > 1) throw Error("Informe também a UF para distinguir cidades com o mesmo nome.");
        const cidade = exatas[0];
        if (cidade) {
          pos = [cidade.lat, cidade.lon];
          aplicar(rotulo(cidade)); editar(rotulo(cidade)); onFiltro?.(rotulo(cidade));
        } else {
          const opcoes = lista.filter(c => corresponde(c, termo)).slice(0, 4);
          if (opcoes.length) throw Error("Especifique a cidade. Sugestões: " + opcoes.map(rotulo).join(" · "));
          pos = await centro(termo, signal);
        }
      }
      if (ctrl.signal.aborted) return;
      definirOrigem(pos);
      avisar("Buscando na região…");
      let lojas: Loja[] = [];
      let falhou = false;
      if (!trilha) {
        try { lojas = await rpc<Loja>("perto", { p_lat: pos[0], p_lon: pos[1], p_raio: r }, signal); }
        catch { falhou = true; }
      }
      if (ctrl.signal.aborted) return;
      if (!lojas.length) {
        try { lojas = await pontosOsm(pos, r, trilha, signal); }
        catch {
          if (trilha || falhou) throw Error("O mapa público não respondeu. Tente novamente ou consulte os cadastros abaixo.");
          throw Error("Nenhum ponto no diretório neste raio. O mapa complementar está indisponível.");
        }
      }
      if (ctrl.signal.aborted) return;
      mostrar(lojas); avisar("");
    } catch (e) {
      if (!ctrl.signal.aborted) avisar(e instanceof Error && e.name === "Error" ? e.message : "Não foi possível consultar agora. Tente novamente.");
    } finally {
      if (!ctrl.signal.aborted) aguardar(false);
    }
  }

  const cidadeSelecionada = cidades?.find(c => normal(rotulo(c)) === normal(filtro));
  const query = encodeURIComponent(busca + " " + (filtro || (origem ? origem.join(",") : "Brasil")));
  return <div className="pilha">
    <form className="pilha" onSubmit={e => { e.preventDefault(); void pesquisar(texto, raio); }}>
      <label className="campo">Cidade e estado
        <input disabled={!pronto} maxLength={90} required value={texto} onChange={e => limpar(e.target.value)}
          placeholder="São Paulo, SP ou CEP" autoComplete="off" />
      </label>
      <small>Para buscar por CEP, os oito dígitos são enviados ao ViaCEP. A busca usa o município, sem identificar a rua.</small>
      <div className="acoes">
        <button type="submit" className="botao sinal" disabled={!pronto || ocupado}>Buscar</button>
        <button type="button" className="botao claro" disabled={!pronto} onClick={() => limpar()}>Limpar</button>
        {mapa && <button type="button" className="botao claro" disabled={!pronto || ocupado} onClick={() => void pesquisar("", raio, true)}>Usar minha localização</button>}
      </div>
      {mapa && <div className="acoes">
        {!!cidades?.length && <select aria-label="Ou escolha a cidade" style={{ maxWidth: "100%", width: "auto" }}
          value={cidadeSelecionada ? rotulo(cidadeSelecionada) : ""}
          onChange={e => e.target.value ? void pesquisar(e.target.value, raio) : limpar()}>
          <option value="">Ou escolha a cidade</option>
          {cidades.map(c => <option key={rotulo(c)} value={rotulo(c)}>{rotulo(c)}</option>)}
        </select>}
        <label className="campo">Distância máxima
          <select value={raio} disabled={!pronto || ocupado} onChange={e => {
            const novo = Number(e.target.value);
            distancia(novo);
            if (origem) void pesquisar(filtro, novo, !filtro, origem);
          }}>{[10, 30, 50, 60, 120].map(k => <option key={k} value={k}>Até {k} km</option>)}</select>
        </label>
      </div>}
    </form>
    {mapa && <small>Localização aproximada compartilhada na busca com o diretório e, quando necessário, com o OpenStreetMap via Private.coffee. © <a href="https://www.openstreetmap.org/copyright">Colaboradores do OpenStreetMap (ODbL)</a>.</small>}
    <div role="status" aria-live="polite">
      {!pronto && <p>Preparando busca…</p>}
      {filtro && <p>Pesquisa em <strong>{filtro}</strong></p>}
      {msg && <p>{msg}</p>}
      {resultado && <p>{resultado.length ? resultado.length + " pontos no mapa" : "Nenhum ponto encontrado. Tente ampliar o raio."} · {raio} km a partir {filtro ? "de uma referência aproximada no município" : "da sua localização aproximada"}.</p>}
    </div>
    {!!resultado?.length && <>
      <p className="pequeno suave">{trilha ? "A marca indica a região da rota, não o início do percurso. Confirme as condições e o acesso." : "Distâncias em linha reta. Confirme o atendimento antes de sair."} Pontos públicos sem verificação de parceria comercial.</p>
      <ul className="linhas">{resultado.map(l => <li key={l.osm_id} style={{ paddingBlock: "1rem" }}><div className="pilha" style={{ width: "100%" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: ".6rem", justifyContent: "space-between", overflowWrap: "anywhere" }}><div><h3>{l.nome}</h3>
          <p className="suave pequeno">{[l.endereco, l.cidade && l.uf ? rotulo({ cidade: l.cidade, uf: l.uf }) : l.cidade].filter(Boolean).join(". ")}</p>
          <p className="pequeno">{[l.telefone, l.conserta && "Faz conserto"].filter(Boolean).join(". ")}
            {l.site && /^https?:\/\//i.test(l.site) && <> <a href={l.site} target="_blank" rel="nofollow noopener noreferrer">Site</a></>}</p>
        </div><div style={{ textAlign: "right" }}>
          {typeof l.km === "number" && <strong>{num(l.km, 1)} km</strong>}<br />
          {trilha && l.origem ? <a href={l.origem} target="_blank" rel="noopener noreferrer">Ver percurso</a>
            : <a className="pequeno" href={`https://www.google.com/maps/dir/?api=1&destination=${l.lat},${l.lon}`} target="_blank" rel="noopener noreferrer">Como chegar</a>}
        </div></div>
        <Mapa ponto={l} />
      </div></li>)}</ul>
    </>}
    <div className="acoes">
      <a className="botao claro" href={"https://www.google.com/maps/search/?api=1&query=" + query} target="_blank" rel="noopener noreferrer">Buscar no Google Maps</a>
      {(tipo === "grupo" || trilha) && <a className="botao claro" href={trilha ? "https://www.strava.com/maps" : "https://www.strava.com/clubs/search"} target="_blank" rel="noopener noreferrer">Explorar no Strava</a>}
      {trilha && <a className="botao claro" href={"https://earth.google.com/web/search/" + encodeURIComponent(filtro || origem?.join(",") || "Brasil")} target="_blank" rel="noopener noreferrer">Google Earth</a>}
      {tipo === "evento" && <a className="botao claro" href="https://www.cbc.esp.br/" target="_blank" rel="noopener noreferrer">Calendário da CBC</a>}
      <a className="botao claro" href={"https://www.google.com/search?q=" + query} target="_blank" rel="noopener noreferrer">Encontrar fontes públicas</a>
    </div>
  </div>;
}
