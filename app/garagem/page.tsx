import type { Metadata } from "next";
import { Cabeca } from "@/components/Cabeca";
import { Garagem } from "@/components/Garagem";
export const metadata: Metadata = { title: "Minha garagem", description: "Controle a quilometragem e as revisões da sua bicicleta, sem precisar de cadastro.", alternates: { canonical: "/garagem" } };
export default function P() { return <><Cabeca t="Minha garagem">Os intervalos são um ponto de partida. Quando o manual da sua bike disser outra coisa, siga o manual.</Cabeca><div className="larg secao"><Garagem /></div></>; }
