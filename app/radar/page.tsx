import type { Metadata } from "next";
import { Cabeca } from "@/components/Cabeca";
import { CartaoProduto } from "@/components/Catalogo";
import { Formulario } from "@/components/Formulario";
import { historico, produtos } from "@/lib/dados";
export const revalidate = 300;
export const metadata: Metadata = { title: "Radar de ofertas", description: "Quedas de preço medidas no nosso próprio histórico de 30 dias.", alternates: { canonical: "/radar" } };
export default async function Radar() {
  const [p, h] = await Promise.all([produtos(), historico()]);
  const max = new Map<number, number>(); h?.forEach((x) => max.set(x.produto_id, Math.max(max.get(x.produto_id) ?? 0, Number(x.preco))));
  const q = (p ?? []).map((x) => { const de = max.get(x.id) ?? x.preco; return { p: x, de, pct: Math.floor((1 - x.preco / de) * 100) }; }).filter((x) => x.pct >= 5).sort((a, b) => b.pct - a.pct);
  return <><Cabeca t="Radar de ofertas">Comparamos o preço de hoje com o maior que registramos nos últimos 30 dias. O "de/por" do anúncio não conta.</Cabeca>
    <div className="larg secao">{!p || !h ? <p className="aviso erro">O radar não carregou. Atualize a página em alguns minutos.</p> : q.length ? <div className="produtos">{q.map((x) => <CartaoProduto key={x.p.id} p={x.p} queda={x} />)}</div> :
      <div className="dois"><div className="pilha"><h2>Nenhuma queda de 5% ou mais agora</h2><p>O radar precisa de alguns dias de histórico de cada produto para apontar uma oferta de verdade.</p></div><div className="pilha"><h3>Receber as próximas ofertas</h3><Formulario tipo="novidades" extra={{ assunto: "radar" }} /></div></div>}</div></>;
}
