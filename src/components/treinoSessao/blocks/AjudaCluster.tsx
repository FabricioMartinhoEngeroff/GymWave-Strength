import { BalaoAjuda } from "./BalaoAjuda";
import { TextoCluster } from "./textosAjuda";

/** "?" do seletor de modo de cada série: só o Cluster Set ([ajuda_cluster], EF_02 seção 6 R15). */
export function AjudaCluster() {
  return (
    <BalaoAjuda rotulo="O que é Cluster Set?" titulo="Cluster Set">
      <TextoCluster />
    </BalaoAjuda>
  );
}
