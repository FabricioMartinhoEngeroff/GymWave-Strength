import type { RegistroExercicio } from "../../../types/TrainingData";
import { leituraCluster, resumoCluster } from "../../../utils/cluster";

export interface BlocoUltimoTreino {
  label: string;
  kg: number;
  reps: number;
}

/** Uma série do último treino. A série cluster traz a leitura compacta e os blocos feitos. */
export interface LinhaUltimoTreino {
  label: string;
  kg: number;
  reps: number;
  volume: number;
  rpe?: number;
  /** "3+3+3 = 9 reps · 16 kg · 144 kg·reps" (só Cluster Set). */
  leitura?: string;
  blocos?: BlocoUltimoTreino[];
}

/**
 * Expande um registro do último treino na lista completa de séries feitas,
 * na mesma ordem em que foram registradas (Top Set 1 → Top Set 2 → Back-off,
 * ou uma linha por série cluster, com a leitura e os blocos feitos — RG17).
 */
export function seriesDoRegistro(r: RegistroExercicio): LinhaUltimoTreino[] {
  const linhas: LinhaUltimoTreino[] = [];

  if (r.tecnica === "RP") {
    [
      { blocos: r.clusterSeries, rpe: r.clusterRpe },
      { blocos: r.clusterSeries2, rpe: r.clusterRpe2 },
    ].forEach(({ blocos, rpe }, si) => {
      const validos = (blocos ?? []).filter((b) => b.kg > 0 && b.reps > 0);
      const resumo = resumoCluster(validos);
      if (!resumo) return;
      linhas.push({
        label: `Cluster S${si + 1}`, kg: resumo.kgMax, reps: resumo.reps, volume: resumo.volume, rpe,
        leitura: leituraCluster(validos) ?? undefined,
        blocos: validos.map((b, i) => ({ label: `B${i + 1}`, kg: b.kg, reps: b.reps })),
      });
    });
    return linhas;
  }

  if (r.topSetKg > 0 && r.topSetReps > 0) {
    linhas.push({ label: r.isDeload ? "Top Set 1 (deload)" : "Top Set 1", kg: r.topSetKg, reps: r.topSetReps, volume: r.topSetKg * r.topSetReps, rpe: r.topSetRpe });
  }
  if (r.backoffKg > 0 && r.backoffReps > 0) {
    linhas.push({ label: "Top Set 2", kg: r.backoffKg, reps: r.backoffReps, volume: r.backoffKg * r.backoffReps, rpe: r.backoffRpe });
  }
  if (r.extraKg && r.extraReps && r.extraKg > 0 && r.extraReps > 0) {
    linhas.push({ label: r.seriesValidas === 4 ? "Série 3" : "Back-off", kg: r.extraKg, reps: r.extraReps, volume: r.extraKg * r.extraReps, rpe: r.extraRpe });
  }
  if (r.seriesValidas === 4 && r.serie4Kg && r.serie4Reps && r.serie4Kg > 0 && r.serie4Reps > 0) {
    linhas.push({ label: "Série 4", kg: r.serie4Kg, reps: r.serie4Reps, volume: r.serie4Kg * r.serie4Reps, rpe: r.serie4Rpe });
  }
  return linhas;
}
