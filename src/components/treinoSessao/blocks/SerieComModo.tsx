import { MAX_BLOCOS_CLUSTER, leituraCluster } from "../../../utils/cluster";
import { AvisoInline, GhostBtn, Label, LinhaComAjuda, ModoBtn, ModoGrupo, PrimaryBtn, TextoApoio } from "../TreinoSessao.styles";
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
import { AjudaCluster } from "./AjudaCluster";
import { EsforcoInput } from "./EsforcoInput";
import { SerieInputs } from "./SerieInputs";
import type { BlocoProps, DestinoCluster } from "./tipos";

// Cluster por série (EF_02 seção 6): cada série pode ser direta ou cluster, em qualquer combinação.

/** Seletor "Direto | Cluster" da série, com o "?" do Cluster Set (R1, R15). */
function ModoSerie({ nome, emCluster, onAlternar }: { nome: string; emCluster: boolean; onAlternar: () => void }) {
  return (
    <ModoGrupo role="group" aria-label={`Modo ${nome}`}>
      <ModoBtn type="button" $ativo={!emCluster} aria-pressed={!emCluster} onClick={emCluster ? onAlternar : undefined}>
        Direto
      </ModoBtn>
      <ModoBtn type="button" $ativo={emCluster} aria-pressed={emCluster} onClick={emCluster ? undefined : onAlternar}>
        Cluster
      </ModoBtn>
      <AjudaCluster />
    </ModoGrupo>
  );
}

/** × de excluir bloco: sempre visível, junto do bloco, 40×40 e neutro (R17). */
const REMOVER = {
  minWidth: 40, minHeight: 40, padding: 0, border: "1px solid #e5e7eb", borderRadius: 8,
  background: "#ffffff", color: "#6b7280", fontSize: 18, lineHeight: 1, cursor: "pointer", flexShrink: 0,
} as const;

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
        <div key={i} style={{ display: "flex", alignItems: "flex-end", gap: 8 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: 11, fontWeight: 600, color: "#374151", margin: "8px 0 4px" }}>Bloco {i + 1}</p>
            <SerieInputs
              titulo={`${nome} bloco ${i + 1}`}
              exercicio={exercicio}
              kg={bloco.kg}
              reps={bloco.reps}
              sugestao={bloco.kgSugerido === true}
              onKg={(kg) => onChange(editarBloco(blocos, i, { kg }))}
              onReps={(reps) => onChange(editarBloco(blocos, i, { reps }))}
            />
          </div>
          {podeRemoverBloco(blocos, i) && (
            <button type="button" aria-label={`Remover bloco ${i + 1}`} onClick={() => onChange(removerBloco(blocos, i))} style={REMOVER}>
              ×
            </button>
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
 * Confirmação da série em cluster (R18): com uma próxima série no plano, duas saídas lado a
 * lado ([confirmar_outro_cluster] e [confirmar_ir_direto]); na última, o botão normal.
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
    <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
      <PrimaryBtn type="button" onClick={() => onConfirmar("cluster")} style={{ flex: 1 }}>
        Confirmar e fazer outro cluster ({destino})
      </PrimaryBtn>
      <PrimaryBtn type="button" onClick={() => onConfirmar("direto")} style={{ flex: 1 }}>
        Confirmar e ir para {destino} (direto)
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

/** Cabeçalho com o seletor de modo, campos do modo ativo e o esforço da série (um por série, RG20). */
export function SerieComModo({ serie, rotulo, direto, avisoCluster = false, ex, state, onChange, escala, onTrocarEscala, semEsforco, cluster }: SerieComModoProps) {
  const nome = nomeDaSerie(serie, state.seriesValidas);
  const emCluster = state.cluster[serie];
  const { kg, reps, rpe } = CAMPOS[serie];
  return (
    <>
      <LinhaComAjuda>
        <Label style={{ margin: 0 }}>{rotulo ?? nome}</Label>
        {cluster && <ModoSerie nome={nome} emCluster={emCluster} onAlternar={() => cluster.onAlternarModo(serie)} />}
      </LinhaComAjuda>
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
