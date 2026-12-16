"use client";
import { useState } from "react";
import { Perto } from "@/components/Perto";
import { Diretorio, NOMES } from "@/components/Diretorio";
import { ReferenciasRegionais } from "@/components/ReferenciasRegionais";
import { corresponde } from "@/lib/regiao";
import type { Local, TipoLocal } from "@/lib/tipos";

const termos = {
  oficina: "bicicletarias e oficinas de bicicleta",
  trilha: "trilhas de ciclismo",
  grupo: "grupos de ciclismo",
  evento: "eventos de ciclismo"
};

export function BuscaPublica({ tipo, itens }: { tipo: TipoLocal; itens: Local[] | null }) {
  const [cidade, filtrar] = useState("");
  const locais = cidade && itens ? itens.filter(i => corresponde(i, cidade)) : itens;
  return <section className="pilha">
    <h2>Explore todo o Brasil</h2>
    <Perto tipo={tipo} busca={termos[tipo]} onFiltro={filtrar} />
    {tipo !== "oficina" && <ReferenciasRegionais tipo={tipo} cidade={cidade} />}
    <h2>Diretório de {NOMES[tipo].varios}{cidade && " · " + cidade}</h2>
    {tipo === "trilha" && <p>As condições podem mudar. Confirme o acesso e as condições da rota antes de sair.</p>}
    {cidade && locais?.length === 0
      ? <p role="status">Ainda não há cadastros próprios para {cidade}. Limpe a busca para consultar todo o Brasil.</p>
      : <Diretorio key={cidade} tipo={tipo} itens={locais} />}
  </section>;
}
