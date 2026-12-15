import type { Metadata } from "next";
import { AcharBike } from "@/components/AcharBike";
import { produtos } from "@/lib/dados";
export const revalidate = 300;
export const metadata: Metadata = { title: "Achar minha bike", description: "Diga o tipo, o orçamento e a altura: veja o tamanho certo, as melhores ofertas e bicicletarias perto de você.", alternates: { canonical: "/achar-bike" } };
export default async function P() { return <AcharBike itens={(await produtos()) ?? []} />; }
