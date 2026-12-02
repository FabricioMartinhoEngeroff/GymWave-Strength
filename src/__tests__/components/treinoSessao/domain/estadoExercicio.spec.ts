/**
 * estadoExercicio → domain
 * Regras puras de um exercício da sessão: espelho de peso, troca de modo e conclusão.
 */
import { describe, it, expect } from "vitest";
import {
  alternarCluster,
  ativarDeload,
  chipClusterAtivo,
  desativarDeload,
  emptyExerciseState,
  espelharPesos,
  serieAtual,
  estadoInicial,
  exercicioConcluido,
  sanitizeExerciseState,
  seriesExtrasDoTopSet,
  adicionarBloco,
  blocoVazio,
  blocoValido,
  blocosVazios,
  editarBloco,
  podeRemoverBloco,
  removerBloco,
  temProgresso,
  type BlocoCluster,
  type ExerciseState,
} from "../../../../components/treinoSessao/domain/estadoExercicio";
import type { ExercicioSessao } from "../../../../data/sessionExercises";
import type { RegistroExercicio } from "../../../../types/TrainingData";

const EX: ExercicioSessao = {
  nome: "Supino reto barra", grupo: "Peitoral", faixaTopSet: [5, 8], faixaBackoff: [8, 10],
  backoffPct: 0.9, seriesValidas: 3, cue: "",
};

const ULTIMO: RegistroExercicio = {
  exercicio: EX.nome, treinoId: "UA", data: "01/10/2026", dataTs: 1,
  topSetKg: 100, topSetReps: 7, topSetFaixaMin: 5, topSetFaixaMax: 8, topSetBateuTeto: false,
  backoffKg: 97.5, backoffReps: 6, backoffFaixaMin: 8, backoffFaixaMax: 10,
  seriesValidas: 3, extraKg: 85, extraReps: 10, progrediu: false,
};

const TOP1 = { topSetKg: "100", topSetReps: "7", topSetConfirmed: true };
const TOP2 = { backoffKg: "100", backoffReps: "6", backoffConfirmed: true };

const estado = (over: Partial<ExerciseState> = {}): ExerciseState => ({ ...emptyExerciseState(), ...over });
const SEM_CLUSTER = { top1: false, top2: false, extra: false, serie4: false };
/** Liga o cluster nas séries dadas, com os blocos (EF_02 seção 6). */
const emCluster = (blocos: Partial<ExerciseState["blocos"]>): Partial<ExerciseState> => ({
  cluster: { ...SEM_CLUSTER, ...Object.fromEntries(Object.keys(blocos).map((s) => [s, true])) },
  blocos: { top1: [], top2: [], extra: [], serie4: [], ...blocos },
});
const UM_BLOCO = [{ kg: "100", reps: "3" }];

describe("estadoExercicio — domain", () => {
  describe("espelharPesos (RG6/RG14)", () => {
    it("Top Set 2 copia o Top Set 1 e o Back-off parte de 90%", () => {
      expect(espelharPesos(estado({ seriesValidas: 3, topSetKg: "100" }), EX)).toEqual({
        backoffKg: "100", backoffKgIsSuggestion: true, extraKg: "90", extraKgIsSuggestion: true,
      });
    });

    it("não mexe no que já está igual (evita loop de render)", () => {
      expect(espelharPesos(estado({ seriesValidas: 3, topSetKg: "100", backoffKg: "100", extraKg: "90" }), EX)).toBeNull();
    });

    it("trava com valor próprio do usuário ou bloco confirmado", () => {
      const travado = estado({ seriesValidas: 3, topSetKg: "100", backoffKgWasUserEdited: true, extraKgWasUserEdited: true });
      expect(espelharPesos(travado, EX)).toBeNull();
      expect(espelharPesos(estado({ topSetKg: "100", backoffConfirmed: true }), EX)).toBeNull();
    });

    it("não espelha em Deload ou sem peso válido", () => {
      expect(espelharPesos(estado({ topSetKg: "100", isDeload: true }), EX)).toBeNull();
      expect(espelharPesos(estado({ topSetKg: "0" }), EX)).toBeNull();
    });

    it("Top Set 1 em cluster: o Top Set 2 não copia; o Back-off parte de 90% do Bloco 1 (R11)", () => {
      const s = estado({ seriesValidas: 3, topSetKg: "100", ...emCluster({ top1: [{ kg: "20", reps: "3" }] }) });
      expect(espelharPesos(s, EX)).toEqual({ extraKg: "18", extraKgIsSuggestion: true });
    });
  });

  describe("troca de modo (RG15/RG16)", () => {
    it.each([
      ["início do exercício", {}, "top1"],
      ["Top Set 1 confirmado", { topSetConfirmed: true }, "top2"],
      ["Top Set 1 e 2 confirmados", { topSetConfirmed: true, backoffConfirmed: true }, "extra"],
      ["2 válidas, tudo confirmado: a última do plano", { seriesValidas: 2, topSetConfirmed: true, backoffConfirmed: true }, "top2"],
      ["Top Set 2 confirmado e o 1 em edição", { backoffConfirmed: true }, "top1"],
    ] as const)("série atual (R1): %s → %s", (_n, over, esperada) => {
      expect(serieAtual(estado({ seriesValidas: 3, ...over }))).toBe(esperada);
    });

    it("chip Cluster Set liga só a série atual, sai do Deload e abre os blocos do plano (R1, R6)", () => {
      const antes = estado({ seriesValidas: 3, topSetKg: "100", isDeload: true });
      const s = { ...antes, ...alternarCluster(antes, { ...EX, clusterBlocos: 6 }, null) };
      expect(s).toMatchObject({ isDeload: false, topSetKg: "100" });
      expect(s.cluster).toEqual({ ...SEM_CLUSTER, top1: true });
      expect(s.blocos.top1).toHaveLength(6);
      expect(chipClusterAtivo(s)).toBe(true);
    });

    it("com o Top Set 1 confirmado, o chip liga o Top Set 2 e não mexe no Top Set 1", () => {
      const antes = estado({ seriesValidas: 3, ...TOP1 });
      const p = alternarCluster(antes, EX, null);
      expect(p.cluster).toEqual({ ...SEM_CLUSTER, top2: true });
      expect(p).not.toHaveProperty("topSetConfirmed");
    });

    it("chip marcado = série atual em cluster; outra série em cluster não marca", () => {
      expect(chipClusterAtivo(estado({ seriesValidas: 3, ...emCluster({ top1: UM_BLOCO }) }))).toBe(true);
      expect(chipClusterAtivo(estado({ seriesValidas: 3, topSetConfirmed: true, ...emCluster({ top1: UM_BLOCO }) }))).toBe(false);
      expect(chipClusterAtivo(estado({ seriesValidas: 3, isDeload: true }))).toBe(false);
    });

    it("desligar o chip volta só a série atual ao direto; sem nada no direto, devolve o do logbook (R9, R10)", () => {
      const s = estado({ seriesValidas: 3, ...emCluster({ top1: UM_BLOCO, top2: UM_BLOCO }), topSetConfirmed: true });
      const p = alternarCluster(s, EX, ULTIMO);
      expect(p.cluster).toEqual({ ...SEM_CLUSTER, top1: true });
      expect(p).toMatchObject({ backoffKg: "97.5", backoffReps: "6", backoffKgIsSuggestion: true });
      const direto = estado({ seriesValidas: 3, ...emCluster({ top1: UM_BLOCO }), topSetKg: "90", topSetReps: "5" });
      expect(alternarCluster(direto, EX, ULTIMO)).not.toHaveProperty("topSetKg");
    });

    it("Deload limpa o Top Set 2 e o cluster; desativar devolve o do logbook", () => {
      expect(ativarDeload(estado(emCluster({ top1: UM_BLOCO })))).toMatchObject({ isDeload: true, cluster: SEM_CLUSTER, backoffKg: "", backoffReps: "" });
      expect(desativarDeload(estado({ isDeload: true }), EX, ULTIMO)).toMatchObject({ isDeload: false, backoffKg: "97.5", backoffReps: "6" });
      expect(desativarDeload(estado({ isDeload: true }), EX, null)).toMatchObject({ isDeload: false, backoffKg: "" });
    });
  });

  it("Deload não mexe no Top Set 1 direto (RG15)", () => {
    expect(ativarDeload(estado({ topSetKg: "80" }))).not.toHaveProperty("topSetKg");
  });

  it("4 válidas: séries extras só são sugeridas se o atleta ainda não mexeu nelas (RG5.1)", () => {
    expect(seriesExtrasDoTopSet(estado({ seriesValidas: 4 }), 100, 7)).toMatchObject({ extraKg: "100", serie4Reps: "7" });
    expect(seriesExtrasDoTopSet(estado({ seriesValidas: 4, extraKgWasUserEdited: true }), 100, 7)).toEqual({});
  });

  it.each([
    ["pulado", { skipped: true }, true],
    ["vazio", {}, false],
    ["2 válidas só com Top Set 1", TOP1, false],
    ["2 válidas completo", { ...TOP1, ...TOP2 }, true],
    ["Top Set 1 confirmado e depois zerado", { ...TOP1, ...TOP2, topSetReps: "0" }, false],
    ["Top Set 2 apagado = não feito", { ...TOP1, backoffKg: "", backoffReps: "", backoffKgWasUserEdited: true }, true],
    ["Top Set 2 zerado = não feito", { ...TOP1, backoffKg: "0", backoffReps: "0", backoffKgWasUserEdited: true }, true],
    ["Top Set 2 só com peso", { ...TOP1, backoffKg: "100", backoffReps: "", backoffKgWasUserEdited: true }, false],
    ["1 válida com Top Set 1", { ...TOP1, seriesValidas: 1 }, true],
    ["deload com Top Set 1", { ...TOP1, isDeload: true }, true],
    ["Top Set 1 em cluster sem bloco válido", { ...TOP1, seriesValidas: 1, ...emCluster({ top1: [{ kg: "", reps: "" }] }) }, false],
    ["Top Set 1 em cluster confirmado", { ...TOP1, seriesValidas: 1, ...emCluster({ top1: UM_BLOCO }) }, true],
    ["Top Set 2 em cluster vazio = não feito", { ...TOP1, ...emCluster({ top2: [{ kg: "", reps: "" }] }) }, true],
  ] as const)("exercicioConcluido: %s → %s", (_nome, over, esperado) => {
    expect(exercicioConcluido(estado(over as Partial<ExerciseState>))).toBe(esperado);
  });

  it("o RPE nunca vem do último treino e zera ao trocar de modo", () => {
    expect(estadoInicial(EX, { ...ULTIMO, topSetRpe: 9, backoffRpe: 10 })).toMatchObject({ topSetRpe: null, backoffRpe: null });
    expect(alternarCluster(estado({ topSetRpe: 9, backoffRpe: 8 }), EX, null)).toMatchObject({ topSetRpe: null });
    expect(alternarCluster(estado({ topSetRpe: 9, backoffRpe: 8 }), EX, null)).not.toHaveProperty("backoffRpe");
    expect(alternarCluster(estado({ topSetRpe: 9, ...emCluster({ top1: UM_BLOCO }) }), EX, ULTIMO)).toMatchObject({ topSetRpe: null });
    expect(ativarDeload(estado())).toMatchObject({ backoffRpe: null, topSetRpe: null });
  });

  it("rascunho antigo (sem RPE) ou com RPE inválido abre com RPE vazio", () => {
    expect(sanitizeExerciseState({ topSetKg: "90" }).topSetRpe).toBeNull();
    expect(sanitizeExerciseState({ topSetRpe: 42, backoffRpe: 8 })).toMatchObject({ topSetRpe: null, backoffRpe: 8 });
  });

  it("rascunho com meio ponto volta vazio: a tela não tem mais esse botão (RG20)", () => {
    expect(sanitizeExerciseState({ topSetRpe: 7.5, backoffRpe: 8.5, extraRpe: 9.5 })).toMatchObject({ topSetRpe: null, backoffRpe: null, extraRpe: null });
  });

  it("sanitizeExerciseState completa rascunho antigo ou corrompido", () => {
    const s = sanitizeExerciseState({ topSetKg: "90", blocos: null, cluster: { top1: "sim" }, seriesValidas: 9 } as unknown as Partial<ExerciseState>);
    expect(s).toMatchObject({ topSetKg: "90", seriesValidas: 2, cluster: SEM_CLUSTER });
    expect(s.blocos).toEqual({ top1: [], top2: [], extra: [], serie4: [] });
  });

  it("rascunho do Cluster antigo (Série 1 e Série 2) abre com o Top Set 1 e o Top Set 2 em cluster", () => {
    const s = sanitizeExerciseState({ tecnica: "RP", clusterSeries: [{ kg: "16", reps: "3" }], clusterSeries2: [{ kg: "16", reps: "2" }] });
    expect(s.cluster).toEqual({ ...SEM_CLUSTER, top1: true, top2: true });
    expect(s.blocos.top1).toEqual([{ kg: "16", reps: "3" }]);
    expect(s.blocos.top2).toEqual([{ kg: "16", reps: "2" }]);
  });

  describe("Cluster Set dinâmico (RG16)", () => {
    const b = (kg: string, reps: string): BlocoCluster => ({ kg, reps });
    const sug = (kg: string, reps = ""): BlocoCluster => ({ kg, reps, kgSugerido: true });

    it("sem clusterBlocos cada série começa com 3 blocos vazios", () => {
      const p = alternarCluster(estado(), EX, null);
      expect(p.blocos?.top1).toEqual(blocosVazios(3));
      expect(blocosVazios()).toHaveLength(3);
    });

    it.each([4, 6, 8])("com clusterBlocos %i começa com o número do plano", (n) => {
      expect(alternarCluster(estado(), { ...EX, clusterBlocos: n }, null).blocos?.top1).toHaveLength(n);
    });

    describe("+ bloco", () => {
      it("acrescenta um bloco vazio no fim", () => {
        expect(adicionarBloco([b("", ""), b("", ""), b("", "")])).toEqual(blocosVazios(4));
      });

      it("não passa de 6", () => {
        const seis = blocosVazios(6);
        expect(adicionarBloco(seis)).toBe(seis);
      });

      it("bloco novo já vem com o peso do Bloco 1 sugerido", () => {
        expect(adicionarBloco([b("16", "3"), sug("16")])).toEqual([b("16", "3"), sug("16"), sug("16")]);
      });
    });

    describe("× remover bloco vazio", () => {
      it("remove só bloco vazio, nunca o último que resta", () => {
        const blocos = [b("16", "3"), b("", ""), b("16", "3")];
        expect(podeRemoverBloco(blocos, 1)).toBe(true);
        expect(removerBloco(blocos, 1)).toEqual([b("16", "3"), b("16", "3")]);
        expect(podeRemoverBloco(blocos, 0)).toBe(false);
        expect(removerBloco(blocos, 0)).toBe(blocos);
        expect(podeRemoverBloco([b("", "")], 0)).toBe(false);
      });

      it("bloco só com peso sugerido é vazio e pode sair", () => {
        expect(blocoVazio(sug("16"))).toBe(true);
        expect(podeRemoverBloco([b("16", ""), sug("16")], 1)).toBe(true);
        expect(blocoVazio(b("16", ""))).toBe(false);
        expect(blocoVazio(sug("16", "3"))).toBe(false);
      });
    });

    describe("peso sugerido nos blocos seguintes", () => {
      it("digitar o peso do Bloco 1 sugere nos blocos sem peso digitado", () => {
        expect(editarBloco([b("", ""), b("", "3"), b("", "")], 0, { kg: "16" })).toEqual([b("16", ""), sug("16", "3"), sug("16")]);
      });

      it("mudar o Bloco 1 atualiza as sugestões, mas não o peso digitado", () => {
        const blocos = [b("16", "3"), b("14", ""), sug("16")];
        expect(editarBloco(blocos, 0, { kg: "18" })).toEqual([b("18", "3"), b("14", ""), sug("18")]);
      });

      it("digitar outro peso num bloco trava o bloco", () => {
        const travado = editarBloco([b("16", ""), sug("16"), sug("16")], 2, { kg: "14" });
        expect(travado).toEqual([b("16", ""), sug("16"), b("14", "")]);
        expect(editarBloco(travado, 0, { kg: "18" })[2]).toEqual(b("14", ""));
      });

      it("reps no bloco sugerido mantém a sugestão do peso", () => {
        expect(editarBloco([b("16", ""), sug("16")], 1, { reps: "3" })).toEqual([b("16", ""), sug("16", "3")]);
      });

      it("apagar o peso do Bloco 1 apaga as sugestões", () => {
        expect(editarBloco([b("16", "3"), sug("16", "3"), b("14", "")], 0, { kg: "" })).toEqual([b("", "3"), b("", "3"), b("14", "")]);
      });

      it("peso sugerido com reps conta como bloco válido; sem reps, não", () => {
        expect(blocoValido(sug("16", "3"))).toBe(true);
        expect(blocoValido(sug("16"))).toBe(false);
      });

      it("só sugestão não é progresso (sem [alteracoes_nao_salvas])", () => {
        const blocos = (top1: BlocoCluster[]) => ({ top1, top2: [], extra: [], serie4: [] });
        expect(temProgresso(estado({ blocos: blocos([b("", ""), sug("16"), sug("16")]) }))).toBe(false);
        expect(temProgresso(estado({ blocos: blocos([b("16", ""), sug("16")]) }))).toBe(true);
      });

      it("o rascunho guarda a sugestão", () => {
        const s = sanitizeExerciseState({ blocos: { top1: [{ kg: "16", reps: "3" }, { kg: "16", reps: "", kgSugerido: true }] } });
        expect(s.blocos.top1).toEqual([b("16", "3"), sug("16")]);
      });
    });
  });
});
