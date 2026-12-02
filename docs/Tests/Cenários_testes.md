# GymWave Strength — Documentacao de Testes

**Total: 481 testes | 37 arquivos de teste**
**Framework: Vitest + React Testing Library**

---

## 1. UTILS

### 1.1 validators (15 testes)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | Email valido `user@test.com` | Retorna null (sem erro) |
| 2 | Email vazio | Retorna mensagem de erro |
| 3 | Email sem `@` | Retorna mensagem de erro |
| 4 | Email sem dominio | Retorna mensagem de erro |
| 5 | CPF com 11 digitos | Retorna null (sem erro) |
| 6 | CPF com mascara `123.456.789-01` | Retorna null (aceita pontuacao) |
| 7 | CPF vazio | Retorna mensagem de erro |
| 8 | CPF com menos de 11 digitos | Retorna mensagem de erro |
| 9 | Telefone com 11 digitos (celular) | Retorna null (sem erro) |
| 10 | Telefone com 10 digitos (fixo) | Retorna null (sem erro) |
| 11 | Telefone vazio | Retorna mensagem de erro |
| 12 | Senha forte `Senha@123` | Retorna null (sem erro) |
| 13 | Senha com menos de 8 caracteres | Retorna mensagem de erro |
| 14 | Campos todos preenchidos | `validateEmptyFields` retorna null |
| 15 | Campo vazio em objeto | Retorna string com nome do campo faltante |

---

### 1.2 storage (21 testes)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | localStorage vazio | `carregarDados` retorna objeto vazio |
| 2 | Dados salvos via `setItem` | `carregarDados` retorna dados identicos |
| 3 | Ciclo com todos pesos e reps vazios | `salvarDados` ignora o ciclo |
| 4 | Ciclo com pelo menos um peso preenchido | Preserva o ciclo |
| 5 | Salvar e recuperar registro no logbook | `carregarHistorico` retorna 1 entrada |
| 6 | Dois registros para o mesmo exercicio | `carregarHistorico` retorna 2 entradas |
| 7 | Exercicio sem historico | `carregarHistorico` retorna array vazio |
| 8 | Registro com `seriesValidas=3` | Extra kg e reps persistidos |
| 9 | `ultimoRegistro` — dois registros | Retorna o de maior `dataTs` |
| 10 | `ultimoRegistro` — filtra por `treinoId` | Retorna so o do treino correto |
| 11 | `ultimoRegistro` — sem registros | Retorna null |
| 12 | `exercicioDeveSubirPeso` — sem historico | Retorna false |
| 13 | `exercicioDeveSubirPeso` — bateu teto | Retorna true |
| 14 | `exercicioDeveSubirPeso` — nao bateu teto | Retorna false |
| 15 | BC com 4 blocos — `salvarRegistro` | `clusterSeries` com 4 objetos `{kg, reps}` persistido |
| 16 | RP com 2 blocos — `salvarRegistro` | `clusterSeries` com 2 objetos, `tecnica="RP"` persistido |
| 17 | `ultimoRegistro` com BC — `clusterSeries` | Array de 4 blocos preservado intacto |
| 18 | Registro sem tecnica | `clusterSeries` e `tecnica` ficam `undefined` |
| 19 | Mix normal + BC no mesmo historico | Ambos convivem: 2 entradas, tipos distintos |
| 20 | BC com blocos parciais | Todos os 4 blocos salvos, inclusive os zerados |
| 21 | `seriesValidas` no `ultimoRegistro` | Retorna o valor do registro mais recente |

---

### 1.3 timeFilter (10 testes)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | Array de opcoes de intervalo | Contem exatamente 7 opcoes |
| 2 | Primeira opcao | Valor e `Tudo` |
| 3 | Todas as opcoes esperadas | `Tudo, 1M, 3M, 6M, 1A, 3A, 5A` |
| 4 | Intervalo `Tudo` | `getCutoffTs` retorna 0 |
| 5 | Intervalo `1M` | Retorna NOW menos 30 dias |
| 6 | Intervalo `3M` | Retorna NOW menos 91 dias |
| 7 | Intervalo `6M` | Retorna NOW menos 182 dias |
| 8 | Intervalo `1A` | Retorna NOW menos 365 dias |
| 9 | Intervalo `3A` | Retorna NOW menos 1095 dias |
| 10 | Cutoff de `1M` vs `3M` | `1M` e mais recente que `3M` |

---

### 1.4 volumeLoadCalc (19 testes)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | localStorage vazio | Retorna array vazio |
| 2 | Dados de ano passado (fora da semana) | Nenhum musculo retornado |
| 3 | Supino 100x7 + 85x12 esta semana | Volume = 1720 |
| 4 | Dois exercicios do mesmo musculo | Acumula volumes (500+240 = 740) |
| 5 | Volume atual > semana anterior (1000 vs 800) | Delta = +25% |
| 6 | Exercicio sem mapeamento muscular | Ignorado (array vazio) |
| 7 | Conta series validas corretamente | `seriesAtual` = 2 para Top Set + Back-off |
| 8 | Logbook: `seriesValidas=3` com extra | Volume inclui extra; `seriesAtual` = 3 |
| 9 | Logbook: `seriesValidas=2` sem extra | `seriesAtual` = 2 |
| 10 | Logbook: `seriesValidas=2` mesmo com extraKg | Extra ignorado; `seriesAtual` = 2 |
| 11 | `calcTotalVolumeWeek` sem treinos | Retorna 0 |
| 12 | `calcTotalVolumeWeek` Supino + Agachamento | Soma total = 1650 |
| 13 | BC com 4 blocos todos preenchidos | Volume = 80×10+80×8+78×7+78×6 = 2454 |
| 14 | RP com 2 blocos | Volume = 100×8+100×5 = 1300 |
| 15 | BC com 2 blocos preenchidos e 2 zerados | `seriesAtual` = 2 (so os preenchidos) |
| 16 | BC com 3 blocos zerados e 1 preenchido | Volume = apenas o bloco preenchido (800) |
| 17 | BC com `clusterSeries: []` (vazio) | Fallback para topSet/backoff; volume = 1720 |
| 18 | Registro normal sem `clusterSeries` | Caminho normal inalterado; volume = 1720 |
| 19 | BC + registro normal do mesmo musculo mesma semana | Volumes acumulados corretamente (2454+500=2954) |
| 20 | Musculo com 2 series na semana | Badge de classificacao retornado: `"abaixo_estimulo"` (< 4 series) |
| 21 | Musculo com 6 series na semana | Badge retornado: `"adequado"` (4–10 series) |
| 22 | Musculo com 12 series na semana | Badge retornado: `"volume_alto"` (11–16 series) |
| 23 | Musculo com 18 series na semana | Badge retornado: `"risco_overtraining"` (> 16 series) |

---

### 1.5 workoutMetrics (13 testes)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | Todos pesos zero | `computeSessionPoint` retorna null |
| 2 | Pesos vazios | Retorna null |
| 3 | Data invalida | Retorna null |
| 4 | Pesos `100, 90, 80` | TopSet = 100 (primeiro peso) |
| 5 | Tres series com pesos | Backoff1 e Backoff2 extraidos corretamente |
| 6 | Apenas 1 serie registrada | Backoffs ficam como 0 |
| 7 | Data `01/01/2026` | Parseia DD/MM/YYYY e gera timestamp |
| 8 | Banco vazio | `buildExerciseHistory` retorna objeto vazio |
| 9 | Registros de datas diferentes | Ordena por data crescente |
| 10 | Mesma data com topSets diferentes | Mantem apenas o melhor topSet |
| 11 | Dois exercicios diferentes | Historicos separados por exercicio |
| 12 | Registro com data invalida | Ignorado no historico |
| 13 | Registro com todos pesos vazios | Ignorado no historico |

---

### 1.6 validateUUID (9 testes)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | UUID valido em lowercase | Retorna true |
| 2 | UUID valido em uppercase | Retorna true |
| 3 | UUID com letras mistas | Retorna true |
| 4 | String vazia | Retorna false |
| 5 | UUID sem hifens | Retorna false |
| 6 | UUID com segmento faltando | Retorna false |
| 7 | UUID com caracteres invalidos (`g`, `z`) | Retorna false |
| 8 | Texto aleatorio | Retorna false |
| 9 | UUID com espacos nas bordas | Retorna false |

---

### 1.7 handleApiError (7 testes)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | Erro generico com mensagem padrao | Exibe alert e relanca o erro |
| 2 | Error nativo com mensagem customizada | Alert mostra mensagem do Error |
| 3 | AxiosError com `response.data.message` | Alert mostra mensagem da API |
| 4 | AxiosError sem `response.data.message` | Alert mostra mensagem padrao |
| 5 | AxiosError sem `response` (rede caiu) | Alert mostra mensagem padrao |
| 6 | Erro que nao e Error nem AxiosError | Alert mostra mensagem padrao |
| 7 | Qualquer erro | Loga no `console.error` |

---

### 1.8 validationErrors (6 testes)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | Objeto de mensagens | Contem todas as 12 chaves esperadas |
| 2 | Todas as mensagens | Sao strings nao vazias |
| 3 | Mensagem `required` | Texto e `Este campo e obrigatorio.` |
| 4 | Mensagem `passwordMismatch` | Contem a palavra `senhas` |
| 5 | Mensagem `invalidCPF` | Contem formato `XXX.XXX.XXX-XX` |
| 6 | Mensagem `invalidPhone` | Contem formato `(XX) XXXXX-XXXX` |

---

### 1.9 epleyCalc

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | `calcEpley(100, 5)` | Retorna 116.67 (100 × (1 + 5/30)) |
| 2 | `calcEpley(100, 1)` | Retorna 103.33 |
| 3 | `calcEpley(100, 0)` | Retorna 100 (reps=0 retorna o peso sem acrescimo) |
| 4 | `calcEpley(0, 5)` | Retorna 0 |
| 5 | Registro modo padrao — `extractReferenceBlock` | Retorna `{peso, reps}` do Top Set |
| 6 | Registro modo BC — `extractReferenceBlock` | Retorna `{peso, reps}` do Bloco 1 (R1); demais blocos ignorados |
| 7 | Registro modo RP — `extractReferenceBlock` | Retorna `{peso, reps}` do Bloco 1 (R1); demais blocos ignorados |
| 8 | Registro BC sem Bloco 1 preenchido | `extractReferenceBlock` retorna null |
| 9 | `estimar1RM(100, 5, 8)` | Vale como 7RM: Epley com 5 + 2 reps |
| 10 | `estimar1RM` com RPE 10 ate 10 reps | Igual ao Epley puro |
| 11 | `estimar1RM(100, 1, 10)` | 100 (o proprio 1RM) |
| 12 | `estimar1RM(100, 15, 10)` | Mayhew (141.73), menor que o Epley, `aproximado: true` |
| 13 | Reps de 8 a 20 com RPE 10 | 1RM nunca cai ao cruzar as 10 reps |
| 14 | Sem RPE, RPE abaixo de 7, peso ou reps zerados | Retorna null |

### 1.10 esforco (RPE/RIR)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | `normalizarRpe` com 6, 6.5, 7, 8.5, 10 | Aceita (meio ponto so em registro antigo) |
| 2 | `normalizarRpe` com 5.5, 10.5, 8.2, NaN, texto, null | Retorna undefined |
| 3 | Opcoes da tela em RPE / RIR | `≤6, 7, 8, 9, 10` / `0, 1, 2, 3, 4+` |
| 4 | `rpeDaTela` com 6 a 10 inteiro / 7.5, 8.5, 9.5, fora da escala, texto | Aceita / null |
| 5 | Rotulos RPE 10 / 8 / 8.5 / 6 | RIR 0 / 2 / 1.5 / 4+ |
| 6 | `rotuloAlvo` 7 a 8 / 9 a 10 | `RPE 7–8`, `RIR 2–3` / `RPE 9–10`, `RIR 0–1` |
| 7 | `passouDoAlvo`, alvo 7 a 8 | RPE 8 nao; 8.5, 9 e 10 sim |
| 8 | `passouDoAlvo`, alvo 9 a 10 | Nunca passa |
| 9 | Teto com RPE 6, 7 ou 8 e alvo 7 a 8 | Sobe peso |
| 10 | Teto com RPE 8.5, 9 ou 10 e alvo 7 a 8 | Repete a carga |
| 11 | Teto com RPE 8, 9 ou 10 e alvo 9 a 10 | Sobe peso |
| 12 | Teto sem RPE (registro antigo) | Sobe |
| 13 | Sem teto, mesmo com RPE 6 | Nao sobe |
| 14 | Fadiga, alvo 7 a 8: 8 → 9 → 9, 8 → 9 → 10, 9 → 10 → 10, 7 → 8 → 9 → 9, 8 → 9 → 9 → 9 | Alerta com kg, RPE inicial, RPE atual e treinos |
| 15 | Fadiga, alvo 9 a 10: 9 → 10 → 10, 8 → 10 → 10 | Alerta |
| 16 | Fadiga: um dia ruim (8 → 9, 8 → 8 → 9, 8 → 9 → 8) | Sem alerta |
| 17 | Fadiga: dentro do alvo (6 → 7 → 8, 7 → 8 → 8; alvo 9 a 10: 8 → 9 → 9) | Sem alerta |
| 18 | Fadiga: passou do alvo so no ultimo (7 → 8 → 9; alvo 9 a 10: 8 → 9 → 10) | Sem alerta |
| 19 | Fadiga: estavel (9 → 9 → 9), alta < 1, RPE caiu no ultimo, sem RPE, mesma semana | Sem alerta |
| 20 | Fadiga: mais reps ou menos reps | Sem alerta (nao e a mesma comparacao) |
| 21 | Fadiga: outra carga, cluster ou treino sem RPE no meio | Ignorados na sequencia |
| 22 | Fadiga: mesmo exercicio em outra sessao com outra carga | Nao apaga o alerta da sessao original |
| 23 | Fadiga: deload no meio ou no fim | Zera a contagem |
| 24 | Fadiga: carga mudou no ultimo treino | Alerta encerrado |
| 25 | Fadiga: primeiro treino fora das 6 semanas | Nao entra na sequencia |
| 26 | Regressao: reps 10 → 9 → 8 na mesma carga, RPE 9 e 10 nos 2 ultimos | Alerta com kg, reps `[10, 9, 8]` |
| 27 | Regressao: 11 → 10 → 9 → 8 | Alerta com as 4 reps |
| 28 | Regressao: 10 → 10 → 9 → 8 / 8 → 10 → 9 → 8 | Sequencia abre no treino antes da queda: `[10, 9, 8]` |
| 29 | Regressao: RPE 6 no treino que abriu a sequencia; 9.5 antigo nos ultimos | Alerta |
| 30 | Regressao: RPE 8 em um dos 2 ultimos | Sem alerta |
| 31 | Regressao: so 2 treinos, so 1 queda (10 → 10 → 9), queda interrompida (10 → 9 → 9), recuperou (10 → 8 → 9), estavel | Sem alerta |
| 32 | Regressao: nao depende do alvo do exercicio | Mesmo resultado em pesado e isolador |
| 33 | Regressao: deload no meio ou no fim | Zera a contagem |
| 34 | Regressao: primeiro treino a 42 dias / 43 dias do ultimo | Entra / nao entra |
| 35 | Regressao: 9 dias / 10 dias entre o primeiro e o ultimo; duas sessoes na mesma semana | Sem alerta / alerta / sem alerta |
| 36 | Regressao: carga mudou no ultimo treino | Sem alerta |
| 37 | Regressao: outra carga, cluster, treino sem RPE ou sem reps no meio | Ignorados na sequencia |
| 38 | Regressao: outra sessao com outra carga; sessao sem historico; lista fora de ordem; vazia | Igual a fadiga (cenarios 22 e 23); ordem nao importa; sem alerta |
| 39 | Fadiga e regressao no mesmo historico | Nunca as duas |
| 40 | `faixaAlvo` 7 a 8 em RPE / RIR | `7–8` / `2–3` |

### 1.11 registros — RPE por serie

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | RPE em Top Set 1, Top Set 2, Back-off e Serie 4 | Vai e volta no formato v3 |
| 2 | RPE de Cluster Set | Gravado no ultimo bloco de cada serie; volta em `clusterRpe`/`clusterRpe2` |
| 3 | Serie sem RPE | Registro sem o campo `rpe` (igual aos antigos) |
| 4 | RPE invalido vindo de importacao | Campo descartado; treino mantido |
| 5 | Exportar CSV | Coluna `rpe` no fim; vazia quando nao anotado |

### 1.12 datas — regra unica (INDICE "Formato de Data")

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | `parseDataBR` com `04/11/2026`, `4/1/2026`, espacos em volta, 29/02 bissexto | Meia-noite local do dia |
| 2 | `parseDataBR` com vazio, texto, incompleta, ano de 2 digitos, ISO, `31/02/2026`, `29/02/2025`, dia/mes 0 ou 13 | null (nunca vira hoje nem outro dia) |
| 3 | `dataBRparaDate` (calendario) | Date do dia; invalida retorna null |
| 4 | `parseDataISO` valida / invalida | Timestamp / null |
| 5 | `formatarBR` | Zero a esquerda; ida e volta preserva a data |
| 6 | `hojeBR` as 23h30 | Dia local |
| 7 | `diasDesde` | Dias inteiros |
| 8 | `dataBRparaISO` / `dataISOparaBR` | Trocam a escrita; o que nao entendem volta igual |
| 9 | Arquivos de `src/` fora de `datas.ts` | Nenhum quebra nem monta data por conta propria |
| 10 | `dadosTreino` com `31/02/2026`, `03/03/26`, `abc` | Fora do grafico, do volume do periodo e do volume por semana |
| 11 | Registro guardado com `2026-02-31` | Fora de graficos, volume e Powerlifter, sem ser apagado |
| 12 | Relatorios com data invalida | No fim da lista, em qualquer periodo |
| 13 | `8/6/2026` no `dadosTreino` e `08/06/2026` no registro | Mesmo treino: volume nao dobra |

---

## 2. DATA

### 2.1 cycles (19 testes)

Progressão: C1 Pico (5–6 reps · 2 séries) → C2 Intens. (7–8 · 3) → C3 Acum. (9–12 · 3) → C4 Deload (12–15 · 2)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | Array de ciclos | Contem exatamente 4 ciclos |
| 2 | IDs dos ciclos | C1, C2, C3, C4 nessa ordem |
| 3 | IDs unicos | Nenhum ID duplicado |
| 4 | Campos obrigatorios | Titulo, sigla e objetivo preenchidos |
| 5 | Faixa de reps | repMin < repMax em todos |
| 6 | Reps positivas | repMin e repMax > 0 |
| 7 | C1 Pico — faixa de reps | repMin=5, repMax=6 |
| 8 | C2 Intensificacao — faixa de reps | repMin=7, repMax=8 |
| 9 | C3 Acumulacao — faixa de reps | repMin=9, repMax=12 |
| 10 | C4 Deload — faixa de reps | repMin=12, repMax=15 |
| 11 | Series validas | Valor e 2 ou 3 em todos |
| 12 | C1 Pico | 2 series validas (alta intensidade, poucos sets) |
| 13 | C2 Intensificacao | 3 series validas |
| 14 | C3 Acumulacao | 3 series validas (maximo volume) |
| 15 | C4 Deload | 2 series validas (recuperacao) |
| 16 | C1 vs demais | C1 Pico tem a menor faixa de reps |
| 17 | C4 vs demais | C4 Deload tem a maior faixa de reps |
| 18 | Progressao C1 a C3 | reps crescem de C1 para C3 |
| 19 | C3 vs C2 | Acumulacao tem reps mais altas que Intensificacao |

---

### 2.2 muscleMap (22 testes)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | Exercicios de Upper A | Todos tem mapeamento muscular |
| 2 | Exercicios de Lower A | Todos tem mapeamento muscular |
| 3 | Exercicios de Upper B | Todos tem mapeamento muscular |
| 4 | Exercicios de Lower B | Todos tem mapeamento muscular |
| 5 | Exercicios de Braco | Todos tem mapeamento muscular |
| 6 | Todas as sessoes | Nenhum exercicio sem mapeamento |
| 7 | Grupo Peitoral | Presente no mapa |
| 8 | Grupo Costas | Presente no mapa |
| 9 | Grupo Ombro | Presente no mapa |
| 10 | Grupo Quadriceps | Presente no mapa |
| 11 | Grupo Posterior/Gluteo | Presente no mapa |
| 12 | Grupo Panturrilha | Presente no mapa |
| 13 | Grupo Braco | Presente no mapa |
| 14 | Grupo Core | Presente no mapa |
| 15 | Todos os valores do mapa | Pertencem a um dos 8 grupos |
| 16 | Supino Reto | Mapeado para Peitoral |
| 17 | Barra fixa | Mapeado para Costas |
| 18 | Desenvolvimento Lateral cabo | Mapeado para Ombro |
| 19 | Agachamento | Mapeado para Quadriceps |
| 20 | Stiff | Mapeado para Posterior/Gluteo |
| 21 | Panturrilha sentado | Mapeado para Panturrilha |
| 22 | Abdomen no cabo | Mapeado para Core |

---

### 2.3 sessionExercises (14 testes)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | Estrutura geral | Exatamente 5 sessoes |
| 2 | SESSOES_LABELS | Lista todas as 5 sessoes |
| 3 | Nomes das sessoes | Upper A, Lower A, Upper B, Lower B, Braco |
| 4 | Upper A | Pelo menos 6 exercicios |
| 5 | Lower A | Pelo menos 6 exercicios |
| 6 | Upper B | Pelo menos 6 exercicios |
| 7 | Lower B | Pelo menos 6 exercicios |
| 8 | Braco | Pelo menos 2 exercicios |
| 9 | Todos exercicios | Nome e musculo preenchidos |
| 10 | Nomes vs catalogo | Todos existem no array EXERCICIOS |
| 11 | Upper A | Contem exercicio de peito |
| 12 | Todos exercicios | `rpeAlvo` cadastrado, dentro de 6 a 10 (EF_02 RG28) |
| 13 | Agachamento livre, Supino reto barra (Upper A e Upper B), Terra sumo, Barra fixa | Alvo 7 a 8 |
| 14 | Os demais | Alvo 9 a 10 |

---

### 2.4 exercise (8 testes)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | Exportacao | Array nao vazio |
| 2 | Tipo dos itens | Todas strings nao vazias |
| 3 | Duplicatas | Nenhum nome duplicado |
| 4 | Compostos principais | Contem Agachamento, Levantamento Terra, Supino |
| 5 | Isolamento | Contem Cadeira Extensora, Triceps Polia |
| 6 | Costas | Contem Barra fixa, Puxada na Frente, Remada |
| 7 | Core | Contem Abdomen no cabo |
| 8 | Panturrilha | Pelo menos 2 exercicios de panturrilha |

---

## 3. SERVICES

### 3.1 authService (8 testes)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | Registrar novo usuario | Salva token no localStorage |
| 2 | Registro bem-sucedido | Retorna objeto com `token` |
| 3 | Registrar email duplicado | Lanca erro |
| 4 | Registro | Salva email no localStorage |
| 5 | Login com credenciais corretas | Retorna token |
| 6 | Login com credenciais validas | Token salvo no localStorage |
| 7 | Login com senha incorreta | Lanca erro |
| 8 | Login com email inexistente | Lanca erro |

---

### 3.2 userService (5 testes)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | Sem token no localStorage | Retorna null e redireciona |
| 2 | Token presente mas sem email | Retorna null |
| 3 | Token e email validos com usuario cadastrado | Retorna dados do usuario |
| 4 | Token JWT expirado | Lanca erro `Token expirado` |
| 5 | Email nao encontrado na base local | Lanca erro `Usuario nao encontrado` |

---

### 3.3 exerciseDbService — fetchExerciseGif

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | Chave da API vazia ou nao definida | Retorna null e nao chama a API |
| 2 | Chave definida depois de o arquivo carregar | Usa a chave nova (lida a cada chamada) |
| 3 | Requisicao | URL com o termo em ingles; chave e host nos cabecalhos |
| 4 | Exercicio sem termo de busca | Retorna null e nao chama a API |
| 5 | Exercicio com outro nome (`Extensão de pernas`) | Usa o termo do catalogo (`leg extension`) |
| 6 | Resposta em lista ou em `{ data: [...] }` | Retorna o `gifUrl` |
| 7 | Varios exercicios na resposta | Usa o primeiro |
| 8 | Lista vazia, sem `gifUrl`, `gifUrl` vazio, formato inesperado ou null | Retorna null |
| 9 | Resposta nao-ok, mesmo com GIF no corpo | Retorna null |
| 10 | Falha de rede | Repassa o erro para quem chamou |
| 11 | Segunda busca do mesmo exercicio | Vem do cache, sem chamar a API |
| 12 | Exercicios diferentes | Cada um com o proprio GIF |
| 13 | Busca que falhou | Nao fica no cache; a proxima tenta de novo |

---

## 4. CONTEXTS

### 4.1 AuthContext (4 testes)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | Importar AuthContext | Exporta contexto React valido |
| 2 | Valor padrao do contexto | E `undefined` |
| 3 | `useAuth` fora do AuthProvider | Lanca erro com mensagem especifica |
| 4 | `useAuth` dentro do AuthProvider | Retorna user, login e logout |

---

## 5. HOOKS

### 5.1 useDadosTreino (5 testes)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | localStorage vazio | Retorna objeto vazio |
| 2 | Dados com Supino C1 | Agrupa registros por exercicio |
| 3 | Ciclo legado `Ciclo 1` | Normaliza para `C1` |
| 4 | Tres pesos `120, 100, 90` | TopSet calculado como 120 |
| 5 | Pesos todos invalidos/vazios | Registro ignorado |

---

### 5.2 useRelatorio (9 testes)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | localStorage vazio | Retorna linhas vazias |
| 2 | Dados presentes | Carrega registros ao montar |
| 3 | Multiplas datas | Ordena por data decrescente |
| 4 | Lista de exercicios | Exercicios unicos e ordenados |
| 5 | Filtrar por exercicio `Agachamento` | So exibe linhas de Agachamento |
| 6 | Filtro de exercicio vazio | Retorna todas as linhas |
| 7 | Filtro de periodo `1M` | Exclui registros fora de 30 dias |
| 8 | Editar observacao do registro 0 | Atualiza a linha correta |
| 9 | Excluir registro 0 | Remove a linha do estado |

---

### 5.3 useBreakpoint (7 testes)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | Tela 1024x900 (desktop) | Retorna `false` (nao e mobile) |
| 2 | Tela 500x800 (mobile) | Retorna `true` (e mobile) |
| 3 | Breakpoint customizado 400 em tela 500 | Retorna `false` |
| 4 | innerHeight 600 menor que breakpoint | Retorna `true` |
| 5 | Resize de 1024 para 500 | Atualiza de `false` para `true` |
| 6 | Desmontar componente | Remove event listeners |
| 7 | Evento orientationchange | Listener registrado e removido |

---

## 6. PAGES

### 6.1 Login (9 testes)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | Renderizacao | Exibe titulo `Digite sua senha` |
| 2 | Campo de email | Placeholder `E-mail` presente |
| 3 | Campo de senha | Placeholder `Senha` presente |
| 4 | Botao de entrar | Botao `Entrar` visivel |
| 5 | Link de cadastro | Texto `Cadastre-se aqui` visivel |
| 6 | Digitar no email | Chama `handleChange` uma vez |
| 7 | Submeter formulario | Chama `handleSubmit` uma vez |
| 8 | passwordVisible=false | Campo senha tipo `password` |
| 9 | passwordVisible=true | Campo senha tipo `text` |

---

## 7. ROUTER

### 7.1 PrivateRoute (4 testes)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | Sem token no localStorage | Conteudo protegido nao e exibido |
| 2 | Sem token | Redireciona para `/` |
| 3 | Com token valido | Renderiza children normalmente |
| 4 | Com token e multiplos children | Renderiza todos os children |

---

## 8. COMPONENTES UI

### 8.1 Input + Button (6 testes)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | Input com placeholder `Teste` | Input renderizado no DOM |
| 2 | Digitar no input | `onChange` chamado 1 vez |
| 3 | Input com value `42` | Valor exibido no campo |
| 4 | Button com texto `Salvar` | Botao renderizado |
| 5 | Clicar no button | `onClick` chamado 1 vez |
| 6 | Button variante `outline` | Renderiza sem erro |

---

### 8.2 FormField (8 testes)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | FormField com placeholder | Input renderizado no DOM |
| 2 | FormField com label | Label visivel |
| 3 | FormField sem label | Nenhum label no DOM |
| 4 | Erro `Campo obrigatorio` | Mensagem de erro exibida |
| 5 | Erro null | Nenhuma mensagem de erro |
| 6 | Digitar no campo | `onChange` chamado 1 vez |
| 7 | Value `Maria` | Valor exibido no input |
| 8 | Campo de senha `isPasswordField` | Tipo do input e `password` |

---

### 8.3 CheckboxGroup (8 testes)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | 3 opcoes fornecidas | Todas as opcoes renderizadas |
| 2 | Linhas de baixo | Textos secundarios visiveis |
| 3 | Selected `C2` | Apenas checkbox C2 marcado |
| 4 | Modo single: clicar em C1 | `onChange` chamado com `["C1"]` |
| 5 | Modo single: clicar em outro | Substitui selecao anterior |
| 6 | Modo single: clicar no ja selecionado | Deseleciona (array vazio) |
| 7 | Modo multiple: adicionar C2 | `onChange` com `["C1", "C2"]` |
| 8 | Modo multiple: remover C1 | `onChange` com `["C2"]` |

---

### 8.4 NativeSelect (6 testes)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | 3 opcoes | Todas renderizadas |
| 2 | Label `Periodo` | Label visivel |
| 3 | Sem label | Nenhum label no DOM |
| 4 | Selecionar opcao B | `onChange` chamado com `"b"` |
| 5 | Value `b` | Select exibe opcao B selecionada |
| 6 | Disabled=true | Select desabilitado |

---

### 8.5 IconButton (4 testes)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | Icone passado como prop | Icone renderizado |
| 2 | Clicar no botao | `onClick` chamado 1 vez |
| 3 | Title `Excluir` | Atributo title presente |
| 4 | Elemento renderizado | E um `<button>` |

---

## 9. COMPONENTES DE FEATURE

### 9.1 TreinoSessao

**Renderização inicial (3)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | Titulo | `GymWave Strength` visivel |
| 2 | Seletores de sessao | Upper A, Upper B, Lower A, Lower B, Braço visiveis |
| 3 | Sem sessao selecionada | Mensagem `selecione um treino` exibida |

**Seleção de sessão (6)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 4 | Selecionar Upper A | `Supino reto barra` carregado como primeiro exercicio |
| 5 | Selecionar Lower A | `Terra sumô` carregado como primeiro exercicio |
| 6 | Selecionar Upper B | `Barra fixa pronada` carregado como primeiro exercicio |
| 7 | Selecionar Lower B | `Agachamento livre` carregado como primeiro exercicio |
| 8 | Selecionar Braço | `Tríceps testa` carregado como primeiro exercicio |
| 9 | Sessao com 8 exercicios | Contador `1 / 8` exibido |

**Top Set + Back-off (6)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 10 | Bloco Top Set | Campos kg e reps presentes com labels corretos |
| 11 | Confirmar Top Set sem dados | Botao desabilitado (`disabled`) |
| 12 | Confirmar Top Set com dados validos | Bloco Back-off aparece |
| 13 | Back-off apos confirmar Top Set 100kg | Peso sugerido automaticamente = 85 (85%) |
| 14 | Confirmar Top Set com reps no teto | Nenhum status de resultado no bloco; `Editar Top Set 1` visivel |
| 15 | Confirmar Top Set abaixo da faixa (3 reps) | Nenhum status de resultado no bloco; `Editar Top Set 1` visivel |

**Série Extra (seriesValidas) (6)**

`seriesValidas` vem sempre do plano (`planoTreino` ou padrão `SESSOES`) — nunca do histórico/`logbook`. Ver EF_02 RG1.2 e MIGRACAO.md.

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 16 | `planoTreino` com `series_validas=3` | Badge `3 válidas` exibido |
| 17 | Sem historico (padrao) | Badge `2 válidas` exibido |
| 18 | `planoTreino` com `series_validas=3` + Top Set + Back-off confirmados | Bloco `Série Extra` aparece |
| 19 | `seriesValidas=2` (padrao) | Bloco `Série Extra` nao aparece |
| 20 | Salvar com `seriesValidas=2` | `seriesValidas=2` persistido no logbook |
| 20b | `planoTreino` com `series_validas=3` + logbook com `seriesValidas=2` (treino anterior) | Badge `3 válidas` exibido — plano prevalece sobre historico |

**Banners de progressão (1)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 21 | Primeiro registro do exercicio | Aviso azul `[primeiro_registro]` no card do ultimo treino (cenario 168) |

**Navegação entre exercícios (2)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 22 | Clicar `Pular` | Contador avanca para `2 / 8` |
| 23 | Setas de navegacao anterior / proximo | Contador atualiza corretamente nos dois sentidos |

**Salvamento (2)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 24 | Confirmar + Salvar | Registro persistido em `logbook` e `dadosTreino` no localStorage |
| 25 | Apos salvar | Toast `treino salvo` visivel e bloco de resumo exibido |

**Edição de exercícios já confirmados (5)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 26 | Campos Top Set apos confirmacao | Inputs continuam editaveis (nao desabilitados) |
| 27 | Voltar para exercicio confirmado | Valor de kg preservado e editavel |
| 28 | Editar kg apos confirmacao e navegar | Novo valor permanece ao voltar |
| 29 | Clicar `Editar Top Set` | Botao `Confirmar Top Set` reaparece |
| 30 | Top Set + Back-off confirmados | Indicador `✓` verde no nome do exercicio |

**Rascunho por sessão (3)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 31 | Digitar em Upper A, trocar para Upper B e voltar | Valor digitado em Upper A restaurado |
| 32 | Confirmar Top Set em Upper A, trocar e voltar | Estado de confirmacao (`topSetConfirmed`) preservado |
| 33 | Upper B comeca limpo mesmo com dados em Upper A | Inputs de Upper B vazios |

**Diferenciação visual — sugestão do histórico (4)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 34 | Peso vem do historico | Input tem `data-suggestion="true"` |
| 35 | Usuario edita o campo sugerido | `data-suggestion` removido |
| 36 | Sem historico | Input nao tem `data-suggestion` |
| 37 | Apos confirmar Top Set com sugestao | `data-suggestion` removido |

**Tela de revisão pré-save (8)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 38 | Ultimo exercicio | Botao `Ver Resumo` visivel em vez de `Salvar treino` |
| 39 | Clicar `Ver Resumo` | Tela de revisao com `Revisar antes de salvar` aparece |
| 40 | Tela de revisao | Todos os exercicios da sessao listados |
| 41 | Exercicio com Top Set + Back-off confirmados | `Top: 100kg × 7reps` exibido no resumo |
| 42 | Exercicio com `Pular` | `Pulado` exibido no resumo |
| 43 | Clicar `Editar` no primeiro exercicio da revisao | Volta para exercicio 1 (`1 / 8`) |
| 44 | Clicar `Voltar ao exercicio` | Revisao fecha; exercicio atual reexibido |
| 45 | Clicar `Confirmar e Salvar Treino` | Dados persistidos; toast e resumo pos-save exibidos |

**Alterações não salvas (4)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 46 | Digitar kg no Top Set | `onUnsavedChanges` chamado com `true` |
| 47 | Apos salvar treino | `onUnsavedChanges` chamado com `false` |
| 48 | Sem sessao selecionada | `onUnsavedChanges` chamado com `false` |
| 49 | Com alteracoes nao salvas | Listener `beforeunload` registrado no `window` |

**Banner de PR em tempo real (4)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 50 | Top Set 100kg / 7reps, PR historico 1RM=100 → 1RM atual=123.33 | Banner `[banner_pr]` exibido (verde/dourado pulsante) |
| 51 | Top Set 80kg / 5reps, PR historico 1RM=130 → 1RM atual=93.33 | Banner permanece no estado normal (abaixo do PR) |
| 52 | Faixa 6–8reps, digitar reps=8 (teto) independente do peso historico | Banner `[banner_pr]` ativo ao atingir o teto da faixa |
| 53 | Apagar campo de peso apos banner_pr estar ativo | Banner retorna ao estado normal imediatamente |

**Tecnica Deload — 1 serie valida (20)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 54 | Chip `Deload` renderizado | Botao `Deload` visivel no card |
| 55 | Ativar Deload com historico (100kg) | Aviso de deload visivel; Top Set pré-preenchido com 100kg |
| 56 | Ativar Deload | Bloco Back-off oculto |
| 57 | Ativar Deload | Top Set preservado conforme historico |
| 58 | Desativar Deload com historico (backoff 85kg) | Bloco Back-off restaurado com valor do historico (85kg) |
| 59 | Desativar Deload sem historico | Bloco Back-off restaurado limpo |
| 60 | Deload mutua exclusividade — ativar RP após Deload | Chip RP ativo; chip Deload inativo |
| 61 | Deload mutua exclusividade — ativar Deload após RP | Chip Deload ativo; chip RP inativo |
| 62 | Exercicio feito em Deload — `isExerciseDone` | Ponto verde/titulo com `✓` apos confirmar Top Set |
| 63 | Botao `Proximo` em Deload sem Top Set confirmado | Aviso exibido; nao avanca |
| 64 | Botao `Proximo` em Deload com Top Set confirmado | Avanca normalmente |
| 65 | Salvar treino com Deload | `isDeload: true` no registro do logbook |
| 66 | Salvar treino com Deload | `backoffKg: 0` no registro |
| 67 | Salvar treino com Deload | `topSetKg` correto no registro |
| 68 | Revisao pre-save com exercicio Deload | Etiqueta `· Deload` em cinza visivel |
| 69 | Ativar Deload e confirmar Top Set | Titulo do exercicio exibe `✓` |
| 70 | Deload com `Proximo` validacao | Back-off NAO e exigido |
| 71 | Ativar Deload restaura pesos do historico no Top Set | Campo Top Set kg = peso do ultimo registro |
| 72 | Desativar Deload restaura Back-off com sugestao azul | `data-suggestion="true"` nos campos de Back-off restaurados |
| 73 | Salvar com Deload — `seriesValidas=1` | Apenas Top Set no registro; backoff zerado |

**Esforço por série — RPE/RIR (EF_02 RG20 a RG22, RG28)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 74 | Salvar com esforco em todas as series | `rpe` gravado em cada serie (obrigatorio: cenarios 135 a 151) |
| 75 | Marcar RPE 8 no Top Set 1 e 9 no Top Set 2 | Gravados em cada serie do registro |
| 76 | Tocar no chip marcado | Desmarca (`aria-pressed=false`) |
| 77 | Trocar para RIR | RPE 8 vira RIR 2 em todas as series; escolha lembrada ao reabrir |
| 78 | Historico com RPE 8 / 6 / 10 / 8.5 | Campo abre vazio; painel mostra `· RPE 8 · RIR 2` / `≤6 · 4+` / `10 · 0` / `8.5 · 1.5` |
| 79 | Fechar e reabrir o app | Esforco volta do rascunho |
| 80 | Cluster Set | Um esforco por serie cluster, gravado no registro |
| 81 | Revisao | Exibe `@ RPE X` depois das reps |
| 82 | Teto com RPE 8 e alvo 7 a 8; teto com RPE 10 e alvo 9 a 10 | Sem status no bloco; conta no resumo; campos nao mudam |
| 83 | Teto com RPE 9 e alvo 7 a 8 | Sem status no bloco; nao conta no resumo |
| 84 | Abrir com ultimo treino no teto, RPE 7 / RPE 9 | Aviso `[subir_peso]` / `[consolidar_carga]` no card |
| 85 | Alvo 7 a 8 com 8 → 9 → 10; alvo 9 a 10 com 9 → 10 → 10 | `[alerta_fadiga]` exibido no card, sem sugerir deload |
| 86 | RPE estavel, um dia ruim so, subiu dentro do alvo | Sem alerta |

**Estrutura — domain, hook e blocos**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 87 | `espelharPesos` | Top Set 2 copia o Top Set 1; Back-off a 90%; trava com edicao ou confirmacao; nada em Deload/Cluster |
| 88 | Ativar/desativar Cluster e Deload | Campos limpos ou restaurados do logbook; esforcos zerados |
| 89 | `exercicioConcluido` por modo | Pulado, 1/2 validas, Deload e Cluster |
| 90 | `montarRegistro` | Registro e linha legada por numero de validas; null quando nao ha o que salvar |
| 91 | `useSessaoTreino` | Sugestao, espelho, rascunho, avisos, modos, salvar e substituir no mesmo dia |
| 92 | `TopSetBlock`, `TopSet2Block`, `BackoffBlock`, `SeriesExtrasBlock`, `ClusterBlock`, `DeloadBlock` | Cada bloco edita so os proprios campos |

**Só conta o que foi feito (EF_02 RG11 e RG24)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 93 | 3 validas, Back-off zerado, vazio, so com peso ou so com reps | Grava e conta 2 series; volume sem o Back-off |
| 94 | 4 validas sem a Serie 4 | Grava 3 series |
| 95 | Top Set 2 nao confirmado (so sugestao) | Nao grava Top Set 2 nem Back-off |
| 96 | Top Set 2 apagado ou zerado | `Próximo` avanca sem aviso; grava so o Top Set 1 |
| 97 | Top Set 1 sem reps | Exercicio nao e gravado |
| 98 | Top Set confirmado e depois zerado | Volta a nao concluido; `Próximo` exibe aviso |
| 99 | Cluster confirmado e depois esvaziado | Nao grava |
| 100 | Exercicio pulado com sugestao nos campos | Nao grava peso, reps nem volume |
| 101 | Pular, voltar e confirmar | Deixa de ser pulado e grava |
| 102 | Revisao | Mostra so as series que serao gravadas |

**Deload grava só o Top Set 1 (EF_02 RG15)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 103 | Deload com 4 validas e sugestoes guardadas | So `top1` em `registros` e em `dadosTreino`; `seriesValidas: 1` |
| 104 | Deload no teto | Sem teto, sem PR, nao conta no resumo de teto; `Deload registrado — não conta para progressão` |
| 105 | Deload vindo do Cluster | Top Set 1 volta com o ultimo treino |
| 106 | Deload antigo com series a mais | Lido so com o Top Set 1; dado guardado intacto |
| 107 | Treino depois do deload | Abre com o ultimo treino normal; progressao compara com ele |

**O sistema sugere, nunca altera (EF_02 RG5.1)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 108 | Ultimo treino no teto | Campo mantem peso e reps; so o aviso aparece |
| 109 | Serie nao feita no ultimo treino | Campo abre com a ultima vez em que ela foi feita |
| 110 | Ultimo treino em Cluster | Top Sets abrem com o ultimo treino em que foram feitos |
| 111 | Serie 3 (4 validas) x Back-off (3 validas) | Nao se misturam |
| 112 | Serie 3/4 apagada e Top Set 1 reconfirmado | Campo continua vazio |

**Gráficos e Volume com deload (EF_03 RG10/RG11, EF_04 RG11/RG12)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 113 | Progressao com deload | Ponto vermelho vazado e legenda `Deload (1 série)`; fora da media e da tendencia |
| 114 | Volume Load: semana so deload / mista | `soDeload` (barra vermelha) / so `temDeload` (tooltip) |
| 115 | Mesmo treino em `registros` e `dadosTreino` | Usa so o registro; deload e tecnica nao se perdem |
| 116 | Serie sem reps | Nao aparece nos pesos nem conta como valida |
| 117 | Volume por musculo com deload | Conta 1 serie; badge `deload` |
| 118 | Deload e os alertas | Nao gera `estagnado` nem `↓ carga` |

**Ajuda do esforço — balão ? (EF_02 RG25)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 119 | Abrir a tela | Balao fechado (`aria-expanded=false`) |
| 120 | Posicao do `?` | Logo a direita do botao de trocar escala |
| 121 | Tocar no `?` | Abre o balao e rola ate ele aparecer |
| 122 | Texto nas escalas RPE e RIR | Explica RPE, RIR, `RIR = 10 − RPE`, para que serve e que e obrigatorio |
| 123 | Alvos no texto | Vem de `RPE_ALVO` (RG28); da para subir ate o alvo, em consolidacao acima, peso nao muda sozinho |
| 124 | Tocar de novo no `?` / tocar fora | Fecha |
| 125 | `X` / tecla Esc | Fecha e devolve o foco para o `?` |
| 126 | Tocar dentro, rolar ou apertar outra tecla | Continua aberto |
| 127 | Abrir o `?` de outra serie | Fecha o anterior; um balao por vez |
| 128 | Abrir e fechar | Nao marca esforco, nao troca escala, nao grava nada |
| 129 | Sair da tela com o balao aberto | Ouvintes do documento removidos |
| 130 | Top Set 1, Top Set 2, Back-off, Serie 3, Serie 4 e Cluster Set | Todos tem o `?` |

**Data do treino (EF_02 RG26)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 131 | Salvar com data vazia, `abc`, `04/11/26` ou `31/02/2026` | `[data_invalida]`; nada gravado; rascunho mantido |
| 132 | Data invalida com series nao feitas | Avisa a data antes; dialogo nao abre |
| 133 | Data fica invalida na hora de substituir o treino do dia | Treino do dia mantido |
| 134 | Data `4/1/2026` | Gravada como `2026-01-04` no registro e `04/01/2026` no `dadosTreino` |

**Esforço obrigatório (EF_02 RG27)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 135 | `Próximo` com Top Set 1 e 2 feitos sem esforco | Nao avanca; `[aviso_esforco]` nas duas series |
| 136 | Antes de tentar avancar | Nenhum aviso |
| 137 | Marcar o esforco da serie | Aviso dela some; com todas marcadas, `Próximo` avanca |
| 138 | Desmarcar o chip | Volta a bloquear |
| 139 | Falta peso/reps e esforco | Avisa peso e reps primeiro |
| 140 | Top Set 2 apagado (nao fiz) | Nao pede esforco |
| 141 | Back-off feito / vazio, sem reps ou zerado | Pede / nao pede |
| 142 | 4 validas | Pede nas 4 series |
| 143 | 1 valida e Deload | Pede so o do Top Set 1 |
| 144 | Cluster confirmado sem esforco | Campo continua na tela; marca num toque, sem reabrir a tecnica |
| 145 | Cluster com a Serie 2 vazia | Pede so o da Serie 1 |
| 146 | `Pular` e exercicio pulado | Nao pede |
| 147 | `Ver Resumo` no ultimo exercicio sem esforco | Nao abre a revisao |
| 148 | `Ver Resumo` com o exercicio por preencher | Abre a revisao (EF_09 RG8) |
| 149 | Chegar a revisao pelas setas e salvar | `[esforco_faltando]` com a lista; nada gravado; rascunho mantido |
| 150 | Rascunho antigo com 7.5, 8.5 ou 9.5 | Volta vazio e pede de novo |
| 151 | Historico antigo sem RPE | Continua valido; sugere pelo teto |

**Escala, cor e alvo do esforço (EF_02 RG20, RG28 e 4.8.1)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 152 | Chips em RPE / RIR | 5 opcoes inteiras, na ordem |
| 153 | Marcar RIR 0, 1, 2, 3, 4+ | Grava RPE 10, 9, 8, 7, 6 |
| 154 | Chip marcado em qualquer valor e escala | Azul `#2563eb` com texto branco |
| 155 | Botao de trocar escala e `?` | Azul `#2563eb` com texto/icone branco |
| 156 | Cabecalho do card | `alvo RPE 7–8`; em RIR, `alvo RIR 2–3` |
| 157 | Plano importado sem alvo | Alvo do cadastro (nome ou apelido); fora dele, agachamento/supino/terra livres 7 a 8 e o resto 9 a 10 |
| 158 | `rpeAlvo` invalido (texto, invertido, fora da escala) | Ignorado |
| 159 | Painel do ultimo treino com a tela em RPE ou em RIR | Mostra as duas escalas do mesmo jeito |
| 160 | Painel: cada serie com o seu esforco; serie sem esforco | Cada linha mostra o dela; sem esforco, nenhuma escala |
| 161 | Painel com Cluster Set | Esforco no ultimo bloco de cada serie, nas duas escalas |

**Avisos no card "Último treino" (EF_02 RG17, RG29 e RG30)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 162 | `avisosDoTreino`: textos exatos de cada aviso, em RPE e em RIR | Iguais a secao 5 da EF_02 |
| 163 | `avisosDoTreino`: ordem subir > fadiga/regressao > informativo | Lista ordenada |
| 164 | `avisosDoTreino`: tom e marca | subir verde ↑; fadiga e regressao ambar !; informativo azul i; nenhum vermelho |
| 165 | Nenhum texto com ordem (`deload`, `considere`, `subir peso hoje`, `consolidar`, `defina`) | Textos neutros |
| 166 | Teto dentro do alvo com RPE / sem RPE (registro antigo) | `(RPE 8)` no texto / sem parenteses |
| 167 | Sem teto, sem fadiga, sem regressao | Nenhum aviso; linha de avisos nao existe |
| 168 | Primeiro registro na sessao | Card so com titulo e `[primeiro_registro]`; sem data, series e volume |
| 169 | Registro sem serie para listar: com aviso / sem aviso | Card com o aviso / card nao aparece |
| 170 | Posicao | Aviso dentro do card, depois das series e antes da contagem; nada fora dele |
| 171 | Um aviso | Sem `ver mais` |
| 172 | Dois avisos (teto + fadiga no isolador) | So o de subir; `ver mais` mostra a fadiga; `ver menos` recolhe; `aria-expanded` acompanha |
| 173 | Trocar de exercicio com a lista aberta | Outro card abre recolhido |
| 174 | Fadiga / regressao na tela | Aviso ambar com o texto exato; nao vermelho; campos e chip Deload inalterados |
| 175 | Trocar RPE para RIR | Texto do aviso acompanha; series seguem nas duas escalas |
| 176 | `[banner_pr]` ativo | Fora e acima do card; avisos continuam |
| 177 | Avisos na tela | `Próximo` e salvar continuam livres; peso e reps sugeridos nao mudam |
| 178 | Aviso | Marca e texto; fundo transparente; barra lateral |
| 179 | `ProgressBanner.tsx` e `UltimoTreinoPanel.tsx` | Nenhum hex solto |
| 180 | Plano com `rpeAlvo` 7 a 8 em Stiff | Cabecalho `alvo RPE 7–8`; teto com RPE 9 vira `[consolidar_carga]`; esforco segue obrigatorio |
| 181 | Top Set 1 confirmado: teto dentro do alvo / sem esforco / acima do alvo / na faixa / abaixo, em RPE e em RIR | Nenhum texto de status no bloco (EF_02 RG21) |
| 182 | O que continua no bloco Top Set 1 | `PR Confirmado!` quando supera o recorde; aviso de campo obrigatorio; `[aviso_esforco]`; `Editar Top Set 1` |
| 183 | Deload: texto do modo, status e etiqueta da revisao | Cinza |
| 184 | Resumo do treino | `N exercício(s) no teto de reps dentro do alvo` |
| 185 | Balao ? | `dá para subir a carga` e `carga em consolidação`; sem `sobe o peso` nem `repete a carga` |
| 186 | Tela de treino inteira | Nenhum texto com ordem de carga; sem vermelho fora de campo invalido |
| 187 | Confirmar Top Set 1 no teto (RPE 8 / RPE 9, alvo 7 a 8), salvar e abrir o treino seguinte | Bloco sem status nos dois treinos; card mostra `[subir_peso]` / `[consolidar_carga]` |
| 188 | Codigo da tela de treino, fora dos arquivos do card (`avisosTreino`, `UltimoTreinoPanel`, `ProgressBanner`) | Nenhum texto `Teto de reps atingido`, `Na faixa de reps` ou `Abaixo da faixa` |

---

### 9.2 CycleCard (5 testes)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | Renderizacao | Titulo `Registre seu treino` visivel |
| 2 | Seletor de exercicio | Texto `Escolha seu exercicio` visivel |
| 3 | Ciclos disponiveis | Ciclo 1 e Ciclo 4 visiveis |
| 4 | Campos de serie | Campo `1a serie` visivel |
| 5 | Botao salvar | Texto `Salvar` presente |

---

### 9.3 CycleCard.logic

As funcoes de data (`parseData`, `formatarData`) foram para `utils/datas.ts`. Os cenarios estao em 1.12.

---

### 9.4 GraphicsContainer (8 testes)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | Renderizacao | Titulo `Graficos de intensidade` visivel |
| 2 | Seletor de exercicio | Label `Exercicio` presente |
| 3 | Seletor de periodo | Label `Periodo` presente |
| 4 | Seletor de ciclos | Texto `Ciclos para comparar` visivel |
| 5 | Sem exercicios | Mensagem `Nenhum exercicio encontrado` |
| 6 | Historico com Top Set igual ao repMax do exercicio | Ponto do Grafico de Repeticoes destacado em verde com icone seta para cima (↑) |
| 7 | Historico com Top Set acima do repMax do exercicio | Ponto destacado em verde com icone seta para cima (↑) |
| 8 | Historico com sessao usando tecnica BC ou RP | Barra do Grafico de Volume Load exibida em cor alternativa e tooltip contem nome da tecnica |

---

### 9.5 VolumeLoad (9 testes)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | Renderizacao | Titulo `Volume load por musculo` visivel |
| 2 | Subtitulo | `Semana atual vs semana anterior` visivel |
| 3 | Sem treinos | Mensagem `Nenhum treino registrado` |
| 4 | Supino esta semana | Card `Peitoral` exibido |
| 5 | Remada esta semana | Card `Costas` exibido |
| 6 | Musculo com 2 series na semana | Badge `abaixo do estimulo` (amarelo) renderizado no card |
| 7 | Musculo com 6 series na semana | Badge `adequado` (verde) renderizado no card |
| 8 | Musculo com 12 series na semana | Badge `volume alto` (laranja) renderizado no card |
| 9 | Musculo com 18 series na semana | Badge `risco overtraining` (vermelho) renderizado no card |

---

### 9.6 ReportPage (5 testes)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | Renderizacao | Titulo `Relatorios de treinos` visivel |
| 2 | Filtro de exercicio | Label `Exercicio` presente |
| 3 | Filtro de periodo | Label `Periodo` presente |
| 4 | Sem registros | Renderiza sem erro |
| 5 | Com dados no localStorage | Exibe `Supino Reto` na lista |

---

### 9.7 ReportItem (7 testes)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | Card com dados | Data, exercicio e ciclo visiveis |
| 2 | Duas series | `Serie 1` e `Serie 2` renderizadas |
| 3 | Detalhes das series | `5 reps x 100 kg` exibido |
| 4 | Observacao vazia | Secao de observacoes nao renderizada |
| 5 | Observacao preenchida | Texto da observacao visivel |
| 6 | Clicar Editar | `onEdit` chamado 1 vez |
| 7 | Clicar Excluir | `onDelete` chamado 1 vez |

---

### 9.8 Exportar (36 testes)

**Renderização (6)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | Renderizacao | Titulo `Exportar dados` visivel |
| 2 | Subtitulo | Texto `backup` presente |
| 3 | Botao CSV | `Exportar como CSV` visivel |
| 4 | Botao JSON | `Exportar como JSON` visivel |
| 5 | Botao de import | `Importar planilha` visivel |
| 6 | Drop zone inicial | Nao visivel antes de abrir o import |

**Contagem de registros (2)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 7 | Sem dados | Exibe `0 treinos` |
| 8 | 3 registros no localStorage | Exibe `3 treinos` |

**Download (2)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 9 | Clicar CSV | Download dispara sem erro |
| 10 | Clicar JSON | Download dispara sem erro |

**Toggle de importação (5)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 11 | Clicar `Importar planilha` | Drop zone aparece |
| 12 | Clicar `Fechar importação` | Seção de import some |
| 13 | Apos abrir | Botao muda para `Fechar importação` |
| 14 | Botao Confirmar | Comeca desabilitado |
| 15 | Input de arquivo | Aceita apenas `.xlsx` e `.csv` |

**Upload CSV (4)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 17 | Carregar CSV | Preview com contagem de linhas exibido |
| 18 | Preview do CSV | Exercicios visiveis na tabela |
| 19 | Apos carregar | Botao Confirmar habilitado |
| 20 | Cabecalhos de ciclo | `C1 kg, C2 kg, C3 kg, C4 kg` exibidos |

**Upload XLSX (2)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 21 | Carregar XLSX | Preview com contagem de linhas exibido |
| 21b | Cabeçalhos com quebra `\r\n` real do Excel (logbook v4 — `Top\r\nMín`, `TOP SET\r\nKg`, etc.) | Reps min/max e pesos C1/C2 mapeados corretamente na pré-visualização |

**Confirmação de importação (8)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 22 | Confirmar importacao | Dados salvos no localStorage |
| 23 | Multiplos ciclos | C1, C2, C3 do mesmo exercicio salvos separados |
| 24 | Peso vazio em ciclo | Ciclo nao e salvo |
| 25 | Resultado | Exibe `Migração concluída` com adicionados e preservados |
| 26 | Feedback por sessao | Exibe `Upper A` e `Lower A` |
| 27 | Apos confirmar | Preview resetado |
| 28 | Reps salvas | Reps salvas vazias (usuario preenche no treino) |
| 29 | Pesos duplicados | Repetidos para cada serie valida |

**Plano de treino — planoTreino (3)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 35 | Confirmar importacao | `planoTreino` salvo no localStorage |
| 36 | `planoTreino` salvo | Contém `ordem` correto por exercicio/sessao |
| 37 | `planoTreino` salvo | Contém `series_validas` correto por exercicio/sessao |

**Migração inteligente (5)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 30 | Exercicio novo (nao existe no banco) | Ciclos com peso adicionados normalmente |
| 31 | Exercicio existente com ciclo existente | Entrada existente preservada, nao sobrescrita |
| 32 | Exercicio existente com ciclo novo | Novo ciclo adicionado, ciclos existentes intactos |
| 33 | Resultado com dados novos (banco vazio) | Exibe `4 adicionado(s) · 0 preservado(s)` |
| 34 | Resultado com exercicio ja existente | Exibe adicionados < total e preservados > 0 |

**Esforço alvo pela planilha (EF_06 RG14)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 38 | `lerRpeAlvo` com `7-8`, `7 - 8`, `7–8`, `7 a 8`, `9-10`, `8-8`, `7,5-8`, `7.5-8`, espacos em volta | Faixa |
| 39 | `lerRpeAlvo` com vazio, null, `8`, 8, `8-7`, `5-8`, `9-11`, `7.3-8`, `7-8-9`, texto | undefined |
| 40 | Celula que o Excel trocou por data: 7/ago, 8/jul, 9/out, 10/set; 15/mar, 5/ago | 7–8, 7–8, 9–10, 9–10; undefined |
| 41 | Importar CSV e XLSX com `rpe_alvo` | `rpeAlvo` em `sessoes_config`; no treino, alvo da planilha |
| 42 | Cabecalho `RPE alvo`, `rpe_alvo`, `RPE-Alvo` | Reconhecido; `RPE` sozinho nao |
| 43 | Sem a coluna ou celula vazia | Importa sem `rpeAlvo`; regra automatica de antes; sem mensagem |
| 44 | Exercicio repetido no dia: alvo so no segundo / invalido no primeiro / nos dois | Do segundo / do segundo / do primeiro |
| 45 | Mesmo exercicio em duas sessoes com alvos diferentes | Cada sessao com o seu |
| 46 | Desfazer importacao | `rpeAlvo` anterior restaurado |
| 47 | Celula ilegivel (`8-7`, `07/ago`, texto) | Importa; `[rpe_alvo_ilegivel]` com exercicio e sessao; so os ilegiveis, sem repetir |
| 48 | Exercicio repetido: ilegivel + valido / ilegivel + vazio | Sem mensagem / com mensagem |
| 49 | Falha ao gravar | Sem `[rpe_alvo_ilegivel]` |

---

### 9.9 AdminImport (26 testes)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | Renderizacao | Titulo `Importar dados` visivel |
| 2 | Drop zone | Texto `Arraste e solte` visivel |
| 3 | Botao Confirmar | Comeca desabilitado |
| 4 | Botao Limpar tudo | Sempre habilitado |
| 5 | Input de arquivo | Aceita apenas `.xlsx` e `.csv` |
| 6 | Carregar CSV | Exibe preview com contagem de linhas |
| 7 | Preview do CSV | Exercicios visiveis na tabela |
| 8 | Apos carregar | Botao Confirmar habilitado |
| 9 | Cabecalhos de ciclo | `C1 kg, C2 kg, C3 kg, C4 kg` exibidos |
| 10 | Carregar XLSX | Preview com contagem de linhas |
| 11 | Confirmar importacao | Dados salvos no localStorage |
| 12 | Multiplos ciclos do mesmo exercicio | C1, C2, C3 salvos separados |
| 13 | Peso vazio em ciclo | Ciclo nao e salvo |
| 14 | Resultado da importacao | Exibe total de registros salvos |
| 15 | Feedback por sessao | Exibe `Upper A` e `Lower A` |
| 16 | Apos confirmar | Preview resetado |
| 17 | Reps salvas | Reps salvas vazias (usuario preenche no treino) |
| 18 | Pesos duplicados | Repetidos para cada serie valida |
| 19 | Clicar Limpar tudo | Abre `confirm` do navegador |
| 20 | Cancelar confirm | Dados nao sao limpos |
| 21 | Aceitar confirm | localStorage limpo |
| 22 | Series validas = 3 | Array de pesos tem 3 elementos |
| 23 | Supino C1 com peso 60 | `pesos[0]` = `"60"` |
| 24 | Desfazer — backup salvo antes de importar | `dadosTreino_backup` no localStorage com dados anteriores |
| 25 | Desfazer — botao visivel apos confirmar | Botao `Desfazer importacao` aparece no resultado |
| 26 | Desfazer — confirm=true restaura backup | localStorage volta ao estado anterior, sem dados novos |
| 27 | Desfazer — confirm=false nao restaura | Dados importados permanecem no localStorage |
| 28 | Desfazer — esconde resultado apos desfazer | `Importacao concluida` sumido da tela |
| 29 | Planilha com `rpe_alvo` valido / invalido / sem a coluna (EF_06 RG14) | `rpeAlvo` em `sessoes_config` / sem `rpeAlvo`, com `[rpe_alvo_ilegivel]` / sem `rpeAlvo`, sem mensagem |

---

### 9.10 BottomNav (14 testes)

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | Renderizacao | 5 itens: Registrar, Graficos, Volume, Relatorios, Exportar |
| 2 | Aria-label | `navegacao principal` presente |
| 3 | Tab `registrar` ativa | Renderiza sem erro |
| 4 | Tab `graficos` ativa | Renderiza sem erro |
| 5 | Tab `volume` ativa | Renderiza sem erro |
| 6 | Tab `relatorio` ativa | Renderiza sem erro |
| 7 | Tab `exportar` ativa | Renderiza sem erro |
| 8 | Clicar em Graficos | `onChange` com `"graficos"` |
| 9 | Clicar em Volume | `onChange` com `"volume"` |
| 10 | Clicar em Relatorios | `onChange` com `"relatorio"` |
| 11 | Clicar em Exportar | `onChange` com `"exportar"` |
| 12 | Clicar em Registrar | `onChange` com `"registrar"` |
| 13 | Um clique | `onChange` chamado exatamente 1 vez |
| 14 | Troca de tab | Callback recebe ID correto |

---

### 9.11 PowerliftingChart (26 testes)

**Dados e cálculo (4)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | Sem dados no localStorage | Mensagem `[sem_dados]` exibida |
| 2 | Registro modo padrao (100kg × 7reps) | 1RM plotado = 123.33 (Epley com Top Set) |
| 3 | Registro modo BC — Bloco 1 com 100kg × 8reps, blocos 2-4 menores | 1RM calculado = 126.67 usando apenas Bloco 1 |
| 4 | Registro modo RP — Bloco 1 com 120kg × 5reps | 1RM calculado = 140 usando apenas Bloco 1 |

**Linha de PR e badges (2)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 5 | Historico com varios registros | Linha PR (dourada pontilhada) posicionada no maior 1RM historico |
| 6 | Sessao que superou o PR historico vigente | Ponto do grafico exibe marcador de conquista (estrela ou anel brilhante) |

**Card de estatísticas (4)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 7 | Exercicio com historico no periodo | Card de stats exibe 1RM atual, variacao, sessoes e data do ultimo PR |
| 8 | 1RM atual maior que sessao anterior | Celula `Variacao` exibe valor positivo em verde |
| 9 | 1RM atual menor que sessao anterior | Celula `Variacao` exibe valor negativo em vermelho |
| 10 | Apenas uma sessao no periodo | Celula `Variacao` exibe `—` (sem comparacao) |

**Layout responsivo (4)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 11 | Viewport mobile (< 768px) | Card de stats exibido em grid 2×2; filtro de periodo como chips |
| 12 | Viewport desktop (>= 768px) | Card de stats em linha horizontal; filtros inline lado a lado |
| 13 | Filtro de periodo — selecionar chip `1m` | Grafico e card de stats atualizam para os ultimos 30 dias |
| 14 | Tooltip mobile — tocar na area do grafico | Card flutuante exibe data + 1RM + peso × reps + tecnica do ponto mais proximo |

**Deload — destaque no grafico (8)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 15 | Registro com `isDeload=true` (100kg × 7reps, backoff=0) | 1RM = 123.33 (backoff 0 nao zera o 1RM) |
| 16 | Registro Deload no historico | Contabilizado em `Sessoes` do card de stats |
| 17 | Registro Deload com mesmo peso que sessao anterior | Sem badge de PR (nao superou o recorde) |
| 18 | Registro Deload com peso menor que sessao anterior | `Variacao` exibe valor negativo |
| 19 | PR absoluto existente — sessao Deload nao o supera | Linha de PR mantida no valor anterior |
| 20 | Apenas registros com `isDeload=true` | 1RM correto exibido no card de stats |
| 21 | Mix normal + RP + Deload | Tres sessoes contabilizadas no card |
| 22 | Registro sem campo `isDeload` (undefined) | Tratado como nao-deload; sem marcador vermelho |

**1RM pelo esforco — RPE (4)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 23 | 100kg x 5 com RPE 8 | 1RM 116.67 e, abaixo, `pelo RPE: 123.33 kg` |
| 24 | Ultimo treino sem RPE | Nao mostra o 1RM pelo RPE |
| 25 | Mais de 10 reps ate a falha | Valor com `≈` |
| 26 | Comecar a anotar RPE com a mesma carga e reps | Sem PR falso; variacao 0.00; linha de PR inalterada |

---

### 9.12 Mensagens e tela de erro (EF_09)

**Avisos e confirmações**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | Mostrar mensagem do catalogo | Titulo, texto, cor e icone do tipo |
| 2 | Sucesso/info por 5 s; aviso/conquista por 8 s | Some sozinho |
| 3 | Erro | `role=alert`; fica ate fechar |
| 4 | Mensagem repetida | Nao empilha; reinicia o tempo |
| 5 | 4 mensagens | 3 visiveis; a 4a entra quando uma sai |
| 6 | Dialogo aberto | Foco no botao seguro; titulo, texto e lista associados |
| 7 | Esc, toque fora ou botao seguro | Cancela |
| 8 | Tab no dialogo | Nao sai dele |
| 9 | Dois dialogos | Um por vez, na ordem |
| 10 | Catalogo | Todo texto preenchido e sem termo tecnico |
| 11 | Codigo do sistema | Nenhum `alert`/`confirm`/`prompt` do navegador |

**Saída do treino e séries não feitas**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | So abrir a sessao com sugestoes | Nao conta como treino em andamento |
| 2 | Digitar, confirmar, pular, anotar ou marcar esforco | Conta como em andamento |
| 3 | Trocar de aba em andamento | `[treino_em_andamento]`; ficar mantem, sair troca |
| 4 | Entre as outras abas / mesma aba | Nao pergunta |
| 5 | Sair da conta em andamento | `[sair_da_conta]` antes de sair |
| 6 | Voltar ao treino com progresso | `[rascunho_restaurado]` |
| 7 | Salvar com series nao feitas | Lista por exercicio; voltar nao grava; salvar assim mesmo grava so o feito |
| 8 | Pulado e deload | Fora da lista |
| 9 | Salvar sem nenhuma serie | `[nenhuma_serie_feita]`; nada gravado; rascunho mantido |

**Conquistas**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | 1RM acima do anterior | `[conquista_recorde]`; varios viram uma mensagem |
| 2 | Igual, primeiro registro ou deload | Sem recorde |
| 3 | Todos os exercicios e series feitos | `[conquista_treino_completo]` |
| 4 | 1, 10, 25, 50, 100, 200 treinos | `[conquista_marco]`; 2, 11, 99 e 150 nao |

**Tela de erro e proteção de dados**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | Tela quebra | `[tela_erro]` sem detalhe tecnico |
| 2 | Recarregar | Recarrega a pagina |
| 3 | Baixar backup | JSON importavel; confirma "Backup baixado"; falha avisa sem quebrar |
| 4 | Sem usuario logado | Sem botao de backup |
| 5 | Aba quebra | Navegacao continua; trocar de aba recupera |
| 6 | Rota quebra | Tela amigavel no lugar da do roteador; todas as rotas cobertas |
| 7 | Backup com dado ilegivel | Campo `bruto`; nunca leva senha, sessao ou outro usuario |
| 8 | Uma chave impossivel de ler | As outras vao no backup e continuam importaveis |
| 9 | `registros`/`dadosTreino` ilegivel (todo ou parte) | Original copiado para `_corrompido` antes de gravar; avisa uma vez |
| 10 | Plano, sessoes ou rascunho estragados | Tela abre com o que presta |
| 11 | Falha no meio de salvar ou importar | Volta ao estado anterior; mensagem amigavel; rascunho mantido |
| 12 | Rascunho sem espaco | `[rascunho_nao_salvo]`; tela continua |
| 13 | Erro de espaco, bloqueio, rede, leitura, outros | Mensagem correspondente; ruido do navegador ignorado |
| 14 | Planilha ilegivel / sem linhas | `[arquivo_invalido]` / `[planilha_vazia]`; nao fica em "Lendo…" |
| 15 | Excluir no relatorio | Pede confirmacao |

### 9.13 Cluster Set dinâmico (EF_02 RG16, EF_03 RG10.1, EF_04 RG13, EF_07 RG10) — planejado

**Blocos dinâmicos e peso sugerido (`estadoExercicio`, `ClusterBlock`)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 1 | Ativar Cluster sem `clusterBlocos` | Cada série começa com 3 blocos vazios |
| 2 | Ativar Cluster com `clusterBlocos: 4` / `6` / `8` | Começa com 4 / 6 / 8 blocos; com 8, sem "+ bloco" |
| 3 | "+ bloco" | Acrescenta bloco vazio no fim; some com 6 blocos (`MAX_BLOCOS_CLUSTER`) |
| 4 | × em bloco vazio | Remove o bloco; nao aparece em bloco preenchido nem quando resta 1 bloco |
| 5 | Séries com número de blocos diferente | Série 1 com 3 e Série 2 com 4, independentes |
| 6 | Digitar peso no Bloco 1 | Blocos seguintes sem peso digitado recebem o peso com indicador azul |
| 7 | Editar o peso sugerido do Bloco 3 | Bloco 3 trava; mudar o Bloco 1 depois nao altera o Bloco 3 |
| 8 | Apagar o peso do Bloco 1 | Sugestoes apagadas; pesos digitados ficam |
| 9 | "+ bloco" depois de digitar o Bloco 1 | Bloco novo ja vem com o peso sugerido |
| 10 | Bloco só com peso sugerido | Vazio: nao conta, nao confirma, nao gera `[alteracoes_nao_salvas]` |
| 11 | "Confirmar Cluster" sem bloco válido numa série | `[aviso_tecnica]` (regra atual mantida) |

**Soma, leitura e contagem (`volumeLoadCalc`, `montarRegistro`)**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 12 | 3 blocos de 16 kg × 3 | Leitura `3+3+3 = 9 reps · 16 kg · 144 kg·reps`; 1 série válida; volume 144 |
| 13 | Bloco vazio no meio (3, vazio, 3) | `3+3 = 6 reps`; volume e contagem corretos; bloco vazio nao gravado |
| 14 | Pesos diferentes (16, 14, 14) | Leitura com `16–14 kg`; volume = soma de cada bloco |
| 15 | Duas séries (3+3+3 e 3+2+2) | 2 séries válidas; volume das duas; "Geral" na Série 2 |
| 16 | Cluster confirmado | Resumo mostra a leitura de cada série e os blocos |
| 17 | Revisão pré-save | `Cluster S1 — 3+3+3 = 9 reps · 16 kg` |
| 18 | Registro gravado | Mesmo formato: `tecnica: "RP"`, uma série `cluster1`/`cluster2` por bloco preenchido |

**Registros antigos e painel "Último treino"**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 19 | Registro antigo com 4 blocos | Lido sem mudança; leitura `3+3+2+2 = 10 reps` |
| 20 | Registro antigo só com a Série 1 | 1 série válida; painel e gráficos sem Série 2 |
| 21 | Registro antigo com bloco zerado | Bloco ignorado na leitura, volume e contagem |
| 22 | Painel com Cluster | `Cluster S1 · 3+3+3 = 9 reps · 16 kg · 144 kg·reps` + linhas B1, B2, B3; esforço na linha da série |

**Gráficos**

| # | Cenario | Resultado Esperado |
|---|---------|-------------------|
| 23 | Progressão com sessão em cluster | Losango roxo preenchido (`COR_CLUSTER`, EF_02 R24); ponto no peso do Bloco 1 da Série 1 |
| 24 | Tooltip de Progressão (1 e 2 séries) | `Cluster 3+3+3 = 9 reps` / `Cluster S1 … = 9 reps` e `S2 … = 7 reps` |
| 25 | Legenda de Progressão | "Cluster Set" só quando há sessão em cluster |
| 26 | Média das 4 últimas e tendência | Sessão em cluster fica de fora (como o deload) |
| 27 | Powerlifter com cluster | 1RM no Bloco 1; losango roxo preenchido; tooltip `Cluster 3+3+3 = 9 reps` em vez de `Técnica: RP` |
| 28 | Powerlifter: cluster que bate PR | Marcador de PR prevalece; tooltip mantém a linha de cluster |
| 29 | Volume Load com cluster | Barra âmbar; tooltip "Inclui Cluster Set"; legenda "Cluster Set" |

### 9.14 Cluster por série — opção B (EF_02 RG16.3, seção 6) — próxima tarefa

Cenários C1 a C16 fixados na EF_02 seção 6 (elevação lateral no cabo, 3 válidas), com os números exatos: C1 412 kg·reps (144 + 128 + 140), C2 396 (144 + 112 + 140), C3 398 (144 + 128 + 126). Cada um vira ao menos um teste na tarefa do B; nenhum teste foi escrito ainda.

---

## Resumo por Area

| Area | Arquivos | Testes |
|------|----------|--------|
| Utils | 9 | 126 |
| Data | 4 | 66 |
| Services | 2 | 13 |
| Contexts | 1 | 4 |
| Hooks | 3 | 20 |
| Pages | 1 | 9 |
| Router | 1 | 4 |
| Componentes UI | 5 | 32 |
| Componentes Feature | 11 | 207 |
| **Total** | **37** | **481** |
