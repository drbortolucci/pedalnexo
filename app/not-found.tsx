import Link from "next/link";
import { Cabeca } from "@/components/Cabeca";
export default function N() { return <><Cabeca t="Esta página saiu da rota">O endereço não existe ou o cadastro foi encerrado.</Cabeca><div className="larg secao"><Link className="botao sinal" href="/">Voltar ao início</Link></div></>; }
