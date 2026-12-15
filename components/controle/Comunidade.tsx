"use client";
import { useState } from "react";
import { haQuanto } from "@/lib/comunidade";
import { foto } from "@/lib/config";
import { sb } from "@/lib/supabase";
import { useDados } from "./uso";
type F = { alvo: string; id: number; titulo: string; texto: string; fotos: string[]; status: string; criado_em: string; apelido: string | null; denuncias: string[] };
export function Comunidade({ empresa }: { empresa: string }) {
  const { dados, erro, recarregar } = useDados<F[]>(() => sb.rpc("fila_comunidade", { p_empresa: empresa })), [msg, setMsg] = useState("");
  const agir = async (f: F, p_acao: string) => { const { error } = await sb.rpc("moderar", { p_alvo: f.alvo, p_id: f.id, p_acao }); setMsg(error?.message ?? ""); recarregar(); };
  if (erro) return <p className="aviso erro">A fila não carregou: {erro}</p>;
  if (!dados) return <p>Carregando</p>;
  return <div className="pilha"><h2>Comunidade e usadas</h2><p>Ao aprovar, as próximas publicações dessa pessoa saem na hora. Ao recusar, ela volta a passar por aqui. Três denúncias tiram do ar sozinhas. Registro de furto sempre passa por aqui: confira se o boletim faz sentido antes de aprovar.</p>{msg && <p className="aviso erro" role="alert">{msg}</p>}
    {!dados.length && <p>Nada para olhar agora.</p>}
    <ul className="linhas">{dados.map((f) => <li key={f.alvo + f.id}><div className="item"><div className="pilha"><div><h3>{f.titulo}</h3><p className="pequeno suave">{f.apelido}, {haQuanto(f.criado_em)}. {f.status === "ativo" ? "Está no ar." : "Fora do ar."}</p></div>{!!f.denuncias.length && <p className="aviso erro">{f.denuncias.length} {f.denuncias.length === 1 ? "denúncia" : "denúncias"}: {[...new Set(f.denuncias)].join(", ")}</p>}<p style={{ whiteSpace: "pre-line" }}>{f.texto}</p>
      {!!f.fotos.length && <ul className="previas">{f.fotos.map((x, i) => <li key={x}><a href={foto(x)} target="_blank" rel="noopener"><img src={foto(x)} alt={`Foto ${i + 1}`} /></a></li>)}</ul>}</div>
      <div className="acoes" style={{ flexDirection: "column", alignItems: "stretch" }}><button className="botao mini" onClick={() => agir(f, "aprovar")}>{f.status === "ativo" ? "Manter no ar" : "Aprovar"}</button><button className="botao claro mini" onClick={() => agir(f, "recusar")}>Recusar</button><details className="discreto"><summary>Bloquear pessoa</summary><button className="botao mini" onClick={() => agir(f, "bloquear")}>Tirar tudo do ar</button></details></div></div></li>)}</ul></div>;
}
