import { useEffect, useMemo, useState } from "react";
import { Gauge } from "lucide-react";
import {
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TooltipContentProps } from "recharts/types/component/Tooltip";
import type { NameType, Payload, ValueType } from "recharts/types/component/DefaultTooltipContent";

import {
  ChartBox,
  Container,
  Content,
  FiltersRow,
  Header,
  Panel,
  PanelsGrid,
  PanelTitle,
  SelectLabel,
  Title,
  TooltipBox,
} from "./styles";

import { NativeSelect } from "../ui/NativeSelect";
import { carregarLogbookCompleto } from "../../utils/storage";
import { linhasClusterDoRegistro } from "../../utils/cluster";
import { rotuloEsforco } from "../../utils/esforco";
import { getCutoffTs, TIME_INTERVAL_OPTIONS, type TimeInterval } from "../../utils/timeFilter";
import { calcEpley, estimar1RM, extractReferenceBlock } from "../../utils/epleyCalc";
import type { RegistroExercicio } from "../../types/TrainingData";

const GOLD = "#D4AF37";
const BLUE = "#5470C6";
const GREEN = "#16a34a";
const RED = "#dc2626";
const PURPLE = "#a78bfa";
/** Azul do sistema: Cluster Set sem cor nova (RG10). */
const AZUL_CLUSTER = "#2962FF";
const AZUL_CLUSTER_TEXTO = "#93b4ff";

const losango = (cx: number, cy: number, r: number) => `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`;

interface ChartPoint {
  ts: number;
  data: string;
  rm1: number;
  rm1Rpe: number | null; // 1RM pelo esforço (só quando o Top Set tem RPE)
  rm1RpeAproximado: boolean;
  rpe: number | undefined;
  peso: number;
  reps: number;
  tecnica: "RP" | null;
  isPr: boolean;
  isDeload: boolean;
  /** Linhas do tooltip quando a sessão foi em Cluster Set (vazio nas demais, RG10). */
  cluster: string[];
  /** Cluster em outra série: só no tooltip, o ponto segue normal (EF_02 seção 6, R4). */
  clusterOutras: string[];
}

function buildChartPoints(registros: RegistroExercicio[]): ChartPoint[] {
  const points: ChartPoint[] = registros
    .filter((r) => r.dataTs > 0) // 0 = data inválida
    .map((r) => {
      const ref = extractReferenceBlock(r);
      if (!ref || ref.peso <= 0) return null;
      const esforco = estimar1RM(ref.peso, ref.reps, ref.rpe);
      return {
        ts: r.dataTs,
        data: r.data,
        rm1: calcEpley(ref.peso, ref.reps),
        rm1Rpe: esforco?.rm1 ?? null,
        rm1RpeAproximado: esforco?.aproximado ?? false,
        rpe: ref.rpe,
        peso: ref.peso,
        reps: ref.reps,
        tecnica: r.tecnica ?? null,
        isPr: false,
        isDeload: r.isDeload ?? false,
        cluster: linhasClusterDoRegistro(r).marca,
        clusterOutras: linhasClusterDoRegistro(r).outras,
      };
    })
    .filter((p): p is ChartPoint => p !== null)
    .sort((a, b) => a.ts - b.ts);

  // Mark PR points with running max
  let runningMax = 0;
  points.forEach((p) => {
    if (p.rm1 > runningMax) {
      p.isPr = runningMax > 0; // first point is baseline, not a "broken" PR
      runningMax = p.rm1;
    }
  });

  return points;
}

function formatarTick(ts: number): string {
  const d = new Date(ts);
  const dia = String(d.getDate()).padStart(2, "0");
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  return `${dia}/${mes}`;
}

export function TooltipPowerlift({ active, payload }: TooltipContentProps<ValueType, NameType>) {
  if (!active || !payload?.length) return null;
  const p = (payload[0] as Payload<ValueType, NameType>)?.payload as ChartPoint | undefined;
  if (!p) return null;

  return (
    <TooltipBox>
      <p><strong>{p.data}</strong></p>
      <p>1RM estimado: {p.rm1.toFixed(2)} kg</p>
      <p>Ref: {p.peso} kg × {p.reps} reps{p.rpe !== undefined && ` · ${rotuloEsforco(p.rpe, "RPE")}`}</p>
      {p.rm1Rpe !== null && (
        <p style={{ color: PURPLE }}>
          1RM pelo RPE: {p.rm1RpeAproximado && "≈ "}{p.rm1Rpe.toFixed(2)} kg
        </p>
      )}
      {[...p.cluster, ...(p.clusterOutras ?? [])].map((linha) => (
        <p key={linha} style={{ color: AZUL_CLUSTER_TEXTO, fontWeight: 600 }}>{linha}</p>
      ))}
      {p.isPr && <p style={{ color: GOLD, fontWeight: 700 }}>★ PR</p>}
      {p.isDeload && <p style={{ color: RED, fontWeight: 600 }}>⬇ Deload (1 série)</p>}
    </TooltipBox>
  );
}

// Ponto do gráfico: PR (RG7) prevalece sobre deload (RG8) e Cluster Set (RG10)
interface CustomDotProps { cx?: number; cy?: number; payload?: ChartPoint }
export function PontoPowerlift({ cx, cy, payload }: CustomDotProps) {
  if (!payload || cx === undefined || cy === undefined) return null;
  if (payload.isPr) {
    return (
      <g key={`pr-dot-${payload.ts}`}>
        <circle cx={cx} cy={cy} r={7} fill={GOLD} stroke="#fff" strokeWidth={1.5} />
        <text x={cx} y={cy - 12} textAnchor="middle" fill={GOLD} fontSize={10}>★</text>
      </g>
    );
  }
  if (payload.isDeload) {
    return (
      <circle key={`deload-dot-${payload.ts}`} cx={cx} cy={cy} r={5}
        fill="rgba(220,38,38,0.15)" stroke={RED} strokeWidth={1.5} />
    );
  }
  if (payload.cluster.length > 0) {
    return (
      <polygon key={`cluster-dot-${payload.ts}`} data-testid="ponto-cluster" points={losango(cx, cy, 6)}
        fill="rgba(41,98,255,0.15)" stroke={AZUL_CLUSTER} strokeWidth={1.5} />
    );
  }
  return <circle key={`dot-${payload.ts}`} cx={cx} cy={cy} r={3} fill={BLUE} />;
}

export const PowerliftingChart: React.FC = () => {
  const [intervalo, setIntervalo] = useState<TimeInterval>("1A");
  const [exercicioSelecionado, setExercicioSelecionado] = useState<string>("");
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handler);
    window.addEventListener("orientationchange", handler);
    return () => {
      window.removeEventListener("resize", handler);
      window.removeEventListener("orientationchange", handler);
    };
  }, []);

  const logbook = useMemo(() => carregarLogbookCompleto(), []);
  const exercicios = useMemo(() => Object.keys(logbook).sort((a, b) => a.localeCompare(b)), [logbook]);

  // Auto-select first exercise with data
  useEffect(() => {
    if (!exercicioSelecionado && exercicios.length > 0) {
      setExercicioSelecionado(exercicios[0] ?? "");
    }
  }, [exercicios, exercicioSelecionado]);

  const allPoints = useMemo<ChartPoint[]>(() => {
    if (!exercicioSelecionado) return [];
    const registros = logbook[exercicioSelecionado] ?? [];
    return buildChartPoints(registros);
  }, [exercicioSelecionado, logbook]);

  const nowTs = useMemo(
    () => (allPoints[allPoints.length - 1]?.ts ?? 0),
    [allPoints]
  );
  const cutoff = getCutoffTs(intervalo, nowTs);
  const filteredPoints = useMemo(
    () => allPoints.filter((p) => p.ts >= cutoff),
    [allPoints, cutoff]
  );

  // Absolute PR across all history (not just filtered period)
  const prAbsoluto = useMemo(
    () => allPoints.reduce((max, p) => Math.max(max, p.rm1), 0),
    [allPoints]
  );

  // Stats card
  const pontoAtual = filteredPoints[filteredPoints.length - 1];
  const rm1Atual = pontoAtual?.rm1 ?? null;
  const rm1Anterior = filteredPoints[filteredPoints.length - 2]?.rm1 ?? null;
  const variacao = rm1Atual !== null && rm1Anterior !== null ? rm1Atual - rm1Anterior : null;
  const sessoes = filteredPoints.length;
  const ultimoPrPonto = allPoints.reduce<ChartPoint | null>(
    (best, p) => (!best || p.rm1 > best.rm1 ? p : best),
    null
  );

  // Empty state
  if (exercicios.length === 0) {
    return (
      <Container>
        <Header>
          <Title>Gráfico Powerlifter</Title>
        </Header>
        <Content>
          <p data-testid="sem-dados" style={{ color: "#9ca3af", textAlign: "center", marginTop: 30 }}>
            Sem registros para listar.
          </p>
        </Content>
      </Container>
    );
  }

  const variacaoColor = variacao === null ? "#6b7280" : variacao > 0 ? GREEN : variacao < 0 ? RED : "#6b7280";
  const variacaoText =
    variacao === null ? "—" : variacao > 0 ? `+${variacao.toFixed(2)} kg` : `${variacao.toFixed(2)} kg`;

  const periodoOptions = TIME_INTERVAL_OPTIONS.filter((o) => o.value !== "Tudo");

  return (
    <Container>
      <Header>
        <Title>Gráfico Powerlifter</Title>
        <SelectLabel>Evolução do 1RM Estimado</SelectLabel>

        <FiltersRow data-testid="filtros-row">
          <NativeSelect
            variant="dark"
            value={exercicioSelecionado}
            onChange={setExercicioSelecionado}
            options={[
              { label: "Selecione um exercício...", value: "" },
              ...exercicios.map((ex) => ({ label: ex, value: ex })),
            ]}
          />

          {isMobile ? (
            // Chips para mobile
            <div data-testid="periodo-chips" style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
              {periodoOptions.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  data-testid={`chip-${o.value}`}
                  onClick={() => setIntervalo(o.value as TimeInterval)}
                  style={{
                    padding: "4px 10px",
                    borderRadius: 20,
                    border: "1px solid",
                    borderColor: intervalo === o.value ? GOLD : "#6b7280",
                    background: intervalo === o.value ? GOLD : "transparent",
                    color: intervalo === o.value ? "#000" : "#e5e7eb",
                    fontSize: 12,
                    cursor: "pointer",
                  }}
                >
                  {o.label}
                </button>
              ))}
            </div>
          ) : (
            // Select para desktop
            <NativeSelect
              data-testid="periodo-select"
              label="Período"
              variant="dark"
              value={intervalo}
              onChange={(v) => setIntervalo(v as TimeInterval)}
              options={periodoOptions}
            />
          )}
        </FiltersRow>
      </Header>

      <Content>
        {/* Stats card */}
        <div
          data-testid="stats-card"
          style={{
            display: "grid",
            gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(4, 1fr)",
            gap: 1,
            background: "rgba(255,255,255,0.08)",
            borderRadius: 10,
            overflow: "hidden",
            marginBottom: 12,
          }}
        >
          <div style={{ padding: "10px 12px", background: "rgba(0,0,0,0.3)" }}>
            <p style={{ fontSize: 10, color: "#9ca3af", margin: 0 }}>1RM Atual</p>
            <p data-testid="stats-rm1" style={{ fontSize: 18, fontWeight: 700, color: "#fff", margin: "2px 0 0" }}>
              {rm1Atual !== null ? `${rm1Atual.toFixed(2)} kg` : "—"}
            </p>
            {pontoAtual && pontoAtual.rm1Rpe !== null && (
              <p
                data-testid="stats-rm1-rpe"
                style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, color: PURPLE, margin: "2px 0 0" }}
              >
                <Gauge size={12} strokeWidth={1.8} aria-hidden />
                pelo RPE: {pontoAtual.rm1RpeAproximado && "≈ "}{pontoAtual.rm1Rpe.toFixed(2)} kg
              </p>
            )}
          </div>
          <div style={{ padding: "10px 12px", background: "rgba(0,0,0,0.3)" }}>
            <p style={{ fontSize: 10, color: "#9ca3af", margin: 0 }}>Variação</p>
            <p data-testid="stats-variacao" style={{ fontSize: 18, fontWeight: 700, color: variacaoColor, margin: "2px 0 0" }}>
              {variacaoText}
            </p>
          </div>
          <div style={{ padding: "10px 12px", background: "rgba(0,0,0,0.3)" }}>
            <p style={{ fontSize: 10, color: "#9ca3af", margin: 0 }}>Sessões</p>
            <p data-testid="stats-sessoes" style={{ fontSize: 18, fontWeight: 700, color: "#fff", margin: "2px 0 0" }}>
              {sessoes}
            </p>
          </div>
          <div style={{ padding: "10px 12px", background: "rgba(0,0,0,0.3)" }}>
            <p style={{ fontSize: 10, color: "#9ca3af", margin: 0 }}>Último PR</p>
            <p data-testid="stats-ultimo-pr" style={{ fontSize: 18, fontWeight: 700, color: GOLD, margin: "2px 0 0" }}>
              {ultimoPrPonto?.data ?? "—"}
            </p>
          </div>
        </div>

        {/* PR reference indicator (outside SVG — testable) */}
        {prAbsoluto > 0 && (
          <div
            data-testid="pr-reference-value"
            style={{ fontSize: 11, color: GOLD, textAlign: "right", marginBottom: 4 }}
          >
            PR: {prAbsoluto.toFixed(2)} kg
          </div>
        )}

        {/* PR badge — visible count of PR sessions in period */}
        {filteredPoints.some((p) => p.isPr) && (
          <div
            data-testid="pr-badge"
            style={{ fontSize: 11, color: GOLD, marginBottom: 4 }}
          >
            ★ {filteredPoints.filter((p) => p.isPr).length} sessão(ões) de PR neste período
          </div>
        )}

        {filteredPoints.length === 0 ? (
          <p data-testid="sem-dados-exercicio" style={{ color: "#9ca3af", textAlign: "center", marginTop: 20 }}>
            Nenhum registro encontrado para o exercício selecionado no período.
          </p>
        ) : (
          <PanelsGrid>
            <Panel>
              <PanelTitle>
                <h3>1RM Estimado (Epley)</h3>
                <p>Evolução da força máxima estimada ao longo do tempo. Tracejado: 1RM pelo RPE, que conta as reps na reserva.</p>
              </PanelTitle>
              <ChartBox>
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={filteredPoints}
                    margin={{ top: 16, right: 24, left: 6, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.12)" vertical={false} />
                    <XAxis
                      dataKey="ts"
                      type="number"
                      scale="time"
                      domain={["dataMin", "dataMax"]}
                      stroke="rgba(255,255,255,0.5)"
                      tickFormatter={formatarTick}
                      tick={{ fontSize: 12 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      yAxisId="rm1"
                      stroke="rgba(255,255,255,0.5)"
                      tick={{ fontSize: 12 }}
                      tickFormatter={(v) => `${v}kg`}
                      tickLine={false}
                      axisLine={false}
                      width={46}
                      domain={["auto", "dataMax + 5"]}
                    />

                    {/* Linha de PR — linha horizontal pontilhada dourada (RG6) */}
                    {prAbsoluto > 0 && (
                      <ReferenceLine
                        yAxisId="rm1"
                        y={prAbsoluto}
                        stroke={GOLD}
                        strokeDasharray="6 3"
                        strokeWidth={1.5}
                        label={{
                          value: `PR: ${prAbsoluto.toFixed(1)}`,
                          position: "right",
                          fill: GOLD,
                          fontSize: 10,
                        }}
                      />
                    )}

                    <Tooltip content={(props) => <TooltipPowerlift {...props} />} />

                    <Line
                      yAxisId="rm1"
                      type="monotone"
                      dataKey="rm1"
                      name="1RM Estimado (kg)"
                      stroke={BLUE}
                      strokeWidth={2.5}
                      dot={PontoPowerlift}
                      activeDot={{ r: 5 }}
                    />
                    <Line
                      yAxisId="rm1"
                      type="monotone"
                      dataKey="rm1Rpe"
                      name="1RM pelo RPE (kg)"
                      stroke={PURPLE}
                      strokeWidth={2}
                      strokeDasharray="4 3"
                      dot={{ r: 2.5, fill: PURPLE }}
                      connectNulls
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </ChartBox>
              {filteredPoints.some((p) => p.cluster.length > 0) && (
                <p
                  data-testid="legenda-cluster"
                  style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, margin: "6px 0 0", fontSize: 12, color: AZUL_CLUSTER_TEXTO }}
                >
                  <svg width={12} height={12} aria-hidden>
                    <polygon points={losango(6, 6, 5)} fill="rgba(41,98,255,0.15)" stroke={AZUL_CLUSTER} strokeWidth={1.5} />
                  </svg>
                  Cluster Set
                </p>
              )}
            </Panel>
          </PanelsGrid>
        )}
      </Content>
    </Container>
  );
};
