"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Logo } from "./Marca";
import { EMPRESA, MARCA, SB_KEY, SB_URL } from "@/lib/config";
import s from "./topo.module.css";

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
    {MARCA.menu.filter(([h]) => !h.startsWith("/comunidade") && (temLoja || h !== "/loja")).map(([h, t]) => <Link key={h} href={h} aria-current={rota.startsWith(h) ? "page" : undefined}>{t}</Link>)}
    <Link className="botao" href={MARCA.acao[0]}>{MARCA.acao[1]}</Link>
  </>;
  return (
    <header className="topo">
      <a className="pular" href="#conteudo">Pular para o conteúdo</a>
      <div className="larg">
        <Link className="marca" href="/" aria-label={`${MARCA.nome}, página inicial`}><Logo /></Link>
        <nav className="larga" aria-label="Principal">{links}</nav>
        <Link className={`botao claro ${s.entrar}`} href="/entrar" aria-current={rota === "/entrar" ? "page" : undefined}>Entrar</Link>
        <details ref={menu}><summary>Menu</summary><nav aria-label="Principal">{links}</nav></details>
      </div>
    </header>
  );
}
