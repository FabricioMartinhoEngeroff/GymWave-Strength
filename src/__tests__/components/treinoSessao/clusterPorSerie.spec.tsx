/**
 * Cluster por série — EF_02 seção 6 (Tarefa B, R1 a R24), cenários C1 a C42.
 * Exemplo: elevação lateral no cabo, plano de 3 válidas (Top Set 1, Top Set 2, Back-off).
 * Tarefa B.1: a técnica é escolhida só no card Técnicas; o chip Cluster Set vale para a série atual.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { screen, fireEvent, within, render, renderHook } from "@testing-library/react";
import { PontoProgressao, TooltipProgressao } from "../../../components/graphic/ChartCard";
import { montarSeriePorData, type PontoGrafico } from "../../../components/graphic/serieProgressao";
import { useDadosTreino } from "../../../hooks/useDadosTreino";
import TreinoSessao from "../../../components/treinoSessao/TreinoSessao";
import { AjudaTecnicas } from "../../../components/treinoSessao/blocks/AjudaTecnicas";
import {
  alternarCluster,
  chipClusterAtivo,
  estadoInicial,
  type BlocoCluster,
  type ExerciseState,
  type SerieId,
} from "../../../components/treinoSessao/domain/estadoExercicio";
import { montarRegistro } from "../../../components/treinoSessao/domain/montarRegistro";
import type { ExercicioSessao } from "../../../data/sessionExercises";
import type { RegistroExercicio } from "../../../types/TrainingData";
import { leituraCluster, top1EmCluster } from "../../../utils/cluster";
import { detectarRegressao } from "../../../utils/esforco";
import { deRegistro, exportarCSV, paraRegistro, type Registro, type Serie } from "../../../utils/registros";
import { volumeESeriesDoRegistro } from "../../../utils/seriesValidas";
import { carregarLogbookCompleto, carregarRegistros, salvarRegistros } from "../../../utils/storage";
import { dialogo, noDialogo, renderComMensagens } from "../mensagens/helpers";
import { marcarEsforco } from "./helpers";

// ─── Cenário base ─────────────────────────────────────────────────────────────

const NOME = "Elevação lateral cabo";
const SESSAO = "S1 Ter · Ombro";
const ID = "S1TER";
const EX: ExercicioSessao = {
  nome: NOME, grupo: "Ombro", faixaTopSet: [6, 8], faixaBackoff: [8, 12], backoffPct: 0.9, seriesValidas: 3, cue: "",
};

/** Textos do balão das técnicas (EF_02 seção 6, R23; EF_09 §5.4). */
const TEXTO_DELOAD = "Sessão mais leve para recuperar. Só o Top Set 1 conta (1 série válida). Não gera aviso de subir carga nem recorde e fica fora da média do gráfico.";
const TEXTO_CLUSTER = "Uma série dividida em blocos curtos na mesma carga, ex.: 3+3+3 = 9 reps. Cada cluster conta 1 série válida, no lugar da série que ocupa: 2 clusters valem 2 séries (como Top Set 1 e Top Set 2), 3 clusters valem 3. O volume soma todos os blocos. No gráfico, o Top Set 1 em cluster vira marcador roxo e fica fora da média; cluster em outras séries aparece só no detalhe do ponto.";

/** Sem verbo de ordem: o texto informa, nunca manda (RG29). */
const ORDEM = /(?<!\p{L})(marque|use|faça|preencha|anote|suba|mantenha|evite|confirme|toque|clique|considere|registre|escolha|digite|tente|lembre)(?!\p{L})/iu;

// ─── Domínio ──────────────────────────────────────────────────────────────────

const blocosDe = (lista: [number | string, number | string][]): BlocoCluster[] =>
  lista.map(([kg, reps]) => ({ kg: String(kg), reps: String(reps) }));

function emCluster(s: ExerciseState, serie: SerieId, lista: [number | string, number | string][]): ExerciseState {
  return { ...s, cluster: { ...s.cluster, [serie]: true }, blocos: { ...s.blocos, [serie]: blocosDe(lista) } };
}

const base = (patch: Partial<ExerciseState> = {}): ExerciseState => ({ ...estadoInicial(EX, null), ...patch });

function registro(state: ExerciseState, data = "01/12/2026"): RegistroExercicio {
  const pronto = montarRegistro({ ex: EX, state, treinoId: ID, data, ultimo: null });
  if (!pronto) throw new Error("nada a salvar");
  return pronto.registro;
}

const direto = (data: string, reps: number) =>
  registro(base({ topSetKg: "16", topSetReps: String(reps), topSetRpe: 9, topSetConfirmed: true }), data);

// ─── Tela ─────────────────────────────────────────────────────────────────────

function plano(seriesValidas = 3) {
  localStorage.setItem("sessoes_config", JSON.stringify({
    [SESSAO]: [{ ...EX, seriesValidas, tecnica: null }],
  }));
}

/** Último treino direto: Top Set 1 16 kg × 8 e Top Set 2 15 kg × 8. */
function historico() {
  const anterior: Registro = {
    id: `2025-01-10_${ID}_elevacao_lateral_cabo`, data: "2025-01-10", sessao: ID, exercicio: "elevacao_lateral_cabo", nome: NOME,
    series: [{ tipo: "top1", kg: 16, reps: 8, rpe: 9 }, { tipo: "top2", kg: 15, reps: 8, rpe: 9 }], faixa: [6, 8],
  };
  salvarRegistros([anterior]);
}

function abrir() {
  const r = renderComMensagens(<TreinoSessao />);
  fireEvent.click(screen.getByRole("button", { name: SESSAO }));
  return r;
}

/** Chip Cluster Set do card Técnicas: vale para a série atual (R1). */
const chip = () => screen.getByRole("button", { name: "Cluster Set" });
const alternarChip = () => fireEvent.click(chip());
const blocos = (serie: string) => within(screen.getByRole("group", { name: `Blocos ${serie}` }));
const emClusterNaTela = (serie: string) => screen.queryByRole("group", { name: `Blocos ${serie}` }) !== null;
const kgBloco = (serie: string, n: number) => screen.getByLabelText(`${serie} bloco ${n} kg ${NOME}`) as HTMLInputElement;
const repsBloco = (serie: string, n: number) => screen.getByLabelText(`${serie} bloco ${n} reps ${NOME}`) as HTMLInputElement;
const campo = (rotulo: string) => screen.getByLabelText(`${rotulo} ${NOME}`) as HTMLInputElement;
const digitar = (el: HTMLElement, valor: string) => fireEvent.change(el, { target: { value: valor } });

function preencherBlocos(serie: string, kg: string, reps: number[]) {
  digitar(kgBloco(serie, 1), kg);
  reps.forEach((r, i) => digitar(repsBloco(serie, i + 1), String(r)));
}

const esforco = (serie: string) => within(screen.getByLabelText(`Esforço ${serie} ${NOME}`));
const clicar = (nome: string) => fireEvent.click(screen.getByRole("button", { name: nome }));
/** Componente de estilo (classe `sc-…` do styled-components) de um elemento. */
const componente = (el: Element) => [...el.classList].find((c) => c.startsWith("sc-"));
const OUTRO_CLUSTER = "Confirmar e fazer outro cluster";
const voltarDireto = (serie: string) => `Confirmar cluster e voltar para ${serie} (sem técnica)`;

function salvar() {
  marcarEsforco();
  fireEvent.click(screen.getByText("Ver Resumo"));
  fireEvent.click(screen.getByText("Confirmar e Salvar Treino"));
  if (dialogo()) noDialogo("Salvar assim mesmo");
}

const ultimoDe = <T,>(lista: T[] | undefined): T | undefined => lista?.[lista.length - 1];
const salvo = () => ultimoDe(carregarLogbookCompleto()[NOME]);
const seriesSalvas = (): Serie[] => ultimoDe(carregarRegistros())?.series ?? [];

// A tela inteira é renderizada a cada cenário: com a suíte toda em paralelo, 5 s não bastam.
describe("Cluster por série (EF_02 seção 6)", { timeout: 15_000 }, () => {
  const scrollOriginal = Element.prototype.scrollIntoView;
  beforeEach(() => {
    localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
  });
  afterEach(() => {
    Element.prototype.scrollIntoView = scrollOriginal;
  });

  // ── Contagem, volume, gráficos e avisos ────────────────────────────────────

  it("C1 – TS1 cluster 16 kg 3+3+3, TS2 direto 16×8, Back-off direto 14×10: 3 válidas, 412 kg·reps, losango, sem teto nem avisos", () => {
    const st = emCluster(
      base({ topSetConfirmed: true, topSetRpe: 9, backoffKg: "16", backoffReps: "8", backoffRpe: 9, backoffConfirmed: true, extraKg: "14", extraReps: "10", extraRpe: 9 }),
      "top1", [[16, 3], [16, 3], [16, 3]],
    );
    const reg = registro(st);
    expect(volumeESeriesDoRegistro(reg)).toEqual({ volume: 412, series: 3 });
    expect(reg.topSetBlocos).toEqual([{ kg: 16, reps: 3 }, { kg: 16, reps: 3 }, { kg: 16, reps: 3 }]);
    expect(top1EmCluster(reg)).toBe(true);
    expect(reg.topSetBateuTeto).toBe(false);
    expect(detectarRegressao([direto("17/11/2026", 11), direto("24/11/2026", 10), reg], ID)).toBeNull();
  });

  it("C2 – TS1 cluster 3+3+3 e TS2 cluster 3+2+2 (16 kg), Back-off direto 14×10: 3 válidas, 396 kg·reps", () => {
    let st = base({ topSetConfirmed: true, backoffConfirmed: true, extraKg: "14", extraReps: "10" });
    st = emCluster(st, "top1", [[16, 3], [16, 3], [16, 3]]);
    st = emCluster(st, "top2", [[16, 3], [16, 2], [16, 2]]);
    const reg = registro(st);
    expect(volumeESeriesDoRegistro(reg)).toEqual({ volume: 396, series: 3 });
    expect(reg.backoffBlocos).toHaveLength(3);
    expect(reg.backoffReps).toBe(7);
  });

  it("C3 – TS1 direto 16×9, TS2 direto 16×8, Back-off cluster 14 kg 3+3+3: 3 válidas, 398 kg·reps, sem losango, avisos normais", () => {
    const st = emCluster(
      base({ topSetKg: "16", topSetReps: "9", topSetRpe: 9, topSetConfirmed: true, backoffKg: "16", backoffReps: "8", backoffConfirmed: true }),
      "extra", [[14, 3], [14, 3], [14, 3]],
    );
    const reg = registro(st);
    expect(volumeESeriesDoRegistro(reg)).toEqual({ volume: 398, series: 3 });
    expect(reg.tecnica).toBe("RP");
    expect(top1EmCluster(reg)).toBe(false);
    expect(reg.topSetBateuTeto).toBe(true);
    expect(detectarRegressao([direto("17/11/2026", 11), direto("24/11/2026", 10), reg], ID)).not.toBeNull();
  });

  it("C4 – cluster 16 kg com o bloco do meio vazio: leitura 3+3 = 6 reps · 16 kg · 96 kg·reps e 1 válida", () => {
    const st = emCluster(base({ topSetConfirmed: true }), "top1", [[16, 3], ["", ""], [16, 3]]);
    expect(leituraCluster(st.blocos.top1)).toBe("3+3 = 6 reps · 16 kg · 96 kg·reps");
    const reg = registro(st);
    expect(reg.topSetBlocos).toHaveLength(2);
    expect(volumeESeriesDoRegistro(reg)).toEqual({ volume: 96, series: 1 });
  });

  it("C5 – cluster com 2 blocos preenchidos e o terceiro vazio: confirma com 6 reps e 1 válida", () => {
    const st = emCluster(base({ topSetConfirmed: true }), "top1", [[16, 3], [16, 3], ["", ""]]);
    const reg = registro(st);
    expect(reg.topSetReps).toBe(6);
    expect(reg.topSetKg).toBe(16);
    expect(volumeESeriesDoRegistro(reg).series).toBe(1);
  });

  // ── Blocos na tela ─────────────────────────────────────────────────────────

  it("C6 – \"+ bloco\" no TS1 em cluster: 3+3+3+2 = 11 reps", () => {
    plano();
    abrir();
    alternarChip();
    fireEvent.click(blocos("Top Set 1").getByRole("button", { name: "+ bloco" }));
    preencherBlocos("Top Set 1", "16", [3, 3, 3, 2]);
    expect(blocos("Top Set 1").getByTestId("leitura-cluster")).toHaveTextContent(/^3\+3\+3\+2 = 11 reps · 16 kg/);
  });

  it("C7 – 16 kg no Bloco 1 vira sugestão azul nos outros; 14 kg no Bloco 2 deixa de acompanhar o Bloco 1", () => {
    plano();
    abrir();
    alternarChip();
    digitar(kgBloco("Top Set 1", 1), "16");
    for (const n of [2, 3]) {
      expect(kgBloco("Top Set 1", n)).toHaveValue(16);
      expect(kgBloco("Top Set 1", n)).toHaveAttribute("data-suggestion", "true");
      expect(repsBloco("Top Set 1", n)).toHaveValue(null);
    }
    digitar(kgBloco("Top Set 1", 2), "14");
    digitar(kgBloco("Top Set 1", 1), "17");
    expect(kgBloco("Top Set 1", 2)).toHaveValue(14);
    expect(kgBloco("Top Set 1", 2)).not.toHaveAttribute("data-suggestion");
    expect(kgBloco("Top Set 1", 3)).toHaveValue(17);
  });

  it("C8 – TS1 cluster 3+3+3 → direto → cluster: no direto o último treino em azul; de volta, o 3+3+3 continua", () => {
    historico();
    plano();
    abrir();
    alternarChip();
    preencherBlocos("Top Set 1", "16", [3, 3, 3]);
    alternarChip();
    expect(campo("Top Set 1 kg")).toHaveValue(16);
    expect(campo("Top Set 1 kg")).toHaveAttribute("data-suggestion", "true");
    expect(campo("Top Set 1 reps")).toHaveValue(8);
    alternarChip();
    expect([1, 2, 3].map((n) => repsBloco("Top Set 1", n).value)).toEqual(["3", "3", "3"]);
    expect(kgBloco("Top Set 1", 1)).toHaveValue(16);
  });

  it("C9 – TS2 volta do cluster para o direto e fica só com a sugestão: não é gravado", () => {
    historico();
    plano();
    abrir();
    clicar("Confirmar Top Set 1");
    alternarChip();
    alternarChip();
    expect(campo("Top Set 2 kg")).toHaveAttribute("data-suggestion", "true");
    salvar();
    expect(seriesSalvas().map((s) => s.tipo)).toContain("top1");
    expect(seriesSalvas().map((s) => s.tipo)).not.toContain("top2");
  });

  it("C10 – cluster do TS2 incompleto: TS1 e Back-off seguem; só o TS2 mostra o aviso", () => {
    plano();
    abrir();
    digitar(campo("Top Set 1 kg"), "16");
    digitar(campo("Top Set 1 reps"), "9");
    clicar("Confirmar Top Set 1");
    alternarChip();
    digitar(kgBloco("Top Set 2", 1), "16");
    expect(blocos("Top Set 2").getByText(/sem reps/i)).toBeInTheDocument();
    expect(screen.getAllByText(/sem reps/i)).toHaveLength(1);
    digitar(campo("Back-off kg"), "14");
    digitar(campo("Back-off reps"), "10");
    salvar();
    expect(seriesSalvas().map((s) => s.tipo)).toEqual(["top1", "backoff"]);
  });

  it("C11 – trocar o modo do TS2 limpa só o esforço dele; o do TS1 em cluster fica", () => {
    plano();
    abrir();
    alternarChip();
    preencherBlocos("Top Set 1", "16", [3, 3, 3]);
    fireEvent.click(esforco("Top Set 1").getByLabelText("RPE 8"));
    clicar(voltarDireto("Top Set 2"));
    fireEvent.click(esforco("Top Set 2").getByLabelText("RPE 9"));
    alternarChip();
    expect(esforco("Top Set 1").getByLabelText("RPE 8")).toHaveAttribute("aria-pressed", "true");
    expect(esforco("Top Set 2").getByLabelText("RPE 9")).toHaveAttribute("aria-pressed", "false");
  });

  it("C12 – TS1 em cluster com 20 kg no Bloco 1, sem histórico: TS2 não copia os 20 kg; Back-off sugere 18 kg", () => {
    plano();
    abrir();
    alternarChip();
    preencherBlocos("Top Set 1", "20", [3]);
    clicar(voltarDireto("Top Set 2"));
    expect(campo("Top Set 2 kg")).toHaveValue(null);
    expect(campo("Back-off kg")).toHaveValue(18);
    expect(campo("Back-off kg")).toHaveAttribute("data-suggestion", "true");
  });

  it("C13 – TS1 em cluster com 2 blocos e TS2 direto: fechar e reabrir volta tudo como estava", () => {
    plano();
    const { unmount } = abrir();
    alternarChip();
    fireEvent.click(blocos("Top Set 1").getByRole("button", { name: "Excluir bloco 3" }));
    preencherBlocos("Top Set 1", "16", [3, 3]);
    clicar(voltarDireto("Top Set 2"));
    digitar(campo("Top Set 2 kg"), "15");
    digitar(campo("Top Set 2 reps"), "8");
    unmount();

    abrir();
    expect(emClusterNaTela("Top Set 1")).toBe(true);
    expect(emClusterNaTela("Top Set 2")).toBe(false);
    expect(chip()).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByLabelText(`Top Set 1 bloco 3 kg ${NOME}`)).toBeNull();
    expect([1, 2].map((n) => repsBloco("Top Set 1", n).value)).toEqual(["3", "3"]);
    expect(campo("Top Set 2 kg")).toHaveValue(15);
    expect(campo("Top Set 2 reps")).toHaveValue(8);
  });

  it("C14 – registro antigo cluster1/cluster2 lido igual; o chip liga só a série atual (TS1, depois TS2)", () => {
    const antigo: Registro = {
      id: "a", data: "2025-01-10", sessao: ID, exercicio: "elevacao_lateral_cabo", tecnica: "RP",
      series: [
        { tipo: "cluster1", kg: 16, reps: 3 }, { tipo: "cluster1", kg: 16, reps: 3 },
        { tipo: "cluster1", kg: 16, reps: 3 }, { tipo: "cluster1", kg: 16, reps: 2, rpe: 9 },
        { tipo: "cluster2", kg: 16, reps: 3 }, { tipo: "cluster2", kg: 16, reps: 2, rpe: 9 },
      ],
    };
    const lido = deRegistro(antigo);
    expect(lido.clusterSeries).toHaveLength(4);
    expect(lido.clusterSeries2).toHaveLength(2);
    expect(volumeESeriesDoRegistro(lido)).toEqual({ volume: 256, series: 2 });
    expect(top1EmCluster(lido)).toBe(true);

    const comChip = { ...base(), ...alternarCluster(base(), EX, null) };
    expect(comChip.cluster).toEqual({ top1: true, top2: false, extra: false, serie4: false });
    expect(chipClusterAtivo(comChip)).toBe(true);
    const confirmado = { ...comChip, topSetConfirmed: true };
    expect(chipClusterAtivo(confirmado)).toBe(false);
    const top2 = { ...confirmado, ...alternarCluster(confirmado, EX, null) };
    expect(top2.cluster).toEqual({ top1: true, top2: true, extra: false, serie4: false });
    expect(top2.topSetConfirmed).toBe(true);
  });

  it("C15 – o texto do Cluster Set fica dentro do \"?\" das técnicas, sem ordem; não há \"O que é Cluster Set?\"", () => {
    plano();
    abrir();
    alternarChip();
    expect(screen.queryByRole("button", { name: "O que é Cluster Set?" })).toBeNull();
    clicar("O que são as técnicas?");
    const texto = within(screen.getByRole("note")).getByRole("region", { name: "Cluster Set" });
    expect(texto).toHaveTextContent(/3\+3\+3 = 9 reps/);
    expect(texto).not.toHaveTextContent(ORDEM);
  });

  it("C16 – CSV com TS1 em cluster (3 blocos) e TS2 direto: uma linha por bloco e coluna bloco no fim", () => {
    const reg: Registro = {
      id: "b", data: "2026-12-01", sessao: ID, exercicio: "elevacao_lateral_cabo", nome: NOME, tecnica: "RP",
      series: [
        { tipo: "top1", kg: 16, reps: 9, rpe: 9, blocos: [{ kg: 16, reps: 3 }, { kg: 16, reps: 3 }, { kg: 16, reps: 3 }] },
        { tipo: "top2", kg: 16, reps: 8, rpe: 8 },
      ],
    };
    expect(exportarCSV([reg]).split("\n")).toEqual([
      "data,sessao,exercicio,serie,tipo,kg,reps,obs,rpe,bloco",
      `2026-12-01,${ID},${NOME},1,top1,16,3,"",,1`,
      `2026-12-01,${ID},${NOME},1,top1,16,3,"",,2`,
      `2026-12-01,${ID},${NOME},1,top1,16,3,"",9,3`,
      `2026-12-01,${ID},${NOME},2,top2,16,8,"",8,`,
    ]);
  });

  // ── Novos (R16 a R21) ──────────────────────────────────────────────────────

  it("C17 – o \"?\" fica ao lado do rótulo Técnicas, com nome acessível \"O que são as técnicas?\"", () => {
    plano();
    abrir();
    const rotulo = screen.getByText("Técnicas");
    expect(within(rotulo.parentElement!).getByRole("button", { name: "O que são as técnicas?" })).toBeInTheDocument();
  });

  it("C18 – Bloco 3 vazio mostra \"× Excluir bloco\" visível (\"Excluir bloco 3\"); clicar deixa 2 blocos", () => {
    plano();
    abrir();
    alternarChip();
    const remover = blocos("Top Set 1").getByRole("button", { name: "Excluir bloco 3" });
    expect(remover).toBeVisible();
    expect(remover).toHaveTextContent("× Excluir bloco");
    fireEvent.click(remover);
    expect(screen.queryByLabelText(`Top Set 1 bloco 3 kg ${NOME}`)).toBeNull();
    expect(kgBloco("Top Set 1", 2)).toBeInTheDocument();
  });

  it("C19 – Bloco 1 com 16 kg × 3 não tem \"× Excluir bloco\"; a série nunca fica com menos de 1 bloco", () => {
    plano();
    abrir();
    alternarChip();
    preencherBlocos("Top Set 1", "16", [3]);
    expect(blocos("Top Set 1").queryByRole("button", { name: "Excluir bloco 1" })).toBeNull();
    fireEvent.click(blocos("Top Set 1").getByRole("button", { name: "Excluir bloco 3" }));
    fireEvent.click(blocos("Top Set 1").getByRole("button", { name: "Excluir bloco 2" }));
    digitar(kgBloco("Top Set 1", 1), "");
    digitar(repsBloco("Top Set 1", 1), "");
    expect(blocos("Top Set 1").queryByRole("button", { name: /Excluir bloco/ })).toBeNull();
    expect(kgBloco("Top Set 1", 1)).toBeInTheDocument();
  });

  it("C20 – \"Confirmar e fazer outro cluster\": TS1 gravado como top1 em cluster (144, 1 válida); TS2 abre em cluster com 3 blocos vazios e o chip marcado", () => {
    plano();
    abrir();
    alternarChip();
    preencherBlocos("Top Set 1", "16", [3, 3, 3]);
    clicar(OUTRO_CLUSTER);
    expect(emClusterNaTela("Top Set 2")).toBe(true);
    expect(chip()).toHaveAttribute("aria-pressed", "true");
    expect([1, 2, 3].map((n) => kgBloco("Top Set 2", n).value)).toEqual(["", "", ""]);
    expect(screen.queryByLabelText(`Top Set 2 bloco 4 kg ${NOME}`)).toBeNull();

    salvar();
    expect(seriesSalvas()[0]).toMatchObject({ tipo: "top1", kg: 16, reps: 9, blocos: [{ kg: 16, reps: 3 }, { kg: 16, reps: 3 }, { kg: 16, reps: 3 }] });
    expect(volumeESeriesDoRegistro(salvo()!)).toEqual({ volume: 144, series: 1 });
  });

  it("C21 – \"Confirmar cluster e voltar para Top Set 2 (sem técnica)\": TS1 gravado em cluster (144, 1 válida); TS2 direto com a sugestão do último treino", () => {
    historico();
    plano();
    abrir();
    alternarChip();
    preencherBlocos("Top Set 1", "16", [3, 3, 3]);
    clicar(voltarDireto("Top Set 2"));
    expect(emClusterNaTela("Top Set 2")).toBe(false);
    expect(campo("Top Set 2 kg")).toHaveValue(15);
    expect(campo("Top Set 2 kg")).toHaveAttribute("data-suggestion", "true");

    salvar();
    expect(seriesSalvas()[0]).toMatchObject({ tipo: "top1", kg: 16, reps: 9 });
    expect(seriesSalvas()[0]?.blocos).toHaveLength(3);
    expect(volumeESeriesDoRegistro(salvo()!)).toEqual({ volume: 144, series: 1 });
  });

  it("C22 – TS1 cluster 3+3+3 → outro cluster → TS2 3+2+2 → Back-off direto 14×10: 3 válidas, 396 kg·reps", () => {
    plano();
    abrir();
    alternarChip();
    preencherBlocos("Top Set 1", "16", [3, 3, 3]);
    clicar(OUTRO_CLUSTER);
    preencherBlocos("Top Set 2", "16", [3, 2, 2]);
    clicar(voltarDireto("Back-off"));
    digitar(campo("Back-off kg"), "14");
    digitar(campo("Back-off reps"), "10");
    salvar();
    expect(volumeESeriesDoRegistro(salvo()!)).toEqual({ volume: 396, series: 3 });
  });

  it("C23 – TS1 em cluster, pular o TS2 e salvar com o Back-off: [series_nao_feitas] e o TS2 não é gravado", () => {
    plano();
    abrir();
    alternarChip();
    preencherBlocos("Top Set 1", "16", [3, 3, 3]);
    clicar(voltarDireto("Top Set 2"));
    digitar(campo("Back-off kg"), "14");
    digitar(campo("Back-off reps"), "10");
    marcarEsforco();
    fireEvent.click(screen.getByText("Ver Resumo"));
    fireEvent.click(screen.getByText("Confirmar e Salvar Treino"));
    expect(within(dialogo()!).getByText(/Top Set 2/)).toBeInTheDocument();
    noDialogo("Salvar assim mesmo");
    expect(seriesSalvas().map((s) => s.tipo)).toEqual(["top1", "backoff"]);
    expect(seriesSalvas()[0]?.blocos).toHaveLength(3);
  });

  it("C24 – \"?\" das técnicas abre com Deload e Cluster Set, cada um com texto; aria-expanded true", () => {
    render(<AjudaTecnicas />);
    const botao = screen.getByRole("button", { name: "O que são as técnicas?" });
    expect(botao).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(botao);
    expect(botao).toHaveAttribute("aria-expanded", "true");
    const balao = within(screen.getByRole("note"));
    for (const tecnica of ["Deload", "Cluster Set"]) {
      expect(balao.getByRole("heading", { name: tecnica })).toBeInTheDocument();
      expect(balao.getByRole("region", { name: tecnica }).textContent!.length).toBeGreaterThan(tecnica.length + 40);
    }
  });

  it("C25 – texto do Deload: mais leve, só o Top Set 1 (1 série válida), sem aviso nem recorde, fora da média; sem verbo de ordem", () => {
    render(<AjudaTecnicas />);
    fireEvent.click(screen.getByRole("button", { name: "O que são as técnicas?" }));
    const texto = within(screen.getByRole("note")).getByRole("region", { name: "Deload" }).textContent ?? "";
    expect(texto).toMatch(/mais leve/);
    expect(texto).toMatch(/Só o Top Set 1 conta \(1 série válida\)/);
    expect(texto).toMatch(/aviso de subir carga nem recorde/);
    expect(texto).toMatch(/fora da média do gráfico/);
    expect(texto).not.toMatch(ORDEM);
  });

  it("C26 – texto do Cluster Set: blocos curtos na mesma carga, 3+3+3 = 9 reps, 1 válida por cluster, soma dos blocos, marcador roxo", () => {
    render(<AjudaTecnicas />);
    fireEvent.click(screen.getByRole("button", { name: "O que são as técnicas?" }));
    const texto = within(screen.getByRole("note")).getByRole("region", { name: "Cluster Set" }).textContent ?? "";
    expect(texto).toMatch(/blocos curtos na mesma carga/);
    expect(texto).toMatch(/3\+3\+3 = 9 reps/);
    expect(texto).toMatch(/Cada cluster conta 1 série válida/);
    expect(texto).toMatch(/O volume soma todos os blocos/);
    expect(texto).toMatch(/marcador roxo/);
    expect(texto).not.toMatch(/losango azul/);
  });

  it("C27 – \"?\" das técnicas fecha com clique fora, Esc e X; o foco volta ao botão no Esc e no X", () => {
    render(<><AjudaTecnicas /><p>fora</p></>);
    const botao = screen.getByRole("button", { name: "O que são as técnicas?" });

    fireEvent.click(botao);
    fireEvent.click(screen.getByText("fora"));
    expect(screen.queryByRole("note")).toBeNull();

    fireEvent.click(botao);
    botao.blur();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("note")).toBeNull();
    expect(botao).toHaveFocus();

    fireEvent.click(botao);
    botao.blur();
    fireEvent.click(within(screen.getByRole("note")).getByRole("button", { name: "Fechar ajuda" }));
    expect(screen.queryByRole("note")).toBeNull();
    expect(botao).toHaveFocus();
  });

  it("C28 – Deload marcado, abrir e fechar o \"?\" das técnicas: Deload segue marcado e nada muda", () => {
    historico();
    plano();
    abrir();
    clicar("Deload");
    const antes = [campo("Top Set 1 kg").value, campo("Top Set 1 reps").value];
    clicar("O que são as técnicas?");
    fireEvent.click(within(screen.getByRole("note")).getByRole("button", { name: "Fechar ajuda" }));
    expect(screen.getByRole("button", { name: "Deload" })).toHaveAttribute("aria-pressed", "true");
    expect([campo("Top Set 1 kg").value, campo("Top Set 1 reps").value]).toEqual(antes);
    expect(antes).toEqual(["16", "8"]);
  });

  it("C29 – TS1 em cluster, \"?\" das técnicas: o balão traz o Cluster Set e o Deload juntos; a série não tem \"?\" próprio", () => {
    plano();
    abrir();
    alternarChip();
    clicar("O que são as técnicas?");
    const balao = within(screen.getByRole("note"));
    expect(balao.getByRole("region", { name: "Cluster Set" })).toHaveTextContent(/3\+3\+3 = 9 reps/);
    expect(balao.getByRole("region", { name: "Deload" })).toBeInTheDocument();
    expect(blocos("Top Set 1").queryByRole("button", { name: /\?$/ })).toBeNull();
  });

  it("C30 – TS2 com 14 kg × 3 digitado, voltar ao TS1 e \"Confirmar e fazer outro cluster\": o TS2 mantém o que tinha", () => {
    plano();
    abrir();
    alternarChip();
    preencherBlocos("Top Set 1", "16", [3, 3, 3]);
    clicar(OUTRO_CLUSTER);
    preencherBlocos("Top Set 2", "14", [3]);
    clicar("Editar Top Set 1");
    clicar(OUTRO_CLUSTER);
    expect(kgBloco("Top Set 2", 1)).toHaveValue(14);
    expect(repsBloco("Top Set 2", 1)).toHaveValue(3);
  });

  // ── Tarefa B.1: técnica num lugar só, blocos alinhados (R1, R15, R17, R18, R22) ──

  it("C31 – ligar o chip Cluster Set: TS1 em cluster com 3 blocos, sem seletor de modo na série, chip marcado", () => {
    plano();
    abrir();
    alternarChip();
    expect(screen.getAllByLabelText(new RegExp(`^Top Set 1 bloco \\d+ kg ${NOME}$`))).toHaveLength(3);
    expect(screen.queryByRole("group", { name: "Modo Top Set 1" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Direto" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Cluster" })).toBeNull();
    expect(chip()).toHaveAttribute("aria-pressed", "true");
  });

  it("C32 – no card em cluster há um só \"?\" de técnica (\"O que são as técnicas?\"), fora o do esforço", () => {
    plano();
    abrir();
    alternarChip();
    const ajudas = screen.getAllByRole("button", { name: /\?$/ }).map((b) => b.getAttribute("aria-label"));
    const tecnica = ajudas.filter((nome) => nome !== "O que é RPE e RIR?");
    expect(tecnica).toEqual(["O que são as técnicas?"]);
  });

  it("C33 – desligar o chip com 16 kg × 3 no Bloco 1: TS1 volta ao direto com a sugestão; religar devolve 16 × 3", () => {
    historico();
    plano();
    abrir();
    alternarChip();
    digitar(kgBloco("Top Set 1", 1), "16");
    digitar(repsBloco("Top Set 1", 1), "3");
    alternarChip();
    expect(emClusterNaTela("Top Set 1")).toBe(false);
    expect(chip()).toHaveAttribute("aria-pressed", "false");
    expect(campo("Top Set 1 kg")).toHaveValue(16);
    expect(campo("Top Set 1 kg")).toHaveAttribute("data-suggestion", "true");
    expect(campo("Top Set 1 reps")).toHaveValue(8);
    alternarChip();
    expect(kgBloco("Top Set 1", 1)).toHaveValue(16);
    expect(repsBloco("Top Set 1", 1)).toHaveValue(3);
  });

  it("C34 – Bloco 1: rótulo e campos de peso e reps no mesmo bloco, com o mesmo componente da série direta", () => {
    plano();
    abrir();
    const kgDireto = componente(campo("Top Set 1 kg"));
    const repsDireto = componente(campo("Top Set 1 reps"));
    alternarChip();
    const bloco = within(blocos("Top Set 1").getByRole("group", { name: "Bloco 1" }));
    expect(bloco.getByText("Bloco 1")).toBeInTheDocument();
    const kg = bloco.getByLabelText(`Top Set 1 bloco 1 kg ${NOME}`);
    const reps = bloco.getByLabelText(`Top Set 1 bloco 1 reps ${NOME}`);
    expect(kgDireto).toBeDefined();
    expect(componente(kg)).toBe(kgDireto);
    expect(componente(reps)).toBe(repsDireto);
  });

  it("C35 – Bloco 3 vazio: \"× Excluir bloco\", aria-label \"Excluir bloco 3\", estilo do \"+ bloco\" e depois dos campos", () => {
    plano();
    abrir();
    alternarChip();
    const excluir = blocos("Top Set 1").getByRole("button", { name: "Excluir bloco 3" });
    const mais = blocos("Top Set 1").getByRole("button", { name: "+ bloco" });
    expect(excluir).toHaveTextContent(/^× Excluir bloco$/);
    expect(componente(excluir)).toBeDefined();
    expect(componente(excluir)).toBe(componente(mais));
    for (const campoDoBloco of [kgBloco("Top Set 1", 3), repsBloco("Top Set 1", 3)]) {
      expect(campoDoBloco.compareDocumentPosition(excluir) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });

  it("C36 – TS1 em cluster 16 kg 3+3+3: \"Confirmar e fazer outro cluster\" e depois \"Confirmar cluster e voltar para Top Set 2 (sem técnica)\"", () => {
    plano();
    abrir();
    alternarChip();
    preencherBlocos("Top Set 1", "16", [3, 3, 3]);
    const confirmacoes = screen.getAllByRole("button", { name: /^Confirmar/ }).map((b) => b.textContent);
    expect(confirmacoes).toEqual([OUTRO_CLUSTER, voltarDireto("Top Set 2")]);
  });

  it("C37 – \"Confirmar cluster e voltar para Top Set 2 (sem técnica)\": TS1 gravado em cluster (144, 1 válida), TS2 direto com sugestão e chip desmarcado", () => {
    historico();
    plano();
    abrir();
    alternarChip();
    preencherBlocos("Top Set 1", "16", [3, 3, 3]);
    clicar(voltarDireto("Top Set 2"));
    expect(emClusterNaTela("Top Set 2")).toBe(false);
    expect(campo("Top Set 2 kg")).toHaveAttribute("data-suggestion", "true");
    expect(chip()).toHaveAttribute("aria-pressed", "false");

    salvar();
    expect(seriesSalvas()[0]).toMatchObject({ tipo: "top1", kg: 16, reps: 9 });
    expect(volumeESeriesDoRegistro(salvo()!)).toEqual({ volume: 144, series: 1 });
  });

  it("C38 – Esforço com o botão RPE/RIR no TS1 em cluster e no TS2 direto, no mesmo formato", () => {
    plano();
    abrir();
    alternarChip();
    preencherBlocos("Top Set 1", "16", [3, 3, 3]);
    clicar(voltarDireto("Top Set 2"));
    const formato = (serie: string) => {
      const grupo = esforco(serie);
      return {
        trocar: grupo.getByRole("button", { name: "Trocar para RIR" }).tagName,
        chips: grupo.getAllByRole("button", { name: /^RPE / }).length,
      };
    };
    expect(formato("Top Set 1")).toEqual({ trocar: "BUTTON", chips: 5 });
    expect(formato("Top Set 2")).toEqual(formato("Top Set 1"));
  });

  // ── Texto do balão e gráfico (R23) ─────────────────────────────────────────

  it("C39 – \"?\" de Técnicas: textos de Deload e Cluster Set exatamente como na R23, com \"2 clusters valem 2 séries\", sem verbo de ordem", () => {
    render(<AjudaTecnicas />);
    fireEvent.click(screen.getByRole("button", { name: "O que são as técnicas?" }));
    const balao = within(screen.getByRole("note"));
    expect(balao.getByRole("region", { name: "Deload" }).textContent).toBe(`Deload${TEXTO_DELOAD}`);
    expect(balao.getByRole("region", { name: "Cluster Set" }).textContent).toBe(`Cluster Set${TEXTO_CLUSTER}`);
    expect(TEXTO_CLUSTER).toMatch(/2 clusters valem 2 séries/);
    expect(screen.getByRole("note").textContent).not.toMatch(ORDEM);
  });

  it("C40 – TS1 direto 16×9 e TS2 em cluster 16 kg 3+2+2: ponto normal, na média e na tendência; tooltip \"Top Set 2 em cluster 3+2+2 = 7 reps\"", () => {
    const diretoKg = (data: string, kg: number) =>
      registro(base({ topSetKg: String(kg), topSetReps: "9", topSetRpe: 9, topSetConfirmed: true }), data);
    const hoje = emCluster(
      base({ topSetKg: "16", topSetReps: "9", topSetRpe: 9, topSetConfirmed: true, backoffConfirmed: true }),
      "top2", [[16, 3], [16, 2], [16, 2]],
    );
    salvarRegistros([diretoKg("17/11/2026", 14), diretoKg("24/11/2026", 15), registro(hoje)].map(paraRegistro));

    const { result } = renderHook(() => useDadosTreino());
    const serie = montarSeriePorData(result.current[NOME] ?? [], [ID]);
    const ponto = serie[serie.length - 1] as PontoGrafico;
    expect(serie.map((p) => p.topSet)).toEqual([14, 15, 16]);
    expect(ponto.cluster).toEqual([]);
    expect(ponto.clusterOutras).toEqual(["Top Set 2 em cluster 3+2+2 = 7 reps"]);
    expect(ponto.media4).toBe(15);

    const marcador = render(<svg><PontoProgressao cx={10} cy={10} raio={3} payload={ponto} /></svg>);
    expect(marcador.container.querySelector("[data-testid='ponto-cluster']")).toBeNull();
    expect(marcador.container.querySelector("circle")).not.toBeNull();
    marcador.unmount();

    type PropsTooltip = Parameters<typeof TooltipProgressao>[0];
    render(<TooltipProgressao {...({ active: true, payload: [{ payload: ponto }] } as unknown as PropsTooltip)} />);
    expect(screen.getByText("Top Set 2 em cluster 3+2+2 = 7 reps")).toBeInTheDocument();
  });
});
