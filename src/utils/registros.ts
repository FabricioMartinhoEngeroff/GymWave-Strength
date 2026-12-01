import { EXERCICIOS } from "../data/exercise";
import { MESMO_EXERCICIO } from "../data/exerciseAliases";
import { EXERCISE_VIDEOS } from "../data/exerciseVideos";
import { MUSCLE_MAP } from "../data/muscleMap";
import { SESSOES } from "../data/sessionExercises";
import { dataBRparaISO, dataISOparaBR, parseDataISO } from "./datas";
import { normalizarRpe } from "./esforco";
import type { Logbook, RegistroExercicio, SeriesValidas } from "../types/TrainingData";

// ─── Formato v3 do histórico ──────────────────────────────────────────────────
// Uma lista plana, um registro por exercício por treino, sempre acrescentada
// (nunca sobrescrita). Só guarda o que não dá para deduzir: dataTs, progressão,
// pesoAnterior etc. são recalculados ao converter para RegistroExercicio.

export type TipoSerie = "top1" | "top2" | "backoff" | "serie3" | "serie4" | "cluster1" | "cluster2";

export interface Serie {
  tipo: TipoSerie;
  kg: number;
  reps: number;
  rpe?: number; // 6 a 10; no cluster antigo (cluster1/cluster2) fica no último bloco da série
  /**
   * Série em cluster (EF_02 seção 6, R7): blocos válidos, na ordem. `kg` é o peso do
   * Bloco 1 e `reps` a soma, para quem não conhece o campo ver uma série direta.
   */
  blocos?: Bloco[];
}

export interface Bloco {
  kg: number;
  reps: number;
}

export interface Registro {
  id: string; // "2026-10-13_UA_supino_reto_barra"
  data: string; // "YYYY-MM-DD"
  sessao: string; // "UA", "UB", "LA", "LB"…
  exercicio: string; // slug: "supino_reto_barra"
  nome?: string; // nome legível ("Supino reto barra"); falta só em registros antigos (ver comNome)
  series: Serie[]; // série não feita não aparece
  faixa?: [number, number]; // faixa de reps dos Top Sets
  faixaBackoff?: [number, number];
  validas?: SeriesValidas; // só quando não dá para deduzir das séries
  bateuTeto?: boolean; // só quando difere da regra (reps do Top Set 1 >= teto da faixa)
  tecnica?: "RP";
  deload?: true;
  obs?: string;
}

// ─── Exercício: slug ↔ nome do catálogo ───────────────────────────────────────

function slugBruto(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

// Sem separadores, "Pull-down", "Pull down" e "Pulldown" caem na mesma entrada.
const compacto = (slug: string) => slug.replace(/_/g, "");

let catalogo: Map<string, { slug: string; nome: string }> | null = null;

function getCatalogo() {
  if (catalogo) return catalogo;
  catalogo = new Map();
  const nomes = [
    ...EXERCICIOS,
    ...Object.values(SESSOES).flatMap((lista) => lista.map((e) => e.nome)),
    ...Object.keys(MUSCLE_MAP),
    ...Object.keys(EXERCISE_VIDEOS),
  ];
  for (const nome of nomes) {
    const slug = slugBruto(nome);
    if (!catalogo.has(compacto(slug))) catalogo.set(compacto(slug), { slug, nome });
  }
  // Outro nome para o mesmo exercício aponta para a entrada do catálogo.
  for (const [alias, nome] of Object.entries(MESMO_EXERCICIO)) {
    const destino = catalogo.get(compacto(slugBruto(nome)));
    const chave = compacto(slugBruto(alias));
    if (destino && !catalogo.has(chave)) catalogo.set(chave, destino);
  }
  return catalogo;
}

const doCatalogo = (nomeOuSlug: string) => getCatalogo().get(compacto(slugBruto(nomeOuSlug)));

export function slugExercicio(nome: string): string {
  return doCatalogo(nome)?.slug ?? slugBruto(nome);
}

export function nomeExercicio(slug: string, nomeGuardado?: string): string {
  return doCatalogo(slug)?.nome ?? nomeGuardado ?? slug;
}

/** Registro gravado antes de o nome ser sempre guardado ganha o nome do catálogo. */
export function comNome(reg: Registro): Registro {
  return reg.nome ? reg : { ...reg, nome: nomeExercicio(reg.exercicio) };
}

// ─── RegistroExercicio → Registro ─────────────────────────────────────────────

function normalizarValidas(v: unknown): SeriesValidas {
  return v === 1 || v === 3 || v === 4 ? v : 2;
}

function deduzirValidas(series: Serie[]): SeriesValidas {
  if (series.some((s) => s.tipo === "serie3" || s.tipo === "serie4")) return 4;
  if (series.some((s) => s.tipo === "backoff")) return 3;
  // só o Top Set 1 = 1 válida; cluster sem séries normais segue o padrão de 2
  if (series.length > 0 && series.every((s) => s.tipo === "top1")) return 1;
  return 2;
}

/** Teto só com o Top Set 1 direto. Registro antigo com técnica e sem blocos por série segue sem teto. */
function deduzirTeto(series: Serie[], faixa: [number, number] | undefined, tecnica: unknown): boolean {
  const top1 = series.find((s) => s.tipo === "top1");
  const clusterPorSerie = series.some((s) => s.blocos);
  return (!tecnica || clusterPorSerie) && !!faixa && !!top1 && !top1.blocos && top1.reps >= faixa[1];
}

function faixaDe(min: unknown, max: unknown): [number, number] | undefined {
  return typeof min === "number" && typeof max === "number" && (min > 0 || max > 0) ? [min, max] : undefined;
}

export function paraRegistro(r: RegistroExercicio): Registro {
  const validas = normalizarValidas(r.seriesValidas);
  const series: Serie[] = [];
  const add = (tipo: TipoSerie, kg: unknown, reps: unknown, rpe?: unknown, blocos?: Bloco[]) => {
    const k = Number(kg) || 0;
    const rp = Math.round(Number(reps) || 0);
    const esforco = normalizarRpe(rpe);
    const comBlocos = blocos && blocos.length > 0 ? blocos.map((b) => ({ kg: b.kg, reps: b.reps })) : undefined;
    if (k > 0 || rp > 0) series.push({ tipo, kg: k, reps: rp, ...(esforco !== undefined && { rpe: esforco }), ...(comBlocos && { blocos: comBlocos }) });
  };
  const addCluster = (tipo: TipoSerie, blocos: RegistroExercicio["clusterSeries"], rpe?: number) =>
    blocos?.forEach((b, i) => add(tipo, b.kg, b.reps, i === blocos.length - 1 ? rpe : undefined));
  add("top1", r.topSetKg, r.topSetReps, r.topSetRpe, r.topSetBlocos);
  add("top2", r.backoffKg, r.backoffReps, r.backoffRpe, r.backoffBlocos);
  add(validas === 4 ? "serie3" : "backoff", r.extraKg, r.extraReps, r.extraRpe, r.extraBlocos);
  add("serie4", r.serie4Kg, r.serie4Reps, r.serie4Rpe, r.serie4Blocos);
  addCluster("cluster1", r.clusterSeries, r.clusterRpe);
  addCluster("cluster2", r.clusterSeries2, r.clusterRpe2);

  const data = dataBRparaISO(r.data);
  const sessao = String(r.treinoId ?? "").trim();
  const exercicio = slugExercicio(r.exercicio);
  const faixa = faixaDe(r.topSetFaixaMin, r.topSetFaixaMax);
  const faixaBackoff = faixaDe(r.backoffFaixaMin, r.backoffFaixaMax);
  const obs = r.obs?.trim();

  return {
    id: `${data}_${sessao.replace(/\s+/g, "_")}_${exercicio}`,
    data,
    sessao,
    exercicio,
    nome: nomeExercicio(exercicio, r.exercicio), // legível para quem lê o JSON (pessoa ou IA)
    series,
    ...(faixa && { faixa }),
    ...(faixaBackoff && { faixaBackoff }),
    ...(validas !== deduzirValidas(series) && { validas }),
    ...(!!r.topSetBateuTeto !== deduzirTeto(series, faixa, r.tecnica) && { bateuTeto: !!r.topSetBateuTeto }),
    ...(r.tecnica && { tecnica: r.tecnica }),
    ...(r.isDeload && { deload: true as const }),
    ...(obs && { obs }),
  };
}

// ─── Registro → RegistroExercicio ─────────────────────────────────────────────

/** `anterior` é o treino normal (sem deload) anterior do mesmo exercício na mesma sessão. */
export function deRegistro(reg: Registro, anterior?: Registro): RegistroExercicio {
  // Deload vale só o Top Set 1; registros antigos guardavam séries que não foram feitas.
  const soTop1 = reg.deload && !reg.tecnica;
  const series = soTop1 ? reg.series.filter((s) => s.tipo === "top1") : reg.series;
  const doTipo = (tipo: TipoSerie) => series.filter((s) => s.tipo === tipo);
  const top1 = doTipo("top1")[0];
  const top2 = doTipo("top2")[0];
  const extra = doTipo("serie3")[0] ?? doTipo("backoff")[0];
  const serie4 = doTipo("serie4")[0];
  const blocos = (tipo: TipoSerie) => {
    const lista = doTipo(tipo).map(({ kg, reps }) => ({ kg, reps }));
    return lista.length > 0 ? lista : undefined;
  };
  const rpeDoCluster = (tipo: TipoSerie) => doTipo(tipo).find((s) => s.rpe !== undefined)?.rpe;
  const blocosDa = (s: Serie | undefined) => s?.blocos?.map(({ kg, reps }) => ({ kg, reps }));
  const topAnterior = anterior?.series.find((s) => s.tipo === "top1");
  const topKg = top1?.kg ?? 0;

  return {
    exercicio: nomeExercicio(reg.exercicio, reg.nome),
    treinoId: reg.sessao,
    data: dataISOparaBR(reg.data),
    dataTs: parseDataISO(reg.data) ?? 0, // 0 = data inválida
    topSetKg: topKg,
    topSetReps: top1?.reps ?? 0,
    topSetFaixaMin: reg.faixa?.[0] ?? 0,
    topSetFaixaMax: reg.faixa?.[1] ?? 0,
    topSetBateuTeto: !reg.deload && (reg.bateuTeto ?? deduzirTeto(series, reg.faixa, reg.tecnica)),
    backoffKg: top2?.kg ?? 0,
    backoffReps: top2?.reps ?? 0,
    backoffFaixaMin: reg.faixaBackoff?.[0] ?? 0,
    backoffFaixaMax: reg.faixaBackoff?.[1] ?? 0,
    seriesValidas: soTop1 ? 1 : (reg.validas ?? deduzirValidas(series)),
    extraKg: extra?.kg,
    extraReps: extra?.reps,
    serie4Kg: serie4?.kg,
    serie4Reps: serie4?.reps,
    topSetRpe: top1?.rpe,
    backoffRpe: top2?.rpe,
    extraRpe: extra?.rpe,
    serie4Rpe: serie4?.rpe,
    ...(top1?.blocos && { topSetBlocos: blocosDa(top1) }),
    ...(top2?.blocos && { backoffBlocos: blocosDa(top2) }),
    ...(extra?.blocos && { extraBlocos: blocosDa(extra) }),
    ...(serie4?.blocos && { serie4Blocos: blocosDa(serie4) }),
    clusterRpe: rpeDoCluster("cluster1"),
    clusterRpe2: rpeDoCluster("cluster2"),
    tecnica: reg.tecnica,
    clusterSeries: blocos("cluster1"),
    clusterSeries2: blocos("cluster2"),
    pesoAnterior: anterior ? (topAnterior?.kg ?? 0) : undefined,
    repsAnterior: anterior ? (topAnterior?.reps ?? 0) : undefined,
    progrediu: anterior && !reg.deload ? topKg > (topAnterior?.kg ?? 0) : false,
    isDeload: reg.deload ? true : undefined,
    obs: reg.obs,
  };
}

// ─── Lista ↔ Logbook ──────────────────────────────────────────────────────────

/** Ordem cronológica estável (registros do mesmo dia mantêm a ordem em que foram salvos). */
function cronologico<T>(itens: T[], dataDe: (item: T) => string): T[] {
  return itens
    .map((item, i) => ({ item, i, data: dataDe(item) }))
    .sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : a.i - b.i))
    .map(({ item }) => item);
}

export function registrosParaLogbook(lista: Registro[]): Logbook {
  const convertidos = new Map<Registro, RegistroExercicio>();
  const ultimoDaSessao = new Map<string, Registro>();
  for (const reg of cronologico(lista, (r) => r.data)) {
    const chave = `${reg.exercicio}|${reg.sessao}`;
    convertidos.set(reg, deRegistro(reg, ultimoDaSessao.get(chave)));
    if (!reg.deload) ultimoDaSessao.set(chave, reg);
  }

  const logbook: Logbook = {};
  for (const reg of lista) {
    const ex = convertidos.get(reg)!;
    (logbook[ex.exercicio] ??= []).push(ex);
  }
  return logbook;
}

/** Garante id único dentro da lista (mesmo exercício duas vezes no mesmo treino ganha sufixo). */
export function comIdUnico(reg: Registro, ids: Set<string>): Registro {
  let id = reg.id;
  for (let n = 2; ids.has(id); n++) id = `${reg.id}_${n}`;
  ids.add(id);
  return id === reg.id ? reg : { ...reg, id };
}

export function logbookParaRegistros(logbook: Logbook): Registro[] {
  const todos = Object.entries(logbook).flatMap(([exercicio, registros]) =>
    (Array.isArray(registros) ? registros : [])
      .filter((r) => typeof r === "object" && r !== null && typeof r.data === "string")
      .map((r) => ({ ...r, exercicio: r.exercicio || exercicio })),
  );
  const ids = new Set<string>();
  return cronologico(todos, (r) => dataBRparaISO(r.data)).map((r) => comIdUnico(paraRegistro(r), ids));
}

// ─── Validação (storage e importação) ─────────────────────────────────────────

const TIPOS = new Set<string>(["top1", "top2", "backoff", "serie3", "serie4", "cluster1", "cluster2"]);

function ehBloco(v: unknown): v is Bloco {
  if (typeof v !== "object" || v === null) return false;
  const b = v as Record<string, unknown>;
  return typeof b.kg === "number" && typeof b.reps === "number";
}

function ehSerie(v: unknown): v is Serie {
  if (typeof v !== "object" || v === null) return false;
  const s = v as Record<string, unknown>;
  const blocosOk = s.blocos === undefined || (Array.isArray(s.blocos) && s.blocos.every(ehBloco));
  return TIPOS.has(s.tipo as string) && typeof s.kg === "number" && typeof s.reps === "number" && blocosOk;
}

export function ehRegistro(v: unknown): v is Registro {
  if (typeof v !== "object" || v === null || Array.isArray(v)) return false;
  const r = v as Record<string, unknown>;
  return (
    typeof r.id === "string" &&
    typeof r.data === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(r.data) &&
    typeof r.sessao === "string" &&
    typeof r.exercicio === "string" &&
    Array.isArray(r.series) &&
    r.series.every(ehSerie)
  );
}

/** RPE inválido sai da série; o resto do treino fica. */
function semRpeInvalido(s: Serie): Serie {
  if (!("rpe" in s) || normalizarRpe(s.rpe) !== undefined) return s;
  const limpa = { ...s };
  delete limpa.rpe;
  return limpa;
}

/** Mantém só registros válidos e com id único. */
export function sanitizarRegistros(v: unknown): Registro[] {
  if (!Array.isArray(v)) return [];
  const ids = new Set<string>();
  return v.filter(ehRegistro).map((r) => comIdUnico({ ...r, series: r.series.map(semRpeInvalido) }, ids));
}

// ─── Exportação CSV (uma linha por série; série em cluster, uma por bloco) ─────

// Texto começando com = + - @ vira fórmula no Excel; o apóstrofo neutraliza.
const semFormula = (s: string) => (/^[=+\-@\t\r]/.test(s) ? `'${s}` : s);
const entreAspas = (s: string) => `"${s.replace(/"/g, '""')}"`;
const campo = (s: string) => {
  const limpo = semFormula(s);
  return /[",\n\r]/.test(limpo) || limpo !== s ? entreAspas(limpo) : limpo;
};

export function exportarCSV(registros: Registro[]): string {
  // A coluna "bloco" fica no fim: as colunas antigas não mudam de posição (EF_02 seção 6, decisão 1).
  const linhas = ["data,sessao,exercicio,serie,tipo,kg,reps,obs,rpe,bloco"];
  for (const r of registros) {
    const nome = nomeExercicio(r.exercicio, r.nome);
    const obs = entreAspas(semFormula(r.obs ?? ""));
    const linha = (i: number, tipo: TipoSerie, kg: number, reps: number, rpe: number | undefined, bloco: number | "") =>
      linhas.push([r.data, campo(r.sessao), campo(nome), i + 1, tipo, kg, reps, obs, rpe ?? "", bloco].join(","));
    r.series.forEach((s, i) => {
      if (!s.blocos?.length) return linha(i, s.tipo, s.kg, s.reps, s.rpe, "");
      // O esforço é um só por série: vai no último bloco, como no cluster antigo.
      s.blocos.forEach((b, j, todos) => linha(i, s.tipo, b.kg, b.reps, j === todos.length - 1 ? s.rpe : undefined, j + 1));
    });
  }
  return linhas.join("\n");
}
