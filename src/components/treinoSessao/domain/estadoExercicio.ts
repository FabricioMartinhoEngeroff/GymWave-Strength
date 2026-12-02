import type { ExercicioSessao } from "../../../data/sessionExercises";
import type { RegistroExercicio, SeriesValidas } from "../../../types/TrainingData";
import { BLOCOS_CLUSTER_PADRAO, MAX_BLOCOS_CLUSTER } from "../../../utils/cluster";
import { rpeDaTela } from "../../../utils/esforco";
import { normalizarSeriesValidas, sugestaoDoUltimoTreino } from "../../../utils/seriesValidas";

export interface BlocoCluster {
  kg: string;
  reps: string;
  /** Peso copiado do Bloco 1, ainda não digitado neste bloco (indicador azul, RG16). */
  kgSugerido?: boolean;
}

/** Séries do plano, na ordem: Top Set 1, Top Set 2, Back-off ou Série 3 (slot "extra") e Série 4. */
export type SerieId = "top1" | "top2" | "extra" | "serie4";
export const SERIES: readonly SerieId[] = ["top1", "top2", "extra", "serie4"];

/** Um valor por série (modo cluster ligado, blocos…). */
export type PorSerie<T> = Record<SerieId, T>;

export interface ExerciseState {
  topSetKg: string;
  topSetReps: string;
  backoffKg: string;
  backoffReps: string;
  extraKg: string;
  extraReps: string;
  serie4Kg: string;
  serie4Reps: string;

  // ── Esforço (RPE) — nunca vem do último treino; um por série, nos dois modos ──
  topSetRpe: number | null;
  backoffRpe: number | null;
  extraRpe: number | null;
  serie4Rpe: number | null;

  seriesValidas: SeriesValidas;
  topSetConfirmed: boolean;
  backoffConfirmed: boolean;

  // ── Cluster por série (EF_02 seção 6): os dois modos ficam guardados; só o ativo vale (R9) ──
  cluster: PorSerie<boolean>;
  blocos: PorSerie<BlocoCluster[]>;

  // ── Meta ─────────────────────────────────────────────────────────────────
  obs: string;
  skipped: boolean;
  prConfirmado: boolean;
  isDeload: boolean;

  // ── Suggestion flags (blue-border visual hint) ───────────────────────────
  topSetKgIsSuggestion: boolean;
  topSetRepsSuggestion: boolean;
  backoffKgIsSuggestion: boolean;
  backoffRepsSuggestion: boolean;
  extraKgIsSuggestion: boolean;
  extraRepsSuggestion: boolean;
  serie4KgIsSuggestion: boolean;
  serie4RepsSuggestion: boolean;

  // ── Edit guards (prevent auto-fill from overwriting) ─────────────────────
  backoffKgWasUserEdited: boolean;
  extraKgWasUserEdited: boolean;
}

/** Patch parcial aplicado sobre o estado de um exercício. */
export type PatchExercicio = Partial<ExerciseState>;

const RPE_VAZIO = {
  topSetRpe: null,
  backoffRpe: null,
  extraRpe: null,
  serie4Rpe: null,
};

/** Campo do esforço de uma série. */
export type CampoRpe = keyof typeof RPE_VAZIO;

/** Campos da série direta de cada série do plano. */
export const CAMPOS = {
  top1: { kg: "topSetKg", reps: "topSetReps", kgSug: "topSetKgIsSuggestion", repsSug: "topSetRepsSuggestion", rpe: "topSetRpe" },
  top2: { kg: "backoffKg", reps: "backoffReps", kgSug: "backoffKgIsSuggestion", repsSug: "backoffRepsSuggestion", rpe: "backoffRpe" },
  extra: { kg: "extraKg", reps: "extraReps", kgSug: "extraKgIsSuggestion", repsSug: "extraRepsSuggestion", rpe: "extraRpe" },
  serie4: { kg: "serie4Kg", reps: "serie4Reps", kgSug: "serie4KgIsSuggestion", repsSug: "serie4RepsSuggestion", rpe: "serie4Rpe" },
} as const satisfies Record<SerieId, { kg: keyof ExerciseState; reps: keyof ExerciseState; kgSug: keyof ExerciseState; repsSug: keyof ExerciseState; rpe: CampoRpe }>;

const porSerie = <T>(valor: () => T): PorSerie<T> =>
  ({ top1: valor(), top2: valor(), extra: valor(), serie4: valor() });

/** Returns a blank ExerciseState with all suggestion flags off. */
export function emptyExerciseState(): ExerciseState {
  return {
    topSetKg: "",
    topSetReps: "",
    backoffKg: "",
    backoffReps: "",
    extraKg: "",
    extraReps: "",
    serie4Kg: "",
    serie4Reps: "",
    ...RPE_VAZIO,
    seriesValidas: 2,
    topSetConfirmed: false,
    backoffConfirmed: false,
    cluster: porSerie(() => false),
    blocos: porSerie((): BlocoCluster[] => []),
    obs: "",
    skipped: false,
    topSetKgIsSuggestion: false,
    topSetRepsSuggestion: false,
    backoffKgIsSuggestion: false,
    backoffRepsSuggestion: false,
    backoffKgWasUserEdited: false,
    extraKgIsSuggestion: false,
    extraRepsSuggestion: false,
    extraKgWasUserEdited: false,
    serie4KgIsSuggestion: false,
    serie4RepsSuggestion: false,
    prConfirmado: false,
    isDeload: false,
  };
}

const texto = (v: unknown): string => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");
const objeto = (v: unknown): Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

const paraBlocos = (v: unknown): BlocoCluster[] =>
  Array.isArray(v)
    ? v.map(objeto).map((b) => ({ kg: texto(b.kg), reps: texto(b.reps), ...(b.kgSugerido === true && { kgSugerido: true }) }))
    : [];

/** Rascunho do Cluster antigo (técnica com Série 1 e Série 2) vira cluster no Top Set 1 e no Top Set 2. */
function clusterDoRascunho(raw: Record<string, unknown>): Pick<ExerciseState, "cluster" | "blocos"> {
  const cluster = objeto(raw.cluster);
  const blocos = objeto(raw.blocos);
  const ligado = porSerie(() => false);
  const lidos = porSerie((): BlocoCluster[] => []);
  for (const serie of SERIES) {
    ligado[serie] = cluster[serie] === true;
    lidos[serie] = paraBlocos(blocos[serie]);
  }
  if (raw.tecnica === "RP" && !raw.cluster) {
    const antigas = [paraBlocos(raw.clusterSeries), paraBlocos(raw.clusterSeries2)];
    (["top1", "top2"] as const).forEach((serie, i) => {
      if (antigas[i]!.length === 0) return;
      ligado[serie] = true;
      lidos[serie] = antigas[i]!;
    });
  }
  return { cluster: ligado, blocos: lidos };
}

/** Completa um rascunho antigo ou estragado: campo de tipo inesperado volta ao padrão. */
export function sanitizeExerciseState(bruto: unknown): ExerciseState {
  const raw = objeto(bruto);
  const base = emptyExerciseState();
  const rpes = Object.keys(RPE_VAZIO) as CampoRpe[];
  const saida: Record<string, unknown> = { ...base };
  for (const [campo, padrao] of Object.entries(base)) {
    const v = raw[campo];
    if (typeof padrao === "string") saida[campo] = texto(v);
    else if (typeof padrao === "boolean") saida[campo] = v === true;
  }
  return {
    ...(saida as unknown as ExerciseState),
    ...(Object.fromEntries(rpes.map((c) => [c, rpeDaTela(raw[c])])) as typeof RPE_VAZIO),
    ...clusterDoRascunho(raw),
    seriesValidas: normalizarSeriesValidas(raw.seriesValidas),
  };
}

// ─── Séries do plano ──────────────────────────────────────────────────────────

/** Séries que o plano prevê (Deload vale só o Top Set 1). */
export function seriesDoPlano(state: Pick<ExerciseState, "seriesValidas" | "isDeload">): SerieId[] {
  if (state.isDeload || state.seriesValidas === 1) return ["top1"];
  if (state.seriesValidas === 2) return ["top1", "top2"];
  if (state.seriesValidas === 3) return ["top1", "top2", "extra"];
  return ["top1", "top2", "extra", "serie4"];
}

export function nomeDaSerie(serie: SerieId, seriesValidas: SeriesValidas): string {
  const nomes: Record<SerieId, string> = {
    top1: "Top Set 1",
    top2: "Top Set 2",
    extra: seriesValidas === 4 ? "Série 3" : "Back-off",
    serie4: "Série 4",
  };
  return nomes[serie];
}

/** A série seguinte do plano, ou null na última (R18). */
export function proximaSerie(state: Pick<ExerciseState, "seriesValidas" | "isDeload">, serie: SerieId): SerieId | null {
  const plano = seriesDoPlano(state);
  return plano[plano.indexOf(serie) + 1] ?? null;
}

/** Alguma série em cluster (o registro leva `tecnica: "RP"`, R7). */
export function algumCluster(state: ExerciseState): boolean {
  return seriesDoPlano(state).some((s) => state.cluster[s]);
}

/** A série já confirmada (só o Top Set 1 e o Top Set 2 confirmam; as outras contam quando preenchidas). */
function serieConfirmada(state: ExerciseState, serie: SerieId): boolean {
  if (serie === "top1") return state.topSetConfirmed;
  if (serie === "top2") return state.backoffConfirmed;
  return false;
}

/**
 * Série atual (EF_02 seção 6, R1): a primeira série do plano ainda não confirmada; com todas
 * confirmadas, a última. É a série que o chip Cluster Set liga ou desliga.
 */
export function serieAtual(state: ExerciseState): SerieId {
  const plano = seriesDoPlano({ ...state, isDeload: false });
  return plano.find((s) => !serieConfirmada(state, s)) ?? plano[plano.length - 1] ?? "top1";
}

/** O chip Cluster Set fica marcado quando a série atual está em cluster (R1). */
export function chipClusterAtivo(state: ExerciseState): boolean {
  return !state.isDeload && state.cluster[serieAtual(state)];
}

// ─── Sugestão do último treino ────────────────────────────────────────────────

/** Campos do último treino com flags de sugestão e travas dos espelhos. */
export function estadoDoUltimoTreino(
  ultimo: RegistroExercicio,
  seriesValidas: SeriesValidas,
  backoffPct: number,
): PatchExercicio {
  const { backoffKgDoLogbook, extraKgDoLogbook, ...valores } = sugestaoDoUltimoTreino(ultimo, seriesValidas, backoffPct);
  return {
    ...valores,
    topSetKgIsSuggestion: valores.topSetKg !== "",
    topSetRepsSuggestion: valores.topSetReps !== "",
    backoffKgIsSuggestion: valores.backoffKg !== "",
    backoffRepsSuggestion: valores.backoffReps !== "",
    extraKgIsSuggestion: valores.extraKg !== "",
    extraRepsSuggestion: valores.extraReps !== "",
    serie4KgIsSuggestion: valores.serie4Kg !== "",
    serie4RepsSuggestion: valores.serie4Reps !== "",
    backoffKgWasUserEdited: backoffKgDoLogbook,
    extraKgWasUserEdited: extraKgDoLogbook,
  };
}

/** Estado inicial do exercício: peso e reps do logbook voltam exatamente como foram salvos. */
export function estadoInicial(ex: ExercicioSessao, ultimo: RegistroExercicio | null): ExerciseState {
  return {
    ...emptyExerciseState(),
    seriesValidas: ex.seriesValidas,
    ...(ultimo && estadoDoUltimoTreino(ultimo, ex.seriesValidas, ex.backoffPct)),
  };
}

const TOP_SET_2_VAZIO = {
  backoffKg: "",
  backoffReps: "",
  backoffKgIsSuggestion: false,
  backoffRepsSuggestion: false,
  backoffKgWasUserEdited: false,
} satisfies PatchExercicio;

/** Valores do logbook só para os campos pedidos (as chaves de `campos`). */
function camposDoLogbook<T extends PatchExercicio>(
  campos: T,
  state: ExerciseState,
  ex: ExercicioSessao,
  ultimo: RegistroExercicio | null,
): PatchExercicio {
  if (!ultimo) return campos;
  const doLogbook = estadoDoUltimoTreino(ultimo, state.seriesValidas, ex.backoffPct);
  const chaves = Object.keys(campos) as (keyof ExerciseState)[];
  return Object.fromEntries(chaves.map((c) => [c, doLogbook[c]])) as PatchExercicio;
}

// ─── Espelho de peso ──────────────────────────────────────────────────────────

/** Peso do Top Set 1 no modo ativo: o do Bloco 1 quando em cluster (R11). */
function pesoDoTopSet1(state: ExerciseState): number {
  return parseFloat(state.cluster.top1 ? (state.blocos.top1[0]?.kg ?? "") : state.topSetKg);
}

/**
 * Pesos que acompanham o Top Set 1 durante o treino (null = nada a mudar).
 *
 * Top Set 2 (slot "backoff" no modelo v6) usa o mesmo peso do Top Set 1 direto; com o
 * Top Set 1 em cluster, não copia (R11). O espelho trava quando o usuário digita um
 * valor próprio, quando o peso veio salvo do logbook (backoffKgWasUserEdited) ou quando
 * o bloco é confirmado.
 *
 * Back-off (slot "extra") = Top Set 1 × backoffPct (~90%; em cluster, do Bloco 1), só
 * com 3 válidas. Trava do mesmo jeito (extraKgWasUserEdited): o cálculo só vale sem histórico.
 */
export function espelharPesos(state: ExerciseState, ex: ExercicioSessao): PatchExercicio | null {
  if (state.isDeload) return null;
  const topKg = pesoDoTopSet1(state);
  if (isNaN(topKg) || topKg <= 0) return null;

  const patch: PatchExercicio = {};
  const top2 = String(topKg);
  if (!state.cluster.top1 && !state.backoffKgWasUserEdited && !state.backoffConfirmed && state.backoffKg !== top2) {
    Object.assign(patch, { backoffKg: top2, backoffKgIsSuggestion: true });
  }
  const backoff = String(Math.round(topKg * ex.backoffPct));
  if (state.seriesValidas === 3 && !state.extraKgWasUserEdited && state.extraKg !== backoff) {
    Object.assign(patch, { extraKg: backoff, extraKgIsSuggestion: true });
  }
  return Object.keys(patch).length > 0 ? patch : null;
}

/** 4 válidas sem histórico: Série 3 e 4 partem do Top Set 1 direto confirmado (mesma carga e reps). */
export function seriesExtrasDoTopSet(state: ExerciseState, kg: number, reps: number): PatchExercicio {
  if (state.seriesValidas !== 4 || state.isDeload || state.cluster.top1 || state.extraKgWasUserEdited) return {};
  return {
    ...(state.extraKg === "" && { extraKg: String(kg), extraKgIsSuggestion: true }),
    ...(state.extraReps === "" && { extraReps: String(reps), extraRepsSuggestion: true }),
    ...(state.serie4Kg === "" && { serie4Kg: String(kg), serie4KgIsSuggestion: true }),
    ...(state.serie4Reps === "" && { serie4Reps: String(reps), serie4RepsSuggestion: true }),
  };
}

// ─── Blocos do Cluster Set (RG16) ─────────────────────────────────────────────

/** Blocos vazios do Cluster Set (padrão 3; o plano pode pedir outro número, ex.: 24 reps em blocos de 4 → 6). */
export function blocosVazios(n = BLOCOS_CLUSTER_PADRAO): BlocoCluster[] {
  return Array.from({ length: n }, () => ({ kg: "", reps: "" }));
}

/** Sem reps e sem peso digitado (peso só sugerido não conta). */
export function blocoVazio(b: BlocoCluster): boolean {
  return b.reps === "" && (b.kg === "" || b.kgSugerido === true);
}

/** Peso digitado e reps vazias: o bloco fica fora da soma (aviso só nesta série, R13). */
export function blocoSemReps(b: BlocoCluster): boolean {
  return parseFloat(b.kg) > 0 && !b.kgSugerido && !(parseInt(b.reps) > 0);
}

/** O que o Bloco 1 sugere a um bloco seguinte que ainda não tem peso digitado. */
const blocoSugerido = (kg1: string, reps: string): BlocoCluster => (kg1 === "" ? { kg: "", reps } : { kg: kg1, reps, kgSugerido: true });

/** Edita um bloco. Peso digitado fora do Bloco 1 trava o bloco; o Bloco 1 refaz as sugestões dos demais. */
export function editarBloco(blocos: BlocoCluster[], i: number, patch: Partial<Pick<BlocoCluster, "kg" | "reps">>): BlocoCluster[] {
  const atual = blocos[i];
  if (!atual) return blocos;
  // Peso digitado tira a sugestão; reps mantém.
  const editado: BlocoCluster = patch.kg !== undefined ? { kg: patch.kg, reps: patch.reps ?? atual.reps } : { ...atual, ...patch };
  const novos = blocos.map((b, j) => (j === i ? editado : b));
  if (i !== 0) return novos;
  return novos.map((b, j) => (j > 0 && (b.kgSugerido || b.kg === "") ? blocoSugerido(editado.kg, b.reps) : b));
}

/** "+ bloco": um bloco vazio no fim (com o peso do Bloco 1 sugerido), até MAX_BLOCOS_CLUSTER. */
export function adicionarBloco(blocos: BlocoCluster[]): BlocoCluster[] {
  if (blocos.length >= MAX_BLOCOS_CLUSTER) return blocos;
  return [...blocos, blocoSugerido(blocos[0]?.kg ?? "", "")];
}

/** "×": só bloco vazio, e a série nunca fica sem bloco. */
export function podeRemoverBloco(blocos: BlocoCluster[], i: number): boolean {
  const b = blocos[i];
  return blocos.length > 1 && b !== undefined && blocoVazio(b);
}

export function removerBloco(blocos: BlocoCluster[], i: number): BlocoCluster[] {
  return podeRemoverBloco(blocos, i) ? blocos.filter((_, j) => j !== i) : blocos;
}

// ─── Troca de modo (por série, chip Cluster Set, Deload) ──────────────────────

/** A série não vale como feita até ser confirmada de novo (só o Top Set 1 e o Top Set 2 confirmam). */
function desconfirmar(serie: SerieId): PatchExercicio {
  if (serie === "top1") return { topSetConfirmed: false, prConfirmado: false };
  if (serie === "top2") return { backoffConfirmed: false };
  return {};
}

/** Liga o cluster em várias séries: os blocos já digitados ficam (R9); sem nada, abre os do plano vazios. */
function ligar(state: ExerciseState, ex: ExercicioSessao, series: SerieId[]): PatchExercicio {
  const cluster = { ...state.cluster };
  const blocos = { ...state.blocos };
  let patch: PatchExercicio = { isDeload: false };
  for (const serie of series) {
    if (cluster[serie]) continue;
    cluster[serie] = true;
    if (blocos[serie].every(blocoVazio)) blocos[serie] = blocosVazios(ex.clusterBlocos);
    patch = { ...patch, ...desconfirmar(serie), [CAMPOS[serie].rpe]: null };
  }
  return { ...patch, cluster, blocos };
}

/** Volta séries para o direto: os campos diretos ficam como estavam (sugestão do último treino direto, R10). */
function desligar(state: ExerciseState, ex: ExercicioSessao, series: SerieId[], ultimo: RegistroExercicio | null): PatchExercicio {
  const cluster = { ...state.cluster };
  let patch: PatchExercicio = {};
  for (const serie of series) {
    if (!cluster[serie]) continue;
    cluster[serie] = false;
    const { kg, reps, kgSug, repsSug } = CAMPOS[serie];
    const semDireto = state[kg] === "" && state[reps] === "";
    patch = {
      ...patch,
      ...desconfirmar(serie),
      [CAMPOS[serie].rpe]: null,
      ...(semDireto && camposDoLogbook({ [kg]: "", [reps]: "", [kgSug]: false, [repsSug]: false }, state, ex, ultimo)),
    };
  }
  return { ...patch, cluster };
}

/**
 * Chip Cluster Set (R1, R6): troca o modo só da série atual (e sai do Deload ao ligar).
 * Nada digitado se perde (R9); o esforço é limpo só nela (R12).
 */
export function alternarCluster(state: ExerciseState, ex: ExercicioSessao, ultimo: RegistroExercicio | null): PatchExercicio {
  const serie = serieAtual(state);
  return chipClusterAtivo(state) ? desligar(state, ex, [serie], ultimo) : ligar(state, ex, [serie]);
}

/**
 * Confirmação de uma série em cluster com destino (R18): a próxima série abre em cluster
 * (blocos já digitados ficam; sem nada, vazios) ou direta (sugestão do último treino direto).
 */
export function abrirProximaSerie(
  state: ExerciseState,
  ex: ExercicioSessao,
  serie: SerieId,
  modo: "cluster" | "direto",
  ultimo: RegistroExercicio | null,
): PatchExercicio {
  const proxima = proximaSerie(state, serie);
  if (!proxima) return {};
  if (modo === "cluster") return ligar(state, ex, [proxima]);
  return desligar(state, ex, [proxima], ultimo);
}

/** Deload vale só o Top Set 1, direto: o cluster sai de todas as séries (exclusivos). */
export function ativarDeload(state: ExerciseState): PatchExercicio {
  return {
    ...TOP_SET_2_VAZIO,
    ...RPE_VAZIO,
    cluster: porSerie(() => false),
    isDeload: true,
    topSetConfirmed: state.cluster.top1 ? false : state.topSetConfirmed,
    backoffConfirmed: false,
    prConfirmado: false,
  };
}

/** Sai do Deload: TS2 volta com o peso e as reps do último treino (sem histórico, espelha o TS1). */
export function desativarDeload(state: ExerciseState, ex: ExercicioSessao, ultimo: RegistroExercicio | null): PatchExercicio {
  return {
    isDeload: false,
    backoffConfirmed: false,
    ...camposDoLogbook(TOP_SET_2_VAZIO, state, ex, ultimo),
  };
}

// ─── Consultas ────────────────────────────────────────────────────────────────

export function serieValida(kg: string, reps: string): boolean {
  return parseFloat(kg) > 0 && parseFloat(reps) > 0;
}

export function blocoValido(b: BlocoCluster): boolean {
  return parseFloat(b.kg) > 0 && parseInt(b.reps) > 0;
}

export function serieClusterTemBloco(blocos: BlocoCluster[]): boolean {
  return blocos.some(blocoValido);
}

/** A série tem valores para valer como feita, no modo ativo (cluster: ao menos 1 bloco válido). */
export function serieCompleta(state: ExerciseState, serie: SerieId): boolean {
  if (state.cluster[serie]) return serieClusterTemBloco(state.blocos[serie]);
  const { kg, reps } = CAMPOS[serie];
  return serieValida(state[kg], state[reps]);
}

export function topSetFeito(state: ExerciseState): boolean {
  return state.topSetConfirmed && serieCompleta(state, "top1");
}

export function topSet2Feito(state: ExerciseState): boolean {
  return state.backoffConfirmed && serieCompleta(state, "top2");
}

/** "Não fiz" o Top Set 2 (RG24): peso e reps apagados ou zerados, ou cluster sem bloco válido. */
export function topSet2NaoFeito(state: ExerciseState): boolean {
  if (state.cluster.top2) return !serieClusterTemBloco(state.blocos.top2);
  return state.backoffKgWasUserEdited && !(parseFloat(state.backoffKg) > 0) && !(parseFloat(state.backoffReps) > 0);
}

/** O Top Set 2 não existe em Deload nem com 1 válida. */
export function temTopSet2(state: ExerciseState): boolean {
  return !state.isDeload && state.seriesValidas !== 1;
}

export function exercicioConcluido(state: ExerciseState | undefined): boolean {
  if (!state) return false;
  if (state.skipped) return true;
  return topSetFeito(state) && (!temTopSet2(state) || topSet2Feito(state) || topSet2NaoFeito(state));
}

/** O atleta fez algo: digitou, confirmou, pulou, anotou, marcou esforço ou trocou de modo. Só sugestão não conta. */
export function temProgresso(s: ExerciseState): boolean {
  const digitados: [string, boolean][] = [
    [s.topSetKg, s.topSetKgIsSuggestion], [s.topSetReps, s.topSetRepsSuggestion],
    [s.backoffKg, s.backoffKgIsSuggestion], [s.backoffReps, s.backoffRepsSuggestion],
    [s.extraKg, s.extraKgIsSuggestion], [s.extraReps, s.extraRepsSuggestion],
    [s.serie4Kg, s.serie4KgIsSuggestion], [s.serie4Reps, s.serie4RepsSuggestion],
  ];
  return (
    s.topSetConfirmed || s.backoffConfirmed || s.skipped || s.isDeload || s.obs !== "" ||
    digitados.some(([valor, sugerido]) => valor !== "" && !sugerido) ||
    (Object.keys(RPE_VAZIO) as CampoRpe[]).some((c) => s[c] !== null) ||
    SERIES.some((serie) => s.cluster[serie] || s.blocos[serie].some((b) => !blocoVazio(b)))
  );
}
