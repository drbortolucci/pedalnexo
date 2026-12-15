"use client";
import { useCallback, useEffect, useState } from "react";
type Resp = PromiseLike<{ data: unknown; error: { message: string } | null }>;
/** Carrega uma consulta e devolve também a função que recarrega. */
export function useDados<T>(consulta: () => Resp) {
  const [dados, setDados] = useState<T | null>(null), [erro, setErro] = useState("");
  // A consulta de cada tela é fixa, por isso não entra nas dependências.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const recarregar = useCallback(async () => { const { data, error } = await consulta(); if (error) setErro(error.message); else { setErro(""); setDados(data as T); } }, []);
  useEffect(() => { recarregar(); }, [recarregar]);
  return { dados, erro, recarregar };
}
