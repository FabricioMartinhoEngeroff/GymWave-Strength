import { useId, type ReactNode } from "react";
import { AjudaSecao, AjudaSecaoTitulo } from "../TreinoSessao.styles";
import { BalaoAjuda } from "./BalaoAjuda";
import { TextoCluster, TextoDeload } from "./textosAjuda";

function Tecnica({ titulo, children }: { titulo: string; children: ReactNode }) {
  const id = useId();
  return (
    <AjudaSecao aria-labelledby={id}>
      <AjudaSecaoTitulo id={id}>{titulo}</AjudaSecaoTitulo>
      {children}
    </AjudaSecao>
  );
}

/** "?" ao lado do rótulo Técnicas: explica cada técnica do seletor ([ajuda_tecnicas], EF_02 seção 6 R19 e R20). */
export function AjudaTecnicas() {
  return (
    <BalaoAjuda rotulo="O que são as técnicas?" titulo="Técnicas">
      <Tecnica titulo="Deload"><TextoDeload /></Tecnica>
      <Tecnica titulo="Cluster Set"><TextoCluster /></Tecnica>
    </BalaoAjuda>
  );
}
