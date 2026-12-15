import type { Metadata } from "next";
import Link from "next/link";
import { Cabeca } from "@/components/Cabeca";
import { Formulario } from "@/components/Formulario";
export const metadata: Metadata = { title: "Seja parceiro", description: "Oficinas, marcas, organizadores e guias: fale com a PedalNexo.", alternates: { canonical: "/parceiros" } };
export default function P() {
  return <><Cabeca t="Seja parceiro">Para oficinas, marcas, seguradoras, organizadores de eventos e guias de cicloturismo.</Cabeca>
    <div className="larg secao dois"><div className="artigo"><h2 style={{ marginTop: 0 }}>Como trabalhamos</h2><ul><li>O cadastro de oficina, grupo e evento é gratuito.</li><li>Publicidade aparece identificada como publicidade.</li><li>A posição nas listas não está à venda.</li><li>Nenhuma cobrança começa sem contrato assinado.</li></ul><p>Só quer aparecer na lista? Use o cadastro de <Link href="/oficinas">oficinas</Link>, <Link href="/grupos">grupos</Link> ou <Link href="/eventos">eventos</Link>.</p></div><div className="pilha"><h2>Conte sua ideia</h2><Formulario tipo="parceiro" /></div></div></>;
}
