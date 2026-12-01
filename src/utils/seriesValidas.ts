import type { RegistroExercicio, SeriesValidas } from "../types/TrainingData";

// ─── Modelo de séries válidas ─────────────────────────────────────────────────
//   1 → só Top Set 1 (protocolos de 1 série até a falha)
//   2 → Top Set 1 + Top Set 2
//   3 → Top Set 1 + Top Set 2 + Back-off (~90% da carga, slot "extra")
//   4 → Top Set 1 + Top Set 2 + Série 3 (slot "extra") + Série 4 — sem redução de carga

/** Converte o valor vindo de planilha, plano ou rascunho; qualquer coisa fora de 1/3/4 vira 2. */
export function normalizarSeriesValidas(v: unknown): SeriesValidas {
  const n = typeof v === "string" ? Number(v.trim()) : v;
  return n === 1 || n === 3 || n === 4 ? n : 2;
}

export interface SugestaoUltimoTreino {
  topSetKg: string;
  topSetReps: string;
  backoffKg: string;
  backoffReps: string;
  extraKg: string;
  extraReps: string;
  serie4Kg: string;
  serie4Reps: string;
  backoffKgDoLogbook: boolean;
  extraKgDoLogbook: boolean;
}

const positivo = (n: number | undefined): n is number => typeof n === "number" && n > 0;
const texto = (n: number | undefined) => (positivo(n) ? String(n) : "");


export function sugestaoDoUltimoTreino(
    ultimo: RegistroExercicio,
  seriesValidas: SeriesValidas,
  backoffPct: number,
): SugestaoUltimoTreino {
  // Série que foi em cluster não tem valor direto: o peso vem do Bloco 1 e as reps ficam vazias (R10).
  const reps = (n: number | undefined, blocos: unknown[] | undefined) => (blocos?.length ? "" : texto(n));
  const topSetKg = texto(ultimo.topSetKg);
  const topSetReps = reps(ultimo.topSetReps, ultimo.topSetBlocos);
  const sugestao: SugestaoUltimoTreino = {
    topSetKg,
    topSetReps,
    backoffKg: texto(ultimo.backoffKg) || topSetKg,
    backoffReps: reps(ultimo.backoffReps, ultimo.backoffBlocos),
    extraKg: "",
    extraReps: "",
    serie4Kg: "",
    serie4Reps: "",
    backoffKgDoLogbook: positivo(ultimo.backoffKg),
    extraKgDoLogbook: false,
  };
  const eraQuatro = ultimo.seriesValidas === 4;

  if (seriesValidas === 3) {
    const backoffSalvo = eraQuatro ? "" : texto(ultimo.extraKg);
    const backoffCalculado = positivo(ultimo.topSetKg) ? String(Math.round(ultimo.topSetKg * backoffPct)) : "";
    sugestao.extraKg = backoffSalvo || backoffCalculado;
    sugestao.extraReps = eraQuatro ? "" : reps(ultimo.extraReps, ultimo.extraBlocos);
    sugestao.extraKgDoLogbook = backoffSalvo !== "";
  }

  if (seriesValidas === 4) {
    const kg = (v: number | undefined) => (eraQuatro && texto(v)) || topSetKg;
    const reps = (v: number | undefined) => (eraQuatro && texto(v)) || topSetReps;
    sugestao.extraKg = kg(ultimo.extraKg);
    sugestao.extraReps = reps(ultimo.extraReps);
    sugestao.serie4Kg = kg(ultimo.serie4Kg);
    sugestao.serie4Reps = reps(ultimo.serie4Reps);
  }

  return sugestao;
}

/** Série feita de verdade: só conta com peso e reps maiores que zero (RG24). */
export function serieFeita(kg: number | undefined, reps: number | undefined): boolean {
  return positivo(kg) && positivo(reps);
}

type Blocos = { kg: number; reps: number }[] | undefined;

/** Volume dos blocos válidos de uma série cluster (0 sem nenhum). */
const volumeDosBlocos = (blocos: Blocos) =>
  (blocos ?? []).reduce((soma, b) => soma + (positivo(b.kg) && positivo(b.reps) ? b.kg * b.reps : 0), 0);

/**
 * Volume (kg × reps) e séries válidas de um registro. Série em cluster conta 1 válida e
 * soma todos os blocos (R2, R3); o Cluster antigo (Série 1 e Série 2) conta o mesmo.
 */
export function volumeESeriesDoRegistro(reg: RegistroExercicio): { volume: number; series: number } {
  const slots: [number | undefined, number | undefined, Blocos][] = [
    [reg.topSetKg, reg.topSetReps, reg.topSetBlocos],
    [reg.backoffKg, reg.backoffReps, reg.backoffBlocos],
  ];
  if (reg.seriesValidas === 3 || reg.seriesValidas === 4) slots.push([reg.extraKg, reg.extraReps, reg.extraBlocos]);
  if (reg.seriesValidas === 4) slots.push([reg.serie4Kg, reg.serie4Reps, reg.serie4Blocos]);
  const antigas: Blocos[] = [reg.clusterSeries, reg.clusterSeries2];

  let volume = 0;
  let series = 0;
  for (const [kg, reps, blocos] of slots) {
    const v = blocos?.length ? volumeDosBlocos(blocos) : positivo(kg) && positivo(reps) ? kg * reps : 0;
    if (v > 0) {
      volume += v;
      series++;
    }
  }
  for (const blocos of antigas) {
    const v = volumeDosBlocos(blocos);
    if (v > 0) {
      volume += v;
      series++;
    }
  }
  return { volume, series };
}
