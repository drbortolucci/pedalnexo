"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
export function Contador({data}:{data:string}) {
 const [remaining,setRemaining]=useState<number|null>(null);
 useEffect(()=>{const tick=()=>setRemaining(Math.max(0,Date.parse(data)-Date.now()));tick();const timer=window.setInterval(tick,1000);return()=>window.clearInterval(timer)},[data]);
 const s=Math.floor((remaining??0)/1000);
 const units=[[Math.floor(s/86400),"dias"],[Math.floor(s/3600)%24,"horas"],[Math.floor(s/60)%60,"min"],[s%60,"seg"]] as const;
 return <div role="timer" aria-live="off" style={{display:"flex",gap:6,flexWrap:"wrap"}}>{units.map(([n,label])=><div key={label} style={{background:"#254537",borderRadius:8,minWidth:48,padding:"7px 8px",textAlign:"center",color:"#fff"}}><div style={{fontSize:22,fontWeight:800,fontVariantNumeric:"tabular-nums"}}>{remaining===null?"--":String(n).padStart(2,"0")}</div><div style={{fontSize:11}}>{label}</div></div>)}</div>;
}
/** No topo de todas as páginas, menos na home: lá a revista abre e a faixa vem logo depois dela. */
export function PreLancamentoTopo(){return usePathname()==="/"?null:<PreLancamento/>}
export function PreLancamento(){
 const [now,setNow]=useState(0);
 useEffect(()=>{const tick=()=>setNow(Date.now());tick();const t=window.setInterval(tick,1000);return()=>window.clearInterval(t)},[]);
 if(now>=Date.parse("2027-03-01T00:00:00-03:00"))return null;
 const eventPending=now<Date.parse("2027-01-20T19:30:00-03:00");
 return <aside aria-label="Pré-lançamento PedalNexo" style={{background:"#10271d",color:"#fff",padding:"16px 20px",borderBottom:"2px solid #43cf78"}}><div style={{maxWidth:1200,margin:"auto",display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:16}}><div style={{flex:"1 1 240px"}}><strong style={{color:"#76e8a0",fontSize:12,letterSpacing:2}}>PRÉ-LANÇAMENTO</strong><div style={{fontSize:20,fontWeight:800}}>Lançamento nacional · 01/03/2027</div><div style={{fontSize:14}}>{eventPending?"Founders 2027 · 20/01 às 19h30 · YouTube Live · Gratuito":"Programa de Parceiros Fundadores"}</div></div><Contador data="2027-03-01T00:00:00-03:00"/><Link href={eventPending?"/founders":"/parceiros"} style={{background:"#76e8a0",color:"#10271d",padding:"12px 16px",borderRadius:8,fontWeight:800,textDecoration:"none",textAlign:"center"}}>{eventPending?"Inscreva-se no evento gratuito":"Seja um parceiro fundador"}</Link></div></aside>;
}
