import type { ExercicioSessao } from "../../../data/sessionExercises";
import type { RegistroExercicio, RegistroTreino } from "../../../types/TrainingData";
import { formatarBR, parseDataBR } from "../../../utils/datas";
import { seriesFeitas } from "./seriesFeitas";
import type { ExerciseState, SerieId } from "./estadoExercicio";

interface Entrada {
  ex: ExercicioSessao;
  state: ExerciseState;
  treinoId: string;
  data: string;
  ultimo: RegistroExercicio | null;
}

interface Saida {
  registro: RegistroExercicio;
  /** Linha equivalente no dadosTreino (gráficos e relatórios antigos). */
  legado: RegistroTreino;
}

/** Registro do exercício feito, ou null quando não há nada a salvar (pulado, sem confirmar, sem série feita, data inválida). */
export function montarRegistro({ ex, state, treinoId, data, ultimo }: Entrada): Saida | null {
  const dataTs = parseDataBR(data);
  if (state.skipped || dataTs === null) return null;
  const series = seriesFeitas(state);
  if (series.length === 0) return null;

  const slot = (tipo: SerieId) => {
    const s = series.find((f) => f.tipo === tipo);
    return { kg: s?.kg, reps: s?.reps, rpe: s?.rpe ?? undefined, blocos: s?.blocos };
  };
  const top1 = slot("top1");
  const top2 = slot("top2");
  const extra = slot("extra");
  const serie4 = slot("serie4");
  const topKg = top1.kg ?? 0;
  const topReps = top1.reps ?? 0;
  const top1EmCluster = top1.blocos !== undefined;
  // Série em cluster vira uma linha por bloco no resumo antigo (volume = soma dos blocos).
  const linhas = series.flatMap((s) => s.blocos ?? [s]);
  const obs = state.obs.trim();
  const dia = formatarBR(dataTs);

  return {
    registro: {
      exercicio: ex.nome,
      treinoId,
      data: dia,
      dataTs,
      topSetKg: topKg,
      topSetReps: topReps,
      topSetFaixaMin: ex.faixaTopSet[0],
      topSetFaixaMax: ex.faixaTopSet[1],
      topSetBateuTeto: !top1EmCluster && !state.isDeload && topReps >= ex.faixaTopSet[1],
      backoffKg: top2.kg ?? 0,
      backoffReps: top2.reps ?? 0,
      backoffFaixaMin: ex.faixaBackoff[0],
      backoffFaixaMax: ex.faixaBackoff[1],
      seriesValidas: state.isDeload ? 1 : state.seriesValidas,
      extraKg: extra.kg,
      extraReps: extra.reps,
      serie4Kg: serie4.kg,
      serie4Reps: serie4.reps,
      topSetRpe: top1.rpe,
      backoffRpe: top2.rpe,
      extraRpe: extra.rpe,
      serie4Rpe: serie4.rpe,
      // Campo opcional e aditivo (R7): kg = Bloco 1, reps = soma; quem não conhece os blocos vê uma série direta.
      topSetBlocos: top1.blocos,
      backoffBlocos: top2.blocos,
      extraBlocos: extra.blocos,
      serie4Blocos: serie4.blocos,
      tecnica: series.some((s) => s.blocos) ? "RP" : null,
      pesoAnterior: ultimo?.topSetKg,
      repsAnterior: ultimo?.topSetReps,
      progrediu: ultimo && !state.isDeload ? topKg > ultimo.topSetKg : false,
      isDeload: state.isDeload,
      obs: obs || undefined,
    },
    legado: {
      data: dia,
      pesos: linhas.map((s) => String(s.kg)),
      reps: linhas.map((s) => String(s.reps)),
      obs,
      exercicio: ex.nome,
    },
  };
}
