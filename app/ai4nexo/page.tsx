import type { Metadata } from "next";
import { Grupo } from "@/components/grupo/Grupo";
export const metadata: Metadata = { title: "AI4NEXO", robots: { index: false, follow: false } };
export default function P() { return <div className="larg secao"><Grupo /></div>; }
