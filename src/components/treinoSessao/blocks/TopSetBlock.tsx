import { BatteryCharging } from "lucide-react";
import { AvisoInline, Card, GhostBtn, PrBox, PrimaryBtn, StatusBox } from "../TreinoSessao.styles";
import { serieValida } from "../domain/estadoExercicio";
import { ConfirmarCluster, SerieComModo } from "./SerieComModo";
import type { BlocoConfirmavelProps } from "./tipos";

export function TopSetBlock(props: BlocoConfirmavelProps) {
  const { state, aviso, onChange, onConfirmar, onEditar, cluster } = props;
  const emCluster = state.cluster.top1;
  return (
    <Card style={{ background: "#fafafa" }}>
      <SerieComModo
        {...props}
        serie="top1"
        avisoCluster={aviso}
        direto={{
          onKg: (v) => onChange({ topSetKg: v, topSetKgIsSuggestion: false }),
          onReps: (v) => onChange({ topSetReps: v, topSetRepsSuggestion: false }),
          sugestao: state.topSetKgIsSuggestion && !state.topSetConfirmed,
          aviso,
        }}
      />

      {!state.topSetConfirmed ? (
        emCluster && cluster ? (
          <ConfirmarCluster state={state} serie="top1" onConfirmar={(destino) => cluster.onConfirmar("top1", destino)} />
        ) : (
          <>
            <PrimaryBtn
              type="button"
              onClick={onConfirmar}
              disabled={!serieValida(state.topSetKg, state.topSetReps)}
              style={{ marginTop: 8 }}
            >
              Confirmar Top Set 1
            </PrimaryBtn>
            {aviso && <AvisoInline>⚠ Preencha o peso e as repetições do Top Set 1 antes de confirmar.</AvisoInline>}
          </>
        )
      ) : (
        <>
          {state.prConfirmado && (
            <PrBox style={{ padding: "6px 10px", marginTop: 8, textAlign: "center" }}>🔥 PR Confirmado!</PrBox>
          )}
          {state.isDeload && (
            <StatusBox $tom="cinza">
              <BatteryCharging size={14} strokeWidth={1.8} aria-hidden />
              <span>Deload registrado — não conta para progressão</span>
            </StatusBox>
          )}
          <GhostBtn type="button" $compacto onClick={onEditar} style={{ marginTop: 6 }}>
            Editar Top Set 1
          </GhostBtn>
        </>
      )}
    </Card>
  );
}
