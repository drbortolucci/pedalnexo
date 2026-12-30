import type { Cena } from "@/lib/editorial";

/** Desenhos originais da PedalNexo, feitos em código: sem banco de imagem e sem licença de terceiro. */
const Bike = ({ x, y, s, cor, traco = "#f8faf9", ciclista }: { x: number; y: number; s: number; cor: string; traco?: string; ciclista?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
    {[0, 360].map((c) => <g key={c}><circle cx={c} r="110" stroke={traco} strokeWidth="13" /><circle cx={c} r="9" fill={traco} />
      <path d={[0, 30, 60, 90, 120, 150].map((g) => { const a = (g * Math.PI) / 180, dx = +(102 * Math.cos(a)).toFixed(1), dy = +(102 * Math.sin(a)).toFixed(1); return `M${c - dx} ${-dy}L${c + dx} ${dy}`; }).join("")} stroke={traco} strokeWidth="2" opacity=".55" /></g>)}
    <path d="M0 0 150 12 110-168 0 0M110-168 291-182M150 12 303-140M289-190 306-132 Q318-60 360 0" stroke={cor} strokeWidth="15" />
    <path d="M110-168 102-200M289-190 284-212 322-216 Q352-212 344-184 Q338-164 316-168" stroke={traco} strokeWidth="11" />
    <path d="M70-204H138" stroke={traco} strokeWidth="17" />
    <circle cx="150" cy="12" r="30" stroke={traco} strokeWidth="8" /><path d="M150 12 172 62M158 64H188" stroke={traco} strokeWidth="9" />
    {ciclista && <g stroke={ciclista}><path d="M106-226 214-112 172 48 200 52" strokeWidth="34" /><path d="M110-236 226-338" strokeWidth="58" /><path d="M232-330 262-256 326-216" strokeWidth="23" />
      <circle cx="276" cy="-392" r="35" fill="#f3c9a5" stroke="none" /><path d="M236-398 Q242-450 292-444 Q322-436 320-404Z" fill="#f6c516" stroke="none" /></g>}
  </g>
);
const pinheiro = (x: number, y: number, h: number, cor: string) => <path key={`${x}-${y}`} fill={cor} d={`M${x} ${y - h}L${x + h * 0.22} ${y - h * 0.55}H${x + h * 0.12}L${x + h * 0.32} ${y - h * 0.12}H${x + 6}V${y}H${x - 6}V${y - h * 0.12}H${x - h * 0.32}L${x - h * 0.12} ${y - h * 0.55}H${x - h * 0.22}Z`} />;

function Estrada() {
  return <><rect width="1200" height="800" fill="#f2b84b" />
    <circle cx="840" cy="300" r="128" fill="#fff3c4" />
    <path d="M0 430 170 300 300 380 480 240 660 390 800 320 960 400 1200 290V800H0Z" fill="#d37d36" />
    <path d="M0 500Q200 390 430 470T860 440T1200 460V800H0Z" fill="#2c7a55" /><path d="M0 590Q260 480 560 560T1200 530V800H0Z" fill="#0b6b46" />
    {[[90, 560, 90], [150, 566, 120], [1090, 545, 110], [1150, 548, 80], [330, 536, 70]].map(([x, y, h]) => pinheiro(x, y, h, "#0a4a33"))}
    <path d="M0 690Q420 600 1200 650V800H0Z" fill="#2f3437" /><path d="M0 752Q430 668 1200 716" stroke="#f6c516" strokeWidth="9" strokeDasharray="70 46" fill="none" />
    <Bike x={700} y={612} s={0.62} cor="#b5302b" ciclista="#b5302b" /></>;
}
function Floresta() {
  return <><rect width="1200" height="800" fill="#cfe3d2" /><circle cx="330" cy="230" r="105" fill="#f6c516" />
    <path d="M0 400 220 250 420 370 640 200 900 380 1200 260V800H0Z" fill="#7fb193" />
    {[40, 150, 250, 380, 490, 610, 730, 850, 960, 1080, 1180].map((x, i) => pinheiro(x, 540 + (i % 3) * 14, 230 + (i % 4) * 34, "#2c7a55"))}
    <path d="M0 540Q300 490 620 540T1200 520V800H0Z" fill="#0b6b46" />
    <path d="M560 536Q700 590 560 640T420 800H800Q700 700 740 650T600 536Z" fill="#c98a4b" />
    {[60, 210, 1000, 1130].map((x, i) => pinheiro(x, 800, 420 + (i % 2) * 90, "#123b2c"))}
    <Bike x={500} y={668} s={0.6} cor="#f6c516" /></>;
}
function Pneu() {
  const t = Array.from({ length: 30 }, (_, i) => i * 12);
  return <><rect width="1200" height="800" fill="#b5302b" /><path d="M0 640H1200V800H0Z" fill="#8f2420" />
    <g transform="translate(420 470)">{t.map((g) => <rect key={g} x="-24" y="-404" width="48" height="50" rx="8" fill="#1c2022" transform={`rotate(${g})`} />)}
      <circle r="340" fill="none" stroke="#2f3437" strokeWidth="92" /><circle r="284" fill="none" stroke="#f8faf9" strokeWidth="20" />
      <path d={Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 12, x = +(274 * Math.cos(a)).toFixed(1), y = +(274 * Math.sin(a)).toFixed(1); return `M${-x} ${-y}L${x} ${y}`; }).join("")} stroke="#f8faf9" strokeWidth="3.5" opacity=".7" /><circle r="34" fill="#f6c516" /></g>
    <g transform="translate(960 330)"><circle r="150" fill="#f8faf9" stroke="#2f3437" strokeWidth="18" />
      {[-120, -90, -60, -30, 0, 30, 60, 90, 120].map((g) => <rect key={g} x="-4" y="-124" width="8" height={g % 60 ? 18 : 32} fill="#2f3437" transform={`rotate(${g})`} />)}
      <path d="M-9 0 0-104 9 0Z" fill="#b5302b" transform="rotate(38)" /><circle r="17" fill="#2f3437" /><path d="M0 159V250Q0 330-90 330H-250" fill="none" stroke="#2f3437" strokeWidth="20" /></g></>;
}
function Corrente() {
  const dentes = Array.from({ length: 24 }, (_, i) => i * 15);
  return <><rect width="1200" height="800" fill="#172e27" />
    <g transform="translate(860 420)">{dentes.map((g) => <path key={g} d="M-26-300-10-352H10L26-300Z" fill="#f6c516" transform={`rotate(${g})`} />)}<circle r="306" fill="#f6c516" /><circle r="236" fill="#172e27" />
      {[0, 72, 144, 216, 288].map((g) => <path key={g} d="M-30-60-18-244H18L30-60Z" fill="#f6c516" transform={`rotate(${g})`} />)}<circle r="82" fill="#f6c516" /><circle r="34" fill="#172e27" /></g>
    <g transform="translate(-40 236) rotate(-11)">{Array.from({ length: 8 }, (_, i) => <g key={i} transform={`translate(${i * 150} 0)`}>
      <path d="M0-44C40-44 50-26 75-26S110-44 150-44A44 44 0 0 1 150 44C110 44 100 26 75 26S40 44 0 44A44 44 0 0 1 0-44Z" fill={i % 2 ? "#cbd3d1" : "#f8faf9"} stroke="#172e27" strokeWidth="6" /></g>)}
      {Array.from({ length: 9 }, (_, i) => <circle key={i} cx={i * 150} r="17" fill="#586064" stroke="#172e27" strokeWidth="5" />)}</g>
    <path d="M300 470Q360 560 360 612A60 60 0 0 1 240 612Q240 560 300 470Z" fill="#65bd12" /></>;
}
function Quadro() {
  return <><rect width="1200" height="800" fill="#e9edec" /><path d={Array.from({ length: 24 }, (_, i) => `M${i * 50} 0V800`).join("") + Array.from({ length: 16 }, (_, i) => `M0 ${i * 50}H1200`).join("")} stroke="#cbd3d1" strokeWidth="2" />
    <Bike x={300} y={530} s={1.55} cor="#0b6b46" traco="#2f3437" />
    <g stroke="#b5302b" strokeWidth="7" fill="none"><path d="M532 640H770M532 622V658M770 622V658" /><path d="M770 600V180" strokeDasharray="16 12" /><path d="M410 548 350 270M392 552 428 544M332 274 368 266" /></g></>;
}
function Usada() {
  return <><rect width="1200" height="800" fill="#f6c516" /><path d="M0 660H1200V800H0Z" fill="#d9a90d" />
    <Bike x={290} y={500} s={1.45} cor="#b5302b" traco="#2f3437" />
    <circle cx="512" cy="512" r="138" fill="#fff" opacity=".35" /><circle cx="512" cy="512" r="138" fill="none" stroke="#172e27" strokeWidth="24" /><path d="M612 610 742 738" stroke="#172e27" strokeWidth="44" strokeLinecap="round" /></>;
}
const CENAS = { estrada: Estrada, floresta: Floresta, pneu: Pneu, corrente: Corrente, quadro: Quadro, usada: Usada } satisfies Record<Cena, () => React.ReactNode>;
/** Decorativa: o título da matéria já diz do que se trata. */
export function Ilustracao({ cena, className }: { cena: Cena; className?: string }) {
  const Desenho = CENAS[cena];
  return <svg className={className} viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><Desenho /></svg>;
}
