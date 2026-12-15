"use client";
import { useState } from "react";
import { num, velocidade } from "@/lib/calculos";
const RODAS: [string, number][] = [["29 x 2.25", 2.29], ["27,5 x 2.25", 2.18], ["26 x 2.10", 2.07], ["700 x 40", 2.2], ["700 x 28", 2.14], ["700 x 25", 2.105]];
export function Marchas() {
  const [c, setC] = useState(34), [p, setP] = useState(51), [cad, setCad] = useState(80), [roda, setRoda] = useState(2.29);
  const v = c > 0 && p > 0 ? velocidade(c, p, cad, roda) : 0;
  const n = (rot: string, val: number, set: (n: number) => void, max: number) => <label className="campo"><span>{rot}</span><input type="number" inputMode="numeric" min={1} max={max} value={val || ""} onChange={(e) => set(Math.min(max, +e.target.value))} /></label>;
  return (
    <div className="pilha">
      <div className="campos">{n("Dentes da coroa", c, setC, 70)}{n("Dentes do pinhão", p, setP, 60)}{n("Cadência (rpm)", cad, setCad, 160)}
        <label className="campo"><span>Roda e pneu</span><select value={roda} onChange={(e) => setRoda(+e.target.value)}>{RODAS.map(([t, x]) => <option key={t} value={x}>{t}</option>)}</select></label></div>
      <p aria-live="polite">Nessa marcha você anda a <strong>{num(v, 1)} km/h</strong>, e cada volta do pedal avança <strong>{num(p > 0 ? (c / p) * roda : 0, 2)} m</strong>.</p>
    </div>
  );
}
