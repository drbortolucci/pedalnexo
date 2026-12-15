"use client";
import { dataBR, num, real } from "@/lib/calculos";
import { sb } from "@/lib/supabase";
import type { Aba } from "./Controle";
import { useDados } from "./uso";
type Fin = { recebida: number; aprovada: number; pendente: number; custos: number; meta: number };
type Rel = { tipo: string; dia: string; dados: { decisoes?: { titulo: string; onde: Aba }[]; paginas?: { caminho: string; total: number }[]; produtos?: { nome: string; cliques: number }[]; cidades?: { cidade: string; pedidos: number }[]; sem_cliques?: number } };
const IND: Record<string, string> = { visitas: "Páginas vistas", cliques: "Cliques em ofertas", produtos_ativos: "Produtos no ar", usuarios: "Contas de ciclistas", bicicletas: "Bikes nas contas", envios: "Formulários recebidos", oficinas: "Oficinas", grupos: "Grupos", trilhas: "Trilhas", eventos: "Eventos" };
export function Hoje({ empresa, ir }: { empresa: string; ir: (a: Aba) => void }) {
  const f = useDados<Fin>(() => sb.rpc("resumo_mes", { p_empresa: empresa })), r = useDados<Rel[]>(() => sb.from("relatorios").select("tipo,dia,dados").eq("empresa_id", empresa).order("dia", { ascending: false }).limit(12)), i = useDados<{ dia: string; dados: Record<string, number> }[]>(() => sb.from("indicadores").select().eq("empresa_id", empresa).order("dia", { ascending: false }).limit(1));
  const e = f.erro || r.erro || i.erro;
  if (e) return <p className="aviso erro">O painel não carregou: {e}</p>;
  if (!f.dados || !r.dados || !i.dados) return <p>Carregando</p>;
  const x = f.dados, pct = x.meta ? (x.recebida / x.meta) * 100 : 0, hoje = new Date(), noMes = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate(), proj = (x.recebida / hoje.getDate()) * noMes;
  const dia = r.dados.find((a) => a.tipo === "diario"), sem = r.dados.find((a) => a.tipo === "semanal"), ind = i.dados[0];
  return <div className="pilha">
    <h2>Decisões para você</h2>
    {!dia ? <p>O primeiro relatório sai às 6h. Para gerar agora, rode "Relatório executivo" em Automações.</p> : dia.dados.decisoes?.length ? <ul className="linhas">{dia.dados.decisoes.map((d) => <li key={d.titulo}><div className="item"><h3>{d.titulo}</h3><button className="botao mini" onClick={() => ir(d.onde)}>Resolver</button></div></li>)}</ul> : <p>Nada pendente no relatório de {dataBR(dia.dia)}.</p>}
    <h2 style={{ marginTop: "2.5rem" }}>Mês atual</h2>
    <dl className="numeros"><div><dt>Recebido</dt><dd>{real(x.recebida)}</dd></div><div><dt>Aprovado, a receber</dt><dd>{real(x.aprovada)}</dd></div><div><dt>Pendente de aprovação</dt><dd>{real(x.pendente)}</dd></div><div><dt>Custos</dt><dd>{real(x.custos)}</dd></div><div><dt>Resultado de caixa</dt><dd>{real(x.recebida - x.custos)}</dd></div><div><dt>Projeção do mês</dt><dd>{real(proj)}</dd></div></dl>
    <div className="barra" role="img" aria-label={`${num(pct)}% da meta`}><i style={{ width: `${Math.min(100, pct)}%` }} /></div><p className="suave">{num(pct)}% da meta de {real(x.meta, 0)}. A projeção repete o ritmo médio diário do mês.</p>
    <h2 style={{ marginTop: "2.5rem" }}>Operação{ind && ` em ${dataBR(ind.dia)}`}</h2>
    {ind ? <dl className="numeros">{Object.entries(IND).map(([k, t]) => <div key={k}><dt>{t}</dt><dd>{num(ind.dados[k] ?? 0)}</dd></div>)}</dl> : <p>Os indicadores do dia são fechados à meia-noite.</p>}
    {sem && <><h2 style={{ marginTop: "2.5rem" }}>Análise da semana</h2><div className="dois"><div><h3>Páginas mais abertas</h3><ul>{sem.dados.paginas?.map((p) => <li key={p.caminho}>{p.caminho}: {num(p.total)}</li>)}</ul></div><div><h3>Produtos mais clicados</h3>{sem.dados.produtos?.length ? <ul>{sem.dados.produtos.map((p) => <li key={p.nome}>{p.nome}: {num(p.cliques)}</li>)}</ul> : <p>Sem cliques na semana.</p>}{!!sem.dados.sem_cliques && <p>{sem.dados.sem_cliques} produtos no ar há 14 dias sem nenhum clique.</p>}</div></div></>}
  </div>;
}
