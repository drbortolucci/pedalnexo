"use client";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { dataBR, duracao, num, proximas, REVISOES } from "@/lib/calculos";
import { CHAVE_FURTO } from "@/lib/comunidade";
import { kmAtual, velocidadeMedia, type Pedalada } from "@/lib/pedaladas";
import { EMPRESA } from "@/lib/config";
import { Desafios } from "@/components/Desafios";
import { FotoBike } from "@/components/FotoBike";
import { Percurso } from "@/components/Percurso";
import { sb } from "@/lib/supabase";
type Bike = { id: string; nome: string; tipo: string; km: number; kmEm?: string; serie?: string; fotoEm?: string; feitas: Record<string, number>; historico: { quando: string; km: number; o: string }[]; em: string };
const CHAVE = "pedalnexo.garagem";
const lerLocal = (): Bike[] => { try { const v = JSON.parse(localStorage.getItem(CHAVE) ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };
const gravarLocal = (b: Bike[]) => { try { localStorage.setItem(CHAVE, JSON.stringify(b)); return true; } catch { return false; } };
export function Garagem() {
  const [bikes, setBikes] = useState<Bike[] | null>(null), [conta, setConta] = useState<string | null>(null), [aviso, setAviso] = useState(""), [novo, setNovo] = useState(false), [pedaladas, setPedaladas] = useState<Pedalada[]>([]);
  useEffect(() => {
    const loc = lerLocal(); setBikes(loc);
    sb.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      setConta(data.user.email ?? "sua conta");
      const { data: linhas, error } = await sb.from("bicicletas").select("id,dados");
      if (error) return setAviso("Não conseguimos carregar a garagem da sua conta. As mudanças ficam neste aparelho por enquanto.");
      // Vale a versão mais nova de cada bike, do aparelho ou da conta.
      const m = new Map<string, Bike>((linhas ?? []).map((l) => [l.id as string, l.dados as Bike]));
      const subir = loc.filter((b) => !m.has(b.id) || m.get(b.id)!.em < b.em);
      subir.forEach((b) => m.set(b.id, b));
      const todas = [...m.values()]; setBikes(todas); gravarLocal(todas);
      if (subir.length) await sb.from("bicicletas").upsert(subir.map((b) => ({ id: b.id, dados: b, atualizado_em: b.em })));
      // Sem a tabela ou sem conexão, a garagem segue com a quilometragem informada.
      const { data: ped } = await sb.from("pedaladas").select("id,bicicleta_id,inicio,duracao_s,distancia_m").eq("empresa_id", EMPRESA).eq("excluida", false).order("inicio", { ascending: false }).limit(1000);
      if (ped) setPedaladas(ped as Pedalada[]);
    }).catch(() => {});
  }, []);
  async function salvar(b: Bike) {
    const at = { ...b, kmEm: b.kmEm ?? b.em, em: new Date().toISOString() };
    const lista = bikes!.some((x) => x.id === b.id) ? bikes!.map((x) => (x.id === b.id ? at : x)) : [...bikes!, at];
    setBikes(lista);
    const ok = gravarLocal(lista);
    const erro = conta ? (await sb.from("bicicletas").upsert({ id: at.id, dados: at, atualizado_em: at.em })).error : null;
    setAviso(erro ? "A mudança ficou neste aparelho, mas não chegou à sua conta." : !ok && !conta ? "Seu navegador não deixou guardar os dados. Entre na sua conta para não perder." : "");
    return !erro;
  }
  async function remover(b: Bike) {
    if (conta) {
      const { data: s } = await sb.auth.getSession(), pasta = `${s.session?.user.id}/${b.id}`;
      if (b.fotoEm) { const { data: l } = await sb.storage.from("garagem").list(pasta); if (l?.length) await sb.storage.from("garagem").remove(l.map((x) => `${pasta}/${x.name}`)); }
      const { error } = await sb.from("bicicletas").delete().eq("id", b.id); if (error) return setAviso("Não foi possível remover agora. Tente de novo."); }
    const l = bikes!.filter((x) => x.id !== b.id); setBikes(l); gravarLocal(l);
  }
  function criar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget), km = Math.max(0, Number(f.get("km")) || 0);
    // Bike que já rodou: conta a partir de agora, porque não sabemos quando foi a última revisão.
    salvar({ id: crypto.randomUUID(), nome: String(f.get("nome")).trim(), tipo: String(f.get("tipo")), km, kmEm: new Date().toISOString(), serie: String(f.get("serie")).trim(), feitas: Object.fromEntries(REVISOES.map((r) => [r.id, km])), historico: [], em: "" });
    setNovo(false);
  }
  if (!bikes) return <p>Abrindo a garagem</p>;
  return <>
    <div className="acoes"><button className="botao sinal" onClick={() => setNovo(!novo)} aria-expanded={novo}>{novo ? "Fechar" : "Adicionar bicicleta"}</button>
      <p className="suave pequeno">{conta ? `Guardada na conta ${conta}.` : <>Guardada só neste aparelho. <Link href="/entrar">Entre na sua conta</Link> para levar a outros.</>}</p></div>
    {aviso && <p className="aviso" role="alert" style={{ marginTop: "1rem" }}>{aviso}</p>}
    {novo && <form onSubmit={criar} className="vazio pilha"><div className="campos">
      <label className="campo"><span>Como você chama a bike</span><input name="nome" required maxLength={60} /></label>
      <label className="campo"><span>Tipo</span><select name="tipo"><option>MTB</option><option>Speed</option><option>Gravel</option><option>Urbana</option><option>Elétrica</option><option>Infantil</option></select></label>
      <label className="campo"><span>Quilometragem hoje</span><input name="km" type="number" inputMode="numeric" min={0} max={300000} defaultValue={0} required /></label>
      <label className="campo"><span>Número de série (opcional)</span><input name="serie" maxLength={60} /></label></div>
      <button className="botao">Salvar bicicleta</button></form>}
    {!bikes.length && !novo && <div className="vazio"><p>Adicione sua bicicleta e a quilometragem. A partir daí a garagem avisa quando chega a hora de cada cuidado.</p></div>}
    {bikes.map((b) => { const km = kmAtual(b, pedaladas), dela = pedaladas.filter((p) => p.bicicleta_id === b.id); return <section className="bike" key={b.id} aria-label={b.nome}>
      {conta && <FotoBike id={b.id} nome={b.nome} fotoEm={b.fotoEm} mudar={(em) => salvar({ ...b, fotoEm: em })} />}
      <div className="acoes" style={{ justifyContent: "space-between" }}><div><h2>{b.nome}</h2><p className="suave">{b.tipo}{b.serie && `, série ${b.serie}`}</p></div>
        <form className="acoes" onSubmit={(e) => { e.preventDefault(); const v = Number(new FormData(e.currentTarget).get("km")); if (v >= 0) salvar({ ...b, km: v, kmEm: new Date().toISOString() }); }}>
          <label className="campo"><span>Quilometragem</span><input key={km} name="km" type="number" min={0} max={300000} defaultValue={Math.round(km)} style={{ width: 130 }} /></label><button className="botao" style={{ alignSelf: "end" }}>Atualizar</button></form></div>
      <div className="rola"><table className="revisoes"><thead><tr><th>Cuidado</th><th>Situação</th><th></th></tr></thead><tbody>
        {proximas(km, b.feitas).map((r) => <tr key={r.id}><td><strong>{r.nome}</strong><br /><span className="pequeno suave">{r.dica}</span></td>
          <td><span className={`sit ${r.estado}`}>{r.falta <= 0 ? (r.falta ? `Passou ${num(-r.falta)} km` : "Fazer agora") : `Em ${num(r.falta)} km`}</span></td>
          <td className="num"><button className="botao claro mini" onClick={() => salvar({ ...b, feitas: { ...b.feitas, [r.id]: km }, historico: [{ quando: new Date().toISOString(), km, o: r.nome }, ...b.historico].slice(0, 200) })} aria-label={`Marcar como feito: ${r.nome}`}>Já fiz</button></td></tr>)}</tbody></table></div>
      {!!b.historico.length && <details style={{ marginTop: "1rem" }}><summary>Histórico ({b.historico.length})</summary><ul>{b.historico.map((h, i) => <li key={i}>{new Date(h.quando).toLocaleDateString("pt-BR")}, {num(h.km)} km: {h.o}</li>)}</ul></details>}
      {!!dela.length && <details style={{ marginTop: "1rem" }}><summary>Pedaladas ({dela.length})</summary><ul>{dela.slice(0, 50).map((p) => <li key={p.id}>{dataBR(p.inicio)}: {num(p.distancia_m / 1000, 1)} km em {duracao(p.duracao_s / 3600)}, média de {num(velocidadeMedia(p), 1)} km/h<Percurso id={p.id} /></li>)}</ul></details>}
      <p className="pequeno" style={{ marginTop: ".75rem" }}><Link href="/furtos/registrar" onClick={() => { try { sessionStorage.setItem(CHAVE_FURTO, JSON.stringify({ nome: b.nome, tipo: b.tipo, serie: b.serie })); } catch { /* a pessoa digita */ } }}>Levaram esta bike? Registre o furto</Link></p>
      <details style={{ marginTop: ".75rem" }}><summary>Remover bicicleta</summary><div className="acoes" style={{ marginTop: ".75rem" }}><p>O histórico será apagado e não volta.</p><button className="botao mini" onClick={() => remover(b)}>Remover {b.nome}</button></div></details>
    </section>; })}
    {!!pedaladas.length && <Desafios pedaladas={pedaladas} />}
  </>;
}
