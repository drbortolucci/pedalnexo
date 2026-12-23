"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
const launch = Date.parse("2027-01-20T00:00:00-03:00");
export function PreLancamento() {
  const [remaining, setRemaining] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setRemaining(Math.max(0, launch - Date.now()));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);
  if (remaining === 0) return null;
  const s = Math.floor((remaining ?? 0) / 1000);
  const units = [[Math.floor(s/86400), "dias"], [Math.floor(s/3600)%24, "horas"], [Math.floor(s/60)%60, "min"], [s%60, "seg"]] as const;
  return <aside aria-label="Pré-lançamento PedalNexo" style={{background:"#10271d",color:"#fff",padding:"16px 20px",borderBottom:"2px solid #43cf78"}}>
    <div style={{maxWidth:1200,margin:"auto",display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:16}}>
      <div style={{flex:"1 1 240px"}}><strong style={{color:"#76e8a0",fontSize:12,letterSpacing:2}}>PRÉ-LANÇAMENTO</strong><div style={{fontSize:20,fontWeight:800}}>Lançamento oficial · 20/01/2027</div><div style={{fontSize:14}}>Uma nova era para o ciclismo brasileiro.</div></div>
      <div role="timer" aria-live="off" style={{display:"flex",gap:6}}>{units.map(([n,label])=><div key={label} style={{background:"#254537",borderRadius:8,minWidth:48,padding:"7px 8px",textAlign:"center"}}><div style={{fontSize:22,fontWeight:800,fontVariantNumeric:"tabular-nums"}}>{remaining===null?"--":String(n).padStart(2,"0")}</div><div style={{fontSize:11}}>{label}</div></div>)}</div>
      <Link href="/parceiros" style={{background:"#76e8a0",color:"#10271d",padding:"12px 16px",borderRadius:8,fontWeight:800,textDecoration:"none",textAlign:"center"}}>Seja um parceiro fundador · Grátis</Link>
    </div>
  </aside>;
}
