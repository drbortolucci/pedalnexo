import type { Metadata } from "next";
import { Marchas } from "@/components/Marchas";
import { Planejador } from "@/components/Planejador";
export const metadata: Metadata = { title: "Calculadoras de ciclismo", description: "Tempo, água e carboidrato do pedal, e velocidade por marcha e cadência.", alternates: { canonical: "/calculadoras" } };
export default function P() { return <><Planejador titulo={<h1>Planeje o pedal</h1>} texto={<p>Tempo, água e comida conforme a rota e o calor.</p>} /><section className="larg secao pilha"><h2>Velocidade por marcha</h2><Marchas /></section></>; }
