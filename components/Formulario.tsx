"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { EMPRESA, SB_KEY, SB_URL, UFS } from "@/lib/config";

type Campo = { n: string; r: string; t?: "text" | "email" | "tel" | "url" | "date" | "number" | "area" | "uf" | string[]; ob?: boolean; todo?: boolean; dica?: string };
const email: Campo = { n: "email", r: "Seu e-mail", t: "email", ob: true };
const lugar: Campo[] = [{ n: "cidade", r: "Cidade", ob: true }, { n: "uf", r: "Estado", t: "uf", ob: true }];
const desc = (r: string): Campo => ({ n: "descricao", r, t: "area", todo: true });

export const FORMULARIOS: Record<string, { campos: Campo[]; botao: string; pronto: string }> = {
  oficina: { botao: "Cadastrar oficina", pronto: "Cadastro recebido. Vamos conferir os dados antes de publicar.", campos: [{ n: "nome", r: "Nome da oficina", ob: true }, ...lugar, { n: "endereco", r: "Endereço comercial" }, { n: "contato", r: "Telefone ou WhatsApp que pode aparecer no site" }, { n: "especialidades", r: "Especialidades", dica: "Suspensão, e-bike, rodas" }, { n: "site", r: "Site ou rede social", t: "url" }, email, desc("O que o ciclista precisa saber")] },
  grupo: { botao: "Cadastrar grupo", pronto: "Cadastro recebido. Vamos conferir antes de publicar.", campos: [{ n: "nome", r: "Nome do grupo", ob: true }, ...lugar, { n: "modalidade", r: "Modalidade", t: ["MTB", "Speed", "Gravel", "Urbano", "Misto"] }, { n: "ritmo", r: "Ritmo", t: ["Iniciante", "Moderado", "Forte", "Vários ritmos"] }, { n: "dias", r: "Dias e horários" }, { n: "encontro", r: "Ponto de encontro público" }, { n: "site", r: "Canal oficial", t: "url" }, email, desc("Como participar")] },
  evento: { botao: "Cadastrar evento", pronto: "Evento recebido. Vamos conferir antes de publicar.", campos: [{ n: "nome", r: "Nome do evento", ob: true }, { n: "data", r: "Data", t: "date", ob: true }, ...lugar, { n: "modalidade", r: "Modalidade", t: ["MTB", "Speed", "Gravel", "Cicloturismo", "Passeio"] }, { n: "distancias", r: "Distâncias" }, { n: "site", r: "Página oficial de inscrição", t: "url", ob: true }, email, desc("Detalhes")] },
  trilha: { botao: "Enviar trilha", pronto: "Trilha recebida. Vamos conferir acesso e dados antes de publicar.", campos: [{ n: "nome", r: "Nome da trilha", ob: true }, ...lugar, { n: "modalidade", r: "Melhor bike", t: ["MTB", "Gravel", "Speed", "Urbana"] }, { n: "acesso", r: "Acesso", t: ["Via pública", "Parque ou reserva", "Área privada com autorização"], ob: true }, { n: "percorrida", r: "Quando você passou lá", t: "date" }, email, desc("Piso, água no caminho, pontos de atenção")] },
  orcamento: { botao: "Pedir orçamento", pronto: "Pedido recebido. Vamos encaminhar à oficina e responder no seu e-mail.", campos: [{ n: "nome", r: "Seu nome", ob: true }, email, { n: "telefone", r: "Telefone", t: "tel" }, { n: "bike", r: "Sua bicicleta", dica: "Marca, modelo e ano" }, { n: "descricao", r: "O que precisa ser feito", t: "area", todo: true, ob: true }] },
  protecao: { botao: "Entrar na lista", pronto: "Você está na lista. Avisaremos quando houver um parceiro habilitado.", campos: [{ n: "nome", r: "Seu nome" }, email, ...lugar.map((c) => ({ ...c, ob: false })), { n: "faixa", r: "Valor aproximado da bike", t: ["Até R$ 5 mil", "R$ 5 mil a R$ 15 mil", "R$ 15 mil a R$ 40 mil", "Acima de R$ 40 mil"] }] },
  parceiro: { botao: "Enviar proposta", pronto: "Proposta recebida. Respondemos no seu e-mail.", campos: [{ n: "nome", r: "Empresa", ob: true }, { n: "segmento", r: "Segmento", t: ["Oficina ou bicicletaria", "Marca ou distribuidor", "Seguradora ou corretora", "Organizador de eventos", "Guia de cicloturismo", "Outro"], ob: true }, email, { n: "cidade", r: "Cidade" }, { n: "uf", r: "Estado", t: "uf" }, { n: "plano", r: "Plano de interesse", t: ["Presença", "Parceiro", "Parceiro PRO", "Ainda não decidi"] }, desc("O que você tem em mente")] },
  novidades: { botao: "Quero ser avisado", pronto: "Pronto. Avisaremos no seu e-mail.", campos: [email] },
  privacidade: { botao: "Enviar pedido", pronto: "Pedido recebido. Respondemos no seu e-mail.", campos: [{ ...email, r: "E-mail usado no site" }, { n: "pedido", r: "O que você quer", t: ["Saber quais dados vocês têm", "Corrigir meus dados", "Apagar meus dados", "Cancelar autorização", "Outro assunto"], ob: true }, desc("Detalhes")] },
};

export function Formulario({ tipo, extra }: { tipo: keyof typeof FORMULARIOS & string; extra?: Record<string, unknown> }) {
  const founders = tipo === "parceiro" && extra?.evento === "PedalNexo Founders 2027";
  const f = founders ? { botao: "Confirmar minha inscrição gratuita", pronto: "Inscrição recebida! Reserve 20/01/2027 às 19h30. O link de acesso será enviado ao e-mail informado antes do evento.", campos: [{n:"nome",r:"Empresa",ob:true}, {n:"responsavel",r:"Nome do responsável",ob:true}, email, {n:"telefone",r:"WhatsApp",t:"tel",ob:true}, ...lugar] as Campo[] } : FORMULARIOS[tipo];
  const [estado, setEstado] = useState<"" | "enviando" | "pronto" | "erro">(""), [erro, setErro] = useState("");
  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (d.apelido) { setEstado("pronto"); return; }
    if (founders && Date.now() >= Date.parse("2027-01-20T19:30:00-03:00")) { setErro("As inscrições foram encerradas."); setEstado("erro"); return; } // campo invisível: só robô preenche
    const aceite = d.aceite === "on"; delete d.aceite; delete d.apelido;
    const dados = { ...Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v)), ...extra };
    setEstado("enviando");
    try {
      const r = await fetch(`${SB_URL}/rest/v1/rpc/enviar`, { method: "POST", headers: { apikey: SB_KEY, "content-type": "application/json" }, body: JSON.stringify({ p_tipo: tipo, p_dados: dados, p_consentimento: aceite, p_empresa: EMPRESA }) });
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.code === "P0001" ? j.message : "O envio falhou. Tente de novo em alguns minutos."); }
      setEstado("pronto");
    } catch (x) { setErro(x instanceof TypeError ? "Sem conexão. Confira a internet e tente de novo." : (x as Error).message); setEstado("erro"); }
  }
  if (estado === "pronto") return <p className="aviso certo" role="status">{f.pronto}</p>;
  return (
    <form onSubmit={enviar} className="pilha">
      <div className="campos">{f.campos.map((c) => {
        const p = { name: c.n, required: c.ob, placeholder: c.dica };
        return <label key={c.n} className={`campo${c.todo ? " todo" : ""}`}><span>{c.r}{c.ob ? "" : " (opcional)"}</span>
          {c.t === "area" ? <textarea {...p} maxLength={2000} /> : c.t === "uf" || Array.isArray(c.t)
            ? <select name={c.n} required={c.ob} defaultValue=""><option value="">Escolha</option>{(c.t === "uf" ? UFS : c.t).map((o) => <option key={o}>{o}</option>)}</select>
            : <input {...p} type={c.t ?? "text"} maxLength={200} placeholder={c.t === "url" ? "https://" : c.dica} autoComplete={c.n === "email" ? "email" : undefined} />}
        </label>;
      })}</div>
      <label className="mel" aria-hidden="true">Apelido<input name="apelido" tabIndex={-1} autoComplete="off" /></label>
      <label className="aceite"><input type="checkbox" name="aceite" required /><span>Autorizo a PedalNexo a usar estes dados para atender este pedido, conforme a <Link href="/privacidade">política de privacidade</Link>.</span></label>
      {estado === "erro" && <p className="aviso erro" role="alert">{erro}</p>}
      <button className="botao sinal" disabled={estado === "enviando"}>{estado === "enviando" ? "Enviando" : f.botao}</button>
    </form>
  );
}
