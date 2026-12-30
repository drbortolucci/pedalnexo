/** Dois elos de corrente presos um ao outro: o "nexo" da marca. */
export function Elo({ t = 34, cor = "#b5302b", cor2 = "currentColor" }: { t?: number; cor?: string; cor2?: string }) {
  return (
    <svg width={t * 1.35} height={t} viewBox="0 0 54 40" aria-hidden="true" fill="none" strokeWidth="7">
      <rect x="4" y="13" width="29" height="15" rx="7.5" stroke={cor} transform="rotate(-28 18 20)" />
      <path d="M29 22.5 42.5 15.2a7.5 7.5 0 0 1 7.2 13.1L37 35a7.5 7.5 0 0 1-9.6-2.6" stroke={cor2} strokeLinecap="round" />
    </svg>
  );
}

/** Marca tipográfica responsiva, sem dependência de imagem externa. */
export function Logo() {
  return <span role="img" aria-label="PedalNexo — Tudo que move o ciclista." style={{display:"inline-flex",flexDirection:"column",alignItems:"flex-start",lineHeight:1,whiteSpace:"nowrap",fontFamily:"Arial,sans-serif",flexShrink:0}}>
    <span aria-hidden="true" style={{fontSize:"clamp(25px,3vw,36px)",fontWeight:900,fontStyle:"italic",letterSpacing:"-1.7px",color:"currentColor"}}>pedal<span style={{color:"#65bd12"}}>nexo</span></span>
    <span aria-hidden="true" style={{fontSize:"8px",fontWeight:700,letterSpacing:".65px",marginTop:"5px"}}>TUDO QUE MOVE O CICLISTA.</span>
  </span>;
}
