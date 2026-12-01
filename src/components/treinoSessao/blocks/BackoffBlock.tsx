import { Card, TextoApoio } from "../TreinoSessao.styles";
import { ConfirmarCluster, SerieComModo } from "./SerieComModo";
import type { BlocoProps } from "./tipos";

/** Back-off (slot "extra", só com 3 válidas): ~90% da carga, até a falha. */
export function BackoffBlock(props: BlocoProps) {
  const { ex, state, onChange, cluster } = props;
  const pct = Math.round(ex.backoffPct * 100);
  return (
    <Card style={{ background: "#fafafa" }}>
      <SerieComModo
        {...props}
        serie="extra"
        rotulo={`Back-off (${pct}%)`}
        direto={{
          onKg: (v) => onChange({ extraKg: v, extraKgIsSuggestion: false, extraKgWasUserEdited: true }),
          onReps: (v) => onChange({ extraReps: v, extraRepsSuggestion: false }),
          sugestao: state.extraKgIsSuggestion,
        }}
      />
      {state.cluster.extra && cluster && (
        <ConfirmarCluster state={state} serie="extra" onConfirmar={(destino) => cluster.onConfirmar("extra", destino)} />
      )}
      <TextoApoio>
        Tira ~{100 - pct}% da carga do Top Set — mais técnica, mesmas reps ou mais, até a falha · {ex.faixaBackoff[0]}–{ex.faixaBackoff[1]}+ reps · não conta para teto
      </TextoApoio>
    </Card>
  );
}
