import { AvisoInline, Card, GhostBtn, PrimaryBtn } from "../TreinoSessao.styles";
import { ConfirmarCluster, SerieComModo } from "./SerieComModo";
import type { BlocoConfirmavelProps } from "./tipos";

/** Top Set 2 (slot "backoff" no modelo v6): segunda série pesada, na faixa do Top Set. */
export function TopSet2Block(props: BlocoConfirmavelProps) {
  const { state, aviso, onChange, onConfirmar, onEditar, cluster } = props;
  const emCluster = state.cluster.top2;
  return (
    <Card style={{ background: "#fafafa" }}>
      <SerieComModo
        {...props}
        serie="top2"
        avisoCluster={aviso}
        direto={{
          onKg: (v) => onChange({ backoffKg: v, backoffKgIsSuggestion: false, backoffKgWasUserEdited: true }),
          onReps: (v) => onChange({ backoffReps: v, backoffRepsSuggestion: false }),
          sugestao: state.backoffKgIsSuggestion && !state.backoffConfirmed,
          aviso,
        }}
      />

      {!state.backoffConfirmed ? (
        emCluster && cluster ? (
          <ConfirmarCluster state={state} serie="top2" onConfirmar={(destino) => cluster.onConfirmar("top2", destino)} />
        ) : (
          <>
            <PrimaryBtn type="button" onClick={onConfirmar} style={{ marginTop: 8 }}>
              Confirmar Top Set 2
            </PrimaryBtn>
            {aviso && <AvisoInline>⚠ Preencha o peso e as repetições do Top Set 2 antes de confirmar.</AvisoInline>}
          </>
        )
      ) : (
        <GhostBtn type="button" $compacto onClick={onEditar} style={{ marginTop: 6 }}>
          Editar Top Set 2
        </GhostBtn>
      )}
    </Card>
  );
}
