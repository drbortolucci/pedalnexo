import type { Metadata } from "next";
import { Cabeca } from "@/components/Cabeca";
import { RegistrarFurto } from "@/components/RegistrarFurto";
export const metadata: Metadata = { title: "Registrar furto de bike", description: "Publique o registro da sua bike furtada ou roubada.", alternates: { canonical: "/furtos/registrar" } };
export default function P() { return <><Cabeca t="Registrar furto ou roubo">Faça primeiro o boletim de ocorrência. Este registro ajuda a achar a bike, mas não substitui o boletim.</Cabeca><div className="larg secao"><div style={{ maxWidth: 820 }}><RegistrarFurto /></div></div></>; }
