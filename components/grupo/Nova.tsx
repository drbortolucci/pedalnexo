"use client";
import { useState, type FormEvent } from "react";
import { slug } from "@/lib/calculos";
import { MODELOS, MOTORES, reuso } from "@/lib/grupo";
import { sb } from "@/lib/supabase";
const PADRAO: Record<string, string[]> = { marketplace_afiliado: ["comercio", "conteudo"], marketplace_servicos: ["servicos", "parceiros"], saas_b2b: ["inteligencia", "assinaturas", "parceiros"], diretorio: ["servicos", "parceiros", "conteudo"], comunidade: ["comunidade", "conteudo"], editorial: ["conteudo"], hibrido: ["comercio", "servicos", "parceiros", "conteudo", "comunidade"] };
const RECEITAS: Record<string, string> = { afiliados: "Afiliados", servicos: "Comissão de serviços", assinatura_b2b: "Assinatura de empresas", assinatura_b2c: "Assinatura de pessoas", leads: "Leads", publicidade: "Publicidade", creditos: "Créditos de uso", eventos: "Eventos" };
export function Nova({ proxima, pronto }: { proxima: number; pronto: (id: string) => void }) {
  const [modelo, setModelo] = useState("marketplace_afiliado"), [mot, setMot] = useState<string[]>([...PADRAO.marketplace_afiliado, "financeiro", "governanca"]), [msg, setMsg] = useState(""), [indo, setIndo] = useState(false);
  async function criar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget), nome = String(f.get("nome")).trim(), id = slug(nome).replace(/-/g, "").slice(0, 30), t = (k: string) => String(f.get(k) ?? "").trim() || null;
    if (id.length < 3) return setMsg("Use um nome com pelo menos três letras.");
    setIndo(true);
    const { error } = await sb.from("empresas").insert({ id, nome, segmento: t("segmento"), proposta: t("proposta"), publico: t("publico"), modelo, motores: mot, monetizacao: f.getAll("receita"), dominio: t("dominio"), regulatorio: t("regulatorio"), ordem: proxima, premissas: { receita: Number(f.get("meta")) || 0 } });
    setIndo(false);
    if (error) return setMsg(error.code === "23505" ? "Já existe uma empresa com esse nome." : error.message);
    pronto(id);
  }
  return <form onSubmit={criar} className="pilha"><h2>Nova empresa</h2><p>Ela entra como "em estudo", na fase 1, já com área de dados separada, limites próprios e critérios de cada fase. O site só é criado depois que a fase de validação for cumprida.</p>
    <div className="campos"><label className="campo"><span>Nome</span><input name="nome" required maxLength={40} /></label><label className="campo"><span>Segmento</span><input name="segmento" required maxLength={60} /></label>
      <label className="campo"><span>Modelo</span><select value={modelo} onChange={(e) => { setModelo(e.target.value); setMot([...PADRAO[e.target.value], "financeiro", "governanca"]); }}>{Object.entries(MODELOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      <label className="campo"><span>Receita mensal imaginada na maturidade (R$)</span><input name="meta" type="number" min={0} /></label><label className="campo"><span>Domínio pretendido (opcional)</span><input name="dominio" /></label>
      <label className="campo todo"><span>Que problema resolve, em uma frase</span><input name="proposta" required maxLength={200} /></label><label className="campo todo"><span>Para quem</span><input name="publico" required maxLength={200} /></label><label className="campo todo"><span>Exigências legais conhecidas (opcional)</span><input name="regulatorio" maxLength={300} /></label></div>
    <fieldset style={{ border: 0, padding: 0, margin: "1rem 0 0" }}><legend><h3>Motores</h3></legend><div className="campos" style={{ marginTop: ".5rem" }}>{Object.entries(MOTORES).map(([k, m]) => <label key={k} className="aceite"><input type="checkbox" checked={mot.includes(k)} onChange={(e) => setMot(e.target.checked ? [...mot, k] : mot.filter((x) => x !== k))} /><span>{m.nome}{m.estado !== "pronto" && <span className="suave"> ({m.estado === "parcial" ? "parte pronta" : "a construir"})</span>}</span></label>)}</div></fieldset>
    <p aria-live="polite">Com essa escolha, <strong>{reuso(mot)}%</strong> da base já existe.</p>
    <fieldset style={{ border: 0, padding: 0, margin: 0 }}><legend><h3>Formas de receita</h3></legend><div className="campos" style={{ marginTop: ".5rem" }}>{Object.entries(RECEITAS).map(([k, v]) => <label key={k} className="aceite"><input type="checkbox" name="receita" value={k} /><span>{v}</span></label>)}</div></fieldset>
    {msg && <p className="aviso erro" role="alert">{msg}</p>}<button className="botao sinal" disabled={indo}>{indo ? "Criando" : "Criar empresa"}</button></form>;
}
