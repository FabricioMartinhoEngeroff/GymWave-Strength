import { MAX_BLOCOS_CLUSTER, leituraCluster } from "../../../utils/cluster";
import { AvisoInline, GhostBtn, Label, PrimaryBtn, TextoApoio } from "../TreinoSessao.styles";
import {
  adicionarBloco,
  blocoSemReps,
  CAMPOS,
  editarBloco,
  nomeDaSerie,
  podeRemoverBloco,
  proximaSerie,
  removerBloco,
  type BlocoCluster,
  type ExerciseState,
  type SerieId,
} from "../domain/estadoExercicio";
import { EsforcoInput } from "./EsforcoInput";
import { SerieInputs } from "./SerieInputs";
import type { BlocoProps, DestinoCluster } from "./tipos";

// Cluster por série (EF_02 seção 6): cada série pode ser direta ou cluster, em qualquer combinação.
// A técnica é escolhida só no card Técnicas (R1); a série não tem seletor de modo nem "?" (R15).

interface BlocosProps {
  nome: string;
  exercicio: string;
  blocos: BlocoCluster[];
  onChange: (blocos: BlocoCluster[]) => void;
  /** Tentou confirmar sem bloco válido. */
  aviso: boolean;
}

/** Blocos da série em cluster (RG16): dinâmicos de 1 a 6, peso sugerido pelo Bloco 1 e leitura. */
function BlocosCluster({ nome, exercicio, blocos, onChange, aviso }: BlocosProps) {
  const leitura = leituraCluster(blocos);
  return (
    <div role="group" aria-label={`Blocos ${nome}`}>
      {blocos.map((bloco, i) => (
        <div key={i} style={{ marginTop: 8 }}>
          {/* Uma linha por bloco, com os mesmos campos da série direta (R17). */}
          <SerieInputs
            rotulo={`Bloco ${i + 1}`}
            titulo={`${nome} bloco ${i + 1}`}
            exercicio={exercicio}
            kg={bloco.kg}
            reps={bloco.reps}
            sugestao={bloco.kgSugerido === true}
            onKg={(kg) => onChange(editarBloco(blocos, i, { kg }))}
            onReps={(reps) => onChange(editarBloco(blocos, i, { reps }))}
          />
          {/* Abaixo dos campos, nunca sobre eles; mesmo botão do "+ bloco", neutro (R17). */}
          {podeRemoverBloco(blocos, i) && (
            <GhostBtn
              type="button"
              $compacto
              aria-label={`Excluir bloco ${i + 1}`}
              onClick={() => onChange(removerBloco(blocos, i))}
              style={{ marginTop: 6 }}
            >
              × Excluir bloco
            </GhostBtn>
          )}
        </div>
      ))}
      {blocos.map((b, i) =>
        blocoSemReps(b) ? <TextoApoio key={i}>Bloco {i + 1} com peso e sem reps: fica fora da soma.</TextoApoio> : null,
      )}
      {blocos.length < MAX_BLOCOS_CLUSTER && (
        <GhostBtn type="button" $compacto onClick={() => onChange(adicionarBloco(blocos))} style={{ marginTop: 8 }}>
          + bloco
        </GhostBtn>
      )}
      {leitura && (
        <p data-testid="leitura-cluster" style={{ fontSize: 12, color: "#6b7280", margin: "8px 0 4px" }}>{leitura}</p>
      )}
      {aviso && <AvisoInline>⚠ Preencha pelo menos um bloco (peso e reps) de {nome} antes de confirmar.</AvisoInline>}
    </div>
  );
}

/**
 * Confirmação da série em cluster (R18): com uma próxima série no plano, duas saídas empilhadas
 * ([confirmar_outro_cluster] e [confirmar_ir_direto], EF_09 §5.5); na última, o botão normal.
 */
export function ConfirmarCluster({ state, serie, onConfirmar }: { state: ExerciseState; serie: SerieId; onConfirmar: (destino?: DestinoCluster) => void }) {
  const proxima = proximaSerie(state, serie);
  if (!proxima) {
    // Back-off e Séries 3 e 4 não têm botão de confirmar (contam quando preenchidas).
    return serie === "top1" || serie === "top2" ? (
      <PrimaryBtn type="button" onClick={() => onConfirmar()} style={{ marginTop: 8 }}>
        Confirmar {nomeDaSerie(serie, state.seriesValidas)}
      </PrimaryBtn>
    ) : null;
  }
  const destino = nomeDaSerie(proxima, state.seriesValidas);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 8 }}>
      <PrimaryBtn type="button" onClick={() => onConfirmar("cluster")}>
        Confirmar e fazer outro cluster
      </PrimaryBtn>
      <PrimaryBtn type="button" onClick={() => onConfirmar("direto")}>
        {`Confirmar cluster e voltar para ${destino} (sem técnica)`}
      </PrimaryBtn>
    </div>
  );
}

interface SerieComModoProps extends BlocoProps {
  serie: SerieId;
  /** Rótulo do cartão, quando difere do nome da série (ex.: "Back-off (90%)"). */
  rotulo?: string;
  /** Campos da série direta. */
  direto: {
    onKg: (v: string) => void;
    onReps: (v: string) => void;
    sugestao: boolean;
    aviso?: boolean;
  };
  /** Tentou confirmar o cluster sem bloco válido. */
  avisoCluster?: boolean;
}

/** Nome da série, campos do modo ativo e o esforço da série (um por série, nos dois modos: RG20, R22). */
export function SerieComModo({ serie, rotulo, direto, avisoCluster = false, ex, state, onChange, escala, onTrocarEscala, semEsforco }: SerieComModoProps) {
  const nome = nomeDaSerie(serie, state.seriesValidas);
  const emCluster = state.cluster[serie];
  const { kg, reps, rpe } = CAMPOS[serie];
  return (
    <>
      <Label>{rotulo ?? nome}</Label>
      {emCluster ? (
        <BlocosCluster
          nome={nome}
          exercicio={ex.nome}
          blocos={state.blocos[serie]}
          onChange={(blocos) => onChange({ blocos: { ...state.blocos, [serie]: blocos } })}
          aviso={avisoCluster}
        />
      ) : (
        <SerieInputs titulo={nome} exercicio={ex.nome} kg={state[kg]} reps={state[reps]} {...direto} />
      )}
      <EsforcoInput
        serie={nome}
        exercicio={ex.nome}
        valor={state[rpe]}
        onChange={(v) => onChange({ [rpe]: v })}
        escala={escala}
        onTrocarEscala={onTrocarEscala}
        aviso={semEsforco.includes(rpe)}
      />
    </>
  );
}
