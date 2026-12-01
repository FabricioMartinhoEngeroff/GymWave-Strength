import styled, { css } from "styled-components";

export const Screen = styled.div`
  width: 100%;
  height: 100%;
  background: #f5f6fa;
  overflow-y: auto;
  overflow-x: hidden;
  -webkit-overflow-scrolling: touch;
  box-sizing: border-box;
`;

export const TopBar = styled.div`
  background: #ffffff;
  padding: 14px 16px 10px;
  border-bottom: 0.5px solid rgba(0, 0, 0, 0.08);
  position: sticky;
  top: 0;
  z-index: 5;
`;

export const TopBarTitle = styled.p`
  font-size: 16px;
  font-weight: 500;
  color: #111827;
  margin: 0;
`;

export const TopBarSub = styled.p`
  font-size: 12px;
  color: #6b7280;
  margin: 2px 0 0;
`;

export const Content = styled.div`
  padding: 12px 14px 24px;
`;

export const Card = styled.div`
  background: #ffffff;
  border: 0.5px solid rgba(0, 0, 0, 0.08);
  border-radius: 14px;
  padding: 14px;
  margin-bottom: 10px;
`;

export const Label = styled.p`
  font-size: 11px;
  color: #6b7280;
  margin: 0 0 8px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
`;

export const Divider = styled.hr`
  border: none;
  border-top: 0.5px solid rgba(0, 0, 0, 0.08);
  margin: 10px 0;
`;

/* ── Cycle selector ──────────────────────────────────────────── */

export const CycleCheckboxRow = styled.div`
  display: flex;
  gap: 6px;
  flex-wrap: nowrap;
  overflow-x: auto;
`;

interface CycleChipProps {
  $active?: boolean;
}

export const CycleChip = styled.button<CycleChipProps>`
  flex: 1;
  min-width: 48px;
  padding: 8px 6px;
  border: 1.5px solid ${(p) => (p.$active ? "#2563eb" : "rgba(0,0,0,0.10)")};
  border-radius: 10px;
  font-size: 12px;
  color: ${(p) => (p.$active ? "#ffffff" : "#6b7280")};
  background: ${(p) => (p.$active ? "#2563eb" : "#ffffff")};
  cursor: pointer;
  font-weight: ${(p) => (p.$active ? "600" : "400")};
  transition: all 0.15s;
  white-space: nowrap;
  text-align: center;
  &:active {
    opacity: 0.8;
  }
`;

/* ── Bloco Técnica (compacto: só a altura é menor) ───────────── */

export const TecnicaCard = styled(Card)`
  padding: 10px 14px;
`;

export const TecnicaLabel = styled(Label)`
  margin-bottom: 6px;
`;

export const TecnicaChip = styled(CycleChip)`
  padding: 6px 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
`;

/* ── Session selector ────────────────────────────────────────── */

export const SessaoRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 4px;
`;

/* ── First-use banner ────────────────────────────────────────── */

export const FirstUseCloud = styled.div`
  background: #eff6ff;
  border: 1px solid #bfdbfe;
  border-radius: 12px;
  padding: 12px 14px;
  margin-bottom: 12px;
  font-size: 13px;
  color: #1d4ed8;
  line-height: 1.5;
`;

/* ── Multiselect ─────────────────────────────────────────────── */

export const MultiSelectWrapper = styled.div`
  position: relative;
`;

export const MultiSelectInput = styled.input`
  width: 100%;
  background: #f5f6fa;
  border: 0.5px solid rgba(0, 0, 0, 0.12);
  border-radius: 10px;
  padding: 10px 12px;
  font-size: 13px;
  color: #111827;
  box-sizing: border-box;
  &:focus {
    outline: none;
    border-color: #2563eb;
  }
  &::placeholder {
    color: #9ca3af;
  }
`;

export const DropdownList = styled.ul`
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  right: 0;
  background: #ffffff;
  border: 0.5px solid rgba(0, 0, 0, 0.12);
  border-radius: 10px;
  padding: 4px 0;
  margin: 0;
  list-style: none;
  z-index: 20;
  max-height: 200px;
  overflow-y: auto;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
`;

export const DropdownItem = styled.li`
  padding: 9px 12px;
  font-size: 13px;
  color: #111827;
  cursor: pointer;
  &:hover {
    background: #eff6ff;
    color: #2563eb;
  }
`;

export const TagsRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
`;

export const ExerciseTag = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
  background: #eff6ff;
  border: 0.5px solid #93c5fd;
  border-radius: 8px;
  padding: 4px 8px;
  font-size: 12px;
  color: #2563eb;
`;

export const TagRemove = styled.button`
  background: none;
  border: none;
  color: #2563eb;
  font-size: 14px;
  line-height: 1;
  padding: 0;
  cursor: pointer;
  display: flex;
  align-items: center;
  opacity: 0.7;
  &:hover {
    opacity: 1;
  }
`;

/* ── Exercise card ───────────────────────────────────────────── */

export const ExerciseCard = styled.div`
  background: #ffffff;
  border: 0.5px solid rgba(0, 0, 0, 0.08);
  border-radius: 14px;
  padding: 14px;
  margin-bottom: 10px;
`;

export const ExHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 8px;
`;

export const ExName = styled.p`
  font-size: 15px;
  font-weight: 500;
  color: #111827;
  margin: 0 0 2px;
`;

export const ExSub = styled.p`
  font-size: 11px;
  color: #6b7280;
  margin: 0;
`;

export const Badge = styled.span`
  display: inline-block;
  font-size: 10px;
  padding: 2px 7px;
  border-radius: 6px;
  background: #eff6ff;
  color: #2563eb;
  white-space: nowrap;
`;

/* ── Suggestion banner ───────────────────────────────────────── */

export const SugestaoMsg = styled.div`
  background: #f0f9ff;
  border: 0.5px solid #bae6fd;
  border-radius: 8px;
  padding: 8px 10px;
  font-size: 12px;
  color: #0369a1;
  margin-bottom: 10px;
`;

/* ── Series inputs ───────────────────────────────────────────── */

export const SeriesGrid = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 4px;
`;

export const SerieRow = styled.div`
  display: flex;
  gap: 6px;
  align-items: center;
`;

export const SerieLabel = styled.span`
  font-size: 11px;
  color: #6b7280;
  width: 44px;
  flex-shrink: 0;
`;

interface InputBoxProps {
  $invalid?: boolean;
  $isSuggestion?: boolean;
}

export const InputBox = styled.input<InputBoxProps>`
  flex: 1;
  background: #f5f6fa;
  border: 0.5px solid ${(p) => (p.$invalid ? "#ef4444" : p.$isSuggestion ? "#93c5fd" : "rgba(0,0,0,0.08)")};
  border-radius: 10px;
  padding: 13px 12px;
  font-size: 16px;
  color: ${(p) => (p.$isSuggestion ? "#2563eb" : "#111827")};
  min-width: 0;
  box-sizing: border-box;
  outline: ${(p) => (p.$invalid ? "2px solid #fca5a5" : "none")};
  &:focus {
    outline: none;
    border-color: #2563eb;
    color: #111827;
  }
  &::placeholder {
    color: #d1d5db;
  }
`;

export const InputSm = styled.input<InputBoxProps>`
  width: 62px;
  flex-shrink: 0;
  background: #f5f6fa;
  border: 0.5px solid ${(p) => (p.$invalid ? "#ef4444" : p.$isSuggestion ? "#93c5fd" : "rgba(0,0,0,0.08)")};
  border-radius: 10px;
  padding: 13px 8px;
  font-size: 16px;
  color: ${(p) => (p.$isSuggestion ? "#2563eb" : "#111827")};
  text-align: center;
  box-sizing: border-box;
  outline: ${(p) => (p.$invalid ? "2px solid #fca5a5" : "none")};
  &:focus {
    outline: none;
    border-color: #2563eb;
    color: #111827;
  }
  &::placeholder {
    color: #d1d5db;
  }
`;

export const Unit = styled.span`
  font-size: 11px;
  color: #6b7280;
  width: 28px;
  flex-shrink: 0;
`;

/* ── Obs field ───────────────────────────────────────────────── */

export const ObsInput = styled.textarea`
  width: 100%;
  background: #f5f6fa;
  border: 0.5px solid rgba(0, 0, 0, 0.08);
  border-radius: 10px;
  padding: 10px 12px;
  font-size: 13px;
  color: #111827;
  box-sizing: border-box;
  resize: none;
  font-family: inherit;
  &:focus {
    outline: none;
    border-color: #2563eb;
  }
  &::placeholder {
    color: #9ca3af;
  }
`;

/* ── Save button ─────────────────────────────────────────────── */

export const SaveBtn = styled.button<{ $disabled?: boolean }>`
  width: 100%;
  padding: 13px;
  background: ${(p) => (p.$disabled ? "#e5e7eb" : "#2563eb")};
  color: ${(p) => (p.$disabled ? "#9ca3af" : "#ffffff")};
  border: none;
  border-radius: 12px;
  font-size: 15px;
  font-weight: 600;
  cursor: ${(p) => (p.$disabled ? "not-allowed" : "pointer")};
  margin-top: 12px;
  transition: background 0.15s;
  &:active {
    opacity: ${(p) => (p.$disabled ? 1 : 0.85)};
  }
`;

/* ── Date input ──────────────────────────────────────────────── */

export const DateInput = styled.input`
  background: none;
  border: none;
  font-size: 12px;
  color: #6b7280;
  padding: 0;
  margin: 2px 0 0;
  cursor: pointer;
  font-family: inherit;
  &:focus {
    outline: none;
    color: #2563eb;
  }
`;

/* ── Botões de ação do treino ────────────────────────────────── */
/* && vence o button:hover global (index.css), como os estilos inline faziam. */

export const PrimaryBtn = styled.button<{ $variant?: "blue" | "green" }>`
  && {
    width: 100%;
    padding: 10px;
    border: none;
    border-radius: 8px;
    background: ${(p) => (p.$variant === "green" ? "#16a34a" : "#2563eb")};
    color: #ffffff;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    &:disabled {
      background: #e5e7eb;
      color: #9ca3af;
      cursor: not-allowed;
    }
  }
`;

export const GhostBtn = styled.button<{ $compacto?: boolean }>`
  && {
    width: 100%;
    padding: ${(p) => (p.$compacto ? "8px" : "10px")};
    border: 1px solid #d1d5db;
    border-radius: 8px;
    background: #ffffff;
    color: #6b7280;
    font-size: ${(p) => (p.$compacto ? "12px" : "13px")};
    cursor: pointer;
  }
`;

export const NavBtn = styled.button`
  && {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    padding: 8px 0;
    border-radius: 10px;
    border: 1.5px solid #2563eb;
    background: #eff6ff;
    color: #2563eb;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    &:disabled {
      border-color: #e5e7eb;
      background: #f9fafb;
      color: #d1d5db;
      cursor: default;
    }
  }
`;

/* ── Avisos e status ─────────────────────────────────────────── */

export const AvisoInline = styled.div`
  background: #fff7ed;
  border: 1px solid #fed7aa;
  border-radius: 8px;
  padding: 9px 12px;
  font-size: 12px;
  color: #c2410c;
  margin-top: 8px;
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 500;
`;

const TONS = {
  verde: { fundo: "#dcfce7", borda: "#86efac", texto: "#166534" },
  azul: { fundo: "#eff6ff", borda: "#bfdbfe", texto: "#1d4ed8" },
  ambar: { fundo: "#fefce8", borda: "#fde68a", texto: "#92400e" },
  cinza: { fundo: "#f9fafb", borda: "#d1d5db", texto: "#6b7280" },
};

type Tom = keyof typeof TONS;

export const StatusBox = styled.div<{ $tom: Tom }>`
  background: ${(p) => TONS[p.$tom].fundo};
  border: 1px solid ${(p) => TONS[p.$tom].borda};
  border-radius: 8px;
  padding: 6px 10px;
  font-size: 12px;
  color: ${(p) => TONS[p.$tom].texto};
  margin-top: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  text-align: center;
  svg {
    flex-shrink: 0;
  }
`;

export const PrBox = styled.div`
  background: linear-gradient(135deg, #166534, #d97706);
  border: 1px solid #d4af37;
  border-radius: 8px;
  font-size: 12px;
  color: #ffffff;
  font-weight: 600;
`;

/* ── Painel "Último treino" ──────────────────────────────────── */

export const UltimoTreinoBox = styled.div`
  background: ${TONS.azul.fundo};
  border: 0.5px solid ${TONS.azul.borda};
  border-radius: 8px;
  padding: 8px 10px;
  margin-bottom: 8px;
`;

export const UltimoTreinoTopo = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 4px;
`;

export const UltimoTreinoTitulo = styled.span`
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.3px;
  color: ${TONS.azul.texto};
`;

export const UltimoTreinoData = styled.span`
  font-size: 10px;
  color: ${TONS.azul.texto};
`;

export const UltimoTreinoLinha = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  padding: 3px 0;
  & + & {
    border-top: 0.5px solid ${TONS.azul.borda};
  }
`;

export const UltimoTreinoSerie = styled.span`
  font-size: 11px;
  color: ${TONS.azul.texto};
`;

export const UltimoTreinoValor = styled.span`
  font-size: 12px;
  font-weight: 600;
  color: ${TONS.azul.texto};
  text-align: right;
  span {
    white-space: nowrap;
  }
`;

export const UltimoTreinoRodape = styled.div`
  font-size: 10px;
  color: ${TONS.cinza.texto};
  margin-top: 4px;
`;

export const UltimoTreinoObs = styled.p`
  font-size: 11px;
  font-style: italic;
  color: ${TONS.cinza.texto};
  margin: 4px 0 0;
`;

export const AvisoLista = styled.ul`
  list-style: none;
  margin: 6px 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

/** Sem fundo: a cor fica na barra lateral, na marca e no texto. */
export const AvisoLinha = styled.li<{ $tom: Tom }>`
  display: flex;
  gap: 6px;
  padding-left: 8px;
  border-left: 3px solid ${(p) => TONS[p.$tom].borda};
  color: ${(p) => TONS[p.$tom].texto};
  font-size: 12px;
  line-height: 1.4;
`;

/* && vence o button:hover global (index.css). */
export const VerMaisBtn = styled.button`
  && {
    width: auto;
    margin: 2px 0 0;
    padding: 4px 0;
    border: none;
    background: transparent;
    color: ${TONS.cinza.texto};
    font-size: 11px;
    font-weight: 400;
    text-decoration: underline;
    cursor: pointer;
  }
`;

/** Textos do modo Deload: escolha do atleta, não erro. */
export const TextoDeload = styled.p`
  font-size: 12px;
  font-weight: 500;
  color: ${TONS.cinza.texto};
  margin: 0 0 8px;
`;

export const TextoApoio = styled.p`
  font-size: 11px;
  color: #6b7280;
  margin: 4px 0 0;
`;

/* ── Esforço (RPE/RIR) ───────────────────────────────────────── */

export const EsforcoTopo = styled.div`
  position: relative; /* âncora do balão de ajuda */
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin: 10px 0 6px;
`;

export const EsforcoTitulo = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  color: #6b7280;
  svg {
    color: #2563eb;
  }
`;

export const EscalaBtn = styled.button`
  && {
    width: auto;
    margin: 0;
    padding: 4px 8px;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    border: none;
    border-radius: 8px;
    background: #2563eb;
    color: #ffffff;
    font-size: 11px;
    font-weight: 500;
    cursor: pointer;
  }
`;

export const EsforcoAcoes = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
`;

const botaoDeIcone = css`
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  margin: 0;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 50%;
  background: transparent;
  cursor: pointer;
`;

export const AjudaBtn = styled.button`
  && {
    ${botaoDeIcone}
    background: #2563eb;
    color: #ffffff;
  }
`;

/** Flutua abaixo da linha do esforço. Fica sob a barra fixa do topo (z-index 5). */
export const AjudaBalao = styled.div`
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  z-index: 4;
  padding: 10px 12px;
  border: 1px solid #bfdbfe;
  border-radius: 12px;
  background: #ffffff;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.14);
  color: #374151;
  font-size: 12px;
  line-height: 1.45;
  text-align: left;
  scroll-margin: 12px;
  p {
    margin: 6px 0 0;
  }
  /* Ponta do balão, centralizada no "?" */
  &::before {
    content: "";
    position: absolute;
    top: -6px;
    right: 8px;
    width: 10px;
    height: 10px;
    border: 1px solid #bfdbfe;
    border-right: none;
    border-bottom: none;
    background: #ffffff;
    transform: rotate(45deg);
  }
`;

export const AjudaTitulo = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
  color: #111827;
`;

export const AjudaFecharBtn = styled.button`
  && {
    ${botaoDeIcone}
    color: #6b7280;
  }
`;

export const EsforcoChips = styled.div`
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 4px;
`;

export const EsforcoChip = styled.button<{ $ativo: boolean }>`
  && {
    width: 100%;
    margin: 0;
    padding: 10px 0;
    border: 1px solid ${(p) => (p.$ativo ? "#2563eb" : "rgba(0,0,0,0.10)")};
    border-radius: 10px;
    background: ${(p) => (p.$ativo ? "#2563eb" : "#ffffff")};
    color: ${(p) => (p.$ativo ? "#ffffff" : "#6b7280")};
    font-size: 12px;
    font-weight: ${(p) => (p.$ativo ? 600 : 400)};
    cursor: pointer;
    transition: all 0.15s;
    &:active {
      opacity: 0.8;
    }
  }
`;

/* ── Cluster por série (EF_02 seção 6) ───────────────────────── */

/** Linha com rótulo à esquerda e o "?" à direita; âncora do balão de ajuda. */
export const LinhaComAjuda = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
`;

export const ModoGrupo = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 4px;
`;

export const ModoBtn = styled.button<{ $ativo: boolean }>`
  && {
    padding: 4px 10px;
    border-radius: 999px;
    border: 1px solid ${(p) => (p.$ativo ? "#2563eb" : "#d1d5db")};
    background: ${(p) => (p.$ativo ? "#eff6ff" : "#ffffff")};
    color: ${(p) => (p.$ativo ? "#1d4ed8" : "#6b7280")};
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
  }
`;

/** Seção de uma técnica dentro do balão "O que são as técnicas?". */
export const AjudaSecao = styled.section`
  margin-top: 8px;
`;

export const AjudaSecaoTitulo = styled.h3`
  margin: 0;
  font-size: 12px;
  font-weight: 600;
  color: #111827;
`;
