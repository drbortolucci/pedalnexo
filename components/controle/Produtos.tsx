"use client";
import { useMemo, useState } from "react";
import { dataBR, lerPreco, lerTabela, real, slug } from "@/lib/calculos";
import { CATEGORIAS } from "@/lib/config";
import { sb } from "@/lib/supabase";
import type { Produto } from "@/lib/tipos";
import { useDados } from "./uso";
import { condicaoNova, linkMercadoLivre } from "@/lib/vitrine";
const MODELO = "nome;categoria;preco;link;imagem;marca;condicao;resumo";
export function Produtos({ empresa }: { empresa: string }) {
  const { dados, erro, recarregar } = useDados<Produto[]>(() => sb.from("produtos").select().eq("empresa_id", empresa).order("preco_verificado_em").limit(1000));
  const [texto, setTexto] = useState(""), [msg, setMsg] = useState<{ t: string; erro?: boolean } | null>(null);
  const linhas = useMemo(() => lerTabela(texto).map((l) => {
    const cat = Object.entries(CATEGORIAS).find(([k, v]) => k === slug(l.categoria ?? "") || slug(v) === slug(l.categoria ?? ""))?.[0], preco = lerPreco(l.preco ?? "");
    const falta = !l.nome || l.nome.length < 3 ? "nome ausente" : !cat ? "categoria desconhecida" : !(preco > 0) || !Number.isFinite(preco) || (l.preco ?? "").includes("-") ? "preço inválido" : !condicaoNova(l.condicao ?? "") ? "apenas produtos novos no Mercado Livre" : !linkMercadoLivre(l.link ?? "") ? "link não é do Mercado Livre" : l.imagem ? "deixe imagem vazia até obter autorização" : "";
    return { falta, nome: l.nome, p: { slug: slug(l.nome ?? ""), loja: "mercado_livre", nome: l.nome, categoria: cat, preco, link_afiliado: l.link, imagem_url: l.imagem || null, marca: l.marca || null, condicao: "novo", resumo: l.resumo || null, status: "ativo", preco_verificado_em: new Date().toISOString() } };
  }), [texto]);
  const bons = [...new Map(linhas.filter((l) => !l.falta).map((l) => [l.p.slug, l.p])).values()];
  async function importar() {
    const { error } = await sb.from("produtos").upsert(bons.map((b) => ({ ...b, empresa_id: empresa })), { onConflict: "empresa_id,slug" });
    setMsg(error ? { t: `A importação falhou: ${error.message}`, erro: true } : { t: `Publicado: ${bons.length} no total. A loja mostra em até 5 minutos.` });
    if (!error) { setTexto(""); recarregar(); }
  }
  async function mudar(p: Produto, m: Partial<Produto>) { const { error } = await sb.from("produtos").update(m).eq("id", p.id); setMsg(error ? { t: error.message, erro: true } : null); recarregar(); }
  return <div className="pilha"><h2>Importar do Mercado Livre</h2><p>A rotina da Shopee depende de aprovação e credenciais. Use apenas links oficiais do Mercado Livre. Preencha condicao com “novo” e deixe imagem vazia.</p>
    <p>Gere os links na Central de Afiliados do Mercado Livre e cole aqui uma tabela do Excel ou CSV, com a primeira linha igual a:</p><p><code>{MODELO}</code></p>
    <label className="campo"><span>Tabela</span><textarea value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={MODELO} /></label>
    {linhas.some((l) => l.falta) && <div className="aviso erro"><p>Estas linhas não serão importadas:</p><ul>{linhas.map((l, i) => l.falta && <li key={i}>Linha {i + 2}{l.nome && ` (${l.nome})`}: {l.falta}</li>)}</ul></div>}
    {msg && <p className={`aviso ${msg.erro ? "erro" : "certo"}`} role="status">{msg.t}</p>}
    <button className="botao sinal" disabled={!bons.length} onClick={importar}>Publicar {bons.length} {bons.length === 1 ? "produto" : "produtos"}</button>
    <h2 style={{ marginTop: "2.5rem" }}>Catálogo</h2>
    {erro ? <p className="aviso erro">{erro}</p> : !dados ? <p>Carregando</p> : !dados.length ? <p>Nenhum produto ainda.</p> : <div className="rola"><table className="revisoes"><thead><tr><th>Produto</th><th>Situação</th><th>Preço conferido</th><th></th></tr></thead><tbody>{dados.map((p) => <tr key={p.id}>
      <td><a href={p.link_afiliado} target="_blank" rel="noopener">{p.nome}</a><br /><span className="pequeno suave">{CATEGORIAS[p.categoria]}, {dataBR(p.preco_verificado_em)}</span></td>
      <td><span className={`sit ${p.status === "ativo" ? "" : p.status === "revalidar" ? "perto" : "vencida"}`}>{{ ativo: "No ar", revalidar: "Conferir preço", inativo: "Fora do ar" }[p.status]}</span></td>
      <td>{p.automatico ? <>{real(p.preco)}<br /><span className="pequeno suave">Atualiza sozinho</span></> : <form className="acoes" onSubmit={(e) => { e.preventDefault(); const v = lerPreco(String(new FormData(e.currentTarget).get("preco"))); if (v > 0) mudar(p, { preco: v, status: "ativo", preco_verificado_em: new Date().toISOString() }); }}><input name="preco" aria-label={`Preço de ${p.nome}`} defaultValue={real(p.preco)} key={p.preco_verificado_em} style={{ width: 140 }} /><button className="botao mini">Confirmar preço</button></form>}</td>
      <td>{p.status !== "inativo" && <button className="botao claro mini" onClick={() => mudar(p, { status: "inativo" })}>Tirar do ar</button>}</td></tr>)}</tbody></table></div>}
  </div>;
}
