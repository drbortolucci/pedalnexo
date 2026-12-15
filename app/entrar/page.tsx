import type { Metadata } from "next";
import { Cabeca } from "@/components/Cabeca";
import { Conta } from "@/components/Conta";
export const metadata: Metadata = { title: "Entrar", robots: { index: false } };
export default function P() { return <><Cabeca t="Sua conta">Com ela, a garagem acompanha você em qualquer aparelho e você pode anunciar, publicar na comunidade e avaliar oficinas.</Cabeca><div className="larg secao"><Conta /></div></>; }
