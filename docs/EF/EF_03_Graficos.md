# EF_03 — Gráficos

---

## 1. Acesso

Aba **Gráficos** na barra de navegação inferior (ícone de tendência).

Rota também acessível via `/graficos` (link externo, requer autenticação).

Componente: `GraphicsContainer`

---

## 2. Atores e Permissões

Qualquer usuário autenticado com dados registrados possui acesso.

---

## 3. Regras Gerais

- **RG1** – Os gráficos são gerados a partir dos dados armazenados no `localStorage` (`dadosTreino` e `logbook`).
- **RG2** – Caso não haja dados para o filtro aplicado, o sistema exibe mensagem "Sem registros para listar."
- **RG3** – O usuário pode filtrar por treino (Upper A/B, Lower A/B, Braço — múltipla escolha), por exercício e por período (intervalo de tempo).
- **RG4** – Os gráficos são atualizados ao alterar os filtros.
- **RG5** – O campo Exercício é um `<select>` nativo (sem busca em tempo real). *(Divergência conhecida: existe um `SearchBar.tsx` já pronto na pasta `graphic/`, mas ainda não está conectado ao filtro.)*
- **RG6** *(futuro — ainda não implementado, ver 4.5)* – No Gráfico de Repetições, todo ponto em que as repetições do Top Set atingirem ou ultrapassarem o limite superior da faixa cadastrada para o exercício será destacado visualmente (bolinha verde e ícone de seta para cima). Esse destaque indicará a sessão em que houve quebra de recorde e a progressão de carga deveria ter sido aplicada.
- **RG7** – No Gráfico de Volume Load, barras de períodos em que houve ao menos uma sessão em **Cluster Set** (`tecnica: "RP"`, EF_02 RG16) recebem cor diferenciada (âmbar, a cor que já existe para a técnica). O tooltip dessas barras diz **"Inclui Cluster Set"** e, abaixo do gráfico, a legenda **"■ Cluster Set"** aparece quando houver alguma. Isso evita que picos de volume gerados pela acumulação de blocos sejam confundidos com evolução real de carga.
- **RG8** – A tela de Gráficos possui duas visões alternadas por um seletor (segmented control): **Progressão** (padrão) e **Volume Load**. Apenas uma visão é exibida por vez.
- **RG9** – Na visão Volume Load, o usuário escolhe a granularidade de agrupamento: **Semana**, **Mês** ou **Ano**. Os registros do exercício (ou exercícios) filtrados são somados (peso × reps) dentro de cada período e exibidos como uma barra.
- **RG10** – **Deload diferenciado:** sessões salvas em Deload (EF_02 RG15) aparecem marcadas nas duas visões.
  - **Progressão:** ponto **cinza vazado** (cinza do sistema, `#6b7280`, preenchimento translúcido), tooltip com **"⬇ Deload (1 série)"** em cinza e legenda cinza abaixo do gráfico quando houver algum. Cinza e não vermelho: o Deload é escolha do atleta, e vermelho fica só para erro (EF_02 RG29; decidido em 2026-12-01). O deload **não entra** na média das 4 últimas nem no chip de tendência, para não parecer perda de força.
  - **Volume Load:** período só com deload tem barra **cinza**; período misto mantém a cor normal (ou âmbar, RG7). Nos dois casos o tooltip indica "Inclui deload".
- **RG10.1** – **Cluster Set diferenciado:** sessões com cluster (EF_02 RG16, `tecnica: "RP"`) aparecem marcadas nas duas visões. Na Progressão, o marcador **roxo** (`COR_CLUSTER`, EF_02 seção 6, R24) e a exclusão da média e da tendência valem **só quando o Top Set 1 foi em cluster**; cluster em outra série aparece só no tooltip (EF_02 seção 6, R4). No Volume Load, qualquer série em cluster marca o período.
  - **Progressão:** o ponto usa o **peso do Bloco 1 da Série 1** e é um **losango roxo preenchido** (`COR_CLUSTER` `#c084fc`, borda `#7c3aed`; antes, losango azul vazado), para não se confundir com a linha tracejada azul da tendência. O tooltip mostra uma linha por série cluster com a **soma das reps**: `Cluster 3+3+3 = 9 reps` (com 2 séries: `Cluster S1 3+3+3 = 9 reps` e `S2 3+2+2 = 7 reps`; blocos vazios não aparecem). Abaixo do gráfico, a legenda **"◆ Cluster Set"**, na mesma cor, como a do deload, quando houver algum. As linhas de cluster do tooltip também usam `COR_CLUSTER`.
  - A sessão em cluster **não entra** na média das 4 últimas nem no chip de tendência (igual ao deload, RG10): a troca de técnica não deve parecer ganho nem perda de força. O ponto continua na linha do Top Set.
  - Sessão que é cluster e deload ao mesmo tempo não existe (EF_02 RG3). Registro antigo com só a Série 1, ou com 4 a 6 blocos, é marcado do mesmo jeito.
  - **Volume Load:** ver RG7.
- **RG11** – **O registro vale mais que o resumo:** quando o mesmo treino (exercício, sessão e data) está em `registros` e em `dadosTreino`, o gráfico usa só o registro, que guarda deload, técnica e séries feitas.

---

## 4. Tela

### 4.1 Filtros

Painel recolhível (botão "Ocultar/Mostrar filtros").

| Nº | Campo | Tipo | Obrig. | Opção padrão |
|---|---|---|---|---|
| 01 | Treino | Checkboxes (múltipla escolha) | Não | Todos selecionados |
| 02 | Exercício | Select nativo (sem busca) | Não | Todos os exercícios |
| 03 | Período | Select sem pesquisa | Não | Tudo |

**Opções de período disponíveis** (`src/utils/timeFilter.ts`):

| Valor | Descrição |
|---|---|
| `Tudo` | Todo o histórico |
| `1M` | 1 mês |
| `3M` | 3 meses |
| `6M` | 6 meses |
| `1A` | 1 ano |
| `3A` | 3 anos |
| `5A` | 5 anos |

### 4.2 Seletor de Visão

Segmented control com 2 botões, no topo da tela (abaixo dos filtros):

| Botão | Visão |
|---|---|
| Progressão | Gráfico de Evolução de Carga (padrão) |
| Volume Load | Gráfico de Volume Load |

Ver **RG8**.

### 4.3 Visão "Progressão"

#### Gráfico de Evolução de Carga (Top Set)

- **Tipo:** Linha/Área.
- **Eixo X:** Data do treino.
- **Eixo Y:** Peso (kg) do Top Set.
- **Dado agrupador:** Exercício selecionado.
- **Tooltip:** Exibe data + ciclo + peso de cada série registrada + maior peso (Topset) + média das últimas 4 datas. Repetições só aparecem nas sessões em Cluster Set (`Cluster 3+3+3 = 9 reps`, RG10.1); `RegistroGraficoRaw` passa a levar os blocos de cada série cluster para isso.
- **Marcadores:** ponto normal; deload = círculo cinza vazado (RG10); Cluster Set = losango roxo preenchido (RG10.1).
- **Legenda (abaixo do gráfico, só quando houver):** `○ Deload (1 série)` · `◇ Cluster Set`.

### 4.4 Visão "Volume Load"

Ao selecionar esta visão, um seletor adicional de granularidade aparece:

| Nº | Campo | Tipo | Obrig. | Opção padrão |
|---|---|---|---|---|
| 01 | Agrupar por | Segmented control | Sim | Semana |

**Opções de granularidade:**

| Valor | Descrição |
|---|---|
| `semana` | Agrupa por semana (início na segunda-feira) |
| `mes` | Agrupa por mês calendário |
| `ano` | Agrupa por ano calendário |

#### Gráfico de Volume Load

- **Tipo:** Barra.
- **Eixo X:** Período (semana, mês ou ano, conforme granularidade escolhida).
- **Eixo Y:** Volume total do período (kg × reps), somando todas as sessões do exercício dentro do período.
- **Tooltip:** Exibe o período + volume total calculado + "Inclui Cluster Set" e/ou "Inclui deload", quando houver.
- **Destaque de técnica avançada:** Barras de períodos com ao menos uma sessão em Cluster Set são exibidas em âmbar, com tooltip "Inclui Cluster Set" e legenda "■ Cluster Set". Ver **RG7**.

### 4.5 Gráfico de Repetições (futuro — ainda não implementado)

- **Tipo:** Linha.
- **Eixo X:** Data do treino.
- **Eixo Y:** Repetições do Top Set.
- **Referência visual:** Linhas horizontais indicando os limites da faixa (mín / máx) do exercício selecionado.
- **Destaque de teto atingido:** Pontos em que as reps atingem ou ultrapassam o limite superior da faixa são exibidos em verde com ícone de seta para cima (↑). Ver **RG6**.

---

## 5. Mensagens do Sistema

| Identificador | Tipo | Cor | Texto |
|---|---|---|---|
| `[sem_dados]` | Informação | Cinza | Sem registros para listar. |
