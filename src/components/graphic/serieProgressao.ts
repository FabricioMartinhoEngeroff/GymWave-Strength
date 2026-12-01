import type { RegistroGraficoRaw } from "../../hooks/useDadosTreino";

export type PontoGrafico = {
  data: string; // "DD/MM"
  dataFull: string; // "DD/MM/YYYY"
  dataTs: number;
  cicloId: string;
  pesos: number[];
  topSet: number;
  media4: number;
  isDeload: boolean;
  /** Linhas do tooltip quando o Top Set 1 foi em Cluster Set; marca o losango (EF_03 RG10.1). */
  cluster: string[];
  /** Cluster em outra série: só no tooltip (EF_02 seção 6, R4). */
  clusterOutras: string[];
};

/** Deload e Cluster Set ficam fora da média e da tendência (RG10, RG10.1). */
export const pontoNormal = (p: Pick<PontoGrafico, "isDeload" | "cluster">): boolean => !p.isDeload && p.cluster.length === 0;

const media = (nums: number[]): number => {
  if (nums.length === 0) return 0;
  return nums.reduce((acc, v) => acc + v, 0) / nums.length;
};

/** Um ponto por data; a média das 4 últimas ignora deload e cluster (RG10, RG10.1). */
export function montarSeriePorData(
  dados: RegistroGraficoRaw[],
  ciclosSelecionados: string[]
): PontoGrafico[] {
  const filtrados = dados.filter((d) => ciclosSelecionados.includes(d.cicloId));
  const porData = new Map<string, RegistroGraficoRaw>();

  filtrados.forEach((d) => {
    const atual = porData.get(d.data);
    if (!atual || d.topSet > atual.topSet) porData.set(d.data, d);
  });

  const ordenados = [...porData.values()].sort((a, b) => a.dataTs - b.dataTs);
  const pontosBase = ordenados.map((d) => ({
    data: d.data.slice(0, 5),
    dataFull: d.data,
    dataTs: d.dataTs,
    cicloId: d.cicloId,
    pesos: d.pesos,
    topSet: d.topSet,
    isDeload: !!d.isDeload,
    cluster: d.cluster ?? [],
    clusterOutras: d.clusterOutras ?? [],
  }));

  return pontosBase.map((p, i) => {
    const normais = pontosBase.slice(0, i + 1).filter(pontoNormal).slice(-4);
    return { ...p, media4: media((normais.length > 0 ? normais : [p]).map((x) => x.topSet)) };
  });
}
