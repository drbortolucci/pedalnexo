import type { Metadata } from "next";
import { Cabeca } from "@/components/Cabeca";
import { Convite } from "@/components/Convite";
export const metadata: Metadata = { title: "Desafio entre amigos", description: "Você recebeu um desafio de pedal no PedalNexo.", robots: { index: false } };
// Quem abre um convite vê o convite primeiro; a faixa de pré-lançamento desce para depois dele, só aqui.
const ORDEM = "body{display:flex;flex-direction:column}body>aside{order:1}body>footer{order:2}";
export default function P() { return <><style>{ORDEM}</style><Cabeca t="Topa o desafio?" /><div className="larg secao"><Convite /></div></>; }
