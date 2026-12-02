/**
 * Blocos da sessão → components
 * Cada série (Top Set, Back-off, Deload) é um componente só de apresentação; cada uma pode
 * estar em cluster (EF_02 seção 6), com os blocos no lugar de peso e reps.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TopSetBlock } from "../../../../components/treinoSessao/blocks/TopSetBlock";
import { TopSet2Block } from "../../../../components/treinoSessao/blocks/TopSet2Block";
import { BackoffBlock } from "../../../../components/treinoSessao/blocks/BackoffBlock";
import { SeriesExtrasBlock } from "../../../../components/treinoSessao/blocks/SeriesExtrasBlock";
import { DeloadBlock } from "../../../../components/treinoSessao/blocks/DeloadBlock";
import { blocosVazios, emptyExerciseState, type ExerciseState } from "../../../../components/treinoSessao/domain/estadoExercicio";
import type { ExercicioSessao } from "../../../../data/sessionExercises";
import { STATUS_DE_RESULTADO } from "../helpers";

const EX: ExercicioSessao = {
  nome: "Supino reto barra", grupo: "Peitoral", faixaTopSet: [5, 8], faixaBackoff: [8, 10],
  backoffPct: 0.9, seriesValidas: 3, cue: "",
};
const estado = (over: Partial<ExerciseState> = {}): ExerciseState => ({ ...emptyExerciseState(), ...over });
const escala = { escala: "RPE" as const, onTrocarEscala: vi.fn(), semEsforco: [] };
const AVISO = /Marque o esforço desta série/;
const digitar = (label: RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const SEM_BLOCOS = { top1: [], top2: [], extra: [], serie4: [] };
/** Liga o cluster nas séries dadas, com os blocos. */
const emCluster = (blocos: Partial<ExerciseState["blocos"]>): Partial<ExerciseState> => ({
  cluster: { top1: false, top2: false, extra: false, serie4: false, ...Object.fromEntries(Object.keys(blocos).map((s) => [s, true])) },
  blocos: { ...SEM_BLOCOS, ...blocos },
});
const controle = { onConfirmar: vi.fn() };

describe("Blocos da sessão", () => {
  it("TopSetBlock: editar peso remove a sugestão e confirmar chama o callback", () => {
    const onChange = vi.fn(), onConfirmar = vi.fn();
    render(<TopSetBlock {...escala} ex={EX} state={estado({ topSetKg: "100", topSetReps: "7" })} aviso={false} onChange={onChange} onConfirmar={onConfirmar} onEditar={vi.fn()} />);
    digitar(/Top Set 1 kg/, "102");
    expect(onChange).toHaveBeenCalledWith({ topSetKg: "102", topSetKgIsSuggestion: false });
    fireEvent.click(screen.getByText("Confirmar Top Set 1"));
    expect(onConfirmar).toHaveBeenCalledOnce();
  });

  it("TopSet2Block: digitar o peso trava o espelho", () => {
    const onChange = vi.fn();
    render(<TopSet2Block {...escala} ex={EX} state={estado()} aviso onChange={onChange} onConfirmar={vi.fn()} onEditar={vi.fn()} />);
    digitar(/Top Set 2 kg/, "95");
    expect(onChange).toHaveBeenCalledWith({ backoffKg: "95", backoffKgIsSuggestion: false, backoffKgWasUserEdited: true });
    expect(screen.getByText(/Preencha o peso e as repetições do Top Set 2/)).toBeInTheDocument();
  });

  it("BackoffBlock: mostra o percentual do plano", () => {
    render(<BackoffBlock {...escala} ex={EX} state={estado({ extraKg: "90" })} onChange={vi.fn()} />);
    expect(screen.getByText("Back-off (90%)")).toBeInTheDocument();
    expect(screen.getByLabelText(/Back-off kg/)).toHaveValue(90);
  });

  it("SeriesExtrasBlock: Série 3 e Série 4", () => {
    const onChange = vi.fn();
    render(<SeriesExtrasBlock {...escala} ex={EX} state={estado({ extraKg: "100", serie4Kg: "95" })} onChange={onChange} />);
    digitar(/Série 4 reps/, "4");
    expect(onChange).toHaveBeenCalledWith({ serie4Reps: "4", serie4RepsSuggestion: false, extraKgWasUserEdited: true });
  });

  it("Top Set 1 em cluster: edita o bloco no lugar de peso e reps", () => {
    const onChange = vi.fn();
    render(<TopSetBlock {...escala} ex={EX} state={estado(emCluster({ top1: blocosVazios(2) }))} aviso={false}
      onChange={onChange} onConfirmar={vi.fn()} onEditar={vi.fn()} cluster={controle} />);
    expect(screen.queryByLabelText(/^Top Set 1 kg/)).toBeNull();
    digitar(/Top Set 1 bloco 2 kg/, "80");
    expect(onChange).toHaveBeenCalledWith({ blocos: { ...SEM_BLOCOS, top1: [{ kg: "", reps: "" }, { kg: "80", reps: "" }] } });
  });

  describe("blocos dinâmicos da série em cluster (RG16)", () => {
    const sug = (kg: string, reps = "") => ({ kg, reps, kgSugerido: true as const });
    const cluster = (top1 = blocosVazios(3), over: Partial<ExerciseState> = {}) => {
      const onChange = vi.fn();
      render(<TopSetBlock {...escala} ex={EX} state={estado({ ...emCluster({ top1 }), ...over })} aviso={false}
        onChange={onChange} onConfirmar={vi.fn()} onEditar={vi.fn()} cluster={controle} />);
      return (top1Novo: unknown) => expect(onChange).toHaveBeenCalledWith({ blocos: { ...SEM_BLOCOS, top1: top1Novo } });
    };

    it("+ bloco acrescenta um bloco vazio", () => {
      const chamou = cluster();
      fireEvent.click(screen.getByRole("button", { name: "+ bloco" }));
      chamou(blocosVazios(4));
    });

    it("com 6 blocos o + bloco some", () => {
      cluster(blocosVazios(6));
      expect(screen.queryByRole("button", { name: "+ bloco" })).toBeNull();
    });

    it("× Excluir bloco só nos blocos vazios e nunca no único bloco", () => {
      const chamou = cluster([{ kg: "16", reps: "3" }, { kg: "", reps: "" }, sug("16")]);
      expect(screen.queryByRole("button", { name: "Excluir bloco 1" })).toBeNull();
      expect(screen.getByRole("button", { name: "Excluir bloco 3" })).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Excluir bloco 2" }));
      chamou([{ kg: "16", reps: "3" }, sug("16")]);
    });

    it("único bloco não tem × Excluir bloco", () => {
      cluster(blocosVazios(1));
      expect(screen.queryByRole("button", { name: /Excluir bloco/ })).toBeNull();
    });

    it("peso do Bloco 1 vai como sugestão para os blocos seguintes", () => {
      const chamou = cluster();
      digitar(/Top Set 1 bloco 1 kg/, "16");
      chamou([{ kg: "16", reps: "" }, sug("16"), sug("16")]);
    });

    it("peso sugerido aparece com o indicador azul", () => {
      cluster([{ kg: "16", reps: "3" }, sug("16"), { kg: "14", reps: "" }]);
      expect(screen.getByLabelText(/Top Set 1 bloco 1 kg/)).not.toHaveAttribute("data-suggestion");
      expect(screen.getByLabelText(/Top Set 1 bloco 2 kg/)).toHaveAttribute("data-suggestion", "true");
      expect(screen.getByLabelText(/Top Set 1 bloco 3 kg/)).not.toHaveAttribute("data-suggestion");
    });

    it("mostra a leitura da série", () => {
      cluster([{ kg: "16", reps: "3" }, sug("16", "3"), sug("16", "3")]);
      expect(screen.getByTestId("leitura-cluster")).toHaveTextContent("3+3+3 = 9 reps · 16 kg · 144 kg·reps");
    });

    it("sem bloco preenchido, sem leitura", () => {
      cluster();
      expect(screen.queryByTestId("leitura-cluster")).toBeNull();
    });

    it("confirmado: blocos e leitura continuam na tela, com Editar Top Set 1", () => {
      cluster([{ kg: "16", reps: "3" }, { kg: "", reps: "" }, { kg: "16", reps: "3" }], { topSetConfirmed: true, topSetRpe: 9 });
      expect(screen.getByTestId("leitura-cluster")).toHaveTextContent("3+3 = 6 reps · 16 kg · 96 kg·reps");
      expect(screen.getByLabelText(/Top Set 1 bloco 3 kg/)).toHaveValue(16);
      expect(screen.getByText("Editar Top Set 1")).toBeInTheDocument();
    });
  });

  it("DeloadBlock: aviso e apenas o Top Set 1", () => {
    render(<DeloadBlock {...escala} ex={EX} state={estado({ isDeload: true, topSetConfirmed: true })} aviso={false} onChange={vi.fn()} onConfirmar={vi.fn()} onEditar={vi.fn()} />);
    expect(screen.getByText(/Deload — apenas 1 série válida/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Top Set 1 kg/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/Top Set 2 kg/)).not.toBeInTheDocument();
    expect(screen.getByText(/Deload registrado — não conta para progressão/)).toBeInTheDocument();
  });

  it("Deload é escolha: texto e status em cinza (RG29)", () => {
    render(<DeloadBlock {...escala} ex={EX} state={estado({ isDeload: true, topSetConfirmed: true })} aviso={false} onChange={vi.fn()} onConfirmar={vi.fn()} onEditar={vi.fn()} />);
    expect(screen.getByText(/Deload — apenas 1 série válida/)).toHaveStyle({ color: "#6b7280" });
    expect(screen.getByText(/Deload registrado/).parentElement).toHaveStyle({ color: "#6b7280" });
  });

  describe("Top Set 1 confirmado: sem status de resultado (RG21)", () => {
    const confirmado = (over: Partial<ExerciseState>, tela: "RPE" | "RIR" = "RPE") =>
      render(<TopSetBlock {...escala} escala={tela} ex={EX} state={estado({ topSetKg: "100", topSetConfirmed: true, ...over })} aviso={false} onChange={vi.fn()} onConfirmar={vi.fn()} onEditar={vi.fn()} />);
    const antesDoEditar = () => screen.getByText("Editar Top Set 1").previousElementSibling;

    it.each([
      ["teto dentro do alvo", "8", 8, "RPE"],
      ["teto ainda sem esforço", "8", null, "RPE"],
      ["teto acima do alvo", "8", 9, "RPE"],
      ["teto acima do alvo, em RIR", "8", 9, "RIR"],
      ["na faixa", "7", 8, "RPE"],
      ["abaixo da faixa", "3", 8, "RPE"],
    ] as const)("%s", (_n, topSetReps, topSetRpe, tela) => {
      const { container } = confirmado({ topSetReps, topSetRpe }, tela);
      expect(container).not.toHaveTextContent(STATUS_DE_RESULTADO);
      // Vale para qualquer texto: entre os chips de esforço e o botão de editar não há nada.
      expect(antesDoEditar()).toBe(screen.getByLabelText(/^Esforço Top Set 1/));
    });

    it("recorde confirmado continua, mesmo no teto", () => {
      const { container } = confirmado({ topSetReps: "8", topSetRpe: 8, prConfirmado: true });
      expect(antesDoEditar()).toHaveTextContent("🔥 PR Confirmado!");
      expect(container).not.toHaveTextContent(STATUS_DE_RESULTADO);
    });

    it("campo obrigatório vazio continua avisando", () => {
      render(<TopSetBlock {...escala} ex={EX} state={estado()} aviso onChange={vi.fn()} onConfirmar={vi.fn()} onEditar={vi.fn()} />);
      expect(screen.getByText(/Preencha o peso e as repetições do Top Set 1/)).toBeInTheDocument();
    });

    it("o botão de editar continua chamando o callback", () => {
      const onEditar = vi.fn();
      render(<TopSetBlock {...escala} ex={EX} state={estado({ topSetKg: "100", topSetReps: "8", topSetConfirmed: true })} aviso={false} onChange={vi.fn()} onConfirmar={vi.fn()} onEditar={onEditar} />);
      fireEvent.click(screen.getByText("Editar Top Set 1"));
      expect(onEditar).toHaveBeenCalledOnce();
    });
  });

  describe("aviso de esforço só na série que falta (RG27)", () => {
    const acoes = { aviso: false, onChange: vi.fn(), onConfirmar: vi.fn(), onEditar: vi.fn() };
    const cluster = estado({ topSetConfirmed: true, backoffConfirmed: true, ...emCluster({ top1: [{ kg: "80", reps: "4" }], top2: [{ kg: "80", reps: "3" }] }) });

    it.each([
      ["Top Set 1", <TopSetBlock {...escala} {...acoes} ex={EX} state={estado()} semEsforco={["topSetRpe"]} />],
      ["Top Set 2", <TopSet2Block {...escala} {...acoes} ex={EX} state={estado()} semEsforco={["backoffRpe"]} />],
      ["Back-off", <BackoffBlock {...escala} ex={EX} state={estado()} onChange={vi.fn()} semEsforco={["extraRpe"]} />],
      ["Série 4, sem avisar a Série 3", <SeriesExtrasBlock {...escala} ex={EX} state={estado()} onChange={vi.fn()} semEsforco={["serie4Rpe"]} />],
      ["Deload", <DeloadBlock {...escala} {...acoes} ex={EX} state={estado({ isDeload: true })} semEsforco={["topSetRpe"]} />],
      ["Top Set 2 em cluster", <TopSet2Block {...escala} {...acoes} ex={EX} state={cluster} cluster={controle} semEsforco={["backoffRpe"]} />],
    ])("%s", (_n, bloco) => {
      render(bloco);
      expect(screen.getAllByText(AVISO)).toHaveLength(1);
    });

    it("outra série sem esforço não avisa no Top Set 1", () => {
      render(<TopSetBlock {...escala} {...acoes} ex={EX} state={estado()} semEsforco={["backoffRpe"]} />);
      expect(screen.queryByText(AVISO)).toBeNull();
    });

    it("série em cluster: o esforço é o da própria série e marca num toque", () => {
      const onChange = vi.fn();
      render(<TopSet2Block {...escala} {...acoes} ex={EX} state={cluster} onChange={onChange} cluster={controle} />);
      fireEvent.click(screen.getByLabelText("RPE 10"));
      expect(onChange).toHaveBeenCalledWith({ backoffRpe: 10 });
    });
  });
});
