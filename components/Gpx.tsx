"use client";
import { useState, type ChangeEvent } from "react";
import { dificuldade, num, resumirRota } from "@/lib/calculos";
import { Formulario } from "./Formulario";
import { Perfil, Tracado } from "./Perfil";
export function Gpx() {
  const [r, setR] = useState<ReturnType<typeof resumirRota> | null>(null), [erro, setErro] = useState(""), [enviar, setEnviar] = useState(false);
  async function abrir(e: ChangeEvent<HTMLInputElement>) {
    const a = e.target.files?.[0]; setErro(""); setR(null); setEnviar(false);
    if (!a) return;
    if (a.size > 25e6) return setErro("O arquivo passa de 25 MB. Exporte só este pedal e tente de novo.");
    const x = new DOMParser().parseFromString(await a.text(), "application/xml");
    const nos = [...x.getElementsByTagName("trkpt")]; const usar = nos.length ? nos : [...x.getElementsByTagName("rtept")];
    const pts = usar.map((n) => { const el = n.getElementsByTagName("ele")[0]?.textContent; return { lat: Number(n.getAttribute("lat")), lon: Number(n.getAttribute("lon")), ele: el && Number.isFinite(+el) ? +el : null }; }).filter((p) => Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180);
    if (pts.length < 3) return setErro("Não encontramos um percurso neste arquivo. Exporte o pedal no formato GPX pelo Strava, Garmin, Komoot ou similar.");
    setR(resumirRota(pts));
  }
  return (
    <div className="pilha">
      <label className="campo"><span>Arquivo GPX do seu pedal</span><input type="file" accept=".gpx,application/gpx+xml" onChange={abrir} /></label>
      <p className="pequeno suave">O arquivo é lido no seu aparelho. Nada é enviado, a não ser que você decida publicar a trilha.</p>
      {erro && <p className="aviso erro" role="alert">{erro}</p>}
      {r && <div role="status">
        <dl className="numeros"><div><dt>Distância</dt><dd>{num(r.km, 1)} km</dd></div><div><dt>Subida acumulada</dt><dd>{r.perfil.length ? `${num(r.subida)} m` : "Sem altitude"}</dd></div><div><dt>Esforço estimado</dt><dd>{dificuldade(r.km, r.subida)}</dd></div></dl>
        <div className="dois"><Perfil pontos={r.perfil} /><Tracado pontos={r.tracado} /></div>
        {!enviar ? <button className="botao" style={{ marginTop: "1.25rem" }} onClick={() => setEnviar(true)}>Publicar esta trilha</button> :
          <div className="pilha" style={{ marginTop: "2rem" }}><h3>Publicar esta trilha</h3><p className="aviso">O trajeto completo fica público, do início ao fim. Se o pedal começa ou termina na sua casa, corte esses trechos antes de enviar.</p>
            <Formulario tipo="trilha" extra={{ km: r.km, subida: r.subida, perfil: r.perfil, tracado: r.tracado }} /></div>}
      </div>}
    </div>
  );
}
