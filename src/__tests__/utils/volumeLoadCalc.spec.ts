/**
 * VolumeLoadTest -> utils
 * Testa calcVolumeLoad e calcTotalVolumeWeek com datas fixas.
 */
import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { vi } from "vitest";
import {
  calcVolumeLoad,
  calcVolumeLoadPerWeek,
  calcTotalVolumeWeek,
  calcStreakSemanas,
  calcEstagnadoMusculo,
  calcQuedaCargaMusculo,
} from "../../utils/volumeLoadCalc";

// Fixa a data em quarta-feira 10/06/2026
// Semana atual:   Mon 08/06 – Sun 14/06/2026
// Semana anterior: Mon 01/06 – Sun 07/06/2026
const DATA_FIXA = new Date("2026-06-10T12:00:00");

beforeAll(() => {
  vi.useFakeTimers();
  vi.setSystemTime(DATA_FIXA);
});

afterAll(() => {
  vi.useRealTimers();
});

function setDb(data: Record<string, unknown>) {
  localStorage.setItem("dadosTreino", JSON.stringify(data));
}

describe("VolumeLoadCalc", () => {
  describe("calcVolumeLoad — sem dados", () => {
    it("retorna array vazio quando localStorage esta vazio", () => {
      const result = calcVolumeLoad();
      expect(result).toEqual([]);
    });

    it("retorna array vazio quando ha dados mas nenhuma data desta semana", () => {
      setDb({
        "Supino reto barra": {
          UA: {
            data: "01/01/2025",
            pesos: ["100", "90"],
            reps: ["10", "10"],
            exercicio: "Supino reto barra",
          },
        },
      });
      const result = calcVolumeLoad();
      const peito = result.find((r) => r.musculo === "Peitoral");
      expect(peito).toBeUndefined();
    });
  });

  describe("calcVolumeLoad — calculo desta semana", () => {
    it("calcula volume corretamente: peso x reps", () => {
      setDb({
        "Supino reto barra": {
          UA: {
            data: "10/06/2026",
            pesos: ["100", "85"],
            reps: ["7", "12"],
            exercicio: "Supino reto barra",
          },
        },
      });
      const result = calcVolumeLoad();
      const peito = result.find((r) => r.musculo === "Peitoral");
      // 100*7 + 85*12 = 700 + 1020 = 1720
      expect(peito?.volumeAtual).toBe(1720);
    });

    it("acumula volume de varios exercicios do mesmo musculo", () => {
      setDb({
        "Supino reto barra": {
          UA: {
            data: "09/06/2026",
            pesos: ["100"],
            reps: ["5"],
            exercicio: "Supino reto barra",
          },
        },
        "Crossover braço estendido": {
          UA: {
            data: "11/06/2026",
            pesos: ["20"],
            reps: ["12"],
            exercicio: "Crossover braço estendido",
          },
        },
      });
      const result = calcVolumeLoad();
      const peito = result.find((r) => r.musculo === "Peitoral");
      // 100*5 + 20*12 = 500 + 240 = 740
      expect(peito?.volumeAtual).toBe(740);
    });

    it("delta positivo quando volume atual > semana anterior", () => {
      setDb({
        "Supino reto barra": {
          UA: {
            data: "10/06/2026",
            pesos: ["100"],
            reps: ["10"],
            exercicio: "Supino reto barra",
          },
          UB: {
            data: "03/06/2026",
            pesos: ["80"],
            reps: ["10"],
            exercicio: "Supino reto barra",
          },
        },
      });
      const result = calcVolumeLoad();
      const peito = result.find((r) => r.musculo === "Peitoral");
      // Atual: 1000, Anterior: 800 -> delta = +25%
      expect(peito?.delta).toBe(25);
    });

    it("ignora exercicios sem mapeamento muscular", () => {
      setDb({
        "Exercicio Sem Mapa": {
          UA: {
            data: "10/06/2026",
            pesos: ["100"],
            reps: ["10"],
            exercicio: "Exercicio Sem Mapa",
          },
        },
      });
      const result = calcVolumeLoad();
      expect(result).toHaveLength(0);
    });

    it("conta series validas corretamente", () => {
      setDb({
        "Supino reto barra": {
          UA: {
            data: "10/06/2026",
            pesos: ["100", "85"],
            reps: ["7", "12"],
            exercicio: "Supino reto barra",
          },
        },
      });
      const result = calcVolumeLoad();
      const peito = result.find((r) => r.musculo === "Peitoral");
      expect(peito?.seriesAtual).toBe(2);
    });
  });

  describe("calcVolumeLoad — logbook com seriesValidas", () => {
    beforeEach(() => {
      localStorage.clear();
    });

    it("soma volume extra quando seriesValidas=3", () => {
      localStorage.setItem("logbook", JSON.stringify({
        "Supino reto barra": [{
          exercicio: "Supino reto barra",
          treinoId: "UA",
          data: "10/06/2026",
          dataTs: new Date("2026-06-10T12:00:00").getTime(),
          topSetKg: 100,
          topSetReps: 7,
          topSetFaixaMin: 5,
          topSetFaixaMax: 9,
          topSetBateuTeto: false,
          backoffKg: 85,
          backoffReps: 12,
          backoffFaixaMin: 9,
          backoffFaixaMax: 15,
          seriesValidas: 3,
          extraKg: 80,
          extraReps: 15,
          progrediu: false,
        }],
      }));
      const result = calcVolumeLoad();
      const peito = result.find((r) => r.musculo === "Peitoral");
      // 100*7 + 85*12 + 80*15 = 700 + 1020 + 1200 = 2920
      expect(peito?.volumeAtual).toBe(2920);
    });

    it("conta 3 series quando seriesValidas=3 com extra preenchido", () => {
      localStorage.setItem("logbook", JSON.stringify({
        "Supino reto barra": [{
          exercicio: "Supino reto barra",
          treinoId: "UA",
          data: "10/06/2026",
          dataTs: new Date("2026-06-10T12:00:00").getTime(),
          topSetKg: 100,
          topSetReps: 7,
          topSetFaixaMin: 5,
          topSetFaixaMax: 9,
          topSetBateuTeto: false,
          backoffKg: 85,
          backoffReps: 12,
          backoffFaixaMin: 9,
          backoffFaixaMax: 15,
          seriesValidas: 3,
          extraKg: 80,
          extraReps: 15,
          progrediu: false,
        }],
      }));
      const result = calcVolumeLoad();
      const peito = result.find((r) => r.musculo === "Peitoral");
      expect(peito?.seriesAtual).toBe(3);
    });

    it("conta 2 series quando seriesValidas=2 mesmo que extraKg exista", () => {
      localStorage.setItem("logbook", JSON.stringify({
        "Supino reto barra": [{
          exercicio: "Supino reto barra",
          treinoId: "UA",
          data: "10/06/2026",
          dataTs: new Date("2026-06-10T12:00:00").getTime(),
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
      const result = calcVolumeLoad();
      const peito = result.find((r) => r.musculo === "Peitoral");
      expect(peito?.seriesAtual).toBe(2);
    });
  });

  describe("calcTotalVolumeWeek", () => {
    it("retorna 0 quando nao ha treinos esta semana", () => {
      expect(calcTotalVolumeWeek()).toBe(0);
    });

    it("soma volume de todos os musculos da semana", () => {
      setDb({
        "Supino reto barra": {
          UA: {
            data: "10/06/2026",
            pesos: ["100"],
            reps: ["10"],
            exercicio: "Supino reto barra",
          },
        },
        "Agachamento livre": {
          LB: {
            data: "10/06/2026",
            pesos: ["130"],
            reps: ["5"],
            exercicio: "Agachamento livre",
          },
        },
      });
      // Peitoral: 1000, Quadriceps: 650
      expect(calcTotalVolumeWeek()).toBe(1650);
    });
  });

  describe("calcVolumeLoad — clusterSeries RP", () => {
    function makeLogbookEntry(overrides: Record<string, unknown> = {}) {
      return {
        exercicio: "Supino reto barra",
        treinoId: "UA",
        data: "10/06/2026",
        dataTs: new Date("2026-06-10T12:00:00").getTime(),
        topSetKg: 0,
        topSetReps: 0,
        topSetFaixaMin: 5,
        topSetFaixaMax: 9,
        topSetBateuTeto: false,
        backoffKg: 0,
        backoffReps: 0,
        backoffFaixaMin: 9,
        backoffFaixaMax: 15,
        seriesValidas: 2,
        progrediu: false,
        ...overrides,
      };
    }

    it("RP com 4 blocos: volume = soma de kg×reps de cada bloco", () => {
      localStorage.setItem("logbook", JSON.stringify({
        "Supino reto barra": [makeLogbookEntry({
          tecnica: "RP",
          clusterSeries: [
            { kg: 80, reps: 10 },
            { kg: 80, reps: 8 },
            { kg: 78, reps: 7 },
            { kg: 78, reps: 6 },
          ],
        })],
      }));
      const result = calcVolumeLoad();
      const peito = result.find((r) => r.musculo === "Peitoral");
      // 80*10 + 80*8 + 78*7 + 78*6 = 800 + 640 + 546 + 468 = 2454
      expect(peito?.volumeAtual).toBe(2454);
    });

    it("RP com 4 blocos: volume = soma dos 4 blocos", () => {
      localStorage.setItem("logbook", JSON.stringify({
        "Supino reto barra": [makeLogbookEntry({
          tecnica: "RP",
          clusterSeries: [
            { kg: 100, reps: 5 },
            { kg: 100, reps: 5 },
            { kg: 100, reps: 5 },
            { kg: 100, reps: 5 },
          ],
        })],
      }));
      const result = calcVolumeLoad();
      const peito = result.find((r) => r.musculo === "Peitoral");
      // 4 × (100*5) = 2000
      expect(peito?.volumeAtual).toBe(2000);
    });

    it("uma série cluster (só clusterSeries) conta como 1 série válida", () => {
      localStorage.setItem("logbook", JSON.stringify({
        "Supino reto barra": [makeLogbookEntry({
          tecnica: "RP",
          clusterSeries: [
            { kg: 80, reps: 10 },
            { kg: 80, reps: 8 },
            { kg: 0, reps: 0 },
            { kg: 0, reps: 0 },
          ],
        })],
      }));
      const result = calcVolumeLoad();
      const peito = result.find((r) => r.musculo === "Peitoral");
      expect(peito?.seriesAtual).toBe(1);
    });

    it("duas séries cluster contam como 2 séries válidas e somam o volume", () => {
      localStorage.setItem("logbook", JSON.stringify({
        "Supino reto barra": [makeLogbookEntry({
          tecnica: "RP",
          clusterSeries: [
            { kg: 80, reps: 3 },
            { kg: 80, reps: 2 },
            { kg: 80, reps: 2 },
          ],
          clusterSeries2: [
            { kg: 80, reps: 3 },
            { kg: 80, reps: 2 },
          ],
        })],
      }));
      const result = calcVolumeLoad();
      const peito = result.find((r) => r.musculo === "Peitoral");
      // S1: 80*(3+2+2)=560 | S2: 80*(3+2)=400 → 960
      expect(peito?.volumeAtual).toBe(960);
      expect(peito?.seriesAtual).toBe(2);
    });

    it("blocos vazios nao somam ao volume", () => {
      localStorage.setItem("logbook", JSON.stringify({
        "Supino reto barra": [makeLogbookEntry({
          tecnica: "RP",
          clusterSeries: [
            { kg: 80, reps: 10 },
            { kg: 0, reps: 0 },
            { kg: 0, reps: 0 },
            { kg: 0, reps: 0 },
          ],
        })],
      }));
      const result = calcVolumeLoad();
      const peito = result.find((r) => r.musculo === "Peitoral");
      expect(peito?.volumeAtual).toBe(800); // 80*10
    });

    it("clusterSeries vazio ([]) usa topSet/backoff normalmente como fallback", () => {
      localStorage.setItem("logbook", JSON.stringify({
        "Supino reto barra": [makeLogbookEntry({
          tecnica: "RP",
          clusterSeries: [],
          topSetKg: 100,
          topSetReps: 7,
          backoffKg: 85,
          backoffReps: 12,
        })],
      }));
      const result = calcVolumeLoad();
      const peito = result.find((r) => r.musculo === "Peitoral");
      // 100*7 + 85*12 = 700 + 1020 = 1720
      expect(peito?.volumeAtual).toBe(1720);
    });

    it("registro normal sem clusterSeries nao e afetado", () => {
      localStorage.setItem("logbook", JSON.stringify({
        "Supino reto barra": [makeLogbookEntry({
          topSetKg: 100,
          topSetReps: 7,
          backoffKg: 85,
          backoffReps: 12,
        })],
      }));
      const result = calcVolumeLoad();
      const peito = result.find((r) => r.musculo === "Peitoral");
      // 100*7 + 85*12 = 700 + 1020 = 1720
      expect(peito?.volumeAtual).toBe(1720);
      expect(peito?.seriesAtual).toBe(2);
    });

    it("RP e registro normal do mesmo musculo acumulam volume na semana", () => {
      localStorage.setItem("logbook", JSON.stringify({
        "Supino reto barra": [
          makeLogbookEntry({
            tecnica: "RP",
            clusterSeries: [
              { kg: 80, reps: 10 },
              { kg: 80, reps: 8 },
              { kg: 78, reps: 7 },
              { kg: 78, reps: 6 },
            ],
          }),
          makeLogbookEntry({
            topSetKg: 100,
            topSetReps: 5,
            backoffKg: 0,
            backoffReps: 0,
            dataTs: new Date("2026-06-11T12:00:00").getTime(),
          }),
        ],
      }));
      const result = calcVolumeLoad();
      const peito = result.find((r) => r.musculo === "Peitoral");
      // RP: 2454, normal: 500 -> total 2954
      expect(peito?.volumeAtual).toBe(2954);
    });
  });

  // ── Helpers compartilhados pelos novos blocos ─────────────────────────────

  function makeEntry(exercicio: string, dateISO: string, overrides: Record<string, unknown> = {}) {
    const [y, m, d] = dateISO.split("-");
    return {
      exercicio,
      treinoId: "UA",
      data: `${d}/${m}/${y}`,
      dataTs: new Date(`${dateISO}T12:00:00`).getTime(),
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
      progrediu: true,
      ...overrides,
    };
  }

  // DATA_FIXA = 2026-06-10 (quarta)
  // Semana atual: Mon 08/06 – Sun 14/06  | Mês atual: junho
  // Semana anterior: Mon 01/06 – Sun 07/06 | Mês anterior: maio
  //
  // Datas por semana ISO para testes de streak:
  // W24: 2026-06-10 | W23: 2026-06-03 | W22: 2026-05-27 | W21: 2026-05-20
  // W20: 2026-05-13 | W19: 2026-05-06 | W18: 2026-04-29 | W17: 2026-04-22
  // W16: 2026-04-15 | W15: 2026-04-08

  const SEMANAS_10 = [
    "2026-06-10", // W24
    "2026-06-03", // W23
    "2026-05-27", // W22
    "2026-05-20", // W21
    "2026-05-13", // W20
    "2026-05-06", // W19
    "2026-04-29", // W18
    "2026-04-22", // W17
    "2026-04-15", // W16
    "2026-04-08", // W15
  ];

  function setLogbook(entries: Record<string, unknown[]>) {
    localStorage.setItem("logbook", JSON.stringify(entries));
  }

  // ── calcVolumeLoad com granularidade mensal ──────────────────────────────

  describe("calcVolumeLoad com granularidade mensal", () => {
    beforeEach(() => {
      localStorage.clear();
    });

    it("registro de junho (semana anterior) conta como volumeAtual no modo mes", () => {
      // June 3 = semana anterior, mas mesmo mês (junho) → modo mês = atual
      setLogbook({
        "Supino reto barra": [makeEntry("Supino reto barra", "2026-06-03")],
      });
      const weekResult = calcVolumeLoad("week");
      const monthResult = calcVolumeLoad("month");
      const peitoWeek = weekResult.find((r) => r.musculo === "Peitoral");
      const peitoMonth = monthResult.find((r) => r.musculo === "Peitoral");

      // Modo semana: jun 3 = semana anterior → volumeAnterior
      expect(peitoWeek?.volumeAnterior).toBeGreaterThan(0);
      expect(peitoWeek?.volumeAtual).toBe(0);

      // Modo mês: jun 3 = mês atual (junho) → volumeAtual
      expect(peitoMonth?.volumeAtual).toBeGreaterThan(0);
      expect(peitoMonth?.volumeAnterior).toBe(0);
    });

    it("registro de maio conta como periodo anterior no modo mes", () => {
      setLogbook({
        "Supino reto barra": [makeEntry("Supino reto barra", "2026-05-15")],
      });
      const result = calcVolumeLoad("month");
      const peito = result.find((r) => r.musculo === "Peitoral");
      expect(peito?.volumeAnterior).toBeGreaterThan(0);
      expect(peito?.volumeAtual).toBe(0);
    });

    it("registro de abril é ignorado no modo mes (fora dos 2 meses relevantes)", () => {
      setLogbook({
        "Supino reto barra": [makeEntry("Supino reto barra", "2026-04-15")],
      });
      const result = calcVolumeLoad("month");
      const peito = result.find((r) => r.musculo === "Peitoral");
      expect(peito).toBeUndefined();
    });

    it("soma volume de registros de junho e maio separadamente", () => {
      setLogbook({
        "Supino reto barra": [
          makeEntry("Supino reto barra", "2026-06-03", { topSetKg: 100, topSetReps: 10 }),  // jun atual
          makeEntry("Supino reto barra", "2026-05-15", { topSetKg: 80, topSetReps: 10 }),   // mai anterior
        ],
      });
      const result = calcVolumeLoad("month");
      const peito = result.find((r) => r.musculo === "Peitoral");
      // Jun: 100*10 + 85*12 = 1000 + 1020 = 2020
      // Mai: 80*10 + 85*12 = 800 + 1020 = 1820
      expect(peito?.volumeAtual).toBe(2020);
      expect(peito?.volumeAnterior).toBe(1820);
    });

    it("modo semana sem argumento funciona igual ao modo 'week' explicito", () => {
      setLogbook({
        "Supino reto barra": [makeEntry("Supino reto barra", "2026-06-10")],
      });
      const defaultResult = calcVolumeLoad();
      const weekResult = calcVolumeLoad("week");
      const peitoDefault = defaultResult.find((r) => r.musculo === "Peitoral");
      const peitoWeek = weekResult.find((r) => r.musculo === "Peitoral");
      expect(peitoDefault?.volumeAtual).toBe(peitoWeek?.volumeAtual);
    });
  });

  // ── calcVolumeLoad — multi-week range ────────────────────────────────────

  describe("calcVolumeLoad — multi-week range (weeks param)", () => {
    beforeEach(() => {
      localStorage.clear();
    });

    // DATA_FIXA = 2026-06-10 (quarta-feira)
    // W24: Mon 08/06 – Sun 14/06  (semana atual)
    // W23: Mon 01/06 – Sun 07/06
    // W22: Mon 25/05 – Sun 31/05
    // W21: Mon 18/05 – Sun 24/05
    // W20: Mon 11/05 – Sun 17/05
    // W19: Mon 04/05 – Sun 10/05
    // W18: Mon 27/04 – Sun 03/05
    // W17: Mon 20/04 – Sun 26/04
    // W16: Mon 13/04 – Sun 19/04
    // W15: Mon 06/04 – Sun 12/04
    // W14: Mon 30/03 – Sun 05/04
    // W13: Mon 23/03 – Sun 29/03

    it("weeks=1 comporta-se como chamada sem argumento (1 semana vs 1 anterior)", () => {
      setLogbook({
        "Supino reto barra": [
          makeEntry("Supino reto barra", "2026-06-10", { topSetKg: 100, topSetReps: 10, backoffKg: 0, backoffReps: 0 }),
          makeEntry("Supino reto barra", "2026-06-03", { topSetKg: 80, topSetReps: 10, backoffKg: 0, backoffReps: 0 }),
        ],
      });
      const r1 = calcVolumeLoad("week", 1);
      const rDefault = calcVolumeLoad("week");
      const p1 = r1.find((r) => r.musculo === "Peitoral");
      const pDefault = rDefault.find((r) => r.musculo === "Peitoral");
      expect(p1?.volumeAtual).toBe(pDefault?.volumeAtual);
      expect(p1?.volumeAnterior).toBe(pDefault?.volumeAnterior);
    });

    it("weeks=2 agrega W24+W23 como atual e W22+W21 como anterior", () => {
      setLogbook({
        "Supino reto barra": [
          makeEntry("Supino reto barra", "2026-06-10", { topSetKg: 100, topSetReps: 10, backoffKg: 0, backoffReps: 0 }), // W24 atual
          makeEntry("Supino reto barra", "2026-06-03", { topSetKg: 80, topSetReps: 10, backoffKg: 0, backoffReps: 0 }),  // W23 atual (em 2 sem)
          makeEntry("Supino reto barra", "2026-05-27", { topSetKg: 70, topSetReps: 10, backoffKg: 0, backoffReps: 0 }),  // W22 anterior
          makeEntry("Supino reto barra", "2026-05-20", { topSetKg: 60, topSetReps: 10, backoffKg: 0, backoffReps: 0 }),  // W21 anterior
        ],
      });
      const result = calcVolumeLoad("week", 2);
      const peito = result.find((r) => r.musculo === "Peitoral");
      // Atual: 100*10 + 80*10 = 1800
      expect(peito?.volumeAtual).toBe(1800);
      // Anterior: 70*10 + 60*10 = 1300
      expect(peito?.volumeAnterior).toBe(1300);
    });

    it("weeks=3 agrega 3 semanas em cada período", () => {
      setLogbook({
        "Supino reto barra": [
          makeEntry("Supino reto barra", "2026-06-10", { topSetKg: 100, topSetReps: 5, backoffKg: 0, backoffReps: 0 }), // W24
          makeEntry("Supino reto barra", "2026-06-03", { topSetKg: 100, topSetReps: 5, backoffKg: 0, backoffReps: 0 }), // W23
          makeEntry("Supino reto barra", "2026-05-27", { topSetKg: 100, topSetReps: 5, backoffKg: 0, backoffReps: 0 }), // W22
          makeEntry("Supino reto barra", "2026-05-20", { topSetKg: 80, topSetReps: 5, backoffKg: 0, backoffReps: 0 }),  // W21
          makeEntry("Supino reto barra", "2026-05-13", { topSetKg: 80, topSetReps: 5, backoffKg: 0, backoffReps: 0 }),  // W20
          makeEntry("Supino reto barra", "2026-05-06", { topSetKg: 80, topSetReps: 5, backoffKg: 0, backoffReps: 0 }),  // W19
        ],
      });
      const result = calcVolumeLoad("week", 3);
      const peito = result.find((r) => r.musculo === "Peitoral");
      // Atual (W24+W23+W22): 3 × 500 = 1500
      expect(peito?.volumeAtual).toBe(1500);
      // Anterior (W21+W20+W19): 3 × 400 = 1200
      expect(peito?.volumeAnterior).toBe(1200);
    });

    it("weeks=6 agrega 6 semanas como atual e 6 como anterior", () => {
      setLogbook({
        "Supino reto barra": [
          // Atual: W24-W19 (Jun 10, Jun 3, May 27, May 20, May 13, May 6)
          makeEntry("Supino reto barra", "2026-06-10", { topSetKg: 100, topSetReps: 1, backoffKg: 0, backoffReps: 0 }),
          makeEntry("Supino reto barra", "2026-06-03", { topSetKg: 100, topSetReps: 1, backoffKg: 0, backoffReps: 0 }),
          makeEntry("Supino reto barra", "2026-05-27", { topSetKg: 100, topSetReps: 1, backoffKg: 0, backoffReps: 0 }),
          makeEntry("Supino reto barra", "2026-05-20", { topSetKg: 100, topSetReps: 1, backoffKg: 0, backoffReps: 0 }),
          makeEntry("Supino reto barra", "2026-05-13", { topSetKg: 100, topSetReps: 1, backoffKg: 0, backoffReps: 0 }),
          makeEntry("Supino reto barra", "2026-05-06", { topSetKg: 100, topSetReps: 1, backoffKg: 0, backoffReps: 0 }),
          // Anterior: W18-W13 (Apr 29, Apr 22, Apr 15, Apr 8, Apr 1, Mar 25)
          makeEntry("Supino reto barra", "2026-04-29", { topSetKg: 50, topSetReps: 1, backoffKg: 0, backoffReps: 0 }),
          makeEntry("Supino reto barra", "2026-04-22", { topSetKg: 50, topSetReps: 1, backoffKg: 0, backoffReps: 0 }),
          makeEntry("Supino reto barra", "2026-04-15", { topSetKg: 50, topSetReps: 1, backoffKg: 0, backoffReps: 0 }),
          makeEntry("Supino reto barra", "2026-04-08", { topSetKg: 50, topSetReps: 1, backoffKg: 0, backoffReps: 0 }),
          makeEntry("Supino reto barra", "2026-04-01", { topSetKg: 50, topSetReps: 1, backoffKg: 0, backoffReps: 0 }),
          makeEntry("Supino reto barra", "2026-03-25", { topSetKg: 50, topSetReps: 1, backoffKg: 0, backoffReps: 0 }),
        ],
      });
      const result = calcVolumeLoad("week", 6);
      const peito = result.find((r) => r.musculo === "Peitoral");
      expect(peito?.volumeAtual).toBe(600);   // 6 × 100
      expect(peito?.volumeAnterior).toBe(300); // 6 × 50
    });

    it("dado fora do range atual mas dentro do range anterior é contabilizado como anterior", () => {
      setLogbook({
        "Supino reto barra": [
          makeEntry("Supino reto barra", "2026-06-10", { topSetKg: 100, topSetReps: 10, backoffKg: 0, backoffReps: 0 }),
          // W23 (Jun 3) com weeks=1 seria anterior, com weeks=2 é atual
          makeEntry("Supino reto barra", "2026-06-03", { topSetKg: 80, topSetReps: 10, backoffKg: 0, backoffReps: 0 }),
        ],
      });
      // Com weeks=1: Jun 3 é periodo anterior
      const r1 = calcVolumeLoad("week", 1);
      const p1 = r1.find((r) => r.musculo === "Peitoral");
      expect(p1?.volumeAtual).toBe(1000);
      expect(p1?.volumeAnterior).toBe(800);

      // Com weeks=2: Jun 3 é parte do periodo atual
      const r2 = calcVolumeLoad("week", 2);
      const p2 = r2.find((r) => r.musculo === "Peitoral");
      expect(p2?.volumeAtual).toBe(1800);
      expect(p2?.volumeAnterior).toBe(0);
    });

    it("delta é calculado corretamente com volumes agregados", () => {
      setLogbook({
        "Supino reto barra": [
          makeEntry("Supino reto barra", "2026-06-10", { topSetKg: 100, topSetReps: 10, backoffKg: 0, backoffReps: 0 }),
          makeEntry("Supino reto barra", "2026-06-03", { topSetKg: 100, topSetReps: 10, backoffKg: 0, backoffReps: 0 }),
          makeEntry("Supino reto barra", "2026-05-27", { topSetKg: 50, topSetReps: 10, backoffKg: 0, backoffReps: 0 }),
          makeEntry("Supino reto barra", "2026-05-20", { topSetKg: 50, topSetReps: 10, backoffKg: 0, backoffReps: 0 }),
        ],
      });
      const result = calcVolumeLoad("week", 2);
      const peito = result.find((r) => r.musculo === "Peitoral");
      // Atual: 2000, Anterior: 1000 → delta = +100%
      expect(peito?.delta).toBe(100);
    });

    it("series são acumuladas de todas as semanas do range", () => {
      setLogbook({
        "Supino reto barra": [
          makeEntry("Supino reto barra", "2026-06-10", { topSetKg: 100, topSetReps: 10, backoffKg: 85, backoffReps: 12 }),
          makeEntry("Supino reto barra", "2026-06-03", { topSetKg: 100, topSetReps: 10, backoffKg: 85, backoffReps: 12 }),
        ],
      });
      const result = calcVolumeLoad("week", 2);
      const peito = result.find((r) => r.musculo === "Peitoral");
      // 2 series por registro × 2 semanas = 4 séries
      expect(peito?.seriesAtual).toBe(4);
    });

    it("weeks param é ignorado quando granularity é month", () => {
      setLogbook({
        "Supino reto barra": [
          makeEntry("Supino reto barra", "2026-06-10", { topSetKg: 100, topSetReps: 10, backoffKg: 0, backoffReps: 0 }),
        ],
      });
      const r1 = calcVolumeLoad("month", 1);
      const r3 = calcVolumeLoad("month", 3);
      const p1 = r1.find((r) => r.musculo === "Peitoral");
      const p3 = r3.find((r) => r.musculo === "Peitoral");
      expect(p1?.volumeAtual).toBe(p3?.volumeAtual);
      expect(p1?.volumeAnterior).toBe(p3?.volumeAnterior);
    });

    it("dado fora de ambos os períodos não é contabilizado", () => {
      setLogbook({
        "Supino reto barra": [
          makeEntry("Supino reto barra", "2026-06-10", { topSetKg: 100, topSetReps: 10, backoffKg: 0, backoffReps: 0 }),
          // Janeiro está bem fora do range de 2 semanas
          makeEntry("Supino reto barra", "2026-01-15", { topSetKg: 200, topSetReps: 10, backoffKg: 0, backoffReps: 0 }),
        ],
      });
      const result = calcVolumeLoad("week", 2);
      const peito = result.find((r) => r.musculo === "Peitoral");
      expect(peito?.volumeAtual).toBe(1000);
      expect(peito?.volumeAnterior).toBe(0);
    });

    it("múltiplos músculos são calculados independentemente com weeks=3", () => {
      setLogbook({
        "Supino reto barra": [
          makeEntry("Supino reto barra", "2026-06-10", { topSetKg: 100, topSetReps: 5, backoffKg: 0, backoffReps: 0 }),
          makeEntry("Supino reto barra", "2026-06-03", { topSetKg: 100, topSetReps: 5, backoffKg: 0, backoffReps: 0 }),
          makeEntry("Supino reto barra", "2026-05-27", { topSetKg: 100, topSetReps: 5, backoffKg: 0, backoffReps: 0 }),
        ],
        "Remada peito apoiado": [
          makeEntry("Remada peito apoiado", "2026-06-10", { topSetKg: 80, topSetReps: 8, backoffKg: 0, backoffReps: 0 }),
          makeEntry("Remada peito apoiado", "2026-06-03", { topSetKg: 80, topSetReps: 8, backoffKg: 0, backoffReps: 0 }),
          makeEntry("Remada peito apoiado", "2026-05-27", { topSetKg: 80, topSetReps: 8, backoffKg: 0, backoffReps: 0 }),
        ],
      });
      const result = calcVolumeLoad("week", 3);
      const peito = result.find((r) => r.musculo === "Peitoral");
      const costas = result.find((r) => r.musculo === "Costas");
      expect(peito?.volumeAtual).toBe(1500);  // 3 × 500
      expect(costas?.volumeAtual).toBe(1920); // 3 × 640
    });
  });

  // ── calcVolumeLoadPerWeek — comparativo semana a semana ──────────────────

  describe("calcVolumeLoadPerWeek — comparativo semana a semana", () => {
    beforeEach(() => {
      localStorage.clear();
    });

    // DATA_FIXA = 2026-06-10 (quarta)
    // calcVolumeLoadPerWeek(3) → weekSlots (oldest first):
    //   [0] W22: Mon 25/05, label "25/05"
    //   [1] W23: Mon 01/06, label "01/06"
    //   [2] W24: Mon 08/06, label "08/06"

    it("retorna array vazio quando nao ha dados", () => {
      expect(calcVolumeLoadPerWeek(3)).toEqual([]);
    });

    it("retorna 3 semanas com volumes individuais para weeks=3", () => {
      setLogbook({
        "Supino reto barra": [
          makeEntry("Supino reto barra", "2026-06-10", { topSetKg: 100, topSetReps: 10, backoffKg: 0, backoffReps: 0 }), // W24
          makeEntry("Supino reto barra", "2026-06-03", { topSetKg: 80, topSetReps: 10, backoffKg: 0, backoffReps: 0 }),  // W23
          makeEntry("Supino reto barra", "2026-05-27", { topSetKg: 60, topSetReps: 10, backoffKg: 0, backoffReps: 0 }),  // W22
        ],
      });
      const result = calcVolumeLoadPerWeek(3);
      const peito = result.find((r) => r.musculo === "Peitoral");
      expect(peito).toBeDefined();
      expect(peito!.semanas).toHaveLength(3);
      expect(peito!.semanas[0].volume).toBe(600);  // W22 oldest
      expect(peito!.semanas[1].volume).toBe(800);  // W23
      expect(peito!.semanas[2].volume).toBe(1000); // W24 newest
    });

    it("labels mostram DD/MM da segunda-feira de cada semana", () => {
      setLogbook({
        "Supino reto barra": [
          makeEntry("Supino reto barra", "2026-06-10", { topSetKg: 100, topSetReps: 5, backoffKg: 0, backoffReps: 0 }),
        ],
      });
      const result = calcVolumeLoadPerWeek(3);
      const peito = result.find((r) => r.musculo === "Peitoral");
      expect(peito!.semanas[0].label).toBe("25/05"); // Mon W22
      expect(peito!.semanas[1].label).toBe("01/06"); // Mon W23
      expect(peito!.semanas[2].label).toBe("08/06"); // Mon W24
    });

    it("semanas sem dados mostram volume 0", () => {
      setLogbook({
        "Supino reto barra": [
          makeEntry("Supino reto barra", "2026-06-10", { topSetKg: 100, topSetReps: 10, backoffKg: 0, backoffReps: 0 }), // W24 only
        ],
      });
      const result = calcVolumeLoadPerWeek(3);
      const peito = result.find((r) => r.musculo === "Peitoral");
      expect(peito!.semanas[0].volume).toBe(0);    // W22 sem dados
      expect(peito!.semanas[1].volume).toBe(0);    // W23 sem dados
      expect(peito!.semanas[2].volume).toBe(1000); // W24 com dados
    });

    it("delta é calculado entre as 2 últimas semanas (newest vs second-newest)", () => {
      setLogbook({
        "Supino reto barra": [
          makeEntry("Supino reto barra", "2026-06-10", { topSetKg: 100, topSetReps: 10, backoffKg: 0, backoffReps: 0 }), // W24: 1000
          makeEntry("Supino reto barra", "2026-06-03", { topSetKg: 50, topSetReps: 10, backoffKg: 0, backoffReps: 0 }),  // W23: 500
          makeEntry("Supino reto barra", "2026-05-27", { topSetKg: 200, topSetReps: 10, backoffKg: 0, backoffReps: 0 }), // W22: 2000
        ],
      });
      const result = calcVolumeLoadPerWeek(3);
      const peito = result.find((r) => r.musculo === "Peitoral");
      // delta = (1000 - 500) / 500 * 100 = +100%
      expect(peito!.delta).toBe(100);
    });

    it("delta é 0 quando segunda semana mais recente tem volume 0", () => {
      setLogbook({
        "Supino reto barra": [
          makeEntry("Supino reto barra", "2026-06-10", { topSetKg: 100, topSetReps: 10, backoffKg: 0, backoffReps: 0 }), // W24
          // W23 sem dados → prev = 0
        ],
      });
      const result = calcVolumeLoadPerWeek(3);
      const peito = result.find((r) => r.musculo === "Peitoral");
      expect(peito!.delta).toBe(0);
    });

    it("seriesAtual vem da semana mais recente", () => {
      setLogbook({
        "Supino reto barra": [
          makeEntry("Supino reto barra", "2026-06-10", { topSetKg: 100, topSetReps: 7, backoffKg: 85, backoffReps: 12 }), // W24: 2 series
          makeEntry("Supino reto barra", "2026-06-03", { topSetKg: 100, topSetReps: 7, backoffKg: 85, backoffReps: 12, seriesValidas: 3, extraKg: 80, extraReps: 10 }), // W23: 3 series
        ],
      });
      const result = calcVolumeLoadPerWeek(2);
      const peito = result.find((r) => r.musculo === "Peitoral");
      expect(peito!.seriesAtual).toBe(2); // W24 = 2 series
    });

    it("6 semanas retorna 6 slots com volumes individuais", () => {
      setLogbook({
        "Supino reto barra": [
          makeEntry("Supino reto barra", "2026-06-10", { topSetKg: 60, topSetReps: 10, backoffKg: 0, backoffReps: 0 }), // W24
          makeEntry("Supino reto barra", "2026-06-03", { topSetKg: 50, topSetReps: 10, backoffKg: 0, backoffReps: 0 }), // W23
          makeEntry("Supino reto barra", "2026-05-27", { topSetKg: 40, topSetReps: 10, backoffKg: 0, backoffReps: 0 }), // W22
          makeEntry("Supino reto barra", "2026-05-20", { topSetKg: 30, topSetReps: 10, backoffKg: 0, backoffReps: 0 }), // W21
          makeEntry("Supino reto barra", "2026-05-13", { topSetKg: 20, topSetReps: 10, backoffKg: 0, backoffReps: 0 }), // W20
          makeEntry("Supino reto barra", "2026-05-06", { topSetKg: 10, topSetReps: 10, backoffKg: 0, backoffReps: 0 }), // W19
        ],
      });
      const result = calcVolumeLoadPerWeek(6);
      const peito = result.find((r) => r.musculo === "Peitoral");
      expect(peito!.semanas).toHaveLength(6);
      expect(peito!.semanas[0].volume).toBe(100);  // W19 oldest
      expect(peito!.semanas[1].volume).toBe(200);  // W20
      expect(peito!.semanas[2].volume).toBe(300);  // W21
      expect(peito!.semanas[3].volume).toBe(400);  // W22
      expect(peito!.semanas[4].volume).toBe(500);  // W23
      expect(peito!.semanas[5].volume).toBe(600);  // W24 newest
    });

    it("múltiplos músculos aparecem com dados individuais por semana", () => {
      setLogbook({
        "Supino reto barra": [
          makeEntry("Supino reto barra", "2026-06-10", { topSetKg: 100, topSetReps: 10, backoffKg: 0, backoffReps: 0 }),
        ],
        "Remada peito apoiado": [
          makeEntry("Remada peito apoiado", "2026-06-03", { topSetKg: 80, topSetReps: 8, backoffKg: 0, backoffReps: 0 }),
        ],
      });
      const result = calcVolumeLoadPerWeek(2);
      const peito = result.find((r) => r.musculo === "Peitoral");
      const costas = result.find((r) => r.musculo === "Costas");
      expect(peito).toBeDefined();
      expect(costas).toBeDefined();
      expect(peito!.semanas[1].volume).toBe(1000); // W24
      expect(peito!.semanas[0].volume).toBe(0);    // W23
      expect(costas!.semanas[0].volume).toBe(640); // W23
      expect(costas!.semanas[1].volume).toBe(0);   // W24
    });

    it("resultado é ordenado por volume da semana mais recente (decrescente)", () => {
      setLogbook({
        "Supino reto barra": [
          makeEntry("Supino reto barra", "2026-06-10", { topSetKg: 50, topSetReps: 10, backoffKg: 0, backoffReps: 0 }),
        ],
        "Remada peito apoiado": [
          makeEntry("Remada peito apoiado", "2026-06-10", { topSetKg: 100, topSetReps: 10, backoffKg: 0, backoffReps: 0 }),
        ],
      });
      const result = calcVolumeLoadPerWeek(2);
      expect(result[0].musculo).toBe("Costas");   // 1000 > 500
      expect(result[1].musculo).toBe("Peitoral");
    });

    it("dados legacy (dadosTreino) são classificados por semana corretamente", () => {
      setDb({
        "Supino reto barra": {
          UA: {
            data: "10/06/2026",
            pesos: ["100"],
            reps: ["10"],
            exercicio: "Supino reto barra",
          },
          UB: {
            data: "03/06/2026",
            pesos: ["80"],
            reps: ["10"],
            exercicio: "Supino reto barra",
          },
        },
      });
      const result = calcVolumeLoadPerWeek(2);
      const peito = result.find((r) => r.musculo === "Peitoral");
      expect(peito!.semanas[0].volume).toBe(800);  // W23
      expect(peito!.semanas[1].volume).toBe(1000); // W24
    });

    it("clusterSeries RP é computado por semana individual", () => {
      localStorage.setItem("logbook", JSON.stringify({
        "Supino reto barra": [{
          exercicio: "Supino reto barra",
          treinoId: "UA",
          data: "10/06/2026",
          dataTs: new Date("2026-06-10T12:00:00").getTime(),
          topSetKg: 0,
          topSetReps: 0,
          topSetFaixaMin: 5,
          topSetFaixaMax: 9,
          topSetBateuTeto: false,
          backoffKg: 0,
          backoffReps: 0,
          backoffFaixaMin: 9,
          backoffFaixaMax: 15,
          seriesValidas: 2,
          progrediu: false,
          tecnica: "RP",
          clusterSeries: [
            { kg: 80, reps: 10 },
            { kg: 80, reps: 8 },
          ],
        }],
      }));
      const result = calcVolumeLoadPerWeek(2);
      const peito = result.find((r) => r.musculo === "Peitoral");
      // 80*10 + 80*8 = 800 + 640 = 1440
      expect(peito!.semanas[1].volume).toBe(1440); // W24
      expect(peito!.semanas[1].series).toBe(1);    // 1 série cluster = 1 série válida
      expect(peito!.semanas[0].volume).toBe(0);    // W23 sem dados
    });

    it("dado fora do range de semanas é ignorado", () => {
      setLogbook({
        "Supino reto barra": [
          makeEntry("Supino reto barra", "2026-06-10", { topSetKg: 100, topSetReps: 10, backoffKg: 0, backoffReps: 0 }),
          makeEntry("Supino reto barra", "2026-01-15", { topSetKg: 200, topSetReps: 10, backoffKg: 0, backoffReps: 0 }), // fora
        ],
      });
      const result = calcVolumeLoadPerWeek(2);
      const peito = result.find((r) => r.musculo === "Peitoral");
      expect(peito!.semanas[0].volume).toBe(0);    // W23
      expect(peito!.semanas[1].volume).toBe(1000); // W24
    });
  });

  // ── calcStreakSemanas — contagem de semanas consecutivas ─────────────────

  describe("calcStreakSemanas — contagem de semanas consecutivas", () => {
    beforeEach(() => {
      localStorage.clear();
    });

    it("retorna 0 quando logbook está vazio", () => {
      expect(calcStreakSemanas()).toBe(0);
    });

    it("retorna 1 quando há apenas 1 semana de treino (esta semana)", () => {
      setLogbook({
        "Supino reto barra": [makeEntry("Supino reto barra", "2026-06-10")],
      });
      expect(calcStreakSemanas()).toBe(1);
    });

    it("retorna 3 para 3 semanas consecutivas", () => {
      setLogbook({
        "Supino reto barra": [
          makeEntry("Supino reto barra", "2026-06-10"), // W24
          makeEntry("Supino reto barra", "2026-06-03"), // W23
          makeEntry("Supino reto barra", "2026-05-27"), // W22
        ],
      });
      expect(calcStreakSemanas()).toBe(3);
    });

    it("para de contar quando há gap de uma semana sem treino", () => {
      // W24, W23, W22 presentes; W21 ausente; W20, W19 presentes
      setLogbook({
        "Supino reto barra": [
          makeEntry("Supino reto barra", "2026-06-10"), // W24
          makeEntry("Supino reto barra", "2026-06-03"), // W23
          makeEntry("Supino reto barra", "2026-05-27"), // W22
          // W21 (2026-05-20) ausente → streak para aqui
          makeEntry("Supino reto barra", "2026-05-13"), // W20
          makeEntry("Supino reto barra", "2026-05-06"), // W19
        ],
      });
      expect(calcStreakSemanas()).toBe(3);
    });

    it("retorna 10 para 10 semanas consecutivas (limiar do banner de deload)", () => {
      setLogbook({
        "Supino reto barra": SEMANAS_10.map((d) =>
          makeEntry("Supino reto barra", d)
        ),
      });
      expect(calcStreakSemanas()).toBe(10);
    });

    it("retorna 9 para 9 semanas consecutivas (abaixo do limiar)", () => {
      const semanas9 = SEMANAS_10.slice(0, 9); // W16–W24
      setLogbook({
        "Supino reto barra": semanas9.map((d) =>
          makeEntry("Supino reto barra", d)
        ),
      });
      expect(calcStreakSemanas()).toBe(9);
    });

    it("multiplos exercicios na mesma semana contam como 1 semana", () => {
      setLogbook({
        "Supino reto barra": [makeEntry("Supino reto barra", "2026-06-10")],
        "Crossover braço estendido": [makeEntry("Crossover braço estendido", "2026-06-11")],
        "Remada peito apoiado": [makeEntry("Remada peito apoiado", "2026-06-09")],
      });
      expect(calcStreakSemanas()).toBe(1);
    });
  });

  // ── calcEstagnadoMusculo — badge de estagnação ──────────────────────────

  describe("calcEstagnadoMusculo — badge de estagnação (RG9)", () => {
    beforeEach(() => {
      localStorage.clear();
    });

    it("retorna false quando logbook está vazio", () => {
      expect(calcEstagnadoMusculo("Peitoral")).toBe(false);
    });

    it("retorna false quando apenas 1 exercicio do grupo tem 4 sessoes estagnadas", () => {
      // Precisa de >= 2 exercícios estagnados no grupo
      setLogbook({
        "Supino reto barra": [
          makeEntry("Supino reto barra", "2026-06-10", { progrediu: false, topSetBateuTeto: false }),
          makeEntry("Supino reto barra", "2026-06-03", { progrediu: false, topSetBateuTeto: false }),
          makeEntry("Supino reto barra", "2026-05-27", { progrediu: false, topSetBateuTeto: false }),
          makeEntry("Supino reto barra", "2026-05-20", { progrediu: false, topSetBateuTeto: false }),
        ],
      });
      expect(calcEstagnadoMusculo("Peitoral")).toBe(false);
    });

    it("retorna true quando 2 exercicios do grupo têm >= 4 sessoes consecutivas sem progressão", () => {
      setLogbook({
        "Supino reto barra": [
          makeEntry("Supino reto barra", "2026-06-10", { progrediu: false, topSetBateuTeto: false }),
          makeEntry("Supino reto barra", "2026-06-03", { progrediu: false, topSetBateuTeto: false }),
          makeEntry("Supino reto barra", "2026-05-27", { progrediu: false, topSetBateuTeto: false }),
          makeEntry("Supino reto barra", "2026-05-20", { progrediu: false, topSetBateuTeto: false }),
        ],
        "Crossover braço estendido": [
          makeEntry("Crossover braço estendido", "2026-06-10", { progrediu: false, topSetBateuTeto: false }),
          makeEntry("Crossover braço estendido", "2026-06-03", { progrediu: false, topSetBateuTeto: false }),
          makeEntry("Crossover braço estendido", "2026-05-27", { progrediu: false, topSetBateuTeto: false }),
          makeEntry("Crossover braço estendido", "2026-05-20", { progrediu: false, topSetBateuTeto: false }),
        ],
      });
      expect(calcEstagnadoMusculo("Peitoral")).toBe(true);
    });

    it("sessão com topSetBateuTeto=true não conta como estagnação", () => {
      // O exercício bateu teto → não é estagnação, é limitação de faixa
      setLogbook({
        "Supino reto barra": [
          makeEntry("Supino reto barra", "2026-06-10", { progrediu: false, topSetBateuTeto: true }),
          makeEntry("Supino reto barra", "2026-06-03", { progrediu: false, topSetBateuTeto: true }),
          makeEntry("Supino reto barra", "2026-05-27", { progrediu: false, topSetBateuTeto: true }),
          makeEntry("Supino reto barra", "2026-05-20", { progrediu: false, topSetBateuTeto: true }),
        ],
        "Crossover braço estendido": [
          makeEntry("Crossover braço estendido", "2026-06-10", { progrediu: false, topSetBateuTeto: true }),
          makeEntry("Crossover braço estendido", "2026-06-03", { progrediu: false, topSetBateuTeto: true }),
          makeEntry("Crossover braço estendido", "2026-05-27", { progrediu: false, topSetBateuTeto: true }),
          makeEntry("Crossover braço estendido", "2026-05-20", { progrediu: false, topSetBateuTeto: true }),
        ],
      });
      expect(calcEstagnadoMusculo("Peitoral")).toBe(false);
    });

    it("sequência de estagnação é quebrada por sessão com progrediu=true", () => {
      // Apenas 3 sessões consecutivas estagnadas — insuficiente.
      // progrediu é deduzido (carga do Top Set acima da do treino anterior), então
      // a progressão de 20/05 vem de um treino mais leve em 13/05.
      setLogbook({
        "Supino reto barra": [
          makeEntry("Supino reto barra", "2026-06-10", { progrediu: false, topSetBateuTeto: false }),
          makeEntry("Supino reto barra", "2026-06-03", { progrediu: false, topSetBateuTeto: false }),
          makeEntry("Supino reto barra", "2026-05-27", { progrediu: false, topSetBateuTeto: false }),
          makeEntry("Supino reto barra", "2026-05-20", { progrediu: true,  topSetBateuTeto: false }), // quebra sequência
          makeEntry("Supino reto barra", "2026-05-13", { topSetKg: 95, progrediu: false, topSetBateuTeto: false }),
        ],
        "Crossover braço estendido": [
          makeEntry("Crossover braço estendido", "2026-06-10", { progrediu: false, topSetBateuTeto: false }),
          makeEntry("Crossover braço estendido", "2026-06-03", { progrediu: false, topSetBateuTeto: false }),
          makeEntry("Crossover braço estendido", "2026-05-27", { progrediu: false, topSetBateuTeto: false }),
          makeEntry("Crossover braço estendido", "2026-05-20", { progrediu: true,  topSetBateuTeto: false }),
          makeEntry("Crossover braço estendido", "2026-05-13", { topSetKg: 95, progrediu: false, topSetBateuTeto: false }),
        ],
      });
      expect(calcEstagnadoMusculo("Peitoral")).toBe(false);
    });

    it("retorna false para musculo sem exercicios no logbook", () => {
      setLogbook({
        "Supino reto barra": [
          makeEntry("Supino reto barra", "2026-06-10", { progrediu: false, topSetBateuTeto: false }),
        ],
      });
      expect(calcEstagnadoMusculo("Costas")).toBe(false);
    });
  });

  // ── calcQuedaCargaMusculo — badge de queda de carga ──────────────────────

  describe("calcQuedaCargaMusculo — badge de queda de carga (RG10)", () => {
    beforeEach(() => {
      localStorage.clear();
    });

    it("retorna false quando logbook está vazio", () => {
      expect(calcQuedaCargaMusculo("Peitoral")).toBe(false);
    });

    it("retorna false quando apenas 1 exercicio do grupo tem queda de tonnage", () => {
      // Apenas Supino cai; Crossover sobe → não atinge limiar de 2
      setLogbook({
        "Supino reto barra": [
          makeEntry("Supino reto barra", "2026-06-10", { topSetKg: 90,  topSetReps: 7 }), // atual: 630
          makeEntry("Supino reto barra", "2026-06-03", { topSetKg: 100, topSetReps: 7 }), // anterior: 700
        ],
        "Crossover braço estendido": [
          makeEntry("Crossover braço estendido", "2026-06-10", { topSetKg: 25, topSetReps: 12 }), // atual: 300
          makeEntry("Crossover braço estendido", "2026-06-03", { topSetKg: 20, topSetReps: 12 }), // anterior: 240
        ],
      });
      expect(calcQuedaCargaMusculo("Peitoral")).toBe(false);
    });

    it("retorna true quando 2 exercicios do grupo têm tonnage menor na semana atual", () => {
      setLogbook({
        "Supino reto barra": [
          makeEntry("Supino reto barra", "2026-06-10", { topSetKg: 90,  topSetReps: 7 }), // atual: 630
          makeEntry("Supino reto barra", "2026-06-03", { topSetKg: 100, topSetReps: 7 }), // anterior: 700
        ],
        "Crossover braço estendido": [
          makeEntry("Crossover braço estendido", "2026-06-10", { topSetKg: 18, topSetReps: 12 }), // atual: 216
          makeEntry("Crossover braço estendido", "2026-06-03", { topSetKg: 25, topSetReps: 12 }), // anterior: 300
        ],
      });
      expect(calcQuedaCargaMusculo("Peitoral")).toBe(true);
    });

    it("retorna false quando tonnage é igual (sem queda)", () => {
      setLogbook({
        "Supino reto barra": [
          makeEntry("Supino reto barra", "2026-06-10", { topSetKg: 100, topSetReps: 7 }),
          makeEntry("Supino reto barra", "2026-06-03", { topSetKg: 100, topSetReps: 7 }),
        ],
        "Crossover braço estendido": [
          makeEntry("Crossover braço estendido", "2026-06-10", { topSetKg: 25, topSetReps: 12 }),
          makeEntry("Crossover braço estendido", "2026-06-03", { topSetKg: 25, topSetReps: 12 }),
        ],
      });
      expect(calcQuedaCargaMusculo("Peitoral")).toBe(false);
    });

    it("retorna false quando nao ha dados do periodo anterior para comparar", () => {
      // Só tem dado desta semana — sem anterior para comparar
      setLogbook({
        "Supino reto barra": [
          makeEntry("Supino reto barra", "2026-06-10", { topSetKg: 90, topSetReps: 7 }),
        ],
        "Crossover braço estendido": [
          makeEntry("Crossover braço estendido", "2026-06-10", { topSetKg: 18, topSetReps: 12 }),
        ],
      });
      expect(calcQuedaCargaMusculo("Peitoral")).toBe(false);
    });

    it("usa a ultima sessao do periodo quando ha multiplos registros", () => {
      // Duas entradas na semana atual para Supino: a mais recente (Jun 11) é menor
      setLogbook({
        "Supino reto barra": [
          makeEntry("Supino reto barra", "2026-06-09", { topSetKg: 100, topSetReps: 7 }), // atual mas mais antigo
          makeEntry("Supino reto barra", "2026-06-11", { topSetKg: 90,  topSetReps: 7 }), // atual e mais recente
          makeEntry("Supino reto barra", "2026-06-03", { topSetKg: 95,  topSetReps: 7 }), // anterior: 665
        ],
        "Crossover braço estendido": [
          makeEntry("Crossover braço estendido", "2026-06-10", { topSetKg: 18, topSetReps: 12 }), // atual: 216
          makeEntry("Crossover braço estendido", "2026-06-03", { topSetKg: 25, topSetReps: 12 }), // anterior: 300
        ],
      });
      // Supino mais recente = 90*7 = 630 < 95*7 = 665 → queda ✓
      // Crossover = 216 < 300 → queda ✓
      expect(calcQuedaCargaMusculo("Peitoral")).toBe(true);
    });
  });
});

describe("VolumeLoadCalc — 4 séries válidas no logbook", () => {
  beforeEach(() => localStorage.clear());

  it("soma as 4 séries no volume e na contagem de séries", () => {
    localStorage.setItem("logbook", JSON.stringify({
      "Supino reto barra": [{
        exercicio: "Supino reto barra", treinoId: "UA", data: "10/06/2026",
        dataTs: new Date("2026-06-10T10:00:00").getTime(),
        topSetKg: 100, topSetReps: 6, topSetFaixaMin: 5, topSetFaixaMax: 9, topSetBateuTeto: false,
        backoffKg: 100, backoffReps: 5, backoffFaixaMin: 5, backoffFaixaMax: 9,
        seriesValidas: 4, extraKg: 100, extraReps: 5, serie4Kg: 100, serie4Reps: 4,
        progrediu: false,
      }],
    }));
    const peito = calcVolumeLoad().find((r) => r.musculo === "Peitoral");
    expect(peito?.volumeAtual).toBe(600 + 500 + 500 + 400);
    expect(peito?.seriesAtual).toBe(4);
  });

  describe("Deload e séries não feitas (EF_04 RG11/RG12)", () => {
    const entrada = (exercicio: string, iso: string, over: Record<string, unknown> = {}) => ({
      exercicio, treinoId: "UA", data: iso.split("-").reverse().join("/"), dataTs: new Date(`${iso}T10:00:00`).getTime(),
      topSetKg: 100, topSetReps: 6, topSetFaixaMin: 5, topSetFaixaMax: 9, topSetBateuTeto: false,
      backoffKg: 100, backoffReps: 5, backoffFaixaMin: 5, backoffFaixaMax: 9,
      seriesValidas: 3, extraKg: 90, extraReps: 10, progrediu: false, ...over,
    });
    const gravar = (lb: Record<string, unknown[]>) => localStorage.setItem("logbook", JSON.stringify(lb));
    const peito = () => calcVolumeLoad().find((r) => r.musculo === "Peitoral");
    const DOIS = ["Supino reto barra", "Crossover braço estendido"];
    const nosDois = (f: (ex: string) => unknown[]) => Object.fromEntries(DOIS.map((ex) => [ex, f(ex)]));

    it("deload conta só o Top Set 1 e marca o músculo", () => {
      gravar({ [DOIS[0]!]: [entrada(DOIS[0]!, "2026-06-10", { isDeload: true })] });
      expect(peito()).toMatchObject({ volumeAtual: 600, seriesAtual: 1, temDeload: true });
    });

    it("sem deload no período atual o músculo não é marcado", () => {
      gravar({ [DOIS[0]!]: [entrada(DOIS[0]!, "2026-06-10"), entrada(DOIS[0]!, "2026-06-03", { isDeload: true })] });
      expect(peito()?.temDeload).toBe(false);
    });

    it("comparativo semanal marca o deload da semana mais recente", () => {
      gravar({ [DOIS[0]!]: [entrada(DOIS[0]!, "2026-06-10", { isDeload: true })] });
      expect(calcVolumeLoadPerWeek(2).find((r) => r.musculo === "Peitoral")?.temDeload).toBe(true);
    });

    it("3 válidas com o Back-off sem reps conta 2 séries", () => {
      gravar({ [DOIS[0]!]: [entrada(DOIS[0]!, "2026-06-10", { extraReps: 0 })] });
      expect(peito()).toMatchObject({ volumeAtual: 1100, seriesAtual: 2 });
    });

    it("deload não gera queda de carga", () => {
      gravar(nosDois((ex) => [entrada(ex, "2026-06-10", { topSetKg: 60, isDeload: true }), entrada(ex, "2026-06-03")]));
      expect(calcQuedaCargaMusculo("Peitoral")).toBe(false);
    });

    it("deload não conta como sessão estagnada", () => {
      const datas = ["2026-06-10", "2026-06-03", "2026-05-27"];
      gravar(nosDois((ex) => [...datas.map((d) => entrada(ex, d)), entrada(ex, "2026-06-11", { isDeload: true })]));
      expect(calcEstagnadoMusculo("Peitoral")).toBe(false);
    });
  });

  describe("Cluster Set equivale a série direta (EF_02 RG16, EF_04 RG13)", () => {
    const cluster = (clusterSeries: { kg: number; reps: number }[], clusterSeries2?: { kg: number; reps: number }[]) => ({
      exercicio: "Elevação lateral livre", treinoId: "UB", data: "10/06/2026", dataTs: new Date("2026-06-10T12:00:00").getTime(),
      topSetKg: 0, topSetReps: 0, topSetFaixaMin: 8, topSetFaixaMax: 12, topSetBateuTeto: false,
      backoffKg: 0, backoffReps: 0, backoffFaixaMin: 8, backoffFaixaMax: 12, seriesValidas: 2, progrediu: false,
      tecnica: "RP", clusterSeries, ...(clusterSeries2 && { clusterSeries2 }),
    });
    const ombro = (registro: ReturnType<typeof cluster>) => {
      localStorage.setItem("logbook", JSON.stringify({ "Elevação lateral livre": [registro] }));
      return calcVolumeLoad().find((r) => r.musculo === "Ombro");
    };

    it("3 blocos de 16 kg × 3 = 144 kg·reps e 1 série válida", () => {
      expect(ombro(cluster([{ kg: 16, reps: 3 }, { kg: 16, reps: 3 }, { kg: 16, reps: 3 }]))).toMatchObject({ volumeAtual: 144, seriesAtual: 1 });
    });

    it("bloco vazio no meio não quebra a soma", () => {
      expect(ombro(cluster([{ kg: 16, reps: 3 }, { kg: 0, reps: 0 }, { kg: 16, reps: 3 }]))).toMatchObject({ volumeAtual: 96, seriesAtual: 1 });
    });

    it("duas séries (3+3+3 e 3+2+2) = 2 séries válidas e 256 kg·reps", () => {
      expect(ombro(cluster(
        [{ kg: 16, reps: 3 }, { kg: 16, reps: 3 }, { kg: 16, reps: 3 }],
        [{ kg: 16, reps: 3 }, { kg: 16, reps: 2 }, { kg: 16, reps: 2 }],
      ))).toMatchObject({ volumeAtual: 256, seriesAtual: 2 });
    });

    it("registro antigo com 6 blocos continua 1 série", () => {
      expect(ombro(cluster(Array.from({ length: 6 }, () => ({ kg: 10, reps: 4 }))))).toMatchObject({ volumeAtual: 240, seriesAtual: 1 });
    });
  });
});
