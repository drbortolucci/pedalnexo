"use client";
import { useEffect, useState } from "react";
import { num } from "@/lib/calculos";
import { EMPRESA, SB_KEY, SB_URL } from "@/lib/config";
type Loja = { osm_id: string; nome: string; uf: string | null; cidade: string | null; endereco: string | null; telefone: string | null; site: string | null; horario: string | null; lat: number; lon: number; conserta: boolean | null; km: number };
type Cidade = { cidade: string; uf: string; lojas: number; lat: number; lon: number };
const rpc = async <T,>(n: string, c: object): Promise<T> => { const r = await fetch(`${SB_URL}/rest/v1/rpc/${n}`, { method: "POST", headers: { apikey: SB_KEY, "content-type": "application/json" }, body: JSON.stringify({ ...c, p_empresa: EMPRESA }) }); if (!r.ok) throw new Error(); return r.json(); };
/** Bicicletarias do OpenStreetMap por distância. Sem dados na região, oferece a busca no Google Maps. */
export function Perto({ busca }: { busca: string }) {
  const [cidades, setCidades] = useState<Cidade[]>([]), [lojas, setLojas] = useState<Loja[] | null>(null), [msg, setMsg] = useState(""), [indo, setIndo] = useState(false), [raio, setRaio] = useState(30), [pos, setPos] = useState<[number, number] | null>(null);
  useEffect(() => { rpc<Cidade[]>("cidades_com_lojas", {}).then(setCidades).catch(() => {}); }, []);
  async function procurar(p: [number, number], r: number) {
    setPos(p); setIndo(true); setMsg("");
    try { setLojas(await rpc<Loja[]>("perto", { p_lat: p[0], p_lon: p[1], p_raio: r })); } catch { setMsg("A busca não respondeu. Tente de novo em alguns minutos."); }
    setIndo(false);
  }
  function localizar() {
    if (!navigator.geolocation) return setMsg("Seu navegador não informa a localização.");
    setIndo(true); setMsg("");
    // Duas casas decimais: cerca de 1 km. É o bastante para ordenar lojas e não revela o endereço.
    navigator.geolocation.getCurrentPosition((g) => procurar([+g.coords.latitude.toFixed(2), +g.coords.longitude.toFixed(2)], raio), (e) => { setIndo(false); setMsg(e.code === 1 ? "A localização foi bloqueada. Libere no navegador ou abra a busca no mapa." : "Não deu para achar sua posição agora. Tente de novo."); }, { timeout: 12000, maximumAge: 600000 });
  }
  const mapa = `https://www.google.com/maps/search/${encodeURIComponent(busca)}${pos ? `/@${pos[0]},${pos[1]},12z` : ""}`;
  return <div className="pilha">
    <div className="acoes"><button className="botao sinal" onClick={localizar} disabled={indo}>{indo ? "Procurando" : "Usar minha localização"}</button>
      {cidades.length > 0 && <select aria-label="Ou escolha a cidade" defaultValue="" style={{ width: "auto", maxWidth: "100%" }} onChange={(e) => { const c = cidades[+e.target.value]; if (c) procurar([c.lat, c.lon], raio); }}><option value="" disabled>Ou escolha a cidade</option>{cidades.map((c, i) => <option key={c.cidade + c.uf} value={i}>{c.cidade}, {c.uf}</option>)}</select>}
      <select aria-label="Distância máxima" value={raio} style={{ width: "auto" }} onChange={(e) => { setRaio(+e.target.value); if (pos) procurar(pos, +e.target.value); }}>{[10, 30, 60, 120].map((k) => <option key={k} value={k}>Até {k} km</option>)}</select></div>
    {msg && <p className="aviso" role="alert">{msg}</p>}
    {lojas && (lojas.length ? <><ul className="linhas" role="status">{lojas.map((l) => <li key={l.osm_id}><div className="item"><div><h3>{l.nome}</h3><p className="suave pequeno">{[l.endereco, l.cidade && `${l.cidade}${l.uf ? `, ${l.uf}` : ""}`].filter(Boolean).join(". ") || "Endereço no mapa"}</p>
        <p className="pequeno">{[l.telefone, l.conserta && "Faz conserto"].filter(Boolean).join(". ")}{l.site && <> <a href={l.site} target="_blank" rel="nofollow noopener">Site</a></>}</p></div>
        <div style={{ textAlign: "right" }}><strong>{num(l.km, 1)} km</strong><br /><a className="pequeno" href={`https://www.google.com/maps/dir/?api=1&destination=${l.lat},${l.lon}`} target="_blank" rel="noopener">Como chegar</a></div></div></li>)}</ul>
      <p className="pequeno suave">Distância em linha reta. Ligue antes de ir: os dados são mantidos por voluntários. © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">Colaboradores do OpenStreetMap</a>.</p></>
      : <p role="status">Nenhuma bicicletaria no nosso mapa a até {raio} km daí. Aumente a distância ou veja no Google Maps.</p>)}
    <p><a href={mapa} target="_blank" rel="noopener">Procurar "{busca}" no Google Maps</a></p>
  </div>;
}
