import type { Metadata } from "next";
import { Cabeca } from "@/components/Cabeca";
import { Mural } from "@/components/Mural";
import { mural } from "@/lib/dados";
export const revalidate = 60;
export const metadata: Metadata = { title: "Comunidade", description: "Fotos de rolê, dúvidas e conversa entre ciclistas.", alternates: { canonical: "/comunidade" } };
export default async function P() { return <><Cabeca t="Comunidade">Poste a foto do rolê, tire uma dúvida, ajude quem está começando.</Cabeca><div className="larg secao"><Mural inicial={(await mural()) ?? []} /></div></>; }
