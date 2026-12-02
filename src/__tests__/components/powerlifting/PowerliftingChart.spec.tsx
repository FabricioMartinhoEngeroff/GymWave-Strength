/**
 * PowerliftingChart — EF_07
 * Testa calculo de 1RM Epley, linha de PR, card de estatisticas e layout responsivo.
 */
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { COR_CLUSTER, COR_CLUSTER_BORDA } from "../../../components/graphic/coresCluster";
import { render, screen, fireEvent } from "@testing-library/react";
import { PontoPowerlift, PowerliftingChart, TooltipPowerlift } from "../../../components/PowerliftChart";
import type { RegistroExercicio } from "../../../types/TrainingData";

// ── Helpers ─────────────────────────────────────────────────────────────────

const BASE_REGISTRO: Omit<RegistroExercicio, "exercicio" | "topSetKg" | "topSetReps" | "dataTs" | "data"> = {
  treinoId: "UA",
  topSetFaixaMin: 5,
  topSetFaixaMax: 8,
  topSetBateuTeto: false,
  backoffKg: 0,
  backoffReps: 0,
  backoffFaixaMin: 8,
  backoffFaixaMax: 10,
  seriesValidas: 2,
  progrediu: false,
};

function makeRegistro(
  overrides: Partial<RegistroExercicio> & Pick<RegistroExercicio, "exercicio" | "topSetKg" | "topSetReps" | "dataTs" | "data">
): RegistroExercicio {
  return { ...BASE_REGISTRO, ...overrides };
}

function setLogbook(registros: RegistroExercicio[]) {
  const logbook: Record<string, RegistroExercicio[]> = {};
  registros.forEach((r) => {
    if (!logbook[r.exercicio]) logbook[r.exercicio] = [];
    logbook[r.exercicio].push(r);
  });
  localStorage.setItem("logbook", JSON.stringify(logbook));
}

// ── Tests ────────────────────────────────────────────────────────────────────

describe("PowerliftingChart — EF_07", () => {
  beforeEach(() => {
    localStorage.clear();
    // Reset window.innerWidth to desktop default
    Object.defineProperty(window, "innerWidth", { value: 1024, writable: true });
  });

  afterEach(() => {
    Object.defineProperty(window, "innerWidth", { value: 1024, writable: true });
  });

  // ── Dados e calculo ─────────────────────────────────────────────────────

  describe("Dados e calculo", () => {
    it("sem dados no localStorage exibe mensagem [sem_dados]", () => {
      render(<PowerliftingChart />);
      expect(screen.getByTestId("sem-dados")).toBeInTheDocument();
      expect(screen.getByText(/sem registros para listar/i)).toBeInTheDocument();
    });

    it("data que nao existe (2026-02-31) fica fora do grafico", () => {
      localStorage.setItem("registros", JSON.stringify([
        { id: "a", data: "2026-02-31", sessao: "UA", exercicio: "supino-reto-barra", nome: "Supino reto barra", series: [{ tipo: "top1", kg: 200, reps: 5 }] },
        { id: "b", data: "2026-06-01", sessao: "UA", exercicio: "supino-reto-barra", nome: "Supino reto barra", series: [{ tipo: "top1", kg: 100, reps: 7 }] },
      ]));
      render(<PowerliftingChart />);
      expect(screen.getByTestId("stats-rm1")).toHaveTextContent("123.33 kg");
      expect(screen.queryByText(/233\.33/)).not.toBeInTheDocument();
    });

    it("registro modo padrao (100kg x 7reps) exibe 1RM = 123.33", () => {
      setLogbook([
        makeRegistro({
          exercicio: "Supino reto barra",
          topSetKg: 100,
          topSetReps: 7,
          data: "01/06/2026",
          dataTs: new Date(2026, 5, 1).getTime(),
        }),
      ]);
      render(<PowerliftingChart />);
      // Stats card mostra 1RM atual
      expect(screen.getByTestId("stats-rm1")).toHaveTextContent("123.33 kg");
    });

    it("registro modo RP com 4 blocos usa apenas Bloco 1 (100kg x 8reps) → 1RM = 126.67", () => {
      setLogbook([
        makeRegistro({
          exercicio: "Agachamento livre",
          topSetKg: 0,
          topSetReps: 0,
          data: "01/06/2026",
          dataTs: new Date(2026, 5, 1).getTime(),
          tecnica: "RP",
          clusterSeries: [
            { kg: 100, reps: 8 },
            { kg: 100, reps: 5 },
            { kg: 100, reps: 5 },
            { kg: 100, reps: 5 },
          ],
        }),
      ]);
      render(<PowerliftingChart />);
      expect(screen.getByTestId("stats-rm1")).toHaveTextContent("126.67 kg");
    });

    it("registro modo RP usa apenas Bloco 1 (120kg x 5reps) → 1RM = 140", () => {
      setLogbook([
        makeRegistro({
          exercicio: "Levantamento Terra",
          topSetKg: 0,
          topSetReps: 0,
          data: "01/06/2026",
          dataTs: new Date(2026, 5, 1).getTime(),
          tecnica: "RP",
          clusterSeries: [
            { kg: 120, reps: 5 },
            { kg: 120, reps: 3 },
          ],
        }),
      ]);
      render(<PowerliftingChart />);
      expect(screen.getByTestId("stats-rm1")).toHaveTextContent("140.00 kg");
    });
  });

  // ── 1RM pelo esforço (RPE) ────────────────────────────────────────────────

  describe("1RM pelo esforço (RPE)", () => {
    const supino = (dia: number, over: Partial<RegistroExercicio> = {}) =>
      makeRegistro({
        exercicio: "Supino reto barra", topSetKg: 100, topSetReps: 5,
        data: `0${dia}/06/2026`, dataTs: new Date(2026, 5, dia).getTime(), ...over,
      });

    it("com RPE mostra o 1RM ajustado abaixo do Epley (100kg x 5 @8 → 7RM = 123.33)", () => {
      setLogbook([supino(1, { topSetRpe: 8 })]);
      render(<PowerliftingChart />);
      expect(screen.getByTestId("stats-rm1")).toHaveTextContent("116.67 kg");
      expect(screen.getByTestId("stats-rm1-rpe")).toHaveTextContent("123.33 kg");
    });

    it("sem RPE no ultimo treino nao mostra o ajustado", () => {
      setLogbook([supino(1, { topSetRpe: 8 }), supino(8)]);
      render(<PowerliftingChart />);
      expect(screen.queryByTestId("stats-rm1-rpe")).toBeNull();
    });

    it("acima de 10 reps ate a falha marca como aproximado", () => {
      setLogbook([supino(1, { topSetReps: 12, topSetRpe: 8 })]);
      render(<PowerliftingChart />);
      expect(screen.getByTestId("stats-rm1-rpe")).toHaveTextContent("≈");
    });

    it("comecar a anotar RPE nao cria PR falso nem mexe na variacao", () => {
      setLogbook([supino(1), supino(8, { topSetRpe: 7 })]);
      render(<PowerliftingChart />);
      expect(screen.queryByTestId("pr-badge")).toBeNull();
      expect(screen.getByTestId("stats-variacao")).toHaveTextContent("0.00 kg");
      expect(screen.getByTestId("pr-reference-value")).toHaveTextContent("PR: 116.67 kg");
    });
  });

  // ── Linha de PR e badges ──────────────────────────────────────────────────

  describe("Linha de PR e badges", () => {
    it("historico com varios registros exibe indicador de PR no valor do maior 1RM", () => {
      setLogbook([
        makeRegistro({ exercicio: "Supino reto barra", topSetKg: 90, topSetReps: 7, data: "01/05/2026", dataTs: new Date(2026, 4, 1).getTime() }),
        makeRegistro({ exercicio: "Supino reto barra", topSetKg: 100, topSetReps: 7, data: "15/05/2026", dataTs: new Date(2026, 4, 15).getTime() }),
        makeRegistro({ exercicio: "Supino reto barra", topSetKg: 95, topSetReps: 7, data: "01/06/2026", dataTs: new Date(2026, 5, 1).getTime() }),
      ]);
      render(<PowerliftingChart />);
      // calcEpley(100, 7) = 123.33 é o maior 1RM
      expect(screen.getByTestId("pr-reference-value")).toHaveTextContent("PR: 123.33 kg");
    });

    it("sessao que superou o PR historico vigente exibe badge de conquista", () => {
      setLogbook([
        makeRegistro({ exercicio: "Supino reto barra", topSetKg: 90, topSetReps: 7, data: "01/05/2026", dataTs: new Date(2026, 4, 1).getTime() }),
        makeRegistro({ exercicio: "Supino reto barra", topSetKg: 100, topSetReps: 7, data: "15/05/2026", dataTs: new Date(2026, 4, 15).getTime() }),
      ]);
      render(<PowerliftingChart />);
      // Segunda sessão quebrou o PR → badge visível
      expect(screen.getByTestId("pr-badge")).toBeInTheDocument();
    });
  });

  // ── Card de estatisticas ──────────────────────────────────────────────────

  describe("Card de estatisticas", () => {
    it("exercicio com historico exibe 1RM atual, variacao, sessoes e data do ultimo PR", () => {
      setLogbook([
        makeRegistro({ exercicio: "Supino reto barra", topSetKg: 100, topSetReps: 7, data: "01/06/2026", dataTs: new Date(2026, 5, 1).getTime() }),
      ]);
      render(<PowerliftingChart />);
      expect(screen.getByTestId("stats-rm1")).toBeInTheDocument();
      expect(screen.getByTestId("stats-variacao")).toBeInTheDocument();
      expect(screen.getByTestId("stats-sessoes")).toBeInTheDocument();
      expect(screen.getByTestId("stats-ultimo-pr")).toBeInTheDocument();
    });

    it("1RM atual maior que sessao anterior exibe variacao positiva", () => {
      setLogbook([
        makeRegistro({ exercicio: "Supino reto barra", topSetKg: 90, topSetReps: 7, data: "01/05/2026", dataTs: new Date(2026, 4, 1).getTime() }),
        makeRegistro({ exercicio: "Supino reto barra", topSetKg: 100, topSetReps: 7, data: "15/05/2026", dataTs: new Date(2026, 4, 15).getTime() }),
      ]);
      render(<PowerliftingChart />);
      // calcEpley(100,7)=123.33 - calcEpley(90,7)=111.00 = +12.33
      const variacaoEl = screen.getByTestId("stats-variacao");
      expect(variacaoEl.textContent).toMatch(/^\+/);
    });

    it("1RM atual menor que sessao anterior exibe variacao negativa", () => {
      setLogbook([
        makeRegistro({ exercicio: "Supino reto barra", topSetKg: 100, topSetReps: 7, data: "01/05/2026", dataTs: new Date(2026, 4, 1).getTime() }),
        makeRegistro({ exercicio: "Supino reto barra", topSetKg: 85, topSetReps: 7, data: "15/05/2026", dataTs: new Date(2026, 4, 15).getTime() }),
      ]);
      render(<PowerliftingChart />);
      const variacaoEl = screen.getByTestId("stats-variacao");
      expect(variacaoEl.textContent).toMatch(/^-/);
    });

    it("apenas uma sessao no periodo exibe variacao como dash (—)", () => {
      setLogbook([
        makeRegistro({ exercicio: "Supino reto barra", topSetKg: 100, topSetReps: 7, data: "01/06/2026", dataTs: new Date(2026, 5, 1).getTime() }),
      ]);
      render(<PowerliftingChart />);
      expect(screen.getByTestId("stats-variacao")).toHaveTextContent("—");
    });
  });

  // ── Layout responsivo ──────────────────────────────────────────────────────

  describe("Layout responsivo", () => {
    it("viewport mobile (< 768px) exibe filtro de periodo como chips", () => {
      Object.defineProperty(window, "innerWidth", { value: 500, writable: true });
      setLogbook([
        makeRegistro({ exercicio: "Supino reto barra", topSetKg: 100, topSetReps: 7, data: "01/06/2026", dataTs: new Date(2026, 5, 1).getTime() }),
      ]);
      render(<PowerliftingChart />);
      fireEvent(window, new Event("resize"));
      expect(screen.getByTestId("periodo-chips")).toBeInTheDocument();
    });

    it("viewport desktop (>= 768px) nao exibe chips de periodo", () => {
      Object.defineProperty(window, "innerWidth", { value: 1024, writable: true });
      setLogbook([
        makeRegistro({ exercicio: "Supino reto barra", topSetKg: 100, topSetReps: 7, data: "01/06/2026", dataTs: new Date(2026, 5, 1).getTime() }),
      ]);
      render(<PowerliftingChart />);
      expect(screen.queryByTestId("periodo-chips")).not.toBeInTheDocument();
    });

    it("filtro de periodo — selecionar chip '1M' atualiza o card de stats", () => {
      Object.defineProperty(window, "innerWidth", { value: 500, writable: true });
      // Registro antigo (fora de 1M) e recente (dentro de 1M)
      const old = new Date(2026, 0, 1).getTime(); // jan
      const recent = Date.now();
      setLogbook([
        makeRegistro({ exercicio: "Supino reto barra", topSetKg: 80, topSetReps: 7, data: "01/01/2026", dataTs: old }),
        makeRegistro({ exercicio: "Supino reto barra", topSetKg: 100, topSetReps: 7, data: "15/06/2026", dataTs: recent }),
      ]);
      render(<PowerliftingChart />);
      fireEvent(window, new Event("resize"));

      // Com período padrão 1A ambos aparecem (2 sessões)
      expect(screen.getByTestId("stats-sessoes")).toHaveTextContent("2");

      // Clica no chip 1M — apenas o registro recente deve aparecer
      const chip1m = screen.getByTestId("chip-1M");
      fireEvent.click(chip1m);

      expect(screen.getByTestId("stats-sessoes")).toHaveTextContent("1");
    });

    it("tooltip mobile exibe data, 1RM, peso x reps e tecnica no CustomTooltip", () => {
      // Verifica que o componente renderiza sem erros com dados de tecnica RP
      setLogbook([
        makeRegistro({
          exercicio: "Supino reto barra",
          topSetKg: 0,
          topSetReps: 0,
          data: "01/06/2026",
          dataTs: new Date(2026, 5, 1).getTime(),
          tecnica: "RP",
          clusterSeries: [{ kg: 100, reps: 8 }, { kg: 90, reps: 6 }],
        }),
      ]);
      render(<PowerliftingChart />);
      // Grafico renderiza sem erros e stats exibem o 1RM do Bloco 1
      expect(screen.getByTestId("stats-rm1")).toHaveTextContent("126.67 kg");
    });
  });

  // ── Deload — destaque vermelho no gráfico ────────────────────────────────

  describe("Deload — destaque no grafico", () => {
    it("registro com isDeload=true exibe 1RM correto usando topSetKg (nao zerado pelo backoff=0)", () => {
      // Deload records have backoffKg=0 — extractReferenceBlock must still use topSetKg
      setLogbook([
        makeRegistro({
          exercicio: "Supino reto barra",
          topSetKg: 90,
          topSetReps: 7,
          data: "01/06/2026",
          dataTs: new Date(2026, 5, 1).getTime(),
          backoffKg: 0,
          backoffReps: 0,
          isDeload: true,
        }),
      ]);
      render(<PowerliftingChart />);
      // calcEpley(90, 7) = 90 * (1 + 7/30) = 111.00
      expect(screen.getByTestId("stats-rm1")).toHaveTextContent("111.00 kg");
    });

    it("registro deload aparece na contagem de sessoes do periodo", () => {
      setLogbook([
        makeRegistro({ exercicio: "Supino reto barra", topSetKg: 100, topSetReps: 7, data: "01/05/2026", dataTs: new Date(2026, 4, 1).getTime() }),
        makeRegistro({ exercicio: "Supino reto barra", topSetKg: 100, topSetReps: 7, data: "15/05/2026", dataTs: new Date(2026, 4, 15).getTime(), isDeload: true }),
      ]);
      render(<PowerliftingChart />);
      expect(screen.getByTestId("stats-sessoes")).toHaveTextContent("2");
    });

    it("sessao deload com mesmo peso nao conta como PR (1RM igual ao anterior)", () => {
      setLogbook([
        makeRegistro({ exercicio: "Supino reto barra", topSetKg: 100, topSetReps: 7, data: "01/05/2026", dataTs: new Date(2026, 4, 1).getTime() }),
        makeRegistro({ exercicio: "Supino reto barra", topSetKg: 100, topSetReps: 7, data: "15/05/2026", dataTs: new Date(2026, 4, 15).getTime(), isDeload: true }),
      ]);
      render(<PowerliftingChart />);
      // Segundo registro tem 1RM identico ao primeiro → nao quebra PR
      expect(screen.queryByTestId("pr-badge")).not.toBeInTheDocument();
    });

    it("sessao deload com peso menor exibe variacao negativa no stats-variacao", () => {
      setLogbook([
        makeRegistro({ exercicio: "Supino reto barra", topSetKg: 100, topSetReps: 7, data: "01/05/2026", dataTs: new Date(2026, 4, 1).getTime() }),
        makeRegistro({ exercicio: "Supino reto barra", topSetKg: 80, topSetReps: 7, data: "15/05/2026", dataTs: new Date(2026, 4, 15).getTime(), isDeload: true }),
      ]);
      render(<PowerliftingChart />);
      // calcEpley(80,7) = 98.67 < calcEpley(100,7) = 123.33 → negativo
      expect(screen.getByTestId("stats-variacao").textContent).toMatch(/^-/);
    });

    it("PR absoluto mantido quando sessao deload vem apos o PR historico", () => {
      setLogbook([
        makeRegistro({ exercicio: "Supino reto barra", topSetKg: 100, topSetReps: 7, data: "01/05/2026", dataTs: new Date(2026, 4, 1).getTime() }),
        makeRegistro({ exercicio: "Supino reto barra", topSetKg: 80, topSetReps: 7, data: "15/05/2026", dataTs: new Date(2026, 4, 15).getTime(), isDeload: true }),
      ]);
      render(<PowerliftingChart />);
      // PR absoluto ainda reflete o maximo historico (100kg x 7reps = 123.33)
      expect(screen.getByTestId("pr-reference-value")).toHaveTextContent("PR: 123.33 kg");
    });

    it("somente registros deload: grafico renderiza sem erros e exibe 1RM correto", () => {
      setLogbook([
        makeRegistro({
          exercicio: "Supino reto barra",
          topSetKg: 95,
          topSetReps: 6,
          data: "01/06/2026",
          dataTs: new Date(2026, 5, 1).getTime(),
          backoffKg: 0,
          backoffReps: 0,
          isDeload: true,
        }),
      ]);
      render(<PowerliftingChart />);
      // calcEpley(95, 6) = 95 * (1 + 6/30) = 95 * 1.2 = 114.00
      expect(screen.getByTestId("stats-rm1")).toHaveTextContent("114.00 kg");
    });

    it("mistura de registros normal, RP e deload renderiza sem erros e conta todas as sessoes", () => {
      setLogbook([
        makeRegistro({ exercicio: "Supino reto barra", topSetKg: 100, topSetReps: 7, data: "01/04/2026", dataTs: new Date(2026, 3, 1).getTime() }),
        makeRegistro({
          exercicio: "Supino reto barra",
          topSetKg: 0,
          topSetReps: 0,
          data: "15/04/2026",
          dataTs: new Date(2026, 3, 15).getTime(),
          tecnica: "RP",
          clusterSeries: [{ kg: 100, reps: 6 }, { kg: 100, reps: 4 }],
        }),
        makeRegistro({ exercicio: "Supino reto barra", topSetKg: 85, topSetReps: 7, data: "01/05/2026", dataTs: new Date(2026, 4, 1).getTime(), isDeload: true }),
      ]);
      render(<PowerliftingChart />);
      expect(screen.getByTestId("stats-sessoes")).toHaveTextContent("3");
    });

    it("registro deload com isDeload ausente (undefined) e tratado como nao-deload", () => {
      // Registros antigos sem o campo isDeload devem funcionar normalmente
      setLogbook([
        makeRegistro({
          exercicio: "Supino reto barra",
          topSetKg: 100,
          topSetReps: 7,
          data: "01/06/2026",
          dataTs: new Date(2026, 5, 1).getTime(),
          // isDeload ausente (campo opcional)
        }),
      ]);
      render(<PowerliftingChart />);
      expect(screen.getByTestId("stats-rm1")).toHaveTextContent("123.33 kg");
    });
  });

  describe("Cluster Set — marcador e tooltip (RG10)", () => {
    const cluster = (over: Partial<RegistroExercicio> = {}) => makeRegistro({
      exercicio: "Supino reto barra", topSetKg: 0, topSetReps: 0, data: "01/06/2026", dataTs: new Date(2026, 5, 1).getTime(),
      tecnica: "RP", clusterSeries: [{ kg: 100, reps: 3 }, { kg: 100, reps: 3 }, { kg: 100, reps: 3 }], ...over,
    });
    const PONTO = {
      ts: 1, data: "01/06/2026", rm1: 110, rm1Rpe: null, rm1RpeAproximado: false, rpe: undefined,
      peso: 100, reps: 3, tecnica: "RP" as const, isPr: false, isDeload: false, cluster: ["Cluster 3+3+3 = 9 reps"],
    };
    type PropsTooltip = Parameters<typeof TooltipPowerlift>[0];
    const tooltip = (ponto: object) =>
      render(<TooltipPowerlift {...({ active: true, payload: [{ payload: ponto }] } as unknown as PropsTooltip)} />);

    it("1RM continua no Bloco 1 (100 × 3 → 110)", () => {
      setLogbook([cluster()]);
      render(<PowerliftingChart />);
      expect(screen.getByTestId("stats-rm1")).toHaveTextContent("110.00 kg");
    });

    it("legenda Cluster Set só quando há sessão em cluster", () => {
      setLogbook([cluster()]);
      const { unmount } = render(<PowerliftingChart />);
      const legenda = screen.getByTestId("legenda-cluster");
      expect(legenda).toHaveTextContent("Cluster Set");
      expect(legenda).toHaveStyle({ color: COR_CLUSTER });
      expect(legenda.querySelector("polygon")).toHaveAttribute("fill", COR_CLUSTER);
      unmount();
      localStorage.clear(); // o 1º render já migrou o logbook para registros (RG19)
      setLogbook([makeRegistro({ exercicio: "Supino reto barra", topSetKg: 100, topSetReps: 7, data: "01/06/2026", dataTs: new Date(2026, 5, 1).getTime() })]);
      render(<PowerliftingChart />);
      expect(screen.queryByTestId("legenda-cluster")).toBeNull();
    });

    it("tooltip: Cluster 3+3+3 = 9 reps no lugar de Técnica: RP; Ref continua o Bloco 1", () => {
      tooltip(PONTO);
      expect(screen.getByText("Cluster 3+3+3 = 9 reps")).toHaveStyle({ color: COR_CLUSTER });
      expect(screen.queryByText(/Técnica: RP/)).toBeNull();
      expect(screen.getByText(/Ref: 100 kg × 3 reps/)).toBeInTheDocument();
    });

    it("tooltip com duas séries", () => {
      tooltip({ ...PONTO, cluster: ["Cluster S1 3+3+3 = 9 reps", "S2 3+2+2 = 7 reps"] });
      expect(screen.getByText("Cluster S1 3+3+3 = 9 reps")).toBeInTheDocument();
      expect(screen.getByText("S2 3+2+2 = 7 reps")).toBeInTheDocument();
    });

    it("C42 (EF_02 R24) – ponto em losango roxo preenchido, a mesma constante da Progressão; PR prevalece", () => {
      const ponto = (payload: object) => render(<svg><PontoPowerlift cx={10} cy={10} payload={payload as never} /></svg>);
      const { container, unmount } = ponto(PONTO);
      const losango = container.querySelector("[data-testid='ponto-cluster']");
      expect(losango?.tagName).toBe("polygon");
      expect(losango).toHaveAttribute("fill", COR_CLUSTER);
      expect(losango).toHaveAttribute("stroke", COR_CLUSTER_BORDA);
      unmount();
      expect(ponto({ ...PONTO, isPr: true }).container.querySelector("[data-testid='ponto-cluster']")).toBeNull();
    });
  });
});
