import { serieFeita } from "../../../utils/seriesValidas";
import { blocoValido, CAMPOS, seriesDoPlano, topSetFeito, topSet2Feito, type CampoRpe, type ExerciseState, type SerieId } from "./estadoExercicio";

export interface SerieDoTreino {
  tipo: SerieId;
  /** Na série em cluster: peso do Bloco 1. */
  kg: number;
  /** Na série em cluster: soma das reps dos blocos. */
  reps: number;
  rpe: number | null;
  /** Blocos válidos, só na série em cluster (EF_02 seção 6, R7). */
  blocos?: { kg: number; reps: number }[];
}

const num = (v: string) => parseFloat(v) || 0;
const int = (v: string) => parseInt(v) || 0;

function serie(s: ExerciseState, tipo: SerieId): SerieDoTreino[] {
  const { kg, reps, rpe } = CAMPOS[tipo];
  if (s.cluster[tipo]) {
    const blocos = s.blocos[tipo].filter(blocoValido).map((b) => ({ kg: num(b.kg), reps: int(b.reps) }));
    if (blocos.length === 0) return [];
    return [{ tipo, kg: blocos[0]!.kg, reps: blocos.reduce((soma, b) => soma + b.reps, 0), rpe: s[rpe], blocos }];
  }
  const feita = { tipo, kg: num(s[kg]), reps: int(s[reps]), rpe: s[rpe] };
  return serieFeita(feita.kg, feita.reps) ? [feita] : [];
}

/**
 * Séries que o atleta fez de verdade (RG24), na ordem, cada uma no modo ativo (cluster ou
 * direta). Sugestão não confirmada, bloco que nem abriu e série sem peso ou reps ficam de
 * fora. Deload vale só o Top Set 1 (RG15).
 */
export function seriesFeitas(s: ExerciseState): SerieDoTreino[] {
  if (s.skipped || !topSetFeito(s)) return [];
  // Back-off e Séries 3 e 4 não têm confirmação: contam depois do Top Set 2, ou quando o
  // atleta mexeu nelas (pulou o Top Set 2, RG24). Só sugestão, com o Top Set 2 em aberto, não.
  const depoisDoTopSet2 = s.backoffConfirmed;
  const mexeu = (tipo: SerieId) => {
    const { kg, reps, kgSug, repsSug } = CAMPOS[tipo];
    return s.cluster[tipo] || (s[kg] !== "" && !s[kgSug]) || (s[reps] !== "" && !s[repsSug]);
  };
  return seriesDoPlano(s).flatMap((tipo) => {
    if (tipo === "top2" && !topSet2Feito(s)) return [];
    if ((tipo === "extra" || tipo === "serie4") && !depoisDoTopSet2 && !mexeu(tipo)) return [];
    return serie(s, tipo);
  });
}

/** Séries feitas que ainda não têm esforço, pelo campo (RG27). */
export function camposSemEsforco(s: ExerciseState): CampoRpe[] {
  return seriesFeitas(s).filter((f) => f.rpe === null).map((f) => CAMPOS[f.tipo].rpe);
}
