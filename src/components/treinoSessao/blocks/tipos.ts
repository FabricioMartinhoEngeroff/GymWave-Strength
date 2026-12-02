import type { ExercicioSessao } from "../../../data/sessionExercises";
import type { EscalaEsforco } from "../../../utils/esforco";
import type { CampoRpe, ExerciseState, PatchExercicio, SerieId } from "../domain/estadoExercicio";

/** Escala em que o esforço aparece na tela e o botão de troca. */
export interface EscalaProps {
  escala: EscalaEsforco;
  onTrocarEscala: () => void;
}

/** Para onde vai a próxima série ao confirmar uma série em cluster (R18). */
export type DestinoCluster = "cluster" | "direto";

/** Confirmação das séries em cluster (EF_02 seção 6, R18). O modo é escolhido no card Técnicas (R1). */
export interface ControleCluster {
  onConfirmar: (serie: SerieId, destino?: DestinoCluster) => void;
}

export interface BlocoProps extends EscalaProps {
  ex: ExercicioSessao;
  state: ExerciseState;
  onChange: (patch: PatchExercicio) => void;
  /** Séries que bloquearam o avanço por falta de esforço (RG27). */
  semEsforco: CampoRpe[];
  cluster?: ControleCluster;
}

/** Bloco com botão de confirmar e aviso de preenchimento. */
export interface BlocoConfirmavelProps extends BlocoProps {
  aviso: boolean;
  onConfirmar: () => void;
  onEditar: () => void;
}
