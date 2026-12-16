"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Logo } from "./Marca";
import { EMPRESA, MARCA, SB_KEY, SB_URL } from "@/lib/config";

export function Topo({ temLoja = false }: { temLoja?: boolean }) {
  const rota = usePathname() ?? "/";
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    menu.current?.removeAttribute("open");
    if (/^\/(controle|ai4nexo)/.test(rota) || ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)) return;
    // Contagem anônima: só o endereço da página, sem cookie nem identificador.
    fetch(`${SB_URL}/rest/v1/rpc/contar_visita`, { method: "POST", keepalive: true, headers: { apikey: SB_KEY, "content-type": "application/json" }, body: JSON.stringify({ p_caminho: rota, p_empresa: EMPRESA }) }).catch(() => {});
  }, [rota]);
  const links = <>
    {MARCA.menu.filter(([h]) => temLoja || h !== "/loja").map(([h, t]) => <Link key={h} href={h} aria-current={rota.startsWith(h) ? "page" : undefined}>{t}</Link>)}
    <Link className="botao" href={MARCA.acao[0]}>{MARCA.acao[1]}</Link>
  </>;
  return (
    <header className="topo">
      <a className="pular" href="#conteudo">Pular para o conteúdo</a>
      <div className="larg">
        <Link className="marca" href="/" title="Página inicial"><Logo /></Link>
        <nav className="larga" aria-label="Principal">{links}</nav>
        <details ref={menu} onKeyDown={(e) => {
          if (e.key === "Escape" && e.currentTarget.open) {
            e.currentTarget.open = false;
            e.currentTarget.querySelector("summary")?.focus();
          }
        }} onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false;
        }}><summary>Menu</summary><nav aria-label="Principal">{links}</nav></details>
      </div>
    </header>
  );
}
