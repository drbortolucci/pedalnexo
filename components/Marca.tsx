/** Dois elos de corrente presos um ao outro: o "nexo" da marca. */
export function Elo({ t = 34, cor = "#b5302b", cor2 = "currentColor" }: { t?: number; cor?: string; cor2?: string }) {
  return (
    <svg width={t * 1.35} height={t} viewBox="0 0 54 40" aria-hidden="true" fill="none" strokeWidth="7">
      <rect x="4" y="13" width="29" height="15" rx="7.5" stroke={cor} transform="rotate(-28 18 20)" />
      <path d="M29 22.5 42.5 15.2a7.5 7.5 0 0 1 7.2 13.1L37 35a7.5 7.5 0 0 1-9.6-2.6" stroke={cor2} strokeLinecap="round" />
    </svg>
  );
}

/** Identidade esportiva PedalNexo, sem indicação de registro de marca. */
export function Logo() {
  return <svg role="img" aria-label="PedalNexo — Tudo que move o ciclista." viewBox="0 0 440 104" width="220" height="52" style={{maxWidth:"100%",flexShrink:0}}>
    <rect width="440" height="104" rx="8" fill="#fff"/>
    <g fill="none" stroke="#182126" strokeWidth="8"><circle cx="30" cy="71" r="22"/><circle cx="91" cy="71" r="22"/><path d="M30 71 59 40 91 71"/></g>
    <path fill="#65c900" d="M45 10H86Q110 10 105 30Q101 48 77 48H59L29 72 55 25H81Q90 25 91 21H39Z M10 15 39 10 33 20H4Z M3 28 32 23 26 33H0Z"/>
    <text x="122" y="57" fontFamily="Arial, sans-serif" fontWeight="900" fontStyle="italic" fontSize="49" fill="#182126">Pedal<tspan fill="#55b900">Nexo</tspan></text>
    <text x="125" y="81" fontFamily="Arial, sans-serif" fontWeight="700" fontStyle="italic" fontSize="18" fill="#182126">Tudo que move o ciclista.</text>
  </svg>;
}
