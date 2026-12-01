import type { RegistroExercicio } from "../../../types/TrainingData";
import { leituraCluster, resumoCluster } from "../../../utils/cluster";

export interface BlocoUltimoTreino {
  label: string;
  kg: number;
  reps: number;
}

/** Uma série do último treino. A série em cluster traz a leitura compacta e os blocos feitos. */
export interface LinhaUltimoTreino {
  label: string;
  kg: number;
  reps: number;
  volume: number;
  rpe?: number;
  /** "cluster 3+3+3 = 9 reps · 16 kg · 144 kg·reps" (só série em cluster). */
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

  // Cluster antigo: técnica com Série 1 e Série 2, sem séries diretas.
  if (r.tecnica === "RP" && r.topSetKg <= 0 && (r.clusterSeries?.length || r.clusterSeries2?.length)) {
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

  /** Série direta, ou em cluster com a leitura e os blocos (R8). */
  const serie = (label: string, kg: number | undefined, reps: number | undefined, rpe: number | undefined, blocos?: { kg: number; reps: number }[]) => {
    const validos = (blocos ?? []).filter((b) => b.kg > 0 && b.reps > 0);
    const resumo = resumoCluster(validos);
    if (resumo) {
      linhas.push({
        label, kg: resumo.kgMax, reps: resumo.reps, volume: resumo.volume, rpe,
        leitura: `cluster ${leituraCluster(validos)}`,
        blocos: validos.map((b, i) => ({ label: `B${i + 1}`, kg: b.kg, reps: b.reps })),
      });
    } else if (kg && reps && kg > 0 && reps > 0) {
      linhas.push({ label, kg, reps, volume: kg * reps, rpe });
    }
  };
  serie(r.isDeload ? "Top Set 1 (deload)" : "Top Set 1", r.topSetKg, r.topSetReps, r.topSetRpe, r.topSetBlocos);
  serie("Top Set 2", r.backoffKg, r.backoffReps, r.backoffRpe, r.backoffBlocos);
  serie(r.seriesValidas === 4 ? "Série 3" : "Back-off", r.extraKg, r.extraReps, r.extraRpe, r.extraBlocos);
  if (r.seriesValidas === 4) serie("Série 4", r.serie4Kg, r.serie4Reps, r.serie4Rpe, r.serie4Blocos);
  return linhas;
}
