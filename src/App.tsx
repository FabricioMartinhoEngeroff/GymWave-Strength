import { useState, useCallback } from "react";
import styled from "styled-components";
import { useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import TreinoSessao from "./components/treinoSessao/TreinoSessao";
import VolumeLoad from "./components/volumeLoad/VolumeLoad";
import Exportar from "./components/exportar/Exportar";
import BottomNav, { type Tab } from "./components/layout/BottomNav";
import { GraphicsContainer } from "./components/graphic/GraphicsContainer";
import ReportPage from "./components/report";
import { ErrorBoundary } from "./components/mensagens/ErrorBoundary";
import { mensagens } from "./components/mensagens/mensagens";
import { useAuth } from "./components/login/context/useAuth";

/*
 * Casca do app presa à janela (position: fixed + inset: 0): ocupa 100% da largura visível sem
 * depender do padding do body nem do 100vw, que somados passavam da tela no celular (EF_02 RG31).
 */
const Shell = styled.div`
  position: fixed;
  inset: 0;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100dvh;
  box-sizing: border-box;
  overflow: hidden;
  background: #f5f6fa;
`;

const TopBar = styled.header`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  height: 40px;
  width: 100%;
  box-sizing: border-box;
  background: #1e40af;
  flex-shrink: 0;
`;

const UserLabel = styled.span`
  font-size: 13px;
  font-weight: 500;
  color: #dbeafe;
`;

const LogoutBtn = styled.button`
  display: flex;
  align-items: center;
  gap: 4px;
  background: none;
  border: none;
  cursor: pointer;
  color: #dbeafe;
  font-size: 12px;
  padding: 4px 6px;
  border-radius: 6px;
  &:hover {
    background: rgba(255, 255, 255, 0.15);
  }
`;

const TabContent = styled.div`
  flex: 1;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  overflow: hidden;
  position: relative;
`;

const Scrollable = styled.div`
  width: 100%;
  height: 100%;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
`;

export default function App() {
  const [tab, setTab] = useState<Tab>("registrar");
  const [unsavedChanges, setUnsavedChanges] = useState(false);
  const navigate = useNavigate();

  const { user, signOut } = useAuth();

  const handleTabChange = useCallback(
    (newTab: Tab) => {
      if (newTab === tab) return;
      const trocar = () => setTab(newTab);
      if (tab === "registrar" && unsavedChanges) mensagens.confirmar("treino_em_andamento", { aoConfirmar: trocar });
      else trocar();
    },
    [tab, unsavedChanges]
  );

  const sair = async () => {
    await signOut();
    navigate("/", { replace: true });
  };

  const handleLogout = () => {
    if (tab === "registrar" && unsavedChanges) mensagens.confirmar("sair_da_conta", { aoConfirmar: () => void sair() });
    else void sair();
  };

  return (
    <Shell>
      <TopBar>
        <UserLabel>Olá, {user?.name || "Usuário"}</UserLabel>
        <LogoutBtn onClick={handleLogout}>
          <LogOut size={14} />
          Sair
        </LogoutBtn>
      </TopBar>
      <TabContent>
        <ErrorBoundary key={tab}>
          {tab === "registrar" && <TreinoSessao onUnsavedChanges={setUnsavedChanges} />}
          {tab === "graficos" && (
            <Scrollable>
              <GraphicsContainer />
            </Scrollable>
          )}
          {tab === "volume" && <VolumeLoad />}
          {tab === "relatorio" && (
            <Scrollable>
              <ReportPage />
            </Scrollable>
          )}
          {tab === "exportar" && <Exportar />}
        </ErrorBoundary>
      </TabContent>
      <BottomNav active={tab} onChange={handleTabChange} />
    </Shell>
  );
}
