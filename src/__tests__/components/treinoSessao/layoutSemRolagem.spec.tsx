/**
 * Layout sem rolagem horizontal no celular — EF_02 RG31 (Tarefa B.2), cenários L1 a L6.
 * O jsdom não calcula layout, mas devolve no getComputedStyle as regras dos styled-components
 * (tags <style> no document.head): os testes conferem as regras que impedem o estouro.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { TopSetBlock } from "../../../components/treinoSessao/blocks/TopSetBlock";
import { TopSet2Block } from "../../../components/treinoSessao/blocks/TopSet2Block";
import { emptyExerciseState, type BlocoCluster, type ExerciseState } from "../../../components/treinoSessao/domain/estadoExercicio";
import type { ExercicioSessao } from "../../../data/sessionExercises";
import { GlobalStyles } from "../../../styles/GlobalStyles";

vi.mock("../../../components/login/context/useAuth", () => ({
  useAuth: () => ({
    status: "anonymous", user: { name: "Ana" },
    signIn: vi.fn(), signUp: vi.fn(), signOut: vi.fn(), sendPasswordReset: vi.fn(),
  }),
}));

import App from "../../../App";
import { AuthPage } from "../../../components/login/ui/AuthPage";

const EX: ExercicioSessao = {
  nome: "Supino reto barra", grupo: "Peitoral", faixaTopSet: [5, 8], faixaBackoff: [8, 10],
  backoffPct: 0.9, seriesValidas: 3, cue: "",
};
const escala = { escala: "RPE" as const, onTrocarEscala: vi.fn(), semEsforco: [] };
const acoes = { aviso: false, onChange: vi.fn(), onConfirmar: vi.fn(), onEditar: vi.fn() };
const controle = { onConfirmar: vi.fn() };

const blocos = (n: number): BlocoCluster[] => Array.from({ length: n }, () => ({ kg: "100", reps: "3" }));
const top1EmCluster = (n: number): ExerciseState => ({
  ...emptyExerciseState(),
  cluster: { top1: true, top2: false, extra: false, serie4: false },
  blocos: { top1: blocos(n), top2: [], extra: [], serie4: [] },
});

const estilo = (el: Element) => getComputedStyle(el);
/** Classe do styled-component (sc-…): igual quando o componente é o mesmo. */
const componente = (el: Element) => [...el.classList].find((c) => c.startsWith("sc-"));
const px = (v: string) => (/^-?\d+(\.\d+)?px$/.test(v) ? parseFloat(v) : null);

/** Peso e reps: largura relativa, sem px fixo acima de 120 (L2). */
function larguraRelativa(campo: Element) {
  const s = estilo(campo);
  expect(s.flexGrow).toBe("1");
  expect(s.minWidth).toBe("0px");
  expect(px(s.width)).toBeNull();
  for (const v of [s.width, s.minWidth]) expect(px(v) ?? 0).toBeLessThanOrEqual(120);
}

/** Nenhum elemento usa largura em vw nem px fixo maior que o card (~300 px em 360). */
function semLarguraQueEstoura(raiz: Element) {
  for (const el of [raiz, ...raiz.querySelectorAll("*")]) {
    const s = estilo(el);
    for (const v of [s.width, s.minWidth]) {
      expect(v, `${el.tagName}.${el.className}`).not.toMatch(/vw/);
      expect(px(v) ?? 0, `${el.tagName}.${el.className}`).toBeLessThanOrEqual(300);
    }
  }
}

function linhaDoBloco(n: number) {
  return screen.getByRole("group", { name: `Bloco ${n}` });
}

describe("Layout sem rolagem horizontal (EF_02 RG31)", () => {
  it("L1 – TS1 em cluster com 2 blocos (100 × 3): linha flex com quebra, campos com min-width 0", () => {
    render(<TopSetBlock {...escala} {...acoes} ex={EX} state={top1EmCluster(2)} cluster={controle} />);
    for (const n of [1, 2]) {
      const linha = linhaDoBloco(n);
      expect(estilo(linha).display).toBe("flex");
      expect(estilo(linha).flexWrap).toBe("wrap");
      for (const campo of within(linha).getAllByRole("spinbutton")) expect(estilo(campo).minWidth).toBe("0px");
    }
  });

  it("L2 – Peso e Reps do bloco: largura relativa, sem px fixo maior que 120", () => {
    render(<TopSetBlock {...escala} {...acoes} ex={EX} state={top1EmCluster(2)} cluster={controle} />);
    larguraRelativa(screen.getByLabelText(/Top Set 1 bloco 1 kg/));
    larguraRelativa(screen.getByLabelText(/Top Set 1 bloco 1 reps/));
  });

  it("L3 – TS2 direto (75 × 10): Peso e Reps usam o mesmo componente do bloco do cluster", () => {
    const state = { ...top1EmCluster(2), backoffKg: "75", backoffReps: "10" };
    render(
      <>
        <TopSetBlock {...escala} {...acoes} ex={EX} state={state} cluster={controle} />
        <TopSet2Block {...escala} {...acoes} ex={EX} state={state} />
      </>,
    );
    const doBloco = componente(screen.getByLabelText(/Top Set 1 bloco 1 kg/));
    const kg = screen.getByLabelText(/Top Set 2 kg/);
    const reps = screen.getByLabelText(/Top Set 2 reps/);
    expect(doBloco).toBeDefined();
    expect(componente(kg)).toBe(doBloco);
    expect(componente(reps)).toBe(doBloco);
    expect(componente(screen.getByLabelText(/Top Set 1 bloco 1 reps/))).toBe(doBloco);
    larguraRelativa(kg);
    larguraRelativa(reps);
  });

  it("L4 – cluster com 6 blocos: todas as linhas iguais, nada em vw nem mais largo que o card", () => {
    const { container } = render(<TopSetBlock {...escala} {...acoes} ex={EX} state={top1EmCluster(6)} cluster={controle} />);
    const linhas = [1, 2, 3, 4, 5, 6].map(linhaDoBloco);
    for (const linha of linhas) {
      expect(componente(linha)).toBe(componente(linhas[0]!));
      expect(estilo(linha).flexWrap).toBe("wrap");
      for (const campo of within(linha).getAllByRole("spinbutton")) larguraRelativa(campo);
    }
    semLarguraQueEstoura(container);
  });

  it("L5 – registro: cabeçalho, conteúdo e rodapé com 100% do pai, border-box e sem 100vw", () => {
    const { container } = render(<><GlobalStyles /><MemoryRouter><App /></MemoryRouter></>);
    const cabecalho = container.querySelector("header")!;
    const rodape = container.querySelector("nav")!;
    const casca = cabecalho.parentElement!;
    const conteudo = cabecalho.nextElementSibling!;
    for (const el of [casca, cabecalho, conteudo, rodape]) {
      expect(estilo(el).width, el.tagName).toBe("100%");
      expect(estilo(el).boxSizing, el.tagName).toBe("border-box");
    }
    semLarguraQueEstoura(container);
  });

  it("L6 – login (regressão): mesmas regras do L5", () => {
    const { container } = render(<><GlobalStyles /><MemoryRouter><AuthPage /></MemoryRouter></>);
    const caixa = container.firstElementChild!;
    expect(estilo(caixa).width).toBe("100%");
    expect(estilo(caixa).boxSizing).toBe("border-box");
    semLarguraQueEstoura(container);
  });
});
