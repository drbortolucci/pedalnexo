"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Elo } from "./Marca";
import { EMPRESA, MARCA, SB_KEY, SB_URL } from "@/lib/config";

export function Topo({ temLoja = false }: { temLoja?: boolean }) {
  const rota = usePathname() ?? "/";
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    menu.current?.removeAttribute("open");
    if (/^\/(controle|ai4nexo)/.test(rota) || location.hostname === "localhost") return;
    // Contagem anônima: só o endereço da página, sem cookie nem identificador.
    fetch(`${SB_URL}/rest/v1/rpc/contar_visita`, { method: "POST", keepalive: true, headers: { apikey: SB_KEY, "content-type": "application/json" }, body: JSON.stringify({ p_caminho: rota, p_empresa: EMPRESA }) }).catch(() => {});
  }, [rota]);
  const links = <>
    {MARCA.menu.filter(([h]) => temLoja || (h !== "/loja" && h !== "/radar")).map(([h, t]) => <Link key={h} href={h} aria-current={rota.startsWith(h) ? "page" : undefined}>{t}</Link>)}
    <Link className="botao" href={MARCA.acao[0]}>{MARCA.acao[1]}</Link>
  </>;
  return (
    <header className="topo">
      <a className="pular" href="#conteudo">Pular para o conteúdo</a>
      <div className="larg">
        <Link className="marca" href="/" aria-label={`${MARCA.nome}, página inicial`}><Elo />{MARCA.nome}</Link>
        <nav className="larga" aria-label="Principal">{links}</nav>
        <details ref={menu}><summary>Menu</summary><nav aria-label="Principal">{links}</nav></details>
      </div>
    </header>
  );
}
