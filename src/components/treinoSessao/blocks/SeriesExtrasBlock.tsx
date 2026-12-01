import { Card, TextoApoio } from "../TreinoSessao.styles";
import { ConfirmarCluster, SerieComModo } from "./SerieComModo";
import type { BlocoProps } from "./tipos";

const SERIES = [
  { n: 3, id: "extra", kg: "extraKg", reps: "extraReps", kgSug: "extraKgIsSuggestion", repsSug: "extraRepsSuggestion" },
  { n: 4, id: "serie4", kg: "serie4Kg", reps: "serie4Reps", kgSug: "serie4KgIsSuggestion", repsSug: "serie4RepsSuggestion" },
] as const;

/** Série 3 e Série 4 (só com 4 válidas): mesma carga e reps do último treino, sem reduzir. */
export function SeriesExtrasBlock(props: BlocoProps) {
  const { state, onChange, cluster } = props;
  return SERIES.map((serie) => (
    <Card key={serie.n} style={{ background: "#fafafa" }}>
      <SerieComModo
        {...props}
        serie={serie.id}
        direto={{
          onKg: (v) => onChange({ [serie.kg]: v, [serie.kgSug]: false, extraKgWasUserEdited: true }),
          onReps: (v) => onChange({ [serie.reps]: v, [serie.repsSug]: false, extraKgWasUserEdited: true }),
          sugestao: state[serie.kgSug],
        }}
      />
      {state.cluster[serie.id] && cluster && (
        <ConfirmarCluster state={state} serie={serie.id} onConfirmar={(destino) => cluster.onConfirmar(serie.id, destino)} />
      )}
      {serie.n === 4 && (
        <TextoApoio>Mesma carga e reps do último treino — nenhuma série reduz peso com 4 válidas</TextoApoio>
      )}
    </Card>
  ));
}
