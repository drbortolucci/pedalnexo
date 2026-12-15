import { num } from "@/lib/calculos";
import type { Ponto } from "@/lib/tipos";
export function lerPontos(v: unknown): Ponto[] {
  return Array.isArray(v) ? v.filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])).slice(0, 400) as Ponto[] : [];
}
export function Perfil({ pontos }: { pontos: Ponto[] }) {
  if (pontos.length < 3) return null;
  const max = Math.max(...pontos.map((p) => p[1])), min = Math.min(...pontos.map((p) => p[1])), fim = pontos[pontos.length - 1][0] || 1, alt = Math.max(60, max - min);
  const l = pontos.map(([x, y]) => `${((x / fim) * 1000).toFixed(1)} ${(185 - ((y - min) / alt) * 165).toFixed(1)}`).join("L");
  return (
    <figure style={{ margin: 0 }}>
      <svg viewBox="0 0 1000 240" preserveAspectRatio="none" style={{ width: "100%", height: 190, display: "block" }} role="img" aria-label={`Perfil de altimetria: de ${num(min)} a ${num(max)} metros em ${num(fim, 1)} km`}><path d={`M${l}L1000 240L0 240Z`} fill="#b5302b" /></svg>
      <figcaption className="pequeno suave" style={{ marginTop: ".5rem" }}>Altitude entre {num(min)} m e {num(max)} m ao longo de {num(fim, 1)} km.</figcaption>
    </figure>
  );
}
export function Tracado({ pontos }: { pontos: Ponto[] }) {
  if (pontos.length < 3) return null;
  const las = pontos.map((p) => p[0]), los = pontos.map((p) => p[1]), la0 = Math.min(...las), la1 = Math.max(...las), lo0 = Math.min(...los), lo1 = Math.max(...los);
  const k = Math.cos((la0 * Math.PI) / 180), w = (lo1 - lo0) * k || 1e-6, h = la1 - la0 || 1e-6, e = 360 / Math.max(w, h);
  const ox = (400 - w * e) / 2, oy = (400 - h * e) / 2, xy = pontos.map(([a, o]) => [ox + (o - lo0) * k * e, oy + (la1 - a) * e]);
  return (
    <svg viewBox="0 0 400 400" style={{ width: "100%", maxWidth: 400, background: "#e9edec" }} role="img" aria-label="Desenho do trajeto visto de cima, com o norte para o alto">
      <path d={"M" + xy.map((p) => p.map((n) => n.toFixed(1)).join(" ")).join("L")} fill="none" stroke="#b5302b" strokeWidth="5" strokeLinejoin="round" />
      <circle cx={xy[0][0]} cy={xy[0][1]} r="8" fill="#0b6b46" stroke="#fff" strokeWidth="3" />
    </svg>
  );
}
