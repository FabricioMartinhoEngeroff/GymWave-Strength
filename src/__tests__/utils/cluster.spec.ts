/**
 * cluster → utils
 * Leitura de uma série cluster como série direta (EF_02 RG16): "3+3+3 = 9 reps · 16 kg · 144 kg·reps".
 */
import { describe, it, expect } from "vitest";
import {
  BLOCOS_CLUSTER_PADRAO,
  MAX_BLOCOS_CLUSTER,
  leituraCluster,
  linhasClusterTooltip,
  resumoCluster,
} from "../../utils/cluster";

const tres = (kg: number | string, reps: number | string) => ({ kg, reps });

describe("utils/cluster", () => {
  it("começa com 3 blocos e vai até 6", () => {
    expect(BLOCOS_CLUSTER_PADRAO).toBe(3);
    expect(MAX_BLOCOS_CLUSTER).toBe(6);
  });

  it("3 blocos de 16 kg × 3 = 9 reps e 144 kg·reps", () => {
    const blocos = [tres(16, 3), tres(16, 3), tres(16, 3)];
    expect(resumoCluster(blocos)).toEqual({ formato: "3+3+3", reps: 9, kgMax: 16, kgMin: 16, volume: 144 });
    expect(leituraCluster(blocos)).toBe("3+3+3 = 9 reps · 16 kg · 144 kg·reps");
  });

  it("aceita os valores da tela (texto)", () => {
    expect(leituraCluster([tres("16", "3"), tres("16", "3"), tres("16", "3")])).toBe("3+3+3 = 9 reps · 16 kg · 144 kg·reps");
  });

  it("bloco vazio no meio não quebra a soma", () => {
    expect(leituraCluster([tres("16", "3"), tres("", ""), tres("16", "3")])).toBe("3+3 = 6 reps · 16 kg · 96 kg·reps");
  });

  it("bloco com peso e sem reps (ou zerado) é ignorado", () => {
    expect(leituraCluster([tres(16, 3), tres(16, 0), tres(0, 3), tres("16", "")])).toBe("3 = 3 reps · 16 kg · 48 kg·reps");
  });

  it("pesos diferentes: do maior ao menor", () => {
    expect(leituraCluster([tres(16, 3), tres(14, 3), tres(14, 3)])).toBe("3+3+3 = 9 reps · 16–14 kg · 132 kg·reps");
  });

  it("peso fracionado", () => {
    expect(leituraCluster([tres(22.5, 3), tres(22.5, 3)])).toBe("3+3 = 6 reps · 22.5 kg · 135 kg·reps");
  });

  it("sem bloco preenchido não há leitura", () => {
    expect(resumoCluster([tres("", ""), tres("", "")])).toBeNull();
    expect(leituraCluster([])).toBeNull();
    expect(leituraCluster(undefined)).toBeNull();
  });

  it("registro antigo com 4 blocos", () => {
    expect(leituraCluster([tres(100, 3), tres(100, 3), tres(100, 2), tres(100, 2)])).toBe("3+3+2+2 = 10 reps · 100 kg · 1000 kg·reps");
  });

  describe("linhas do tooltip dos gráficos (EF_03 RG10.1, EF_07 RG10)", () => {
    it("uma série: Cluster 3+3+3 = 9 reps", () => {
      expect(linhasClusterTooltip([[tres(16, 3), tres(16, 3), tres(16, 3)], undefined])).toEqual(["Cluster 3+3+3 = 9 reps"]);
    });

    it("duas séries: uma linha por série", () => {
      expect(linhasClusterTooltip([
        [tres(16, 3), tres(16, 3), tres(16, 3)],
        [tres(16, 3), tres(16, 2), tres(16, 2)],
      ])).toEqual(["Cluster S1 3+3+3 = 9 reps", "S2 3+2+2 = 7 reps"]);
    });

    it("série sem bloco válido não aparece", () => {
      expect(linhasClusterTooltip([[tres(16, 3)], [tres(0, 3)]])).toEqual(["Cluster 3 = 3 reps"]);
      expect(linhasClusterTooltip([undefined, undefined])).toEqual([]);
    });
  });
});
