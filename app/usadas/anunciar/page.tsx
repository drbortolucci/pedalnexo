import type { Metadata } from "next";
import { Anunciar } from "@/components/Anunciar";
import { Cabeca } from "@/components/Cabeca";
export const metadata: Metadata = { title: "Anunciar bike usada", description: "Anuncie sua bicicleta de graça, com até 6 fotos.", alternates: { canonical: "/usadas/anunciar" } };
export default function P() { return <><Cabeca t="Anuncie sua bike">Grátis, com até 6 fotos. O anúncio fica 60 dias no ar e você pode renovar.</Cabeca><div className="larg secao"><div style={{ maxWidth: 820 }}><Anunciar /></div></div></>; }
