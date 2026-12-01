/**
 * TreinoSessao — testes do fluxo Saizen Top Set + Back-off
 * Inclui: navegação com edição, rascunho por sessão, sugestão visual,
 *         tela de revisão, alterações não salvas.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { renderComMensagens } from "../mensagens/helpers";
import TreinoSessao from "../../../components/treinoSessao/TreinoSessao";
import { marcarEsforco, STATUS_DE_RESULTADO } from "./helpers";
import { carregarLogbookCompleto, carregarRegistros, salvarRegistro } from "../../../utils/storage";

function renderFresh() {
  localStorage.clear();
  return renderComMensagens(<TreinoSessao />);
}

function selecionarSessao(nome: string) {
  fireEvent.click(screen.getByRole("button", { name: nome }));
}

// Helper: confirm Top Set for current exercise
function confirmarTopSet(kg = "100", reps = "7") {
  fireEvent.change(screen.getByLabelText(/Top Set 1 kg/i), { target: { value: kg } });
  fireEvent.change(screen.getByLabelText(/Top Set 1 reps/i), { target: { value: reps } });
  fireEvent.click(screen.getByText("Confirmar Top Set 1"));
  marcarEsforco();
}

// Helper: confirm Back-off for current exercise
function confirmarBackoff(reps = "12") {
  fireEvent.change(screen.getByLabelText(/Top Set 2 reps/i), { target: { value: reps } });
  fireEvent.click(screen.getByText("Confirmar Top Set 2"));
  marcarEsforco();
}

// Navigate to last exercise of Upper A (11 exercises) via Pular
function pularParaUltimo(total = 11) {
  for (let i = 0; i < total - 1; i++) {
    fireEvent.click(screen.getByText("Pular"));
  }
}

describe("TreinoSessao — Fluxo Saizen Top Set + Back-off", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  // ── Renderizacao inicial ──────────────────────────────────────────────────

  describe("Renderizacao inicial", () => {
    it("exibe titulo da aplicacao", () => {
      renderFresh();
      expect(screen.getByText("GymWave Strength")).toBeInTheDocument();
    });

    it("exibe os 4 seletores de treino", () => {
      renderFresh();
      expect(screen.getByRole("button", { name: "Upper A" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Upper B" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Lower A" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Lower B" })).toBeInTheDocument();
    });

    it("exibe mensagem para selecionar treino", () => {
      renderFresh();
      expect(screen.getByText(/selecione um treino/i)).toBeInTheDocument();
    });
  });

  // ── Selecao de sessao ───────────────────────────────────────────────────

  describe("Selecao de sessao", () => {
    it("selecionar Upper A carrega primeiro exercicio", () => {
      renderFresh();
      selecionarSessao("Upper A");
      expect(screen.getByText("Supino reto barra")).toBeInTheDocument();
    });

    it("selecionar Lower A carrega Terra sumo", () => {
      renderFresh();
      selecionarSessao("Lower A");
      expect(screen.getByText("Terra sumô")).toBeInTheDocument();
    });

    it("selecionar Upper B carrega Remada baixa", () => {
      renderFresh();
      selecionarSessao("Upper B");
      expect(screen.getByText("Remada baixa")).toBeInTheDocument();
    });

    it("selecionar Lower B carrega Panturrilha leg press", () => {
      renderFresh();
      selecionarSessao("Lower B");
      expect(screen.getByText("Panturrilha leg press")).toBeInTheDocument();
    });

    it("exibe contador de exercicio 1/N", () => {
      renderFresh();
      selecionarSessao("Upper A");
      expect(screen.getByText("1 / 11")).toBeInTheDocument();
    });
  });

  // ── Top Set + Back-off ──────────────────────────────────────────────────

  describe("Top Set + Back-off", () => {
    it("exibe bloco Top Set com campos kg e reps", () => {
      renderFresh();
      selecionarSessao("Upper A");
      expect(screen.getByText("Top Set 1")).toBeInTheDocument();
      expect(screen.getByLabelText(/Top Set 1 kg/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Top Set 1 reps/i)).toBeInTheDocument();
    });

    it("botao Confirmar Top Set desabilitado sem dados", () => {
      renderFresh();
      selecionarSessao("Upper A");
      const btn = screen.getByText("Confirmar Top Set 1");
      expect(btn).toBeDisabled();
    });

    it("confirmar Top Set habilita bloco Back-off", () => {
      renderFresh();
      selecionarSessao("Upper A");
      confirmarTopSet();
      expect(screen.getByText("Confirmar Top Set 2")).toBeInTheDocument();
      expect(screen.getByLabelText(/Top Set 2 kg/i)).toBeInTheDocument();
    });

    it("Top Set 2 kg espelha o Top Set 1 como fallback quando nao ha historico", () => {
      renderFresh();
      selecionarSessao("Upper A");
      confirmarTopSet("100", "7");
      const boInput = screen.getByLabelText(/Top Set 2 kg/i) as HTMLInputElement;
      expect(boInput.value).toBe("100");
    });

    it.each([["no teto", "9"], ["abaixo da faixa", "3"]])("confirmar Top Set %s nao mostra status de resultado", (_n, reps) => {
      renderFresh();
      selecionarSessao("Upper A");
      confirmarTopSet("100", reps);
      expect(screen.getByText("Editar Top Set 1")).toBeInTheDocument();
      expect(document.body).not.toHaveTextContent(STATUS_DE_RESULTADO);
    });
  });

  // ── Série Extra ─────────────────────────────────────────────────────────

  describe("Série Extra (seriesValidas)", () => {
    // seriesValidas é uma propriedade do plano de treino (plano padrão ou
    // planoTreino importado da planilha), não do histórico — o histórico
    // registra apenas o que foi feito na última sessão, e não deve
    // sobrescrever a meta de séries válidas definida pelo plano atual.
    function setupPlanoComSeriesValidas3() {
      localStorage.setItem("planoTreino", JSON.stringify({
        "Upper A": {
          "Supino reto barra": { ordem: 1, series_validas: 3 },
        },
      }));
    }

    it("exibe badge '3 válidas' quando seriesValidas=3 vem do planoTreino (import)", () => {
      setupPlanoComSeriesValidas3();
      render(<TreinoSessao />);
      selecionarSessao("Upper A");
      expect(screen.getByText("3 válidas")).toBeInTheDocument();
    });

    it("exibe badge '2 válidas' quando nao ha historico (padrao)", () => {
      renderFresh();
      selecionarSessao("Upper A");
      expect(screen.getByText("2 válidas")).toBeInTheDocument();
    });

    it("exibe bloco Extra apos confirmar backoff quando seriesValidas=3", () => {
      setupPlanoComSeriesValidas3();
      render(<TreinoSessao />);
      selecionarSessao("Upper A");
      confirmarTopSet();
      confirmarBackoff();
      expect(screen.getByText("Back-off (90%)")).toBeInTheDocument();
      expect(screen.getByLabelText(/Back-off kg/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Back-off reps/i)).toBeInTheDocument();
    });

    it("badge respeita o plano mesmo quando o historico tem seriesValidas diferente", () => {
      setupPlanoComSeriesValidas3();
      localStorage.setItem("logbook", JSON.stringify({
        "Supino reto barra": [{
          exercicio: "Supino reto barra",
          treinoId: "UA",
          data: "01/01/2026",
          dataTs: 1000,
          topSetKg: 100,
          topSetReps: 7,
          topSetFaixaMin: 5,
          topSetFaixaMax: 9,
          topSetBateuTeto: false,
          backoffKg: 85,
          backoffReps: 12,
          backoffFaixaMin: 9,
          backoffFaixaMax: 15,
          seriesValidas: 2, // sessão anterior tinha só 2 válidas — plano já foi atualizado para 3
          progrediu: false,
        }],
      }));
      render(<TreinoSessao />);
      selecionarSessao("Upper A");
      expect(screen.getByText("3 válidas")).toBeInTheDocument();
    });

    it("nao exibe bloco Extra quando seriesValidas=2 (padrao)", () => {
      renderFresh();
      selecionarSessao("Upper A");
      confirmarTopSet();
      confirmarBackoff();
      expect(screen.queryByText("Back-off (50%)")).not.toBeInTheDocument();
    });

    it("salva seriesValidas e extra no logbook ao salvar treino", () => {
      renderFresh();
      selecionarSessao("Upper A");

      pularParaUltimo();

      // Abdômen cabo ajoelhado (13º) sem histórico, seriesValidas=2
      confirmarTopSet("50", "12");
      confirmarBackoff("18");
      fireEvent.click(screen.getByText("Ver Resumo"));
      fireEvent.click(screen.getByText("Confirmar e Salvar Treino"));

      const logbook = carregarLogbookCompleto();
      expect(logbook["Abdômen cabo ajoelhado"][0].seriesValidas).toBe(2);
    });
  });

  // ── Primeiro registro ───────────────────────────────────────────────────

  describe("Banners de progressao", () => {
    it("primeiro registro exibe aviso no card do ultimo treino", () => {
      renderFresh();
      selecionarSessao("Upper A");
      expect(screen.getByTestId("ultimo-treino-detalhe")).toHaveTextContent("Primeiro registro deste exercício nesta sessão.");
    });
  });

  // ── Navegacao ───────────────────────────────────────────────────────────

  describe("Navegacao entre exercicios", () => {
    it("botao Pular avanca para proximo exercicio", () => {
      renderFresh();
      selecionarSessao("Upper A");
      expect(screen.getByText("1 / 11")).toBeInTheDocument();
      fireEvent.click(screen.getByText("Pular"));
      expect(screen.getByText("2 / 11")).toBeInTheDocument();
    });

    it("setas de navegacao funcionam", () => {
      renderFresh();
      selecionarSessao("Upper A");
      const nextBtn = screen.getByLabelText(/próximo exercício/i);
      fireEvent.click(nextBtn);
      expect(screen.getByText("2 / 11")).toBeInTheDocument();
      const prevBtn = screen.getByLabelText(/exercício anterior/i);
      fireEvent.click(prevBtn);
      expect(screen.getByText("1 / 11")).toBeInTheDocument();
    });
  });

  // ── Salvamento ──────────────────────────────────────────────────────────

  describe("Salvamento", () => {
    it("salvar treino persiste no logbook e dadosTreino", () => {
      renderFresh();
      selecionarSessao("Upper A");
      pularParaUltimo();

      confirmarTopSet("50", "12");
      confirmarBackoff("18");
      fireEvent.click(screen.getByText("Ver Resumo"));
      fireEvent.click(screen.getByText("Confirmar e Salvar Treino"));

      const logbook = carregarLogbookCompleto();
      expect(logbook["Abdômen cabo ajoelhado"]).toBeDefined();
      expect(logbook["Abdômen cabo ajoelhado"][0].topSetKg).toBe(50);

      const db = JSON.parse(localStorage.getItem("dadosTreino") || "{}");
      expect(db["Abdômen cabo ajoelhado"]).toBeDefined();
    });

    it("salvar treino grava um registro novo no formato v3, sem apagar o treino anterior", () => {
      salvarRegistro({
        exercicio: "Abdômen cabo ajoelhado", treinoId: "UA", data: "01/01/2020", dataTs: 0,
        topSetKg: 45, topSetReps: 10, topSetFaixaMin: 8, topSetFaixaMax: 10, topSetBateuTeto: false,
        backoffKg: 45, backoffReps: 10, backoffFaixaMin: 10, backoffFaixaMax: 12,
        seriesValidas: 2, progrediu: false,
      });

      render(<TreinoSessao />); 
      selecionarSessao("Upper A");
      pularParaUltimo();
      confirmarTopSet("50", "12");
      confirmarBackoff("18"); 
      fireEvent.click(screen.getByText("Ver Resumo"));
      fireEvent.click(screen.getByText("Confirmar e Salvar Treino"));

      const lista = carregarRegistros().filter((r) => r.exercicio === "abdomen_cabo_ajoelhado");
      expect(lista).toHaveLength(2);
      expect(lista[0]!.data).toBe("2020-01-01");
      expect(lista[1]).toMatchObject({
        sessao: "UA",
        exercicio: "abdomen_cabo_ajoelhado",
        series: [
          { tipo: "top1", kg: 50, reps: 12 },
          { tipo: "top2", kg: 45, reps: 18 },
        ],
      });
      expect(lista[1]!.data).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(carregarLogbookCompleto()["Abdômen cabo ajoelhado"]![1]!.progrediu).toBe(true);
    });

    it("apos salvar exibe toast e resumo", () => {
      renderFresh();
      selecionarSessao("Upper A");
      pularParaUltimo();

      confirmarTopSet("50", "12");
      confirmarBackoff("18");
      fireEvent.click(screen.getByText("Ver Resumo"));
      fireEvent.click(screen.getByText("Confirmar e Salvar Treino"));

      expect(screen.getByText(/treino finalizado/i)).toBeInTheDocument();
      expect(screen.getByText(/resumo do treino/i)).toBeInTheDocument();
    });
  });

  // ── Edição de exercícios já confirmados ────────────────────────────────

  describe("Edicao de exercicios ja confirmados", () => {
    it("inputs do Top Set nao ficam desabilitados apos confirmacao", () => {
      renderFresh();
      selecionarSessao("Upper A");
      confirmarTopSet("100", "7");

      const kgInput = screen.getByLabelText(/Top Set 1 kg/i) as HTMLInputElement;
      expect(kgInput).not.toBeDisabled();
    });

    it("ao voltar a exercicio confirmado, campo kg mantem valor e e editavel", () => {
      renderFresh();
      selecionarSessao("Upper A");
      confirmarTopSet("100", "7");
      confirmarBackoff("12");

      // Avanca para o segundo exercício
      fireEvent.click(screen.getByLabelText(/próximo exercício/i));
      expect(screen.getByText("2 / 11")).toBeInTheDocument();

      // Volta ao primeiro
      fireEvent.click(screen.getByLabelText(/exercício anterior/i));
      expect(screen.getByText("1 / 11")).toBeInTheDocument();

      const kgInput = screen.getByLabelText(/Top Set 1 kg/i) as HTMLInputElement;
      expect(kgInput.value).toBe("100");
      expect(kgInput).not.toBeDisabled();
    });

    it("editar valor do Top Set apos confirmacao atualiza em memoria", () => {
      renderFresh();
      selecionarSessao("Upper A");
      confirmarTopSet("100", "7");
      confirmarBackoff("12");

      // Avanca e volta
      fireEvent.click(screen.getByLabelText(/próximo exercício/i));
      fireEvent.click(screen.getByLabelText(/exercício anterior/i));

      const kgInput = screen.getByLabelText(/Top Set 1 kg/i) as HTMLInputElement;
      fireEvent.change(kgInput, { target: { value: "105" } });
      expect(kgInput.value).toBe("105");
    });

    it("botao Editar Top Set reabre o campo de confirmacao", () => {
      renderFresh();
      selecionarSessao("Upper A");
      confirmarTopSet("100", "7");

      fireEvent.click(screen.getByText("Editar Top Set 1"));
      expect(screen.getByText("Confirmar Top Set 1")).toBeInTheDocument();
    });

    it("indicador verde aparece no nome do exercicio quando confirmado", () => {
      renderFresh();
      selecionarSessao("Upper A");
      confirmarTopSet("100", "7");
      confirmarBackoff("12");

      // O ✓ aparece no nome do exercício
      expect(screen.getByText("✓")).toBeInTheDocument();
    });
  });

  // ── Rascunho por sessão ────────────────────────────────────────────────

  describe("Rascunho por sessao ao trocar UA e UB", () => {
    it("preserva dados digitados em UA ao mudar para UB e voltar", () => {
      renderFresh();
      selecionarSessao("Upper A");

      // Digita kg no Upper A sem confirmar
      fireEvent.change(screen.getByLabelText(/Top Set 1 kg/i), { target: { value: "80" } });

      // Troca para Upper B
      selecionarSessao("Upper B");
      expect(screen.getByText("Remada baixa")).toBeInTheDocument();

      // Volta para Upper A
      selecionarSessao("Upper A");

      const kgInput = screen.getByLabelText(/Top Set 1 kg/i) as HTMLInputElement;
      expect(kgInput.value).toBe("80");
    });

    it("preserva estado de confirmacao no rascunho", () => {
      renderFresh();
      selecionarSessao("Upper A");
      confirmarTopSet("100", "7");

      // Troca e volta
      selecionarSessao("Upper B");
      selecionarSessao("Upper A");

      // Back-off ainda visivel (topSetConfirmed ainda true)
      expect(screen.getByLabelText(/Top Set 2 kg/i)).toBeInTheDocument();
    });

    it("rascunho de UB e independente de UA", () => {
      renderFresh();
      selecionarSessao("Upper A");
      fireEvent.change(screen.getByLabelText(/Top Set 1 kg/i), { target: { value: "80" } });

      selecionarSessao("Upper B");
      // UB começa limpo
      const kgInputUB = screen.getByLabelText(/Top Set 1 kg/i) as HTMLInputElement;
      expect(kgInputUB.value).toBe("");
    });
  });

  // ── Diferenciação visual sugestão vs editado ───────────────────────────

  describe("Diferenciacao visual sugestao do historico", () => {
    function setupHistorico() {
      localStorage.setItem("logbook", JSON.stringify({
        "Supino reto barra": [{
          exercicio: "Supino reto barra",
          treinoId: "UA",
          data: "01/01/2026",
          dataTs: 1000,
          topSetKg: 100,
          topSetReps: 7,
          topSetFaixaMin: 5,
          topSetFaixaMax: 9,
          topSetBateuTeto: false,
          backoffKg: 85,
          backoffReps: 12,
          backoffFaixaMin: 9,
          backoffFaixaMax: 15,
          seriesValidas: 2,
          progrediu: false,
        }],
      }));
    }

    it("input de kg do Top Set tem data-suggestion quando vem do historico", () => {
      setupHistorico();
      render(<TreinoSessao />);
      selecionarSessao("Upper A");

      const kgInput = screen.getByLabelText(/Top Set 1 kg/i);
      expect(kgInput).toHaveAttribute("data-suggestion", "true");
    });

    it("data-suggestion some quando usuario edita o valor", () => {
      setupHistorico();
      render(<TreinoSessao />);
      selecionarSessao("Upper A");

      const kgInput = screen.getByLabelText(/Top Set 1 kg/i);
      fireEvent.change(kgInput, { target: { value: "110" } });
      expect(kgInput).not.toHaveAttribute("data-suggestion", "true");
    });

    it("sem historico, input nao tem data-suggestion", () => {
      renderFresh();
      selecionarSessao("Upper A");
      const kgInput = screen.getByLabelText(/Top Set 1 kg/i);
      expect(kgInput).not.toHaveAttribute("data-suggestion", "true");
    });

    it("data-suggestion some apos confirmar o top set", () => {
      setupHistorico();
      render(<TreinoSessao />);
      selecionarSessao("Upper A");

      confirmarTopSet("100", "7");

      const kgInput = screen.getByLabelText(/Top Set 1 kg/i);
      expect(kgInput).not.toHaveAttribute("data-suggestion", "true");
    });
  });

  // ── Pré-preenchimento do histórico anterior (todos os blocos) ─────────

  describe("Pre-preenchimento do historico anterior — Top Set, Back-off e Extra", () => {
    // História com backoffKg=80 (diferente de 85% de 90kg=76 ou de 100kg=85)
    // para provar que o valor vem do histórico e não do cálculo percentual.
    function setupHistoricoCompleto() {
      localStorage.setItem("logbook", JSON.stringify({
        "Supino reto barra": [{
          exercicio: "Supino reto barra",
          treinoId: "UA",
          data: "01/01/2026",
          dataTs: 1000,
          topSetKg: 90,
          topSetReps: 6,
          topSetFaixaMin: 5,
          topSetFaixaMax: 9,
          topSetBateuTeto: false,
          backoffKg: 80,
          backoffReps: 10,
          backoffFaixaMin: 9,
          backoffFaixaMax: 15,
          seriesValidas: 2,
          progrediu: false,
        }],
      }));
    }

    function setupHistoricoComExtra() {
      localStorage.setItem("logbook", JSON.stringify({
        "Supino reto barra": [{
          exercicio: "Supino reto barra",
          treinoId: "UA",
          data: "01/01/2026",
          dataTs: 1000,
          topSetKg: 90,
          topSetReps: 6,
          topSetFaixaMin: 5,
          topSetFaixaMax: 9,
          topSetBateuTeto: false,
          backoffKg: 80,
          backoffReps: 10,
          backoffFaixaMin: 9,
          backoffFaixaMax: 15,
          seriesValidas: 3,
          extraKg: 75,
          extraReps: 14,
          progrediu: false,
        }],
      }));
    }

    it("top set reps e pre-preenchido com as reps do historico", () => {
      setupHistoricoCompleto();
      render(<TreinoSessao />);
      selecionarSessao("Upper A");
      const repsInput = screen.getByLabelText(/Top Set 1 reps/i) as HTMLInputElement;
      expect(repsInput.value).toBe("6");
    });

    it("top set 1 kg repete o peso do historico mesmo com teto atingido (sem somar carga)", () => {
      localStorage.setItem("logbook", JSON.stringify({
        "Supino reto barra": [{
          exercicio: "Supino reto barra", treinoId: "UA", data: "01/01/2026", dataTs: 1000,
          topSetKg: 90, topSetReps: 9, topSetFaixaMin: 5, topSetFaixaMax: 9, topSetBateuTeto: true,
          backoffKg: 90, backoffReps: 8, backoffFaixaMin: 5, backoffFaixaMax: 9,
          seriesValidas: 2, progrediu: true,
        }],
      }));
      render(<TreinoSessao />);
      selecionarSessao("Upper A");
      expect((screen.getByLabelText(/Top Set 1 kg/i) as HTMLInputElement).value).toBe("90");
      expect((screen.getByLabelText(/Top Set 1 reps/i) as HTMLInputElement).value).toBe("9");
    });

    it("top set 2 kg repete o backoffKg do historico, nao o peso do top set 1", () => {
      setupHistoricoCompleto(); // topSetKg=90, backoffKg=80 → TS2 mantém 80
      render(<TreinoSessao />);
      selecionarSessao("Upper A");
      fireEvent.click(screen.getByText("Confirmar Top Set 1"));
      const boKg = screen.getByLabelText(/Top Set 2 kg/i) as HTMLInputElement;
      expect(boKg.value).toBe("80");
    });

    it("top set 2 kg do historico nao muda quando o peso do top set 1 e trocado", () => {
      setupHistoricoCompleto();
      render(<TreinoSessao />);
      selecionarSessao("Upper A");
      confirmarTopSet("100", "7");
      const boKg = screen.getByLabelText(/Top Set 2 kg/i) as HTMLInputElement;
      expect(boKg.value).toBe("80");
    });

    it("desligar o Cluster Set restaura os valores do historico sem alterar", () => {
      setupHistoricoCompleto();
      render(<TreinoSessao />);
      selecionarSessao("Upper A");
      fireEvent.click(screen.getByText("Cluster Set"));
      fireEvent.click(screen.getByText("Cluster Set"));
      expect((screen.getByLabelText(/Top Set 1 kg/i) as HTMLInputElement).value).toBe("90");
      fireEvent.click(screen.getByText("Confirmar Top Set 1"));
      expect((screen.getByLabelText(/Top Set 2 kg/i) as HTMLInputElement).value).toBe("80");
    });

    it("desligar o Deload restaura o top set 2 do historico sem alterar", () => {
      setupHistoricoCompleto();
      render(<TreinoSessao />);
      selecionarSessao("Upper A");
      fireEvent.click(screen.getByText("Deload"));
      fireEvent.click(screen.getByText("Deload"));
      fireEvent.click(screen.getByText("Confirmar Top Set 1"));
      expect((screen.getByLabelText(/Top Set 2 kg/i) as HTMLInputElement).value).toBe("80");
      expect((screen.getByLabelText(/Top Set 2 reps/i) as HTMLInputElement).value).toBe("10");
    });

    it("backoff reps e pre-preenchido com as reps do historico", () => {
      setupHistoricoCompleto();
      render(<TreinoSessao />);
      selecionarSessao("Upper A");
      confirmarTopSet("100", "7");
      const boReps = screen.getByLabelText(/Top Set 2 reps/i) as HTMLInputElement;
      expect(boReps.value).toBe("10");
    });

    it("sem historico, top set 2 kg acompanha a troca de peso feita no top set 1", () => {
      renderFresh();
      selecionarSessao("Upper A");
      confirmarTopSet("100", "7");
      expect((screen.getByLabelText(/Top Set 2 kg/i) as HTMLInputElement).value).toBe("100");
      // volta e troca o peso do TS1 — o TS2 deve seguir
      fireEvent.click(screen.getByText("Editar Top Set 1"));
      confirmarTopSet("105", "7");
      const boKg = screen.getByLabelText(/Top Set 2 kg/i) as HTMLInputElement;
      expect(boKg.value).toBe("105");
    });

    it("sem historico, top set 2 kg editado na mao trava o espelho do top set 1", () => {
      renderFresh();
      selecionarSessao("Upper A");
      confirmarTopSet("100", "7");
      fireEvent.change(screen.getByLabelText(/Top Set 2 kg/i), { target: { value: "92" } });
      fireEvent.click(screen.getByText("Editar Top Set 1"));
      confirmarTopSet("105", "7");
      const boKg = screen.getByLabelText(/Top Set 2 kg/i) as HTMLInputElement;
      expect(boKg.value).toBe("92");
    });

    it("back-off kg e reps repetem o historico, sem recalcular 90% do top set", () => {
      // extraKg/extraReps só aparecem com seriesValidas=3, que vem do plano.
      // O peso do back-off é o extraKg salvo no treino passado (75), não
      // TS1 × 0.9 — o campo nunca altera a anotação do logbook.
      localStorage.setItem("planoTreino", JSON.stringify({
        "Upper A": {
          "Supino reto barra": { ordem: 1, series_validas: 3 },
        },
      }));
      setupHistoricoComExtra();
      render(<TreinoSessao />);
      selecionarSessao("Upper A");
      fireEvent.click(screen.getByText("Confirmar Top Set 1"));
      fireEvent.click(screen.getByText("Confirmar Top Set 2"));
      const extraKg = screen.getByLabelText(/Back-off kg/i) as HTMLInputElement;
      const extraReps = screen.getByLabelText(/Back-off reps/i) as HTMLInputElement;
      expect(extraKg.value).toBe("75");
      expect(extraReps.value).toBe("14");
    });

    it("back-off kg do historico nao muda quando o peso do top set 1 e trocado", () => {
      localStorage.setItem("planoTreino", JSON.stringify({
        "Upper A": { "Supino reto barra": { ordem: 1, series_validas: 3 } },
      }));
      setupHistoricoComExtra();
      render(<TreinoSessao />);
      selecionarSessao("Upper A");
      confirmarTopSet("110", "7");
      confirmarBackoff("10");
      expect((screen.getByLabelText(/Back-off kg/i) as HTMLInputElement).value).toBe("75");
    });

    it("sem historico, back-off kg sai de 90% e acompanha a troca de peso do top set 1", () => {
      localStorage.setItem("planoTreino", JSON.stringify({
        "Upper A": { "Supino reto barra": { ordem: 1, series_validas: 3 } },
      }));
      render(<TreinoSessao />);
      selecionarSessao("Upper A");
      confirmarTopSet("100", "7");
      confirmarBackoff("10");
      expect((screen.getByLabelText(/Back-off kg/i) as HTMLInputElement).value).toBe("90");
      fireEvent.click(screen.getByText("Editar Top Set 1"));
      confirmarTopSet("110", "7"); // 110 × 0.9 = 99
      const extraKg = screen.getByLabelText(/Back-off kg/i) as HTMLInputElement;
      expect(extraKg.value).toBe("99");
    });

    it("sem historico, back-off kg editado na mao trava o calculo de 90%", () => {
      localStorage.setItem("planoTreino", JSON.stringify({
        "Upper A": { "Supino reto barra": { ordem: 1, series_validas: 3 } },
      }));
      render(<TreinoSessao />);
      selecionarSessao("Upper A");
      confirmarTopSet("100", "7");
      confirmarBackoff("10");
      fireEvent.change(screen.getByLabelText(/Back-off kg/i), { target: { value: "85" } });
      fireEvent.click(screen.getByText("Editar Top Set 1"));
      confirmarTopSet("110", "7");
      const extraKg = screen.getByLabelText(/Back-off kg/i) as HTMLInputElement;
      expect(extraKg.value).toBe("85");
    });

    it("top set reps nao e pre-preenchido quando nao ha historico", () => {
      renderFresh();
      selecionarSessao("Upper A");
      const repsInput = screen.getByLabelText(/Top Set 1 reps/i) as HTMLInputElement;
      expect(repsInput.value).toBe("");
    });
  });

  // ── Tela de revisão antes de salvar ───────────────────────────────────

  describe("Tela de revisao antes de salvar", () => {
    it("ultimo exercicio exibe botao Ver Resumo em vez de Salvar treino", () => {
      renderFresh();
      selecionarSessao("Upper A");
      pularParaUltimo();
      expect(screen.getByText("Ver Resumo")).toBeInTheDocument();
      expect(screen.queryByText("Salvar treino")).not.toBeInTheDocument();
    });

    it("clicar Ver Resumo exibe tela de revisao com todos os exercicios", () => {
      renderFresh();
      selecionarSessao("Upper A");
      pularParaUltimo();
      fireEvent.click(screen.getByText("Ver Resumo"));

      expect(screen.getByText(/revisar antes de salvar/i)).toBeInTheDocument();
      expect(screen.getByText("Confirmar e Salvar Treino")).toBeInTheDocument();
    });

    it("tela de revisao lista todos os exercicios", () => {
      renderFresh();
      selecionarSessao("Upper A");
      pularParaUltimo();
      fireEvent.click(screen.getByText("Ver Resumo"));

      // Todos os 11 exercícios devem aparecer na revisão
      expect(screen.getByText("Supino reto barra")).toBeInTheDocument();
      expect(screen.getByText("Abdômen cabo ajoelhado")).toBeInTheDocument();
    });

    it("exercicio confirmado mostra valores no resumo", () => {
      renderFresh();
      selecionarSessao("Upper A");
      confirmarTopSet("100", "7");
      confirmarBackoff("12");
      // Use the navigation arrow to advance without overwriting the confirmed state
      fireEvent.click(screen.getByLabelText(/próximo exercício/i));
      pularParaUltimo(10); // 9 more skips from idx=1 to reach idx=10 (last)
      fireEvent.click(screen.getByText("Ver Resumo"));

      expect(screen.getByText(/100kg/)).toBeInTheDocument();
    });

    it("exercicio pulado mostra 'Pulado' no resumo", () => {
      renderFresh();
      selecionarSessao("Upper A");
      fireEvent.click(screen.getByText("Pular")); // pula exercicio 1
      pularParaUltimo(10); // 9 mais skips de idx=1 até idx=10 (último)
      fireEvent.click(screen.getByText("Ver Resumo"));

      expect(screen.getAllByText("Pulado").length).toBeGreaterThan(0);
    });

    it("clicar Editar no resumo volta para o exercicio correspondente", () => {
      renderFresh();
      selecionarSessao("Upper A");
      pularParaUltimo();
      fireEvent.click(screen.getByText("Ver Resumo"));

      // Clica no primeiro Editar (exercício 1)
      const editarBtns = screen.getAllByText("Editar");
      fireEvent.click(editarBtns[0]);

      // Volta para a tela do exercício 1
      expect(screen.getByText("1 / 11")).toBeInTheDocument();
      expect(screen.queryByText("Confirmar e Salvar Treino")).not.toBeInTheDocument();
    });

    it("botao Voltar ao exercicio fecha o resumo", () => {
      renderFresh();
      selecionarSessao("Upper A");
      pularParaUltimo();
      fireEvent.click(screen.getByText("Ver Resumo"));
      fireEvent.click(screen.getByText("Voltar ao exercício"));

      expect(screen.getByText("11 / 11")).toBeInTheDocument();
      expect(screen.queryByText("Confirmar e Salvar Treino")).not.toBeInTheDocument();
    });

    it("Confirmar e Salvar Treino salva e exibe resumo pos-save", () => {
      renderFresh();
      selecionarSessao("Upper A");
      pularParaUltimo();
      confirmarTopSet("50", "12");
      confirmarBackoff("18");
      fireEvent.click(screen.getByText("Ver Resumo"));
      fireEvent.click(screen.getByText("Confirmar e Salvar Treino"));

      expect(screen.getByText(/treino finalizado/i)).toBeInTheDocument();
      expect(screen.getByText(/resumo do treino/i)).toBeInTheDocument();
    });
  });

  // ── Alterações não salvas ──────────────────────────────────────────────

  describe("Alteracoes nao salvas", () => {
    it("onUnsavedChanges(true) quando usuario digita dados", () => {
      const onUnsavedChanges = vi.fn();
      render(<TreinoSessao onUnsavedChanges={onUnsavedChanges} />);
      selecionarSessao("Upper A");

      fireEvent.change(screen.getByLabelText(/Top Set 1 kg/i), { target: { value: "100" } });

      expect(onUnsavedChanges).toHaveBeenCalledWith(true);
    });

    it("onUnsavedChanges(false) apos salvar treino", () => {
      const onUnsavedChanges = vi.fn();
      render(<TreinoSessao onUnsavedChanges={onUnsavedChanges} />);
      selecionarSessao("Upper A");
      pularParaUltimo();
      confirmarTopSet("50", "12");
      confirmarBackoff("18");

      fireEvent.click(screen.getByText("Ver Resumo"));
      fireEvent.click(screen.getByText("Confirmar e Salvar Treino"));

      expect(onUnsavedChanges).toHaveBeenLastCalledWith(false);
    });

    it("onUnsavedChanges(false) sem sessao selecionada", () => {
      const onUnsavedChanges = vi.fn();
      render(<TreinoSessao onUnsavedChanges={onUnsavedChanges} />);

      // Sem selecionar sessão, não há alterações
      expect(onUnsavedChanges).toHaveBeenLastCalledWith(false);
    });

    it("registra listener beforeunload quando ha alteracoes nao salvas", () => {
      const addEventSpy = vi.spyOn(window, "addEventListener");
      render(<TreinoSessao />);
      selecionarSessao("Upper A");

      fireEvent.change(screen.getByLabelText(/Top Set 1 kg/i), { target: { value: "100" } });

      const calls = addEventSpy.mock.calls.filter(([event]) => event === "beforeunload");
      expect(calls.length).toBeGreaterThan(0);

      addEventSpy.mockRestore();
    });
  });

  // ── Banner de PR em tempo real (RG13) ──────────────────────────────────

  describe("Banner de PR em tempo real", () => {
    // Setup: historical record with 1RM equal to `pr1RM`
    // calcEpley(pr1RM, 0) = pr1RM (reps=0 → peso × 1)
    function setupHistoricoComPR(pr1RM: number) {
      localStorage.setItem("logbook", JSON.stringify({
        "Supino reto barra": [{
          exercicio: "Supino reto barra",
          treinoId: "UA",
          data: "01/01/2026",
          dataTs: 1000,
          topSetKg: pr1RM,
          topSetReps: 0,
          topSetFaixaMin: 5,
          topSetFaixaMax: 8,
          topSetBateuTeto: false,
          backoffKg: 0,
          backoffReps: 0,
          backoffFaixaMin: 8,
          backoffFaixaMax: 10,
          seriesValidas: 2,
          progrediu: false,
        }],
      }));
    }

    it("banner_pr exibido quando 1RM atual supera PR historico (100kg×7reps > PR 100)", () => {
      // PR historico = 100 (calcEpley(100, 0) = 100)
      // atual: 100kg × 7reps → calcEpley(100, 7) = 123.33 > 100
      setupHistoricoComPR(100);
      render(<TreinoSessao />);
      selecionarSessao("Upper A");

      fireEvent.change(screen.getByLabelText(/Top Set 1 kg/i), { target: { value: "100" } });
      fireEvent.change(screen.getByLabelText(/Top Set 1 reps/i), { target: { value: "7" } });

      expect(screen.getByText(/Ritmo de Recorde Pessoal/i)).toBeInTheDocument();
    });

    it("banner permanece normal quando 1RM atual esta abaixo do PR historico (80kg×5reps < PR 130)", () => {
      // PR historico = 130 (calcEpley(130, 0) = 130)
      // atual: 80kg × 5reps → calcEpley(80, 5) = 93.33 < 130
      setupHistoricoComPR(130);
      render(<TreinoSessao />);
      selecionarSessao("Upper A");

      fireEvent.change(screen.getByLabelText(/Top Set 1 kg/i), { target: { value: "80" } });
      fireEvent.change(screen.getByLabelText(/Top Set 1 reps/i), { target: { value: "5" } });

      expect(screen.queryByText(/Ritmo de Recorde Pessoal/i)).not.toBeInTheDocument();
    });

    it("banner_pr ativo ao atingir teto de reps (reps=8, faixa 5-8) independente do historico", () => {
      // Supino reto barra tem faixaTopSet [5, 8] — reps=8 toca o teto
      renderFresh();
      selecionarSessao("Upper A");

      fireEvent.change(screen.getByLabelText(/Top Set 1 kg/i), { target: { value: "100" } });
      fireEvent.change(screen.getByLabelText(/Top Set 1 reps/i), { target: { value: "8" } });

      expect(screen.getByText(/Ritmo de Recorde Pessoal/i)).toBeInTheDocument();
    });

    it("banner retorna ao estado normal ao apagar o campo de peso apos banner_pr ativo", () => {
      setupHistoricoComPR(100);
      render(<TreinoSessao />);
      selecionarSessao("Upper A");

      // Aciona o banner_pr
      fireEvent.change(screen.getByLabelText(/Top Set 1 kg/i), { target: { value: "100" } });
      fireEvent.change(screen.getByLabelText(/Top Set 1 reps/i), { target: { value: "7" } });
      expect(screen.getByText(/Ritmo de Recorde Pessoal/i)).toBeInTheDocument();

      // Apaga o campo de peso
      fireEvent.change(screen.getByLabelText(/Top Set 1 kg/i), { target: { value: "" } });
      expect(screen.queryByText(/Ritmo de Recorde Pessoal/i)).not.toBeInTheDocument();
    });
  });

  // ── Técnica Cluster Set (atalho: liga o cluster em todas as séries) ────────

  describe("Tecnica Cluster Set — cluster por série, blocos dinamicos (RG16, EF_02 seção 6)", () => {
    /** Preenche o Bloco n da série. */
    function preencherBloco(serie: string, n: number, kg: string, reps: string) {
      fireEvent.change(screen.getByLabelText(new RegExp(`${serie} bloco ${n} kg`, "i")), { target: { value: kg } });
      fireEvent.change(screen.getByLabelText(new RegExp(`${serie} bloco ${n} reps`, "i")), { target: { value: reps } });
    }

    it("chip Cluster Set e exibido na secao Tecnica", () => {
      renderFresh();
      selecionarSessao("Upper A");
      expect(screen.getByRole("button", { name: "Cluster Set" })).toBeInTheDocument();
    });

    it("ao ativar Cluster Set exibe 3 blocos e oculta campos Top Set e Back-off", () => {
      renderFresh();
      selecionarSessao("Upper A");
      fireEvent.click(screen.getByRole("button", { name: "Cluster Set" }));

      expect(screen.getByText("Bloco 1")).toBeInTheDocument();
      expect(screen.getByText("Bloco 2")).toBeInTheDocument();
      expect(screen.getByText("Bloco 3")).toBeInTheDocument();
      expect(screen.queryByText("Bloco 4")).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/Top Set 1 kg/i)).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/Top Set 2 kg/i)).not.toBeInTheDocument();
    });

    it("o chip deixa o Top Set 1 em cluster no seletor de modo da série (R6)", () => {
      renderFresh();
      selecionarSessao("Upper A");
      fireEvent.click(screen.getByRole("button", { name: "Cluster Set" }));

      const modo = screen.getByRole("group", { name: "Modo Top Set 1" });
      expect(within(modo).getByRole("button", { name: "Cluster" })).toHaveAttribute("aria-pressed", "true");
      expect(screen.getByRole("button", { name: "Cluster Set" })).toHaveAttribute("aria-pressed", "true");
    });

    it("Blocos 1 a 3 tem campos de peso e reps acessiveis", () => {
      renderFresh();
      selecionarSessao("Upper A");
      fireEvent.click(screen.getByRole("button", { name: "Cluster Set" }));

      expect(screen.getByLabelText(/Bloco 1 kg/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Bloco 1 reps/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Bloco 3 kg/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Bloco 3 reps/i)).toBeInTheDocument();
    });

    it("+ bloco vai ate 6; x remove bloco vazio", () => {
      renderFresh();
      selecionarSessao("Upper A");
      fireEvent.click(screen.getByRole("button", { name: "Cluster Set" }));

      for (let i = 0; i < 3; i++) fireEvent.click(screen.getByRole("button", { name: "+ bloco" }));
      expect(screen.getByLabelText(/Bloco 6 kg/i)).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "+ bloco" })).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Remover bloco 6" }));
      expect(screen.queryByLabelText(/Bloco 6 kg/i)).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "+ bloco" })).toBeInTheDocument();
    });

    it("peso do Bloco 1 sugerido nos seguintes e leitura 3+3+3 = 9 reps", () => {
      renderFresh();
      selecionarSessao("Upper A");
      fireEvent.click(screen.getByRole("button", { name: "Cluster Set" }));

      fireEvent.change(screen.getByLabelText(/Bloco 1 kg/i), { target: { value: "16" } });
      expect(screen.getByLabelText(/Bloco 2 kg/i)).toHaveValue(16);
      expect(screen.getByLabelText(/Bloco 3 kg/i)).toHaveAttribute("data-suggestion", "true");
      ["1", "2", "3"].forEach((n) =>
        fireEvent.change(screen.getByLabelText(new RegExp(`Bloco ${n} reps`, "i")), { target: { value: "3" } }));
      expect(screen.getByTestId("leitura-cluster")).toHaveTextContent("3+3+3 = 9 reps · 16 kg · 144 kg·reps");
    });

    it("confirmar o Top Set 1 em cluster sem bloco exibe aviso de bloco obrigatorio", () => {
      renderFresh();
      selecionarSessao("Upper A");
      fireEvent.click(screen.getByRole("button", { name: "Cluster Set" }));
      fireEvent.click(screen.getByText("Confirmar e fazer outro cluster (Top Set 2)"));

      expect(screen.getByText(/Preencha pelo menos um bloco/i)).toBeInTheDocument();
      expect(screen.queryByText("Editar Top Set 1")).not.toBeInTheDocument();
    });

    it("preencher Top Set 1 e Top Set 2 em cluster: cada um com a sua leitura", () => {
      renderFresh();
      selecionarSessao("Upper A");
      fireEvent.click(screen.getByRole("button", { name: "Cluster Set" }));

      preencherBloco("Top Set 1", 1, "100", "5");
      fireEvent.click(screen.getByText("Confirmar e fazer outro cluster (Top Set 2)"));
      preencherBloco("Top Set 2", 1, "90", "4");
      fireEvent.click(screen.getByText("Confirmar Top Set 2"));

      const [leitura1, leitura2] = screen.getAllByTestId("leitura-cluster");
      expect(leitura1).toHaveTextContent("5 = 5 reps · 100 kg · 500 kg·reps");
      expect(leitura2).toHaveTextContent("4 = 4 reps · 90 kg · 360 kg·reps");
      expect(screen.getByText("Editar Top Set 2")).toBeInTheDocument();
    });

    it("desativar Cluster Set clicando novamente restaura Top Set e Back-off", () => {
      renderFresh();
      selecionarSessao("Upper A");
      fireEvent.click(screen.getByRole("button", { name: "Cluster Set" }));
      expect(screen.queryByText("Top Set")).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Cluster Set" }));
      expect(screen.getByText("Top Set 1")).toBeInTheDocument();
    });

    it("salvar treino com as 2 series em cluster persiste os blocos de cada serie", () => {
      renderFresh();
      selecionarSessao("Upper A");
      fireEvent.click(screen.getByRole("button", { name: "Cluster Set" }));

      // Top Set 1: 3 + 2 + 2
      preencherBloco("Top Set 1", 1, "100", "3");
      preencherBloco("Top Set 1", 2, "100", "2");
      preencherBloco("Top Set 1", 3, "100", "2");
      fireEvent.click(screen.getByText("Confirmar e fazer outro cluster (Top Set 2)"));
      // Top Set 2: 3 + 2
      preencherBloco("Top Set 2", 1, "95", "3");
      preencherBloco("Top Set 2", 2, "95", "2");
      fireEvent.click(screen.getByText("Confirmar Top Set 2"));
      marcarEsforco();

      fireEvent.click(screen.getByText("Próximo"));
      pularParaUltimo(12);
      fireEvent.click(screen.getByText("Ver Resumo"));
      expect(screen.getByText(/Top 1: cluster 3\+2\+2 = 7 reps · 100 kg.*Top 2: cluster 3\+2 = 5 reps · 95 kg/)).toBeInTheDocument();
      fireEvent.click(screen.getByText("Confirmar e Salvar Treino"));

      const logbook = carregarLogbookCompleto();
      const registro = logbook["Supino reto barra"]?.[0];
      expect(registro?.tecnica).toBe("RP");
      expect(registro).toMatchObject({ topSetKg: 100, topSetReps: 7, backoffKg: 95, backoffReps: 5 });
      expect(registro?.topSetBlocos).toEqual([{ kg: 100, reps: 3 }, { kg: 100, reps: 2 }, { kg: 100, reps: 2 }]);
      expect(registro?.backoffBlocos).toEqual([{ kg: 95, reps: 3 }, { kg: 95, reps: 2 }]);
    });
  });

  // ── Técnica Deload — 1 série válida ─────────────────────────────────────

  describe("Tecnica Deload — 1 serie valida", () => {
    function ativarDeload() {
      fireEvent.click(screen.getByRole("button", { name: "Deload" }));
    }

    function setupHistoricoNormal() {
      localStorage.setItem("logbook", JSON.stringify({
        "Supino reto barra": [{
          exercicio: "Supino reto barra",
          treinoId: "UA",
          data: "01/01/2026",
          dataTs: 1000,
          topSetKg: 100,
          topSetReps: 7,
          topSetFaixaMin: 5,
          topSetFaixaMax: 9,
          topSetBateuTeto: false,
          backoffKg: 82,
          backoffReps: 11,
          backoffFaixaMin: 9,
          backoffFaixaMax: 15,
          seriesValidas: 2,
          progrediu: false,
        }],
      }));
    }

    // ── Renderizacao ──────────────────────────────────────────────────────

    it("chip Deload e exibido na secao Tecnica", () => {
      renderFresh();
      selecionarSessao("Upper A");
      expect(screen.getByRole("button", { name: "Deload" })).toBeInTheDocument();
    });

    it("Rest Pause e Deload sao dois chips distintos na secao Tecnica", () => {
      renderFresh();
      selecionarSessao("Upper A");
      expect(screen.getByRole("button", { name: "Cluster Set" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Deload" })).toBeInTheDocument();
    });

    it("aviso de Deload nao e exibido quando Deload esta inativo", () => {
      renderFresh();
      selecionarSessao("Upper A");
      expect(screen.queryByText(/apenas 1 série válida/i)).not.toBeInTheDocument();
    });

    // ── Ativação ──────────────────────────────────────────────────────────

    it("ao ativar Deload exibe aviso de 1 serie valida", () => {
      renderFresh();
      selecionarSessao("Upper A");
      ativarDeload();
      expect(screen.getByText(/Deload.*apenas 1 série válida/i)).toBeInTheDocument();
    });

    it("ao ativar Deload, bloco Back-off nao aparece nem apos confirmar Top Set", () => {
      renderFresh();
      selecionarSessao("Upper A");
      ativarDeload();
      confirmarTopSet("100", "7");
      expect(screen.queryByText("Confirmar Top Set 2")).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/Top Set 2 kg/i)).not.toBeInTheDocument();
    });

    it("ao ativar Deload, campos Top Set digitados nao sao limpos", () => {
      renderFresh();
      selecionarSessao("Upper A");
      fireEvent.change(screen.getByLabelText(/Top Set 1 kg/i), { target: { value: "90" } });
      ativarDeload();
      const kgInput = screen.getByLabelText(/Top Set 1 kg/i) as HTMLInputElement;
      expect(kgInput.value).toBe("90");
    });

    it("ao ativar Deload, sugestao do historico e mantida no Top Set", () => {
      setupHistoricoNormal();
      render(<TreinoSessao />);
      selecionarSessao("Upper A");
      const kgBefore = (screen.getByLabelText(/Top Set 1 kg/i) as HTMLInputElement).value;
      ativarDeload();
      const kgAfter = (screen.getByLabelText(/Top Set 1 kg/i) as HTMLInputElement).value;
      expect(kgAfter).toBe(kgBefore);
    });

    it("ativar Deload quando Rest Pause ativo: blocos RP somem e Top Set volta", () => {
      renderFresh();
      selecionarSessao("Upper A");
      fireEvent.click(screen.getByRole("button", { name: "Cluster Set" }));
      expect(screen.getByText("Bloco 1")).toBeInTheDocument();

      ativarDeload();
      expect(screen.queryByText("Bloco 1")).not.toBeInTheDocument();
      expect(screen.getByText("Top Set 1")).toBeInTheDocument();
      expect(screen.queryByText(/apenas 1 série válida/i)).toBeInTheDocument();
    });

    it("ativar Deload quando Rest Pause ativo nao deixa aviso de RP e Deload simultaneos", () => {
      renderFresh();
      selecionarSessao("Upper A");
      fireEvent.click(screen.getByRole("button", { name: "Cluster Set" }));
      ativarDeload();
      // Blocos RP nao devem existir
      expect(screen.queryByText("Bloco 1")).not.toBeInTheDocument();
      // Aviso deload deve existir
      expect(screen.getByText(/apenas 1 série válida/i)).toBeInTheDocument();
    });

    it("auto-fill de backoff nao ocorre apos confirmar Top Set em modo Deload", () => {
      renderFresh();
      selecionarSessao("Upper A");
      ativarDeload();
      confirmarTopSet("100", "7");
      // Bloco Back-off nao deve aparecer
      expect(screen.queryByLabelText(/Top Set 2 kg/i)).not.toBeInTheDocument();
    });

    // ── Desativação ───────────────────────────────────────────────────────

    it("clicar Deload novamente o desativa e some o aviso", () => {
      renderFresh();
      selecionarSessao("Upper A");
      ativarDeload();
      ativarDeload(); // desativa
      expect(screen.queryByText(/apenas 1 série válida/i)).not.toBeInTheDocument();
    });

    it("ao desativar Deload sem historico, Top Set 2 e auto-preenchido espelhando o Top Set confirmado", () => {
      renderFresh();
      selecionarSessao("Upper A");
      ativarDeload();
      confirmarTopSet("100", "7");
      ativarDeload(); // desativa
      const boKg = screen.getByLabelText(/Top Set 2 kg/i) as HTMLInputElement;
      expect(boKg.value).toBe("100");
    });

    it("ao desativar Deload com historico, Top Set 2 volta com o peso salvo no logbook", () => {
      setupHistoricoNormal(); // backoffKg = 82 no historico: TS2 mantém 82 mesmo com TS1 = 100
      render(<TreinoSessao />);
      selecionarSessao("Upper A");
      ativarDeload();
      ativarDeload(); // desativa
      confirmarTopSet("100", "7");
      const boKg = screen.getByLabelText(/Top Set 2 kg/i) as HTMLInputElement;
      expect(boKg.value).toBe("82");
    });

    it("ao desativar Deload com historico, backoffReps do ultimo treino e restaurado", () => {
      setupHistoricoNormal(); // backoffReps = 11
      render(<TreinoSessao />);
      selecionarSessao("Upper A");
      ativarDeload();
      ativarDeload(); // desativa
      confirmarTopSet("100", "7");
      const boReps = screen.getByLabelText(/Top Set 2 reps/i) as HTMLInputElement;
      expect(boReps.value).toBe("11");
    });

    it("ativar Rest Pause quando Deload ativo: aviso Deload some e blocos RP aparecem", () => {
      renderFresh();
      selecionarSessao("Upper A");
      ativarDeload();
      expect(screen.getByText(/apenas 1 série válida/i)).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Cluster Set" }));
      expect(screen.queryByText(/apenas 1 série válida/i)).not.toBeInTheDocument();
      expect(screen.getByText("Bloco 1")).toBeInTheDocument();
    });

    // ── Exercício concluído ───────────────────────────────────────────────

    it("apos confirmar Top Set em Deload, exercicio exibe indicador de concluido", () => {
      renderFresh();
      selecionarSessao("Upper A");
      ativarDeload();
      confirmarTopSet("100", "7");
      expect(screen.getByText("✓")).toBeInTheDocument();
    });

    it("botao Proximo funciona apos Top Set confirmado em Deload, sem exigir Back-off", () => {
      renderFresh();
      selecionarSessao("Upper A");
      ativarDeload();
      confirmarTopSet("100", "7");
      fireEvent.click(screen.getByText("Próximo"));
      expect(screen.getByText("2 / 11")).toBeInTheDocument();
    });

    it("ponto de progresso do exercicio atual reflete estado done apos confirmar Top Set em Deload", () => {
      renderFresh();
      selecionarSessao("Upper A");
      ativarDeload();
      confirmarTopSet("100", "7");
      // Indicador ✓ no nome do exercicio confirma que esta marcado como done
      expect(screen.getByText("✓")).toBeInTheDocument();
      // Ao navegar para o proximo, o dot do exercicio 1 muda (nao e mais o azul ativo)
      // — verificado pelo titulo do dot que passa a incluir " ✓"
      fireEvent.click(screen.getByLabelText(/próximo exercício/i));
      const dot1 = document.querySelector("[title='Supino reto barra ✓']");
      expect(dot1).toBeTruthy();
    });

    // ── Salvamento ────────────────────────────────────────────────────────

    it("ao salvar em modo Deload, registro tem isDeload=true no logbook", () => {
      renderFresh();
      selecionarSessao("Upper A");
      pularParaUltimo();
      ativarDeload();
      confirmarTopSet("50", "12");
      fireEvent.click(screen.getByText("Ver Resumo"));
      fireEvent.click(screen.getByText("Confirmar e Salvar Treino"));

      const logbook = carregarLogbookCompleto();
      const registro = logbook["Abdômen cabo ajoelhado"]?.[0];
      expect(registro?.isDeload).toBe(true);
    });

    it("ao salvar em modo Deload, backoffKg e backoffReps sao zero no logbook", () => {
      renderFresh();
      selecionarSessao("Upper A");
      pularParaUltimo();
      ativarDeload();
      confirmarTopSet("50", "12");
      fireEvent.click(screen.getByText("Ver Resumo"));
      fireEvent.click(screen.getByText("Confirmar e Salvar Treino"));

      const logbook = carregarLogbookCompleto();
      const registro = logbook["Abdômen cabo ajoelhado"]?.[0];
      expect(registro?.backoffKg).toBe(0);
      expect(registro?.backoffReps).toBe(0);
    });

    it("ao salvar em modo Deload, topSetKg e topSetReps sao salvos corretamente", () => {
      renderFresh();
      selecionarSessao("Upper A");
      pularParaUltimo();
      ativarDeload();
      confirmarTopSet("60", "8");
      fireEvent.click(screen.getByText("Ver Resumo"));
      fireEvent.click(screen.getByText("Confirmar e Salvar Treino"));

      const logbook = carregarLogbookCompleto();
      const registro = logbook["Abdômen cabo ajoelhado"]?.[0];
      expect(registro?.topSetKg).toBe(60);
      expect(registro?.topSetReps).toBe(8);
    });

    it("salvar em modo Deload nao salva isDeload=false em outros exercicios pulados", () => {
      renderFresh();
      selecionarSessao("Upper A");

      // Primeiro exercicio com Deload
      ativarDeload();
      confirmarTopSet("100", "7");
      fireEvent.click(screen.getByText("Próximo"));

      // Ultimo exercicio normal (sem deload)
      pularParaUltimo(10); // 9 skips de idx=1 até idx=10 (último)
      confirmarTopSet("50", "12");
      confirmarBackoff("18");
      fireEvent.click(screen.getByText("Ver Resumo"));
      fireEvent.click(screen.getByText("Confirmar e Salvar Treino"));

      const logbook = carregarLogbookCompleto();
      // Supino (com deload) deve ter isDeload=true
      expect(logbook["Supino reto barra"]?.[0]?.isDeload).toBe(true);
      // Abdomen (sem deload) deve ter isDeload=false
      expect(logbook["Abdômen cabo ajoelhado"]?.[0]?.isDeload).toBeFalsy();
    });

    // ── Tela de revisão ───────────────────────────────────────────────────

    it("tela de revisao exibe label 'Deload' para exercicio em modo deload", () => {
      renderFresh();
      selecionarSessao("Upper A");
      ativarDeload();
      confirmarTopSet("100", "7");
      fireEvent.click(screen.getByLabelText(/próximo exercício/i));
      pularParaUltimo(12);
      fireEvent.click(screen.getByText("Ver Resumo"));
      expect(screen.getByText(/Deload/)).toBeInTheDocument();
    });
  });
});
