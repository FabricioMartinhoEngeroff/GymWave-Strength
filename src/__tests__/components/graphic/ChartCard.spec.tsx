/**
 * ChartCardTest → components/graphic/ChartCard
 * Testa o card de progressão (Top Set + Back-off): título, estado vazio,
 * chip de tendência e ações da toolbar (atualizar/excluir).
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { COR_CLUSTER, COR_CLUSTER_BORDA } from "../../../components/graphic/coresCluster";
import { render, screen, fireEvent } from "@testing-library/react";
import { noDialogo, renderComMensagens } from "../mensagens/helpers";
import { ChartCard, PontoProgressao, TooltipProgressao } from "../../../components/graphic/ChartCard";
import { montarSeriePorData } from "../../../components/graphic/serieProgressao";
import type { RegistroGraficoRaw } from "../../../hooks/useDadosTreino";

function makeRegistro(overrides: Partial<RegistroGraficoRaw> & { dataTs: number; data: string }): RegistroGraficoRaw {
  return {
    cicloId: "UA",
    pesos: [100],
    topSet: 100,
    volumeLoad: 500,
    tecnica: null,
    ...overrides,
  };
}

describe("ChartCard — components/graphic", () => {
  describe("Título e estrutura", () => {
    it("exibe o nome do exercício no título", () => {
      render(<ChartCard exercicio="Supino Reto" dados={[]} ciclosSelecionados={["UA"]} isMobile={false} />);
      expect(screen.getByTestId("chart-card-title")).toHaveTextContent("Supino Reto");
    });
  });

  describe("Estado vazio (RG2)", () => {
    it("exibe 'Sem registros para listar.' quando não há dados", () => {
      render(<ChartCard exercicio="Supino Reto" dados={[]} ciclosSelecionados={["UA"]} isMobile={false} />);
      expect(screen.getByTestId("chart-card-empty")).toHaveTextContent(/sem registros para listar/i);
    });

    it("exibe estado vazio quando os dados existem mas nenhum ciclo bate com o filtro", () => {
      const dados = [makeRegistro({ dataTs: new Date(2026, 5, 1).getTime(), data: "01/06/2026", cicloId: "UB" })];
      render(<ChartCard exercicio="Supino Reto" dados={dados} ciclosSelecionados={["UA"]} isMobile={false} />);
      expect(screen.getByTestId("chart-card-empty")).toBeInTheDocument();
    });

    it("não exibe estado vazio quando há ao menos um ponto após o filtro", () => {
      const dados = [makeRegistro({ dataTs: new Date(2026, 5, 1).getTime(), data: "01/06/2026", cicloId: "UA" })];
      render(<ChartCard exercicio="Supino Reto" dados={dados} ciclosSelecionados={["UA"]} isMobile={false} />);
      expect(screen.queryByTestId("chart-card-empty")).not.toBeInTheDocument();
    });
  });

  describe("Chip de tendência", () => {
    it("não exibe chip quando há apenas 1 sessão", () => {
      const dados = [makeRegistro({ dataTs: new Date(2026, 5, 1).getTime(), data: "01/06/2026", topSet: 100 })];
      render(<ChartCard exercicio="Supino Reto" dados={dados} ciclosSelecionados={["UA"]} isMobile={false} />);
      expect(screen.queryByTestId("chart-card-trend")).not.toBeInTheDocument();
    });

    it("exibe chip positivo (+kg) quando o topSet mais recente é maior que o anterior", () => {
      const dados = [
        makeRegistro({ dataTs: new Date(2026, 5, 1).getTime(), data: "01/06/2026", topSet: 100 }),
        makeRegistro({ dataTs: new Date(2026, 5, 8).getTime(), data: "08/06/2026", topSet: 102.5 }),
      ];
      render(<ChartCard exercicio="Supino Reto" dados={dados} ciclosSelecionados={["UA"]} isMobile={false} />);
      expect(screen.getByTestId("chart-card-trend")).toHaveTextContent("+2.5 kg");
    });

    it("exibe chip negativo (-kg) quando o topSet mais recente é menor que o anterior", () => {
      const dados = [
        makeRegistro({ dataTs: new Date(2026, 5, 1).getTime(), data: "01/06/2026", topSet: 100 }),
        makeRegistro({ dataTs: new Date(2026, 5, 8).getTime(), data: "08/06/2026", topSet: 95 }),
      ];
      render(<ChartCard exercicio="Supino Reto" dados={dados} ciclosSelecionados={["UA"]} isMobile={false} />);
      expect(screen.getByTestId("chart-card-trend")).toHaveTextContent("-5 kg");
    });

    it("exibe 'Estável' quando o topSet se mantém igual", () => {
      const dados = [
        makeRegistro({ dataTs: new Date(2026, 5, 1).getTime(), data: "01/06/2026", topSet: 100 }),
        makeRegistro({ dataTs: new Date(2026, 5, 8).getTime(), data: "08/06/2026", topSet: 100 }),
      ];
      render(<ChartCard exercicio="Supino Reto" dados={dados} ciclosSelecionados={["UA"]} isMobile={false} />);
      expect(screen.getByTestId("chart-card-trend")).toHaveTextContent("Estável");
    });
  });

  describe("Toolbar — atualizar", () => {
    const reloadMock = vi.fn();
    const originalLocation = window.location;

    beforeEach(() => {
      reloadMock.mockClear();
      Object.defineProperty(window, "location", {
        configurable: true,
        value: { ...originalLocation, reload: reloadMock },
      });
    });
    afterEach(() => {
      Object.defineProperty(window, "location", {
        configurable: true,
        value: originalLocation,
      });
    });

    it("clicar em 'Atualizar dados' recarrega a página", () => {
      render(<ChartCard exercicio="Supino Reto" dados={[]} ciclosSelecionados={["UA"]} isMobile={false} />);
      fireEvent.click(screen.getByTestId("chart-card-refresh"));
      expect(reloadMock).toHaveBeenCalledTimes(1);
    });
  });

  describe("Toolbar — excluir", () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it("confirmando a exclusão remove o card da tela", () => {
      renderComMensagens(<ChartCard exercicio="Supino Reto" dados={[]} ciclosSelecionados={["UA"]} isMobile={false} />);
      fireEvent.click(screen.getByTestId("chart-card-delete"));
      noDialogo("Ocultar");
      expect(screen.queryByTestId("chart-card")).not.toBeInTheDocument();
    });

    it("cancelando a exclusão mantém o card visível", () => {
      renderComMensagens(<ChartCard exercicio="Supino Reto" dados={[]} ciclosSelecionados={["UA"]} isMobile={false} />);
      fireEvent.click(screen.getByTestId("chart-card-delete"));
      noDialogo("Cancelar");
      expect(screen.getByTestId("chart-card")).toBeInTheDocument();
    });
  });

  describe("Deload diferenciado (RG10)", () => {
    const dia = (d: number, topSet: number, isDeload = false) =>
      makeRegistro({ dataTs: new Date(2026, 5, d).getTime(), data: `0${d}/06/2026`, topSet, isDeload });
    const card = (dados: RegistroGraficoRaw[]) =>
      render(<ChartCard exercicio="Supino" dados={dados} ciclosSelecionados={["UA"]} isMobile={false} />);

    it("mostra a legenda de deload só quando existe algum", () => {
      const { unmount } = card([dia(1, 100), dia(8, 60, true)]);
      expect(screen.getByTestId("chart-card-deload")).toHaveTextContent("Deload (1 série)");
      unmount();
      card([dia(1, 100), dia(8, 102)]);
      expect(screen.queryByTestId("chart-card-deload")).toBeNull();
    });

    it("a tendência ignora o deload", () => {
      card([dia(1, 100), dia(2, 102.5), dia(8, 60, true)]);
      expect(screen.getByTestId("chart-card-trend")).toHaveTextContent("+2.5 kg");
    });

    it("a média das 4 últimas ignora o deload", () => {
      const serie = montarSeriePorData([dia(1, 100), dia(2, 60, true), dia(8, 110)], ["UA"]);
      expect(serie.map((p) => p.media4)).toEqual([100, 100, 105]);
    });
  });

  describe("Cluster Set diferenciado (RG10.1)", () => {
    const UMA = ["Cluster 3+3+3 = 9 reps"];
    const dia = (d: number, topSet: number, cluster?: string[]) =>
      makeRegistro({ dataTs: new Date(2026, 5, d).getTime(), data: `0${d}/06/2026`, topSet, ...(cluster && { tecnica: "RP", cluster }) });
    const card = (dados: RegistroGraficoRaw[]) =>
      render(<ChartCard exercicio="Elevação lateral" dados={dados} ciclosSelecionados={["UA"]} isMobile={false} />);
    type PropsTooltip = Parameters<typeof TooltipProgressao>[0];
    const tooltip = (ponto: unknown) =>
      render(<TooltipProgressao {...({ active: true, payload: [{ payload: ponto }] } as unknown as PropsTooltip)} />);

    it("legenda Cluster Set só quando existe sessão em cluster", () => {
      const { unmount } = card([dia(1, 14), dia(8, 16, UMA)]);
      const legenda = screen.getByTestId("chart-card-cluster");
      expect(legenda).toHaveTextContent("Cluster Set");
      expect(legenda).toHaveStyle({ color: COR_CLUSTER });
      expect(legenda.querySelector("polygon")).toHaveAttribute("fill", COR_CLUSTER);
      unmount();
      card([dia(1, 14), dia(8, 16)]);
      expect(screen.queryByTestId("chart-card-cluster")).toBeNull();
    });

    it("a tendência ignora o cluster", () => {
      card([dia(1, 14), dia(2, 15), dia(8, 20, UMA)]);
      expect(screen.getByTestId("chart-card-trend")).toHaveTextContent("+1 kg");
    });

    it("a média das 4 últimas ignora o cluster", () => {
      const serie = montarSeriePorData([dia(1, 14), dia(2, 20, UMA), dia(8, 16)], ["UA"]);
      expect(serie.map((p) => p.media4)).toEqual([14, 14, 15]);
      expect(serie.map((p) => p.cluster)).toEqual([[], UMA, []]);
    });

    it("C41 (EF_02 R24) – ponto em losango roxo preenchido (COR_CLUSTER), diferente da tendência; deload e normal continuam círculos", () => {
      const ponto = (payload: object) => render(<svg><PontoProgressao cx={10} cy={10} raio={3} payload={payload as never} /></svg>);
      const { container, unmount } = ponto({ isDeload: false, cluster: UMA });
      const losango = container.querySelector("[data-testid='ponto-cluster']");
      expect(losango?.tagName).toBe("polygon");
      expect(losango).toHaveAttribute("fill", COR_CLUSTER);
      expect(losango).toHaveAttribute("stroke", COR_CLUSTER_BORDA);
      expect(COR_CLUSTER).not.toBe("#2962FF");
      unmount();
      expect(ponto({ isDeload: false, cluster: [] }).container.querySelector("[data-testid='ponto-cluster']")).toBeNull();
    });

    it("tooltip mostra a soma das reps de cada série", () => {
      const base = { data: "08/06", dataFull: "08/06/2026", dataTs: 0, cicloId: "UA", pesos: [16, 16], topSet: 16, media4: 15, isDeload: false };
      const { unmount } = tooltip({ ...base, cluster: UMA });
      expect(screen.getByText("Cluster 3+3+3 = 9 reps")).toHaveStyle({ color: COR_CLUSTER });
      unmount();
      tooltip({ ...base, cluster: ["Cluster S1 3+3+3 = 9 reps", "S2 3+2+2 = 7 reps"] });
      expect(screen.getByText("Cluster S1 3+3+3 = 9 reps")).toBeInTheDocument();
      expect(screen.getByText("S2 3+2+2 = 7 reps")).toBeInTheDocument();
    });
  });
});
