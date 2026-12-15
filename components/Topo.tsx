"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Elo } from "./Marca";
import { SB_KEY, SB_URL } from "@/lib/config";

const ITENS = [["/loja", "Loja"], ["/radar", "Radar"], ["/oficinas", "Oficinas"], ["/trilhas", "Trilhas"], ["/grupos", "Grupos"], ["/eventos", "Eventos"], ["/revista", "Revista"]];

export function Topo() {
  const rota = usePathname() ?? "/";
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    menu.current?.removeAttribute("open");
    if (rota.startsWith("/controle") || location.hostname === "localhost") return;
    // Contagem anônima: só o endereço da página, sem cookie nem identificador.
    fetch(`${SB_URL}/rest/v1/rpc/contar_visita`, { method: "POST", keepalive: true, headers: { apikey: SB_KEY, "content-type": "application/json" }, body: JSON.stringify({ p_caminho: rota }) }).catch(() => {});
  }, [rota]);
  const links = <>
    {ITENS.map(([h, t]) => <Link key={h} href={h} aria-current={rota.startsWith(h) ? "page" : undefined}>{t}</Link>)}
    <Link className="botao" href="/garagem">Minha garagem</Link>
  </>;
  return (
    <header className="topo">
      <a className="pular" href="#conteudo">Pular para o conteúdo</a>
      <div className="larg">
        <Link className="marca" href="/" aria-label="PedalNexo, página inicial"><Elo />PedalNexo</Link>
        <nav className="larga" aria-label="Principal">{links}</nav>
        <details ref={menu}><summary>Menu</summary><nav aria-label="Principal">{links}</nav></details>
      </div>
    </header>
  );
}
