// Cluster Set (EF_02 RG16): uma série quebrada em blocos vale como uma série direta.
// Ex.: 3 blocos de 16 kg × 3 reps ≈ 9 reps seguidas → "3+3+3 = 9 reps · 16 kg · 144 kg·reps".

/** Blocos com que cada série cluster começa, quando o plano não diz outro número. */
export const BLOCOS_CLUSTER_PADRAO = 3;
/** Até quantos blocos o "+ bloco" acrescenta. */
export const MAX_BLOCOS_CLUSTER = 6;

/** Bloco como gravado (números) ou como está na tela (texto). */
type Bloco = { kg: number | string; reps: number | string };

export interface ResumoCluster {
  formato: string; // "3+3+3"
  reps: number;
  kgMax: number;
  kgMin: number;
  volume: number;
}

const kgDe = (b: Bloco) => Number(b.kg) || 0;
const repsDe = (b: Bloco) => Math.trunc(Number(b.reps) || 0);
const fmt = (n: number) => String(Math.round(n * 10) / 10);

/** Só os blocos com peso e reps entram (vazios no meio ou no fim são ignorados). Null sem nenhum. */
export function resumoCluster(blocos: readonly Bloco[] | undefined): ResumoCluster | null {
  const validos = (blocos ?? []).filter((b) => kgDe(b) > 0 && repsDe(b) > 0);
  if (validos.length === 0) return null;
  const kgs = validos.map(kgDe);
  return {
    formato: validos.map(repsDe).join("+"),
    reps: validos.reduce((soma, b) => soma + repsDe(b), 0),
    kgMax: Math.max(...kgs),
    kgMin: Math.min(...kgs),
    volume: validos.reduce((soma, b) => soma + kgDe(b) * repsDe(b), 0),
  };
}

/** "3+3+3 = 9 reps" */
export const textoRepsCluster = (r: ResumoCluster) => `${r.formato} = ${r.reps} reps`;

/** "16 kg", ou "16–14 kg" quando o peso varia. */
export const textoPesoCluster = (r: ResumoCluster) =>
  r.kgMax === r.kgMin ? `${fmt(r.kgMax)} kg` : `${fmt(r.kgMax)}–${fmt(r.kgMin)} kg`;

/** Leitura completa: "3+3+3 = 9 reps · 16 kg · 144 kg·reps". */
export function leituraCluster(blocos: readonly Bloco[] | undefined): string | null {
  const r = resumoCluster(blocos);
  return r && `${textoRepsCluster(r)} · ${textoPesoCluster(r)} · ${fmt(r.volume)} kg·reps`;
}

/**
 * Linhas do tooltip dos gráficos: "Cluster 3+3+3 = 9 reps" com uma série;
 * com duas, "Cluster S1 … " e "S2 …". Séries sem bloco válido não aparecem.
 */
export function linhasClusterTooltip(series: readonly (readonly Bloco[] | undefined)[]): string[] {
  const feitas = series
    .map((blocos, i) => ({ n: i + 1, r: resumoCluster(blocos) }))
    .filter((s): s is { n: number; r: ResumoCluster } => s.r !== null);
  if (feitas.length === 1) return [`Cluster ${textoRepsCluster(feitas[0]!.r)}`];
  return feitas.map(({ n, r }, i) => `${i === 0 ? "Cluster " : ""}S${n} ${textoRepsCluster(r)}`);
}

/** Registro com o que basta para saber onde houve cluster (novo, por série, ou antigo, em 2 séries). */
type ComCluster = {
  tecnica?: "RP" | null;
  topSetBlocos?: readonly Bloco[];
  clusterSeries?: readonly Bloco[];
  clusterSeries2?: readonly Bloco[];
};

/**
 * O Top Set 1 foi feito em cluster: é a série plotada, então só aí o ponto vira losango
 * e sai da média, da tendência, do teto e dos alertas (EF_02 seção 6, R4 e R5).
 * Registro antigo (Cluster com Série 1 e Série 2) conta como Top Set 1 em cluster.
 */
export function top1EmCluster(reg: ComCluster): boolean {
  if ((reg.topSetBlocos?.length ?? 0) > 0) return true;
  return reg.tecnica === "RP" && ((reg.clusterSeries?.length ?? 0) > 0 || (reg.clusterSeries2?.length ?? 0) > 0);
}

/** Registro com os blocos de cada série (novo) e as 2 séries do Cluster antigo. */
type ComBlocosPorSerie = ComCluster & {
  seriesValidas?: number;
  backoffBlocos?: readonly Bloco[];
  extraBlocos?: readonly Bloco[];
  serie4Blocos?: readonly Bloco[];
};

/**
 * Linhas do tooltip dos gráficos (EF_02 seção 6, R4). `marca`: Top Set 1 em cluster, a série
 * plotada; o ponto vira losango e sai da média e da tendência. `outras`: cluster em outra
 * série (ex.: "Top Set 2 em cluster 3+2+2 = 7 reps"), só informação, o ponto segue normal.
 */
export function linhasClusterDoRegistro(reg: ComBlocosPorSerie): { marca: string[]; outras: string[] } {
  const top1 = resumoCluster(reg.topSetBlocos);
  const marca = top1
    ? [`Cluster ${textoRepsCluster(top1)}`]
    : top1EmCluster(reg) ? linhasClusterTooltip([reg.clusterSeries, reg.clusterSeries2]) : [];
  const outras = [
    { nome: "Top Set 2", blocos: reg.backoffBlocos },
    { nome: reg.seriesValidas === 4 ? "Série 3" : "Back-off", blocos: reg.extraBlocos },
    { nome: "Série 4", blocos: reg.serie4Blocos },
  ].flatMap(({ nome, blocos }) => {
    const r = resumoCluster(blocos);
    return r ? [`${nome} em cluster ${textoRepsCluster(r)}`] : [];
  });
  return { marca, outras };
}
