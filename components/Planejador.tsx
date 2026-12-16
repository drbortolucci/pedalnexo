"use client";
import { useMemo, useState, type ReactNode } from "react";
import { duracao, MODALIDADES, num, planejar, type Modalidade } from "@/lib/calculos";

/** Desenho ilustrativo: quanto mais subida por quilômetro, mais alta e recortada fica a faixa. */
function trajeto(km: number, subida: number) {
  const altura = Math.min(1, subida / (km * 26)), morros = Math.min(6, 2 + Math.round(km / 30));
  return Array.from({ length: 61 }, (_, i) => {
    const t = i / 60;
    const y = Math.sin(Math.PI * t * morros - 0.9) * 0.5 + Math.sin(Math.PI * t * 2.2 - 0.5) * 0.5;
    return [t * 1200, 205 - altura * 78 * (y + 1)];
  });
}
export function Planejador({ titulo, texto }: { titulo: ReactNode; texto: ReactNode }) {
  const [km, setKm] = useState(40), [subida, setSubida] = useState(700), [temp, setTemp] = useState(26), [m, setM] = useState<Modalidade>("mtb");
  const r = planejar(km, subida, temp, m);
  const { area, centro } = useMemo(() => {
    const p = trajeto(km, subida), l = p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L");
    return { area: `M${l}L1200 300L0 300Z`, centro: `M${p.map(([x, y]) => `${x.toFixed(1)} ${(y + 44).toFixed(1)}`).join("L")}` };
  }, [km, subida]);
  const faixa = (rot: string, v: number, set: (n: number) => void, min: number, max: number, passo: number, un: string) => (
    <label><span className="linha"><span>{rot}</span><output>{num(v)} {un}</output></span>
      <input type="range" min={min} max={max} step={passo} value={v} onChange={(e) => set(+e.target.value)} aria-label={`${rot} em ${un}`} /></label>
  );
  return (
    <section aria-label="Planejador de pedal">
      <div className="larg plano-topo">
        <div>{titulo}{texto}</div>
        <div className="controles">
          <div className="modos" role="radiogroup" aria-label="Tipo de bicicleta">
            {(Object.keys(MODALIDADES) as Modalidade[]).map((k) => <label key={k}><input type="radio" name="modo" checked={m === k} onChange={() => setM(k)} /><span>{MODALIDADES[k].nome}</span></label>)}
          </div>
          {faixa("Distância", km, setKm, 5, 160, 5, "km")}
          {faixa("Subida acumulada", subida, setSubida, 0, 3000, 50, "m")}
          {faixa("Temperatura", temp, setTemp, 8, 38, 1, "°C")}
        </div>
      </div>
      <svg className="faixa" viewBox="0 0 1200 300" preserveAspectRatio="none" aria-hidden="true">
        <path d={area} fill="#b5302b" />
        <path d={centro} fill="none" stroke="#fff" strokeWidth="6" strokeDasharray="34 26" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="resultado" aria-live="polite">
        {subida / km > 100 ? <div className="larg alerta-perfil" role="status">
          <strong>Confira a distância e a subida</strong>
          <p>São {num(subida / km)} m de subida por quilômetro. Este perfil está fora da faixa do planejador. Use a soma das subidas em metros, sem incluir a altitude de partida.</p>
        </div> : <><dl className="larg">
        <div><dt>Tempo pedalando</dt><dd>{duracao(r.horas)}</dd></div>
        <div><dt>Água</dt><dd>{num(r.agua, 1)} L</dd></div>
        <div><dt>Carboidrato</dt><dd>{r.carbo ? `${num(r.carbo)} g` : "Dispensa"}</dd></div>
        <div><dt>Subida por km</dt><dd>{num(subida / km)} m</dd></div>
        </dl><p className="larg nota">Estimativa para ritmo moderado. Terreno, vento e preparo mudam a conta, e quem tem condição de saúde deve seguir a orientação do seu médico ou nutricionista.</p>
      </>}</div>
    </section>
  );
}
