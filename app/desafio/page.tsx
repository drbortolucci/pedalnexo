import type { Metadata } from "next";
import { Cabeca } from "@/components/Cabeca";
import { Convite } from "@/components/Convite";
export const metadata: Metadata = { title: "Desafio entre amigos", description: "Você recebeu um desafio de pedal no PedalNexo.", robots: { index: false } };
export default function P() { return <><Cabeca t="Topa o desafio?" /><div className="larg secao"><Convite /></div></>; }
