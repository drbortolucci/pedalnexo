import type { Metadata } from "next";
import { Controle } from "@/components/controle/Controle";
export const metadata: Metadata = { title: "Controle", robots: { index: false, follow: false } };
export default function P() { return <div className="larg secao"><Controle /></div>; }
