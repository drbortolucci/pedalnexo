import type { Metadata } from "next";
import { AcharBike } from "@/components/AcharBike";
import { produtos, usadas } from "@/lib/dados";
export const revalidate = 300;
export const metadata: Metadata = { title: "Achar minha bike", description: "Diga o tipo, o orçamento e a altura: estime o tamanho do quadro, consulte ofertas disponíveis e encontre bicicletarias.", alternates: { canonical: "/achar-bike" } };
export default async function P() { const [p, u] = await Promise.all([produtos(), usadas()]); return <AcharBike indisponivel={p === null} itens={p ?? []} usadas={u ?? []} />; }
