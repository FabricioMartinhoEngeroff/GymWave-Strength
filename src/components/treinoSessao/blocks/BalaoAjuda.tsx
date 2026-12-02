import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { CircleHelp, X } from "lucide-react";
import { AjudaBalao, AjudaBtn, AjudaFecharBtn, AjudaTitulo } from "../TreinoSessao.styles";

interface BalaoAjudaProps {
  /** Nome acessível do "?" (ex.: "O que são as técnicas?"). */
  rotulo: string;
  titulo: string;
  children: ReactNode;
}

/**
 * Botão "?" com balão de ajuda, no padrão do [ajuda_esforco] (RG25). Só leitura: abrir ou
 * fechar não mexe no treino. Fecha ao clicar fora, com Esc e no X (os dois últimos devolvem
 * o foco ao botão). O pai precisa de `position: relative` (o balão flutua abaixo da linha).
 */
export function BalaoAjuda({ rotulo, titulo, children }: BalaoAjudaProps) {
  const [aberto, setAberto] = useState(false);
  const balaoId = useId();
  const areaRef = useRef<HTMLSpanElement>(null);
  const botaoRef = useRef<HTMLButtonElement>(null);
  const balaoRef = useRef<HTMLDivElement>(null);

  function fecharComFoco() {
    setAberto(false);
    botaoRef.current?.focus();
  }

  useEffect(() => {
    if (!aberto) return;
    balaoRef.current?.scrollIntoView({ block: "nearest" });

    // "click" e não "pointerdown": arrastar para rolar a tela não pode fechar o balão.
    const aoClicar = (e: MouseEvent) => {
      if (e.target instanceof Node && !areaRef.current?.contains(e.target)) setAberto(false);
    };
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") fecharComFoco();
    };
    document.addEventListener("click", aoClicar);
    document.addEventListener("keydown", aoTeclar);
    return () => {
      document.removeEventListener("click", aoClicar);
      document.removeEventListener("keydown", aoTeclar);
    };
  }, [aberto]);

  return (
    <span ref={areaRef}>
      <AjudaBtn
        ref={botaoRef}
        type="button"
        onClick={() => setAberto((a) => !a)}
        aria-label={rotulo}
        aria-expanded={aberto}
        aria-controls={aberto ? balaoId : undefined}
      >
        <CircleHelp size={16} strokeWidth={1.8} aria-hidden />
      </AjudaBtn>
      {aberto && (
        <AjudaBalao ref={balaoRef} id={balaoId} role="note">
          <AjudaTitulo>
            {titulo}
            <AjudaFecharBtn type="button" onClick={fecharComFoco} aria-label="Fechar ajuda">
              <X size={14} strokeWidth={1.8} aria-hidden />
            </AjudaFecharBtn>
          </AjudaTitulo>
          {children}
        </AjudaBalao>
      )}
    </span>
  );
}
