# EF_02 — Registrar Treino (Aba Principal)

---

## 1. Acesso

Aba padrão ao abrir o app (`/app`). Acessada pelo ícone **Registrar** (haltere) na barra de navegação inferior.

Componente: `TreinoSessao` (tela). A lógica de sugestão, espelho de peso e rascunho fica no hook `useSessaoTreino`; as regras puras em `treinoSessao/domain/`; e cada modo tem o próprio bloco em `treinoSessao/blocks/`: `TopSetBlock`, `TopSet2Block`, `BackoffBlock`, `SeriesExtrasBlock`, `ClusterBlock` e `DeloadBlock`.

---

## 2. Atores e Permissões

Qualquer usuário autenticado possui acesso completo a esta tela.

---

## 3. Regras Gerais

- **RG1** – A tela exibe exercícios agrupados por sessão de treino (UA, UB, LA, LB, BR), definidos em `SESSOES` (hardcoded) com override do `planoTreino` (localStorage) quando disponível.
- **RG1.1** – Se `planoTreino` existir no localStorage para a sessão selecionada, o sistema aplica dois overrides: (a) **`seriesValidas`** de cada exercício é substituído pelo valor do plano (2 ou 3); (b) **a ordem dos exercícios** é reorganizada conforme o campo `ordem` do plano, permitindo que a importação de planilha altere a sequência sem editar código.
- **RG1.2** – O plano (padrão do `SESSOES` ou `planoTreino` importado, RG1.1) é a **única fonte de verdade** para `seriesValidas` — o histórico de treinos anteriores (`logbook`/`ultimoRegistro`) nunca sobrescreve esse valor. Se o último registro salvo daquele exercício tiver um `seriesValidas` diferente do plano atual (ex.: um treino feito antes de a planilha ser atualizada de 2 para 3 séries válidas), o sistema ignora o valor do histórico e usa sempre o do plano para decidir se o badge mostra "2 válidas"/"3 válidas" e se o bloco Back-off aparece. O histórico é usado apenas para sugerir o peso e as repetições do Top Set 1 (RG7) e as repetições do Top Set 2 e do Back-off (RG6, RG14) — nunca para redefinir a contagem de séries válidas.
- **RG1.3** – **Sessões vindas da planilha (protocolos com vários dias/semanas):** os botões de sessão vêm do plano importado do usuário (`sessoes_config`).
  - Sem plano importado, ou com um plano só das sessões padrão (Upper A/B, Lower A/B), a tela mostra as 4 sessões fixas, como sempre.
  - Se o plano tiver outras sessões, a tela mostra **as sessões do plano** no lugar das fixas. Exemplo: um protocolo de 6 dias com uma aba por semana gera `S1 Seg · Pull`, `S1 Sex · Upper Cluster`, `S2 Seg · Pull`… (ver EF_06).
  - Cada sessão tem um id curto gravado em cada registro. As fixas usam o id da rotação (`UA`, `UB`, `LA`, `LB`). As da planilha usam o id derivado do nome (`S1 Seg · Pull` → `S1SEG`), para que a mesma sessão em semanas diferentes não misture histórico.
  - *Motivo:* atletas com protocolos diferentes (ex.: 4 dias Upper/Lower × 6 dias variando por semana) usam o mesmo app. Cada um importa a própria planilha no próprio login, e o plano de um nunca afeta o do outro (os dados ficam em `gw:{id do usuário}:…`).
- **RG1.4** – `seriesValidas` aceita de **1 a 4**. O valor vem do plano (RG1.2).
- **RG2** – O usuário deve selecionar a sessão do dia antes de registrar qualquer exercício.
- **RG3** – O registro segue o modelo de séries v6: **Top Set 1** obrigatório → **Top Set 2** obrigatório → **Back-off** opcional (só quando `seriesValidas === 3`). Os dois Top Sets são pesados e ficam na mesma faixa de reps; o Back-off é a série extra de volume, com um pouco menos de carga, levada até a falha. Qualquer série pode ser feita **direta ou em cluster** (RG16), sem mudar o número de séries do plano. O **Deload** é a alternativa ao fluxo padrão: vale só o Top Set 1, direto (RG15). Cluster Set e Deload são mutuamente exclusivos.
- **RG4** – **Top Set 1** e **Top Set 2** são obrigatórios, em qualquer modo da série. A série direta confirma com peso e repetições; a série em cluster, com ao menos 1 bloco válido (RG16). No **Deload**, apenas o **Top Set 1** é obrigatório — o Top Set 2 é suprimido. O **Top Set 2 não feito** — peso e repetições apagados ou zerados, ou em cluster sem bloco válido — não bloqueia o avanço (RG24). Tentar avançar sem confirmar exibe aviso laranja com ⚠.
- **RG5** – O bloco **Back-off** (exibido somente quando `seriesValidas === 3`) é opcional. Nenhuma validação é exigida para seus campos; vazio ou zerado significa que não foi feito (RG24).
- **RG5.1** – **Regra geral — o sistema sugere, nunca altera:** o campo mantém o peso e as repetições da **última vez em que aquela série foi feita**, para o atleta saber o que fez e tentar manter ou melhorar. Subir peso, consolidar, fadiga, regressão e deload são **avisos** (RG29): nenhum deles muda o valor de um campo. Se a pessoa salvou peso e repetições em uma série, o mesmo treino na próxima vez abre com **exatamente a mesma anotação** em todos os campos (Top Set 1, Top Set 2, Back-off, Série 3, Série 4), em qualquer quantidade de válidas (1, 2, 3 ou 4). Nenhuma manipulação de treino altera um valor salvo: nada de incremento por teto atingido, nada de recalcular o Back-off a ~90% e nada de o Top Set 2 copiar o Top Set 1. Descrições e rótulos (ex.: "Back-off (90%)", "Tira ~10% da carga") continuam orientando o atleta, mas o campo mantém o valor do último treino. Os cálculos (espelho do Top Set 1, `Top Set 1 × backoffPct`) só preenchem campos que **não** têm nenhum valor salvo. Implementação: `sugestaoDoUltimoTreino` em `utils/seriesValidas.ts` e `referenciaDoExercicio` em `utils/storage.ts`.
  - **Série que não foi feita no último treino** (RG24): o campo busca o último treino da mesma sessão em que **aquela série** foi feita. Ex.: no último treino não fez o Back-off; o campo abre com o Back-off do treino anterior a ele.
  - **Deload não é referência** (RG15): o campo usa o último treino normal. Só se houver apenas deloads, usa o Top Set 1 do deload.
  - **Série que foi em cluster no último treino:** não há valor direto; o campo abre com o **peso do Bloco 1** e as reps vazias, como sugestão (seção 6, R10; decisão 3). A série abre no modo **direto**, o padrão do plano: o atleta liga o cluster de novo se quiser. Registro antigo do Cluster com Série 1 e Série 2 não tem Top Sets: os campos abrem com o último treino em que eles foram feitos.
  - **O que o atleta digita ou apaga fica:** um campo apagado nunca é preenchido de novo pelo sistema naquele treino (inclui reconfirmar o Top Set 1 com 4 válidas).
- **RG6** – **Sugestão de peso do Top Set 2:** o Top Set 2 vem com o **peso e as repetições salvos no Top Set 2 do último treino** (RG5.1), e esse peso não acompanha trocas feitas no Top Set 1. Sem peso salvo no Top Set 2 (ou sem histórico), o campo espelha o Top Set 1 e **acompanha qualquer troca de peso** feita nele durante o treino (indicador visual azul = sugestão). O espelho trava permanentemente quando o peso veio do logbook, quando o usuário digita um valor próprio no campo (flag `backoffKgWasUserEdited`) ou quando confirma o bloco — a partir daí nada sobrescreve o valor.
- **RG7** – O sistema pré-preenche **peso e repetições** do Top Set 1 com os valores exatos do último registro desse exercício no mesmo treino — **sem incremento automático**, mesmo que o teto de reps tenha sido atingido (o card "Último treino" e o resumo do treino informam o teto; quem decide a carga é o atleta). Campos exibidos com indicador visual azul = sugestão.
- **RG8** – Ao trocar de exercício ou de sessão, os avisos de validação (Top Set e Back-off) são resetados.
- **RG9** – Se houver treino em andamento ao trocar de aba ou sair da conta, o sistema pede confirmação (EF_09 RG7). O rascunho fica guardado.
- **RG10** – Após salvar todos os exercícios, é exibido um resumo com: quantidade feita / total, e quantos exercícios bateram o teto de reps dentro do alvo.
- **RG11** – Exercícios podem ser pulados (botão "Pular"). Exercícios pulados **não gravam peso, reps nem volume**, mesmo com sugestão nos campos. Se o atleta voltar e **confirmar** o exercício (Top Set 1 ou Cluster), ele deixa de ser pulado e é gravado normalmente.
- **RG12** – O rascunho de cada sessão é persistido no `localStorage` (chave `rascunho_treino`). A cada interação relevante (confirmar Top Set, confirmar Back-off, confirmar Técnica, avançar/voltar exercício, editar peso/reps) o estado completo da sessão em andamento é gravado. Ao reabrir o app ou retornar à tela Registrar, se existir rascunho para a sessão selecionada, os dados são restaurados automaticamente — mesmo que o app tenha sido fechado ou o cache limpo pelo sistema. O rascunho é removido somente após o salvamento definitivo do treino ("Confirmar e Salvar Treino").
- **RG13** – Durante o preenchimento do bloco Top Set, o sistema recalcula em tempo real o 1RM estimado pela fórmula de Epley: `1RM = Peso × (1 + Reps / 30)`. Se esse valor superar o recorde histórico daquele exercício — ou se as repetições atingirem ou ultrapassarem o teto da faixa cadastrada — aparece imediatamente o `[banner_pr]` (verde/dourado pulsante), antes mesmo de o usuário confirmar o Top Set. O recorde usa só peso e repetições feitos: o RPE **não** entra na conta, porque é autoavaliação e não cria recorde. O `[banner_pr]` fica **fora** do card "Último treino" (acima dele) e não conta no limite de avisos: os avisos do card (RG29) continuam visíveis junto. Ao apagar os campos ou reduzir os valores, o banner some.
- **RG14** – **Sugestão de peso do Back-off:** quando o bloco Back-off está visível (RG1.2), o peso e as repetições vêm **exatamente como foram salvos no Back-off do último treino** (RG5.1) — o sistema não baixa 10% de novo e o peso não acompanha trocas no Top Set 1. Só quando o último treino não tem Back-off salvo (sem histórico, ou o exercício era de 2 ou 4 válidas) o peso é calculado como `Top Set 1 × backoffPct`, arredondado. O `backoffPct` padrão é **0,9 (90%)** — ou seja, tira-se ~10% da carga dos Top Sets para uma série com mais técnica, mesmas reps ou mais, até a falha (ex.: supino 100 kg → 90 kg; extensora 50 kg → 45 kg). Nesse caso calculado, o campo **acompanha as trocas de peso do Top Set 1** e trava quando o usuário digita um valor próprio (flag `extraKgWasUserEdited`). A Série 3 de um treino de 4 válidas não é reaproveitada como Back-off (carga cheia ≠ ~90%). Esse pré-preenchimento é só sugestão de valor — não decide se o bloco aparece (isso é definido exclusivamente pelo plano, RG1.2).
- **RG14.1** – O `backoffPct` é configurável por exercício (`sessionExercises.ts`, presets `COMPOSTO` e `ISOLADOR`; ou coluna `backoff_pct` da planilha importada). O valor alimenta tanto o cálculo da sugestão quanto o rótulo do bloco ("Back-off (90%)") e o texto de apoio. Importações sem a coluna assumem 90%.
- **RG15** – **Modo Deload (1 série válida):** ao ativar o chip Deload, o atleta registra **apenas o Top Set 1** daquele exercício. Os blocos Top Set 2, Back-off, Série 3 e Série 4 são ocultados.
  - **Campo:** o Top Set 1 mantém o peso e as repetições que já estavam nele (os do último treino, RG5.1). Se o exercício estava em Cluster Set, o Top Set 1 volta com os valores do último treino.
  - **O que é gravado:** só a série `top1`, com `isDeload: true`, `seriesValidas: 1` e nenhum valor de Top Set 2, Back-off, Série 3 ou Série 4 — nem em `registros`, nem em `dadosTreino` — mesmo que esses campos tenham sugestão guardada.
  - **Registros antigos** de deload que guardaram séries a mais são **lidos** só com o Top Set 1. O dado original não é apagado.
  - **Não é desempenho:** deload não bate teto, não gera aviso de subir nem de consolidar (RG21), não dispara `[banner_pr]` nem PR confirmado na tela de treino e não conta no resumo de teto (4.12). Após confirmar, mostra `[deload_confirmado]`.
  - **Não é referência:** o próximo treino abre com os valores do **último treino normal**, não com os do deload (RG5.1). A progressão (`progrediu`, peso anterior) também compara com o último treino normal.
  - **Gráficos:** sessões em deload são sempre diferenciadas — Gráficos (EF_03 RG10), Volume (EF_04 RG11) e Powerlifter (EF_07 RG8).
  - Ao desativar, o Top Set 2 volta com o peso e as repetições do último treino (RG6; sem histórico, espelha o Top Set 1). Deload é mutuamente exclusivo com Cluster Set.
- **RG16** – **Cluster Set (cluster por série):** uma série quebrada em blocos curtos (peso + reps), com pausa curta entre eles, que vale como **uma série direta** (ex.: elevação lateral com 16 kg, 3 blocos de 3 reps ≈ 9 reps seguidas). Qualquer série do plano — **Top Set 1, Top Set 2, Back-off, Série 3 e Série 4** — pode ser direta ou cluster, em qualquer combinação. A escolha fica num lugar só, o card **Técnicas** (4.5): o chip **Cluster Set** liga ou desliga o cluster na **série atual** (a primeira do plano ainda não confirmada), e os botões de confirmação da série em cluster escolhem o modo da seguinte (seção 6, R1 e R18). Cada série guarda os dois modos; só o ativo vale. Requisitos completos e cenários na seção 6.
  - **Blocos dinâmicos:** a série em cluster começa com **3 blocos vazios** (ou `clusterBlocos` do plano, RG16.1). O botão **"+ bloco"** acrescenta um bloco vazio no fim, até **6 blocos** (`MAX_BLOCOS_CLUSTER`). Bloco **vazio** (sem peso e sem reps) tem o botão **× Excluir bloco** abaixo dos campos dele, sempre visível; bloco com algum valor não tem o botão, e a série nunca fica com menos de 1 bloco (seção 6, R17). Cada série tem os seus blocos (o Top Set 1 pode ter 3 e o Top Set 2, 4).
  - **Peso sugerido nos blocos seguintes:** ao digitar o peso do **Bloco 1**, os blocos seguintes cujo peso o atleta ainda não digitou recebem esse peso como **sugestão** (indicador azul, como as demais sugestões, RG5.1). Continuam editáveis: digitar outro peso num bloco trava aquele bloco, que deixa de acompanhar o Bloco 1. Apagar o peso do Bloco 1 apaga as sugestões. Bloco novo ("+ bloco") já entra com a sugestão. Só o peso é sugerido; as reps nunca. Um bloco com peso sugerido e sem reps continua **vazio** para todas as regras (contagem, volume, confirmação, `[alteracoes_nao_salvas]`). A sugestão é só da tela.
  - **Blocos vazios são ignorados:** bloco sem peso ou sem reps (RG24) não entra na soma, no volume nem na leitura, esteja no fim ou no meio da série (ex.: B1 3 reps, B2 vazio, B3 3 reps → `3+3 = 6 reps`). Também não é gravado. Bloco com peso digitado e sem reps mostra, em cinza, `Bloco N com peso e sem reps: fica fora da soma.`, só naquela série.
  - **Leitura da série:** abaixo dos blocos, a série mostra em tempo real `[leitura_cluster]`: o **formato** dos blocos preenchidos, o **total de reps**, o **peso** e o **volume**. Ex.: `3+3+3 = 9 reps · 16 kg · 144 kg·reps`. Peso igual em todos os blocos → um valor (`16 kg`); pesos diferentes → do maior ao menor (`16–14 kg`). Sem bloco preenchido, a linha não aparece.
  - **Confirmação:** o Top Set 1 e o Top Set 2 em cluster confirmam com ≥ 1 bloco válido; sem nenhum, aparece `[aviso_tecnica]`. Com uma próxima série no plano, há duas saídas, empilhadas e na largura total: **"Confirmar e fazer outro cluster"** e **"Confirmar cluster e voltar para (próxima série) (sem técnica)"**; na última série do plano, o botão normal (ex.: "Confirmar Top Set 2"). Back-off e Séries 3 e 4 não têm confirmação, como na série direta. Série confirmada continua editável ("Editar …"). Detalhes na seção 6, R18.

  Regras de contabilização (idênticas em gráficos e telas de Volume Load):
  - **Volume:** a soma de **todos os blocos** de cada série em cluster (`Σ pesoN × repsN`), mais as séries diretas.
  - **Séries válidas:** cada série em cluster com ao menos 1 bloco válido conta como **1 série válida** — não 1 por bloco — e **ocupa** a série do plano: o total continua o do plano (ex.: 3 válidas com o Back-off em cluster = 3 séries). Ex.: 3 blocos de 3 reps = **9 reps e 1 série válida**.
  - **Reps da série:** a soma das reps dos blocos preenchidos. É o número que os gráficos mostram (EF_03 RG10.1, EF_07 RG10).
  - **Gráficos e avisos:** o ponto usa o **Bloco 1 do Top Set 1** e vira losango, fora da média, da tendência, do teto e dos alertas, **só quando o Top Set 1 foi em cluster** (é a série plotada). Cluster em outra série aparece só no tooltip (seção 6, R4 e R5).
  - **Persistência:** a série em cluster grava o campo opcional `blocos` (`[{ kg, reps }]`, só os válidos), com `kg` = peso do Bloco 1 e `reps` = soma; o registro leva `tecnica: "RP"` quando há ao menos uma série em cluster (seção 6, R7). Registros antigos do Cluster com **Série 1 e Série 2** (`cluster1`/`cluster2`, `clusterSeries`/`clusterSeries2`) continuam lidos como estão, sem conversão: 1 série válida por série com bloco válido, e tratados como Top Set 1 em cluster nos gráficos. Rascunho antigo nesse formato abre com o Top Set 1 e o Top Set 2 em cluster.
- **RG16.1** – **Cluster com número de blocos do plano:** quando a planilha descreve o cluster (ex.: *"24 reps em blocos de 4"*), o plano guarda `clusterBlocos` (24 ÷ 4 = **6 blocos**) e cada série em cluster **começa** com esse número de blocos no lugar dos 3 padrão. O atleta pode remover os vazios e, até 6, acrescentar outros (RG16). Se o plano pedir mais de 6, a série começa com o número do plano e o "+ bloco" não aparece. Sem essa informação, começam 3 blocos.
- **RG16.2** – **Cluster com 1 série válida:** o plano só tem o Top Set 1, que é a última série: em cluster, mostra só o botão **"Confirmar Top Set 1"**, sem as duas saídas. Blocos dinâmicos, peso sugerido e leitura (RG16) valem igual.
- **RG16.3** – **Cluster por série (opção B, implementada na Tarefa B, 2026-12-01):** a RG16 descreve o modelo atual; a seção 6 guarda as opções avaliadas, os requisitos (R1 a R24) e os cenários (C1 a C42). Ajustes de tela da Tarefa B.1 (2026-12-02): R1, R6, R15, R17, R18, R21 e R22. Texto do balão e marcador roxo no gráfico (2026-12-02): R20, R23 e R24.
- **RG18** – **1 série válida:** quando o plano define `seriesValidas = 1` (comum em protocolos de alta intensidade, ex.: *"1 série até a falha"*), o exercício termina no **Top Set 1**. O bloco Top Set 2 não aparece, "Próximo"/"Ver Resumo" não cobram o Top Set 2, o badge mostra **"1 válida"** e o registro salvo tem só a série `top1`, sem Top Set 2 vazio ou "fantasma".
- **RG19** – **Histórico em lista de registros:** cada "Confirmar e Salvar Treino" grava **um registro novo por exercício** na chave `registros` do usuário. Registros anteriores nunca são sobrescritos, mesmo que o treino seja da mesma sessão.
  - *Motivo:* guardar todos os treinos permite ver a **evolução ou a regressão do volume** ao longo do tempo. Antes, um treino podia substituir o anterior.
  - Formato de cada registro (`src/utils/registros.ts`): `{ id, data (AAAA-MM-DD), sessao, exercicio (slug do catálogo), nome, series: [{ tipo, kg, reps, rpe? }], faixa?, faixaBackoff?, validas?, bateuTeto?, tecnica?, deload?, obs? }`.
  - `rpe` de cada série é opcional (RG20).
  - `tipo` de cada série: `top1`, `top2`, `backoff`, `serie3`, `serie4`. `kg` e `reps` são números. A série em cluster leva também `blocos: [{ kg, reps }]` (RG16). `cluster1` e `cluster2` só existem em registros antigos (Cluster com Série 1 e Série 2) e continuam lidos.
  - Campos opcionais só são gravados quando existem. Dados derivados (progrediu, peso anterior, timestamp) não são gravados: são recalculados ao ler.
  - O exercício é identificado pelo slug do catálogo (ex.: `puxador_frente_pegada_neutra`). Assim, nomes escritos de jeitos diferentes caem no mesmo histórico.
  - Cada registro também guarda o **nome legível** do exercício (`nome`, ex.: "Puxador frente pegada neutra"), na grafia do catálogo. *Motivo:* quem lê o JSON exportado (uma pessoa ou uma IA fazendo análise) entende qual é o exercício e consegue classificar o grupo muscular sem precisar do código do app. Registros antigos sem `nome` recebem o nome do catálogo na exportação.
  - Na primeira abertura após a mudança, o `logbook` antigo é convertido automaticamente para `registros`. Uma cópia do original fica em `logbook_v1_backup`.
- **RG17** – **Painel "Último treino":** sempre que existe histórico do exercício no treino selecionado, o card exibe um painel com **todas as séries do último treino**, não só o Top Set 1. O painel lista, em ordem de execução, `Top Set 1`, `Top Set 2` e `Back-off` (a série que foi em cluster mostra o nome da série e a **leitura compacta** `[leitura_cluster]` — ex.: `Top Set 1 · cluster 3+3+3 = 9 reps · 16 kg · 144 kg·reps` — seguida das linhas de cada bloco: `B1`, `B2`, `B3`…; o esforço da série fica na linha da leitura; registro antigo do Cluster mostra `Cluster S1` e `Cluster S2` no mesmo formato), cada linha com peso × reps e, quando anotado, o esforço **nas duas escalas** (ex.: `100kg × 8 reps · RPE 8 · RIR 2`), seja qual for a escala escolhida na tela (RG20). Série sem esforço não mostra nenhuma das duas. Exibe também a data do treino, a contagem de séries, o volume total em kg·reps e a observação escrita naquele dia, quando houver. Séries com peso ou reps zerados são omitidas; um Top Set 1 registrado em Deload aparece como `Top Set 1 (deload)`. O painel é meramente informativo — serve para o atleta decidir entre subir a carga ou manter e buscar mais repetições — e traz **dentro dele** os avisos do exercício (RG29). O `[banner_pr]` (RG13) aparece acima do card.
  - **Sem histórico na sessão, ou sem série para listar:** havendo aviso, o card aparece só com o título e os avisos, sem data, séries, volume nem observação.
  - **Sem série e sem aviso:** o card não aparece.
- **RG20** – **Esforço por série (RPE ou RIR):** cada série feita recebe o esforço percebido, ou seja, quão perto da falha ela foi.
  - O dado gravado é sempre **RPE**, inteiro, de **6 a 10** (meio ponto durante a série é chute). **RIR** (repetições na reserva) é só outra forma de ler: `RIR = 10 − RPE` (RPE 8 = 2 reps na reserva; RPE 10 = falha).
  - A opção **≤6** (RIR **4+**) significa "6 ou menos" e grava 6.
  - **Meio ponto antigo** (7,5, 8,5, 9,5) continua válido e visível no histórico, nos gráficos e no backup. Num **rascunho**, volta vazio: a tela não tem mais esse botão e o atleta marca de novo.
  - **É obrigatório** em toda série válida feita (RG27).
  - **Nunca vem preenchido** do último treino: é a medida de hoje. É a única exceção à RG5.1. O valor anterior aparece só no painel "Último treino" (RG17).
  - Existe em todas as séries: Top Set 1, Top Set 2, Back-off, Série 3, Série 4 e, no Cluster Set, **um por série cluster** (gravado no último bloco da série).
  - Trocar o modo de uma série (pelo seletor ou pelo chip Cluster Set) limpa só o esforço das séries que mudaram de modo (seção 6, R12). Ativar o Deload limpa os esforços do exercício. O rascunho (RG12) guarda os esforços.
  - A escala escolhida (RPE ou RIR) vale para a tela toda e fica salva por usuário (chave `escala_esforco`).
  - Um `rpe` inválido vindo de importação é descartado; o resto do treino é mantido.
  - Um botão **?** explica as duas escalas (RG25).
  - Implementação: `utils/esforco.ts` e `treinoSessao/blocks/EsforcoInput.tsx`.
- **RG21** – **Progressão pelo esforço:** quando o Top Set 1 **bate o teto de reps**, o sistema compara o esforço com o **alvo do exercício** (RG28).
  - Esforço **igual ou abaixo do alvo** → no treino seguinte, o aviso `[subir_peso]` no card (RG29). Conta no resumo de teto (RG10).
  - Esforço **acima do alvo** → no treino seguinte, o aviso `[consolidar_carga]` no card (RG29). Não conta no resumo de teto (RG10).
  - **O bloco Top Set 1 não exibe status de resultado:** confirmar a série não mostra teto, consolidação, "na faixa" nem "abaixo da faixa". Teto e consolidação, por exercício, aparecem **só** no card "Último treino", no treino seguinte.
  - O alvo é uma faixa; o limite é o **valor de cima** (alvo 7 a 8: RPE 8 está dentro, RPE 9 está acima). Com alvo 9 a 10, bater o teto está sempre dentro.
  - Teto **sem RPE** (registro antigo) → vale só o teto, e o texto não cita o alvo.
  - O fato `bateuTeto` continua gravado só pelas reps (usado na análise de estagnação da aba Volume). É só aviso: o sistema nunca altera a carga sozinho (RG5.1, RG7).
  - Implementação: `deveSubirPeso` e `passouDoAlvo` em `utils/esforco.ts`.
- **RG22** – **Alerta de fadiga:** aparece quando a **mesma carga com as mesmas reps** no Top Set 1 passa a custar mais esforço e isso **se repete em 2 treinos seguidos** (um dia ruim sozinho não alerta). Todas as condições precisam valer:
  - os treinos comparados têm **a mesma carga, as mesmas reps** e RPE anotado;
  - nos **2 últimos treinos** o RPE está pelo menos **1 ponto** acima do treino que abriu a sequência, e não caiu do penúltimo para o último;
  - nos 2 últimos treinos o RPE **passou do alvo** do exercício (RG28) ou chegou à **falha (RPE 10)**. Ex.: alvo 7 a 8: 8 → 9 → 9 alerta; 7 → 8 → 8 não. Alvo 9 a 10: 9 → 10 → 10 alerta; 9 → 10 ainda não;
  - pelo menos **10 dias** entre o primeiro e o último, dentro de uma janela de **6 semanas**.
  - Reps diferentes encerram a sequência (mais reps com RPE maior é progresso).
  - A carga de referência é a do último treino daquela sessão. Na sessão ainda sem histórico, vale o último treino do exercício.
  - Cluster Set, treinos sem RPE e outras cargas não entram na sequência. Um **Deload zera a contagem**. Mudar a carga encerra o alerta.
  - É só informação: não sugere nem ativa o Deload e não bloqueia nada. Aparece no card (RG29). Implementação: `detectarFadiga`.
- **RG23** – **1RM pelo esforço:** com RPE anotado (7 ou mais), o 1RM usa as repetições **até a falha** = `reps feitas + (10 − RPE)`.
  - Até 10 reps até a falha: Epley. 1 rep com RPE 10 é o próprio 1RM.
  - Acima de 10: o Epley superestima, então usa **Mayhew** — `100 × peso ÷ (52,2 + 41,9 × e^(−0,055 × reps))`, nunca abaixo do valor em 10 reps — e o número é marcado como aproximado (**≈**).
  - Sem RPE, ou com RPE abaixo de 7, não há estimativa pelo esforço. Exibição no Gráfico Powerlifter (EF_07 RG9). Implementação: `estimar1RM`.
- **RG24** – **Só conta o que foi feito:** uma série só é gravada com **peso e repetições maiores que zero**. Se um dos dois estiver vazio ou zerado, a série inteira é ignorada: não vai para `registros` nem para `dadosTreino`, não soma volume e não conta como série válida. Ex.: exercício de 3 válidas com o Back-off zerado grava e conta **2 séries**.
  - **Top Set 1:** sem peso e reps, o exercício não é gravado. Zerar um Top Set já confirmado deixa o exercício não concluído e "Próximo" pede o preenchimento.
  - **Top Set 2:** só é gravado se **confirmado**. Apagar ou zerar os dois campos significa "não fiz": o exercício conclui sem ele e não aparece aviso.
  - **Back-off, Série 3 e Série 4:** só são gravados se o bloco apareceu (Top Sets confirmados). Sugestão de bloco que nem foi aberto não é gravada.
  - **Cluster Set:** blocos sem peso ou reps são ignorados; série cluster sem bloco não conta.
  - O esforço (RG20) de uma série ignorada também não é gravado.
  - A tela de revisão mostra exatamente as séries que serão gravadas. Implementação: `seriesFeitas` em `treinoSessao/domain/`.
- **RG25** – **Ajuda do esforço (?):** ao lado do botão de trocar escala, em todas as séries, o botão **?** abre um balão que explica o RPE, o RIR e para que servem (`[ajuda_esforco]`).
  - **Abre** só ao tocar no **?**. Nunca abre sozinho.
  - **Fecha** ao tocar de novo no **?**, no **X**, fora do balão ou com a tecla **Esc**. Rolar a tela não fecha.
  - Só **um balão** fica aberto por vez: abrir o de outra série fecha o anterior.
  - Flutua abaixo da linha do esforço, sem empurrar os campos. Se não couber na tela, a tela rola até ele aparecer.
  - O texto é o mesmo nas duas escalas e os alvos vêm de `RPE_ALVO` (RG28), para nunca divergir da regra.
  - É só leitura: não marca esforço, não troca a escala, não grava nada e não entra no rascunho (RG12).
  - Implementação: `treinoSessao/blocks/AjudaEsforco.tsx`.
- **RG26** – **Data do treino:** a data precisa estar no formato `DD/MM/AAAA` e **existir no calendário** (regra única do sistema, ver "Formato de Data" no INDICE).
  - **Data inválida não salva:** vazia, texto, ano com 2 dígitos ou dia que não existe (`31/02/2026`) mostra `[data_invalida]` (EF_09), nada é gravado e o rascunho continua guardado. A data **nunca** é trocada por hoje em silêncio.
  - Dia e mês podem ter 1 dígito (`4/11/2026`). O treino é gravado sempre com 2 (`04/11/2026`).
  - *Motivo:* um treino salvo com data ilegível não volta na leitura do histórico, e o atleta veria "Treino finalizado!" para um treino perdido.
  - Implementação: `utils/datas.ts`.
- **RG27** – **Esforço obrigatório:** toda série válida **feita** (RG24) precisa do esforço, num toque. Sem ele a sugestão (RG21) e o alerta (RG22) não funcionam.
  - Vale para Top Set 1, Top Set 2, Back-off, Série 3, Série 4, Deload (1 válida), cada uma direta ou em cluster (um esforço por série). Série não feita, vazia ou zerada, e exercício pulado **não** pedem esforço.
  - **"Próximo"** e **"Ver Resumo"**: se faltar, não avança e cada série sem esforço mostra `[aviso_esforco]`, que some ao marcar. Peso e reps são validados antes (RG4).
  - **Confirmar** a série não exige o esforço: pode ser marcado no descanso. No Cluster confirmado, o campo continua na tela até ser marcado.
  - **"Confirmar e Salvar Treino"**: quem chegou à revisão pelas setas vê `[esforco_faltando]` (EF_09) com a lista por exercício; nada é gravado e o rascunho continua guardado.
  - Registros antigos e importados sem `rpe` continuam válidos.
  - Implementação: `camposSemEsforco` em `treinoSessao/domain/seriesFeitas.ts` e `seriesSemEsforco` em `pendencias.ts`.
- **RG28** – **Esforço alvo do exercício:** cada exercício tem um RPE alvo (`rpeAlvo`, faixa), cadastrado em `sessionExercises.ts` junto da faixa de reps e do cue. Aparece no cabeçalho do card, na escala escolhida.
  - **Multiarticulares pesados** (preset `COMPOSTO`: agacho, supino, terra e barra fixa): **7 a 8**. O supino técnico do Upper B usa faixa de reps de isolador, mas alvo 7 a 8.
  - **Máquinas, cabos e isoladores** (preset `ISOLADOR`): **9 a 10**.
  - **Plano importado com `rpe_alvo`** (EF_06 RG14): vale o alvo da planilha, acima do cadastro e do tipo. Muda só a referência dos avisos e o cabeçalho: a obrigatoriedade do esforço (RG27) continua igual.
  - **Plano importado ou salvo sem alvo:** usa o alvo do mesmo exercício no cadastro (nome ou apelido do catálogo). Fora do cadastro, agachamento, supino e terra livres usam 7 a 8; os demais, 9 a 10. Alvo em formato inválido é ignorado.
  - Implementação: `RPE_ALVO` em `sessionExercises.ts` e `rpeAlvoDoExercicio` em `treinoSessao/domain/rpeAlvo.ts`.
- **RG29** – **Avisos dentro do card "Último treino":** o app **informa, nunca manda**. Todo aviso descreve um dado do histórico, em linguagem neutra, sem ordem. Nenhum aviso bloqueia o treino nem altera campo (RG5.1).
  - **Onde:** uma linha logo abaixo das séries, acima da contagem e do volume. Não há aviso de progressão fora do card, nem na área de registro (RG21); a única exceção é o recorde (`[banner_pr]` e "PR Confirmado!", RG13).
  - **Quais, em ordem de prioridade:**

| Prioridade | Aviso | Quando | Marca | Cor |
|---|---|---|---|---|
| 1 | `[subir_peso]` | Último treino bateu o teto sem passar do alvo (RG21) | ↑ | Verde |
| 2 | `[alerta_fadiga]` | RG22 | ! | Âmbar |
| 2 | `[alerta_regressao]` | RG30 | ! | Âmbar |
| 3 | `[consolidar_carga]` | Último treino bateu o teto acima do alvo (RG21) | i | Azul |
| 3 | `[primeiro_registro]` | Exercício sem registro nesta sessão | i | Azul |

  - Fadiga exige as mesmas reps e regressão exige reps caindo: nunca aparecem juntas. Subir e consolidar também não.
  - **No máximo 1 aviso por vez** (`MAX_AVISOS_VISIVEIS`), o de maior prioridade. Havendo mais, o link **"ver mais"** mostra os outros na mesma ordem e vira **"ver menos"**. Com 1 aviso não há link; sem aviso, a linha não existe.
  - O card abre sempre **recolhido**, inclusive ao trocar de exercício. O estado do link não é gravado nem vai para o rascunho (RG12).
  - RPE ou RIR conforme a escala da tela (RG20). As séries do painel continuam nas duas escalas (RG17).
  - Sempre ligado: não há configuração. Limites e prioridades são constantes nomeadas.
  - **Cores** (tokens `TONS` de `TreinoSessao.styles.ts`, sem hex solto nos componentes):
    - **Azul do sistema:** título, data, séries e aviso informativo. **Verde:** só `[subir_peso]`. **Âmbar:** só fadiga e regressão. **Cinza:** contagem e volume, observação do dia e "ver mais". **Vermelho:** nunca.
  - **Resto da tela de treino** (mesmo princípio e mesma paleta): o bloco Top Set 1 não tem status de resultado (RG21). Deload (texto do modo, `[deload_confirmado]` e etiqueta da revisão) → cinza: é uma escolha do atleta. Vermelho só para erro de verdade (ex.: campo inválido).
    - O aviso **não tem fundo colorido**: barra lateral fina, marca e texto na cor do aviso. Sem `[subir_peso]`, fadiga ou regressão, o card é só azul e cinza.
  - **Acessibilidade:** todo aviso tem marca **e** texto, nunca só cor. O link é um botão com `aria-expanded`.
  - Implementação: `avisosDoTreino` em `treinoSessao/domain/avisosTreino.ts` monta a lista já ordenada; `UltimoTreinoPanel` só exibe.
- **RG30** – **Alerta de regressão:** aparece quando a **mesma carga** no Top Set 1 rende **cada vez menos reps**, com esforço alto. Todas as condições precisam valer:
  - pelo menos **3 treinos** seguidos com a mesma carga, cada um com **menos reps** que o anterior (2 quedas seguidas). Reps iguais ou maiores encerram a sequência;
  - nos **2 últimos treinos** o RPE é **9 ou mais**. O RPE do treino que abriu a sequência pode ser qualquer um. Não depende do alvo do exercício (RG28);
  - pelo menos **10 dias** entre o primeiro e o último treino da sequência (uma semana ruim sozinha não alerta, mesmo com o exercício em duas sessões), dentro de uma janela de **6 semanas** (42 dias, contados do último treino). São as **mesmas constantes** da RG22 (`ALERTA_MIN_DIAS` e `ALERTA_JANELA_DIAS`): mudar uma muda os dois alertas.
  - Carga de referência, Cluster Set, treinos sem RPE, outras cargas e **Deload** (zera a contagem): iguais à RG22. Top Set 1 sem reps não entra. Mudar a carga encerra o alerta.
  - O aviso mostra **todas** as reps da sequência (ex.: 11 → 10 → 9 → 8 em 4 treinos).
  - É só informação: não altera campo, não ativa o Deload e não bloqueia nada. Implementação: `detectarRegressao` em `utils/esforco.ts`, ao lado de `detectarFadiga`.

- **RG31** – **Layout sem rolagem horizontal (Tarefa B.2, 2026-12-03):** nenhuma tela tem rolagem lateral em **360, 390 e 412 px** de largura; a tela de login é a referência.
  - **Casca do app:** cabeçalho azul, conteúdo e rodapé de navegação ocupam **100% da largura** do pai, com `box-sizing: border-box`, sem `width: 100vw` e sem faixa vazia na lateral. A casca fica presa à janela (`position: fixed; inset: 0`), sem depender do padding do `body`.
  - **Campos de série:** peso e reps usam **o mesmo componente** (`InputBox`, o CampoSerie) nas séries diretas e nos blocos do cluster, com a mesma largura relativa: `flex: 1 1 0%`, `min-width: 0`, `width: 100%`, sem largura fixa em px.
  - **Linha da série ou do bloco** (`SerieRow`): `display: flex` com `flex-wrap: wrap`. Os campos encolhem primeiro; só se ainda faltar espaço a linha quebra, sem sair do card. Visual mantido: "Bloco 1" numa linha, Peso e Reps lado a lado quando cabe, "+ bloco" e "× Excluir bloco" do mesmo tamanho.
  - **Proteção:** o conteúdo da tela de registro usa `overflow-x: clip` (não `hidden` no `body`/`html`), para que o foco num campo ou o `scrollIntoView` não desloquem a tela para o lado.
  - **Testes:** L1 a L6 em `layoutSemRolagem.spec.tsx`. Verificação manual no DevTools (modo celular): `document.documentElement.scrollWidth <= window.innerWidth` dá `true` em 360, 390 e 412 px.

---

## 4. Tela

### 4.1 Barra Superior (TopBar)

- Título: **GymWave Strength**
- Campo data do treino: editável, formato `DD/MM/AAAA`, valor padrão = data atual. Data inválida impede salvar (RG26).
- Informação de dias desde o último treino da sessão selecionada.

### 4.2 Seletor de Sessão

| Componente | Tipo | Opções | Obrig. |
|---|---|---|---|
| Seletor de sessão | Chips clicáveis | Upper A / Upper B / Lower A / Lower B, ou as sessões do plano importado (RG1.3) | Sim |

Ao clicar em uma sessão já selecionada, a sessão é desmarcada.

### 4.3 Navegação entre Exercícios

- Setas de navegação (anterior / próximo) com indicadores de progresso (pontos).
- Ponto **azul** = exercício atual; **verde** = exercício concluído; **cinza** = não iniciado.
- Botão "Próximo" valida o Top Set 1 e o Top Set 2 antes de avançar, cada um no modo em que está (direto ou cluster). Se não confirmados, exibe o aviso correspondente.
- Botão "Ver Resumo" (no último exercício) aplica a mesma validação.

### 4.4 Card de Exercício

Exibe por exercício:

| Informação | Descrição |
|---|---|
| Nome | Nome do exercício |
| Grupo muscular | Ex.: Peito, Costas |
| Cue técnico | Dica de execução |
| Faixa de reps dos Top Sets | Ex.: 5–8 reps (vale para o Top Set 1 e o Top Set 2) |
| Faixa de reps do Back-off | Ex.: 8–10 reps, exibida com o percentual de carga: "Back-off (90%)" — só quando `seriesValidas === 3` |
| Esforço alvo | Ex.: `alvo RPE 7–8` (ou `alvo RIR 2–3`), ao lado da faixa de reps dos Top Sets (RG28) |
| Badge treino | Identificador da sessão (UA, UB…) |
| Badge séries | "1 válida", "2 válidas", "3 válidas" ou "4 válidas" |
| Banner de PR | `[banner_pr]`, durante o preenchimento do Top Set 1, quando o PR histórico é superado ou o teto de reps é atingido em tempo real (ver RG13). Fica acima do card "Último treino" |
| Painel "Último treino" | Lista todas as séries do treino anterior (peso × reps e esforço em RPE e RIR), data, volume e observação — ver RG17. Traz também os avisos do exercício, no máximo 1 por vez — ver RG29 |

### 4.5 Técnicas (Cluster Set / Deload — sempre visíveis, topo do card)

Chips **Cluster Set** (ícone de camadas) e **Deload** (ícone de bateria) aparecem acima do Top Set 1, sempre visíveis, sob o rótulo **Técnicas**. Ao lado do rótulo, o **?** abre `[ajuda_tecnicas]`, que explica as duas (seção 6, R19 e R20). Os chips são mutuamente exclusivos e usam `aria-pressed`.

**Cluster Set (vale para a série atual):** (ver RG16)

- O card **Técnicas** é o **único lugar** de escolher a técnica: as séries não têm seletor de modo nem **?** próprio (seção 6, R1 e R15).
- **Série atual** = a primeira série do plano ainda não confirmada (Top Set 1 no início do exercício; Top Set 2 depois de confirmar o Top Set 1). Back-off e Séries 3 e 4 não confirmam: a série atual passa a ser o Back-off (ou a Série 3) depois do Top Set 2 confirmado. Com todas as séries confirmadas, vale a última do plano.
- Marcar o chip coloca a série atual em cluster (e sai do Deload); desmarcar volta a série atual ao direto, com a sugestão azul do último treino (R10). As outras séries não mudam.
- O chip mostra o estado da **série atual**: marcado quando ela está em cluster.
- As séries seguintes seguem a escolha feita nos botões de confirmação da série em cluster (R18). Ex.: Top Set 1 direto + Top Set 2 em cluster = confirmar o Top Set 1 e marcar o chip com o Top Set 2 como série atual.
- Trocar o modo não apaga nada: os blocos e os campos diretos ficam guardados, e só o modo ativo vale (R9). O esforço é limpo só na série que mudou de modo (R12).

#### 4.5.1 Série em cluster (vale para Top Set 1, Top Set 2, Back-off, Série 3 e Série 4)

O cabeçalho da série mostra só o nome (sem seletor de modo nem **?**; a técnica é escolhida no card Técnicas, 4.5). Em cluster, peso e repetições da série dão lugar aos blocos:

| Nº | Elemento | Campos / ação | Obrig. |
|---|---|---|---|
| 01 | Bloco 1 | Uma linha: rótulo "Bloco 1" (sem quebra), Peso (kg) + Repetições, com os mesmos campos da série direta (R17) | Ao menos 1 bloco válido para confirmar (Top Set 1 e Top Set 2) |
| 02 | Bloco 2…N | Igual ao Bloco 1; peso sugerido pelo Bloco 1 com indicador azul | — |
| 03 | × Excluir bloco | Abaixo dos campos do bloco, nunca sobre eles. Mesmo tamanho e estilo do "+ bloco", cinza, `aria-label` "Excluir bloco N". Só em bloco vazio e quando a série tem mais de 1 bloco (R17) | — |
| 04 | + bloco | Acrescenta um bloco vazio no fim. Some ao chegar a 6 blocos (`MAX_BLOCOS_CLUSTER`) | — |
| 05 | Leitura da série | `[leitura_cluster]`, ex.: `3+3+3 = 9 reps · 16 kg · 144 kg·reps` | — |
| 06 | Esforço | Um por série, o mesmo campo da série direta, no mesmo lugar e formato, com o botão RPE/RIR (RG20, R22) | Sim, se a série foi feita (RG27) |
| 07 | Confirmação | Com próxima série no plano: **"Confirmar e fazer outro cluster"** e **"Confirmar cluster e voltar para (próxima) (sem técnica)"**, empilhados, na largura total. Na última série: botão normal ("Confirmar Top Set 1/2"). Back-off e Séries 3 e 4 sem próxima série não têm botão de confirmar (R18) | — |

- **Fazer outro cluster:** grava a série e abre a próxima em cluster; blocos já digitados nela ficam, e sem nada ela abre com os blocos do plano vazios, sem copiar o peso (R11).
- **Voltar para a próxima (sem técnica):** grava a série e abre a próxima direta, com a sugestão azul do último treino em que ela foi direta (R10).
- Sem bloco válido ao confirmar: `[aviso_tecnica]` na própria série. Bloco com peso e sem reps: texto cinza só nela, sem bloquear as outras (R13).
- Após confirmar: os blocos e a leitura continuam na tela, editáveis, com o botão "Editar Top Set 1" (ou 2).
- Com o Top Set 1 em cluster, o Top Set 2 não espelha o peso dele; sem histórico, o Back-off sugere **90% do Bloco 1** (R11). Top Set 1 em cluster não dispara `[banner_pr]` nem PR confirmado.

**Deload (1 série válida):**

- Ao ativar: os blocos Top Set 2 e Back-off somem; o Top Set 1 permanece visível.
- O campo Top Set 1 mantém o peso e as reps do último treino (RG5.1).
- Exibe informativo, em cinza: *"Deload — apenas 1 série válida (Top Set), mesmo peso do último treino"*.
- Ao desativar: o bloco Top Set 2 volta com o peso e as repetições do último treino (indicador azul); sem histórico, o peso espelha o Top Set 1 (RG6).
- Não há bloco de técnica nem botão de confirmar técnica — o fluxo de confirmação é o mesmo do Top Set 1 padrão.
- Salvo só com o Top Set 1: `isDeload: true`, `seriesValidas: 1` (RG15).
- Após confirmar, exibe `[deload_confirmado]`.

### 4.6 Bloco Top Set 1 (obrigatório; direto ou em cluster, 4.5.1)

| Nº | Campo | Tipo | Obrig. |
|---|---|---|---|
| 01 | Peso (kg) | Input numérico (pré-preenchido do histórico) | Sim |
| 02 | Repetições | Input numérico (pré-preenchido do histórico) | Sim |

Os campos acima são os da série **direta**; em cluster, valem os blocos (4.5.1).

**Pré-preenchimento (RG7):** Ao carregar a sessão, peso e repetições são preenchidos com os valores do último treino. Campos com sugestão exibem borda e texto azul. Ao editar qualquer campo, o indicador visual de sugestão é removido.

**Detecção de PR em tempo real:**
A cada alteração nos campos peso ou repetições, o sistema recalcula o 1RM estimado (`Peso × (1 + Reps / 30)`) e compara com o recorde histórico do exercício. Se o critério da RG13 for satisfeito, o `[banner_pr]` aparece imediatamente. O cálculo é disparado no evento `onChange` de ambos os campos; ao esvaziar qualquer campo o banner some.

**Botão "Confirmar Top Set 1":**
- Habilitado somente quando peso e repetições são positivos (desabilitado enquanto vazio).
- Se os campos não estiverem preenchidos com valores positivos: exibe banner de aviso e destaca os campos com borda vermelha.
- Após confirmação: exibe só o botão "Editar Top Set 1", sem status de resultado (RG21). Se a série superou o recorde histórico, exibe também "🔥 PR Confirmado!"; em Deload, `[deload_confirmado]`.

### 4.7 Bloco Top Set 2 (obrigatório; direto ou em cluster, 4.5.1; oculto no Deload)

Visível após a confirmação do Top Set 1. É a segunda série pesada, na **mesma carga e mesma faixa de reps** do Top Set 1.

| Nº | Campo | Tipo | Obrig. |
|---|---|---|---|
| 01 | Peso (kg) | Input numérico (pré-preenchido do histórico; sem histórico, espelha o Top Set 1) | Sim |
| 02 | Repetições | Input numérico (pré-preenchido do histórico) | Sim |

**Regras de sugestão (RG6):**
- **Peso:** o peso salvo no Top Set 2 do último treino, sem alteração (borda e texto azul = sugestão). Sem esse valor, espelha o Top Set 1 direto e acompanha as trocas de peso feitas nele; com o Top Set 1 em cluster, não espelha (R11).
- **Repetições:** pré-preenchidas com as do último treino.
- Peso vindo do logbook ou digitado pelo usuário trava o espelho definitivamente (flag `backoffKgWasUserEdited`) — o campo segue livre para subir, baixar ou ser apagado.
- Confirmar o bloco também interrompe o espelho.

**Botão "Confirmar Top Set 2":**
- Sempre habilitado.
- Se campos inválidos: exibe banner de aviso e borda vermelha.
- Após confirmação: exibe botão "Editar Top Set 2".

### 4.8 Bloco Back-off (opcional; direto ou em cluster, 4.5.1; oculto no Deload)

Visível quando `seriesValidas === 3` e o Top Set 1 está confirmado (assim dá para pular o Top Set 2, que fica não feito, RG24). É a série de volume: tira-se ~10% da carga dos Top Sets e leva-se até a falha, com mais técnica e as mesmas repetições ou mais.

| Nº | Campo | Tipo | Obrig. |
|---|---|---|---|
| 01 | Peso (kg) | Input numérico (pré-preenchido do histórico; sem histórico, calculado do Top Set 1) | Não |
| 02 | Repetições | Input numérico (pré-preenchido do histórico) | Não |

**Regras de sugestão (RG14):**
- **Peso:** o peso salvo no Back-off do último treino, sem alteração (borda e texto azul = sugestão). Sem esse valor, `Top Set 1 × backoffPct` arredondado — 90% por padrão, do Bloco 1 quando o Top Set 1 está em cluster — que acompanha as trocas de peso do Top Set 1.
- **Repetições:** pré-preenchidas com as do último treino.
- Peso vindo do logbook ou digitado pelo usuário trava o cálculo definitivamente (flag `extraKgWasUserEdited`).
- A visibilidade do bloco em si depende só do plano (RG1.2), não do histórico — ver nota abaixo.

- Rótulo do bloco exibe o percentual configurado: **"Back-off (90%)"**.
- Não há botão de confirmar. Os valores são salvos ao salvar o treino quando o Top Set 2 foi confirmado ou quando o atleta mexeu no Back-off; só a sugestão, com o Top Set 2 em aberto, não conta (seção 6, R13). O mesmo vale para as Séries 3 e 4.
- Texto de apoio abaixo dos campos: *"Tira ~10% da carga do Top Set — mais técnica, mesmas reps ou mais, até a falha · X–Y+ reps · não conta para teto"*.

### 4.8.1 Esforço da série (obrigatório nas séries feitas, em todos os blocos)

Fica logo abaixo de peso e repetições de cada série (ver RG20).

| Nº | Campo | Tipo | Opções | Obrig. |
|---|---|---|---|---|
| 01 | Esforço | 5 chips de um toque | RPE: ≤6, 7, 8, 9, 10 · RIR: 0, 1, 2, 3, 4+ (nessa ordem) | Sim, se a série foi feita (RG27) |
| 02 | Trocar escala | Botão com ícone de setas | Mostra a outra escala (RPE ⇄ RIR) | — |
| 03 | Ajuda | Botão **?**, à direita do botão de trocar escala | Abre e fecha o balão `[ajuda_esforco]` (RG25) | — |

- Tocar no chip marcado **desmarca**.
- Chip marcado, botão de trocar escala e botão **?**: **azul do sistema** (`#2563eb`) com texto e ícone brancos, nas duas escalas. O chip não usa verde, laranja nem vermelho: RPE 9 é o esperado num isolador e alto num agacho.
- Série feita sem esforço, ao tentar avançar: `[aviso_esforco]` abaixo dos chips (RG27).
- Ícones `lucide-react`, os mesmos da barra de navegação: `Gauge` (esforço), `ArrowLeftRight` (trocar escala), `CircleHelp` (ajuda), `X` (fechar ajuda), `Layers` (Cluster Set), `BatteryCharging` (Deload).
- Acessibilidade: cada grupo tem o nome da série e do exercício, e o chip marcado usa `aria-pressed`. O **?** usa `aria-expanded`, e fechar com **Esc** ou no **X** devolve o foco para ele.

### 4.9 Observação

- Textarea livre por exercício.
- Não obrigatório.

### 4.10 Botões de Navegação (por exercício)

| Botão | Ação | Regras |
|---|---|---|
| **Pular** | Marca exercício como pulado e avança | — |
| **Próximo** | Avança para o próximo exercício | Valida Top Set 1 e Top Set 2 confirmados, cada um no seu modo (direto: peso e reps; cluster: ≥ 1 bloco válido); Top Set 2 não feito não bloqueia (RG24). Modo Deload: valida apenas o Top Set 1 confirmado. Em todos: valida o esforço das séries feitas (RG27). |
| **Ver Resumo** | Abre tela de revisão pré-salvamento | Valida o esforço das séries feitas do exercício atual (RG27). O que ficou por fazer aparece ao salvar (EF_09 RG8). |

### 4.11 Tela de Revisão (Pré-save)

- Lista todos os exercícios com status (✓ concluído / ○ não preenchido / "Pulado").
- Exibe dados resumidos: modo padrão → `Top 1: Xkg × Nreps · Top 2: Xkg × Nreps · Back-off: Xkg × Nreps`; série em cluster → `Top 1: cluster 3+3+3 = 9 reps · 16 kg` no lugar de peso × reps (leitura da série, RG16), ex.: `Top 1: cluster 3+3+3 = 9 reps · 16 kg · Top 2: 16kg × 8reps`; modo Deload → exibe `Top 1: Xkg × Nreps` seguido da etiqueta **"· Deload"** em cinza.
- As séries mostram `@ RPE X` (ou `@ RIR X`) depois das reps.
- Ao clicar em um exercício, retorna para edição.
- Botão **"Confirmar e Salvar Treino"**: avisa se houver séries não feitas (EF_09 RG8) e salva todos os exercícios concluídos no localStorage do usuário. Cada exercício vira um registro novo em `registros` (RG19), e o resumo por ciclo continua em `dadosTreino`.
- Botão **"Voltar ao exercício"**: fecha a revisão sem salvar.

### 4.12 Resumo pós-save

- Exibe: `X/Y exercícios registrados`.
- Se houver exercícios que atingiram o teto de reps dentro do esforço alvo (RG21): `Z exercício(s) no teto de reps dentro do alvo`.

---

## 5. Mensagens do Sistema

| Identificador | Tipo | Cor | Título | Texto |
|---|---|---|---|---|
| `[aviso_top_set]` | Aviso inline | Laranja | ⚠ | Preencha o peso e as repetições do Top Set 1 antes de confirmar. |
| `[aviso_backoff]` | Aviso inline | Laranja | ⚠ | Preencha o peso e as repetições do Top Set 2 antes de confirmar. |
| `[aviso_esforco]` | Aviso inline | Laranja | ⚠ | Marque o esforço desta série para avançar. |
| `[aviso_tecnica]` | Aviso inline | Laranja | ⚠ | Preencha pelo menos um bloco (peso e reps) de <série> antes de confirmar. Aparece só na série em cluster que tentou confirmar sem bloco válido. |
| `[leitura_cluster]` | Texto de apoio | Cinza | — | `A+B+C = N reps · X kg · V kg·reps` (blocos preenchidos, total de reps, peso — `X–Y kg` se variar — e volume). Usado na série em cluster (em edição e confirmada), na revisão (só formato, reps e peso) e no painel "Último treino" (RG16, RG17) |
| — | — | — | — | Sucesso, erro, conquista e confirmações desta tela estão no catálogo da EF_09 (`[treino_salvo]`, `[treino_nao_salvo]`, `[treino_em_andamento]`, `[series_nao_feitas]`…) |
| `[banner_pr]` | Destaque motivacional | Verde/Dourado pulsante | 🔥 Ritmo de Recorde Pessoal! | Confirme para validar o PR. (exibido em tempo real durante preenchimento do Top Set 1, ver RG13) |
| `[deload_confirmado]` | Status | Cinza | `BatteryCharging` | Deload registrado — não conta para progressão |
| `[subir_peso]` | Aviso no card | Verde | ↑ | Bateu o teto de reps dentro do alvo (RPE X). Dá para subir a carga. · Sem RPE (registro antigo): Bateu o teto de reps. Dá para subir a carga. |
| `[consolidar_carga]` | Aviso no card | Azul | i | Teto de reps com esforço acima do alvo (RPE X, alvo A–B): carga em consolidação. |
| `[alerta_fadiga]` | Aviso no card | Âmbar | ! | Mesma carga (X kg), esforço subindo: RPE A → B em N treinos. |
| `[alerta_regressao]` | Aviso no card | Âmbar | ! | Mesma carga (X kg), reps caindo: A → B → C em N treinos. |
| `[primeiro_registro]` | Aviso no card | Azul | i | Primeiro registro deste exercício nesta sessão. |
| `[ver_mais]` | Link no card | Cinza | — | ver mais · ver menos |
| `[ajuda_esforco]` | Balão | Branco | RPE e RIR: quão perto da falha | **RPE** (esforço percebido): nota de 6 a 10. 10 é a falha, não sairia mais nenhuma rep. · **RIR** (reps na reserva): quantas reps ainda sairiam. 0 é a falha. · É a mesma medida: RIR = 10 − RPE. Ex.: RPE 8 = RIR 2. · **Para que serve:** bateu o teto de reps no Top Set 1 com esforço igual ou abaixo do alvo do exercício, dá para subir a carga; se passou do alvo, carga em consolidação. É só um aviso: o peso não muda sozinho. · **Alvo:** agacho, supino, terra e barra fixa, RPE 7–8 (RIR 2–3). Máquinas, cabos e isoladores, RPE 9–10 (RIR 0–1). · A mesma carga e as mesmas reps pesando mais por 2 treinos seguidos geram o alerta de fadiga. · Obrigatório: marque ao terminar a série. |
| `[ajuda_cluster]` | Texto | — | Cluster Set (título dentro do `[ajuda_tecnicas]`) | Uma série dividida em blocos curtos na mesma carga, ex.: 3+3+3 = 9 reps. Cada cluster conta 1 série válida, no lugar da série que ocupa: 2 clusters valem 2 séries (como Top Set 1 e Top Set 2), 3 clusters valem 3. O volume soma todos os blocos. No gráfico, o Top Set 1 em cluster vira marcador roxo e fica fora da média; cluster em outras séries aparece só no detalhe do ponto. *(seção 6, R15: só dentro do balão `[ajuda_tecnicas]`, sem botão próprio)* |
| `[ajuda_tecnicas]` | Balão | Branco | O que são as técnicas? | Deload e Cluster Set, um título e um texto para cada (EF_09 §5.4). *(seção 6, R19 a R21: **?** ao lado do rótulo Técnicas)* |
| `[ultimo_treino]` | Painel informativo | Azul claro | ÚLTIMO TREINO · DD/MM/AAAA | Todas as séries do treino anterior (peso × reps · RPE X · RIR Y), contagem de séries, volume em kg·reps, observação do dia, quando houver, e avisos (ver RG17 e RG29) |

---

## 6. Cluster por série (RG16.3) — opção B, Tarefa B

**Situação:** o chip Cluster Set troca **todas** as séries do exercício. Na prática, o atleta costuma fazer cluster em **uma** série (ex.: Top Set 1 em cluster e Top Set 2 direto) e hoje anota isso na observação (`3+2+2 cluster`). Assim, o histórico, o volume e os gráficos não sabem que houve cluster.

### Opções avaliadas

| | A. Manter como está | B. Botão "Fazer em cluster" em cada série (**escolhida**) | C. Série direta dentro do Cluster |
|---|---|---|---|
| **Tela** | Sem mudança; cluster parcial vai na observação | Cada série (Top Set 1, Top Set 2, Back-off, Série 3, Série 4) ganha o botão **"Fazer em cluster"**. Ligado, os campos peso/reps daquela série viram blocos (RG16: dinâmicos, peso sugerido, leitura). As outras séries continuam diretas. Desligar volta peso/reps da série | No modo Cluster atual, uma série com **só o Bloco 1** preenchido é tratada como série direta |
| **`registros.ts`** | Nada | Campo **opcional e aditivo** na série: `{ tipo: "top1", kg: 16, reps: 9, rpe: 9, blocos: [{kg:16,reps:3},{kg:16,reps:3},{kg:16,reps:3}] }`. `kg` = peso do Bloco 1 e `reps` = soma: quem não conhece `blocos` (versão anterior do app, CSV, IA lendo o JSON) vê uma série direta equivalente. `tecnica: "RP"` continua no registro quando há alguma série em cluster. `cluster1`/`cluster2` seguem lidos como hoje. Em `RegistroExercicio`: um campo de blocos por série (`topSetBlocos`, `backoffBlocos`, `extraBlocos`, `serie4Blocos`) | Nada (continua `cluster1`/`cluster2`) |
| **Último treino** | Igual | A série em cluster mostra `Top Set 1 · cluster 3+3+3 = 9 reps · 16 kg · RPE 9` e os blocos abaixo; as diretas, como hoje | Mostra "Cluster S2" para uma série que foi direta |
| **Séries válidas / volume** | Igual | Série em cluster = **1 válida**; volume = soma dos blocos. Total do exercício segue o plano (nada muda na contagem das diretas) | Igual ao cluster atual (máx. 2): perde Back-off/Série 3/4 |
| **Avisos (teto, fadiga, regressão)** | Igual | Top Set 1 em cluster **não** bate teto nem entra em fadiga/regressão (como hoje). Top Set 1 direto com Top Set 2 em cluster: avisos funcionam normalmente | Todo o exercício fica fora dos avisos, mesmo com Top Set 1 direto |
| **Gráficos** | Sessão parece série direta | Progressão e 1RM: o marcador de cluster aparece **só quando o Top Set 1 foi em cluster** (é a série plotada); com Top Set 1 direto, ponto normal e entra na média/tendência. Volume Load: período marcado "Cluster Set" se qualquer série foi em cluster | Sessão inteira marcada como cluster |
| **Custo** | Zero | Médio: estado por série, `montarRegistro`, `paraRegistro`/`deRegistro`, validação da importação (EF_06), painel, gráficos | Baixo, mas o dado fica errado |

### Requisitos da próxima tarefa (opção B)

> Implementado na Tarefa B (2026-12-01): R1 a R21; cenários C1 a C30 em `src/__tests__/components/treinoSessao/clusterPorSerie.spec.tsx`. A RG16 e a seção 4.5 já descrevem este modelo.
>
> **Tarefa B.1 (2026-12-02), ajustes de tela vistos no celular (~360 px):** R1, R6, R15, R17, R18 e R21 ajustados e R22 criado; cenários C14, C15, C18 a C23, C29 e C30 ajustados e C31 a C38 criados, no mesmo arquivo de testes. O modelo de dados e o formato do localStorage não mudam.
>
> **Texto do balão e cor do Cluster no gráfico (2026-12-02):** R20 ajustado e R23 e R24 criados; cenários C39 a C42. Os dados e as regras do gráfico (média, tendência, tooltip) não mudam.

- **R1 – Combinação livre, escolhida num lugar só (ajuste B.1):** cada série — **Top Set 1, Top Set 2, Back-off, Série 3 e Série 4** — pode ser **direta ou cluster**, de forma independente e em qualquer combinação, inclusive 2 ou mais clusters no mesmo exercício. A série em cluster usa os blocos da RG16 (dinâmicos de 1 a 6, peso sugerido pelo Bloco 1, leitura `[leitura_cluster]`, um esforço por série).
  - A técnica é escolhida **só no card Técnicas** (chips Cluster Set e Deload). As séries **não têm** seletor "Direto | Cluster" nem **?** próprio.
  - Marcar o chip **Cluster Set** coloca em cluster a **série atual**: a primeira série do plano ainda não confirmada (ex.: Top Set 1 no início do exercício). Back-off e Séries 3 e 4 não confirmam; com o Top Set 2 confirmado, a série atual é o Back-off (ou a Série 3). Com todas confirmadas, vale a última do plano.
  - Desmarcar o chip volta a série atual ao direto (R9 e R10: nada digitado se perde e a sugestão azul volta).
  - As séries seguintes seguem a escolha feita nos botões de confirmação (R18).
  - O chip mostra o estado da série atual: marcado quando ela está em cluster.
  - O modelo de dados não muda: cada série continua guardando os dois modos e se está em cluster. Combinações como Top Set 1 direto + Top Set 2 cluster continuam possíveis: confirmar o Top Set 1 direto e marcar o chip com o Top Set 2 como série atual.
- **R2 – Contagem:** cada cluster conta **1 série válida**. O total de séries do exercício continua sendo o do plano (`seriesValidas`): o cluster **ocupa** uma série, não acrescenta outra. Ex.: plano de 3 válidas com o Back-off em cluster = 3 séries, não 4. Cluster sem bloco válido = série não feita (RG24).
- **R3 – Volume:** soma de todos os blocos dos clusters + séries diretas.
- **R4 – Gráficos de Progressão (EF_03) e 1RM (EF_07):** o marcador do Cluster (losango roxo preenchido, R24) e a exclusão da média e da tendência valem **só quando o Top Set 1 foi feito em cluster** (é a série plotada; o ponto usa o Bloco 1). Cluster só em outra série **aparece no tooltip** (ex.: `Top Set 2 em cluster 3+2+2 = 7 reps`), mas **não marca o ponto**: ele segue normal e entra na média e na tendência. **Volume Load** (EF_03 RG7, EF_04) marca o período com "Cluster Set" quando qualquer série foi em cluster.
- **R5 – Avisos de progressão:** teto (RG21), fadiga (RG22) e regressão (RG30) continuam baseados no **Top Set 1 direto**. Com o Top Set 1 em cluster, o aviso **daquele treino não é calculado** (o treino fica fora da sequência, como hoje). Cluster em outra série não afeta nenhum aviso.
- **R6 – Chip Cluster Set (ajuste B.1):** o chip vale para a **série atual** (R1), não mais para todas as séries de uma vez. Deload continua exclusivo com o cluster: marcar o Cluster Set sai do Deload, e marcar o Deload tira o cluster de todas as séries.
- **R7 – Registro:** campo opcional `blocos` na série (`{ tipo: "top1", kg: <Bloco 1>, reps: <soma>, rpe?, blocos: [{kg, reps}…] }`) e `tecnica: "RP"` quando há ao menos uma série em cluster. Registros antigos `cluster1`/`cluster2` continuam lidos como hoje, sem conversão.
- **R8 – Painel "Último treino":** cada série em cluster mostra o nome da série + leitura (`Top Set 1 · cluster 3+3+3 = 9 reps · 16 kg · 144 kg·reps · RPE 9`) e as linhas dos blocos; séries diretas como hoje.

- **R9 – Os dois modos guardados:** cada série guarda **ao mesmo tempo** os blocos do cluster e os campos da série direta; só o **modo ativo** vale (contagem, volume, registro). Trocar de modo e voltar não apaga nada digitado.
- **R10 – Voltar para o direto:** a série abre com os valores do **último treino em que essa série foi direta**, como sugestão (indicador azul, RG5.1), como se fosse feita. Só vale como feita quando o atleta **confirma**; sem confirmar, conta como **não feita**, como o Top Set 2 apagado (RG24). Se na última vez essa série foi cluster, não há valor direto: o peso vem do **Bloco 1** e as reps ficam vazias. No treino seguinte, a série abre **no direto** (decisão 3), não em cluster.
- **R11 – Espelho de peso (RG6) e sugestão do Back-off (RG14):** com o Top Set 1 em cluster, o Top Set 2 **não copia** o peso dele; usa o último valor salvo da própria série. Sem histórico, o Back-off sugere **90% do peso do Bloco 1** do Top Set 1.
- **R12 – Esforço:** trocar o modo de uma série limpa **só o esforço dela** (RG20); as outras séries mantêm o esforço marcado.
- **R13 – Validação, pendências e "Próximo":** consideram só o **modo ativo** de cada série. Um cluster incompleto (bloco com peso sem reps) em uma série mostra o aviso só nela, em cinza (`Bloco N com peso e sem reps: fica fora da soma.`), e **não bloqueia** as outras. Back-off e Séries 3 e 4 não têm botão de confirmar: contam depois do Top Set 2 confirmado ou quando o atleta mexe nelas (pulou o Top Set 2); só a sugestão, com o Top Set 2 em aberto, não conta.
- **R14 – Rascunho (RG12):** grava os dois modos de cada série e o modo ativo; ao restaurar, tudo volta como estava.
- **R15 – Um só "?" de técnica (ajuste B.1):** fica só o **?** ao lado de **Técnicas** (`[ajuda_tecnicas]`, com Deload e Cluster Set, R19 e R20). O componente `AjudaCluster` e o botão **"O que é Cluster Set?"** deixam de existir. O texto do Cluster continua numa fonte só (`[ajuda_cluster]`, `TextoCluster` em `textosAjuda.tsx`), usada dentro do balão das técnicas. Texto neutro, sem ordem (RG29). No card do exercício, fora o **?** do esforço (RG25), há **um** **?** de técnica.

- **R16 – "?" ao lado de "Técnicas":** explica todas as técnicas do seletor, não só o Cluster Set. Ver R19 e R20.
- **R17 – Blocos alinhados e excluir legível (ajuste B.1):**
  - Cada bloco ocupa **uma linha**: o rótulo **"Bloco N"** (sem quebrar, `white-space: nowrap`), o campo **Peso** com "kg" e o campo **Reps**. Os dois campos têm o mesmo tamanho dos campos de peso e reps da série direta, e a linha cabe em **360 px** sem rolagem horizontal.
  - Os campos reutilizam o mesmo componente de campo da série direta (`SerieInputs`, em linha), sem estilo novo de input. Nomes acessíveis: `<série> bloco N kg <exercício>` e `<série> bloco N reps <exercício>`.
  - O botão de excluir fica **abaixo** dos campos do bloco, nunca sobre eles: texto **"× Excluir bloco"**, `aria-label` **"Excluir bloco N"**, mesma largura, altura e estilo do botão **"+ bloco"** (`GhostBtn` compacto). Neutro (cinza), sem vermelho: vermelho é só para erro real (RG29).
  - Regras mantidas: aparece **só em bloco vazio**, sempre visível (sem depender de foco ou hover), e a série nunca fica sem bloco (com 1 bloco, não há botão).
- **R18 – Concluir o cluster como série:** o cluster é uma série como as outras. Ao confirmar uma série em cluster (ex.: Top Set 1), ela é gravada com o **tipo da série** (`top1`) e os `blocos` (R7) e conta **1 série válida**. Não existe "série de cluster" separada. A confirmação exige ≥ 1 bloco válido (decisão 2).
  - Quando há uma próxima série no plano, a confirmação de uma série **em cluster** mostra **duas saídas, empilhadas e na largura total** (ajuste B.1: só os textos mudam; EF_09 §5.5):
    - `[confirmar_outro_cluster]` **"Confirmar e fazer outro cluster"**: grava a série atual e abre a próxima série **em modo cluster**, sem copiar o peso (R11). Se a próxima série **já tem blocos digitados**, eles são mantidos (R9); só sem nada digitado ela abre com 3 blocos (ou `clusterBlocos` do plano) **vazios**.
    - `[confirmar_ir_direto]` **"Confirmar cluster e voltar para Top Set 2 (sem técnica)"**: grava a série atual e abre a próxima série **em modo direto** (peso, reps, esforço), com a sugestão azul do último treino em que ela foi direta (R10).
  - O nome da série no segundo botão acompanha a **próxima série do plano** (Top Set 2, Back-off, Série 3, Série 4). Na **última série do plano** não há próxima: aparece só o botão normal (ex.: "Confirmar Back-off").
  - Pular uma série (ex.: do Top Set 1 direto ao Back-off) é feito pela navegação normal entre séries; a série pulada fica **não feita** (RG24): ao salvar, abre `[series_nao_feitas]` e, com **"Salvar assim mesmo"**, o treino é gravado sem ela.
  - Confirmar uma série **não fecha** o treino nem as séries seguintes; séries confirmadas continuam editáveis ("Editar …").
  - Série **direta** confirma como hoje, com um só botão.
- **R19 – Ajuda das técnicas (?):** botão **?** ao lado do rótulo **Técnicas**, no mesmo padrão do `[ajuda_esforco]` (RG25): componente próprio em `treinoSessao/blocks` (`AjudaTecnicas`), ícone `CircleHelp`, balão com `role="note"`, nome acessível **"O que são as técnicas?"**, `aria-expanded` e `aria-controls`. Fecha ao clicar fora, com `Esc` (o foco volta ao botão) e no **X** (o foco volta ao botão). Só leitura: abrir ou fechar não altera a técnica marcada nem nenhum dado do treino.
- **R20 – Conteúdo do balão das técnicas:** texto neutro, sem verbo de ordem (informa, nunca manda). Um título por técnica do seletor (hoje **Deload** e **Cluster Set**), com os textos da **R23**, fixados em `[ajuda_tecnicas]` (EF_09 §5.4). O Cluster Set usa o mesmo texto do `[ajuda_cluster]` (mesma fonte no código, sem duplicar a string).
- **R21 – Mensagens:** `[ajuda_tecnicas]` (título, texto de cada técnica e `aria-label`) e os textos dos dois botões da R18 ficam na EF_09 (§5.4 e §5.5). O `[ajuda_cluster]` passa a ser só o texto do Cluster dentro do `[ajuda_tecnicas]`, sem botão próprio (ajuste B.1, R15).
- **R22 – Esforço em todas as séries (B.1):** o campo **Esforço** (RPE/RIR), com o botão de troca RPE/RIR, aparece em **cada série**, em cluster e direta, no mesmo lugar (abaixo dos campos ou dos blocos) e no mesmo formato: um esforço por série (R12). A obrigatoriedade não muda (RG27).
- **R23 – Texto do balão "O que são as técnicas?" (2026-12-02):** substitui o texto de `[ajuda_tecnicas]` e `[ajuda_cluster]` (EF_09 §5.4), com a mesma fonte no código (`TextoDeload` e `TextoCluster` em `textosAjuda.tsx`):
  - **Deload:** "Sessão mais leve para recuperar. Só o Top Set 1 conta (1 série válida). Não gera aviso de subir carga nem recorde e fica fora da média do gráfico."
  - **Cluster Set:** "Uma série dividida em blocos curtos na mesma carga, ex.: 3+3+3 = 9 reps. Cada cluster conta 1 série válida, no lugar da série que ocupa: 2 clusters valem 2 séries (como Top Set 1 e Top Set 2), 3 clusters valem 3. O volume soma todos os blocos. No gráfico, o Top Set 1 em cluster vira marcador roxo e fica fora da média; cluster em outras séries aparece só no detalhe do ponto."
  - **Gráfico:** a regra não muda. O marcador continua só quando o Top Set 1 foi em cluster; cluster em outra série aparece só no tooltip, e o ponto segue na média.
- **R24 – Marcador do Cluster no gráfico (2026-12-02):** o ponto da sessão com o Top Set 1 em cluster passa a ser um **losango preenchido roxo** (o formato atual, igual nos dois gráficos), para não se confundir com a linha tracejada azul da tendência. Vale para a Progressão (EF_03 RG10.1) e o Powerlifter (EF_07 RG10).
  - **Cor:** uma constante só, `COR_CLUSTER` = `#c084fc`, com borda `COR_CLUSTER_BORDA` = `#7c3aed` (um tom mais escuro), em `src/components/graphic/coresCluster.ts`. Ela é usada nos dois gráficos, na legenda "Cluster Set" e nas linhas de cluster do tooltip. As constantes azuis antigas (`AZUL_CLUSTER`, `AZUL_CLUSTER_TEXTO`, `COR_CLUSTER_TEXTO`) deixam de existir.
  - **Contraste:** o app só tem tema escuro (cards e tooltips de `#191919` a `#343434`). O `#7c3aed` sugerido dá 2,2:1 a 3,1:1 nesses fundos, abaixo de 4,5:1 para texto e de 3:1 para gráfico. O `#c084fc` dá 4,7:1 a 6,7:1, por isso fica como preenchimento, legenda e texto. O `#7c3aed` fica como borda.
  - **Regras mantidas:** só o Top Set 1 em cluster ganha o marcador e fica fora da média e da tendência; cluster em outra série aparece só no tooltip. Se a sessão bate PR no Powerlifter, o marcador de PR prevalece (EF_07 RG7).

### Cenários (exemplo: elevação lateral no cabo, plano de 3 válidas — Top Set 1, Top Set 2, Back-off)

Base dos testes da tarefa do B: cada cenário vira ao menos um teste, com estes números.

| # | Cenário | Resultado esperado |
|---|---|---|
| C1 | TS1 cluster 16 kg 3+3+3; TS2 direto 16 kg × 8; Back-off direto 14 kg × 10 | 3 séries válidas; volume **412** kg·reps (144 + 128 + 140); losango no gráfico de progressão; teto, fadiga e regressão não calculados neste treino |
| C2 | TS1 cluster 16 kg 3+3+3; TS2 cluster 16 kg 3+2+2; Back-off direto 14 kg × 10 | 3 séries válidas; volume **396** kg·reps (144 + 112 + 140); cada cluster conta 1 série |
| C3 | TS1 direto 16 kg × 9; TS2 direto 16 kg × 8; Back-off cluster 14 kg 3+3+3 | 3 séries válidas; volume **398** kg·reps (144 + 128 + 126); sem losango (TS1 direto); avisos normais |
| C4 | Cluster de 3 blocos com o do meio vazio (16 kg, 3 + vazio + 3) | Bloco vazio ignorado; leitura `3+3 = 6 reps · 16 kg · 96 kg·reps`; 1 série válida |
| C5 | Cluster com 2 blocos preenchidos e o terceiro vazio (16 kg, 3+3) | Confirma normalmente; 6 reps; 1 série válida |
| C6 | Cluster de 4 blocos com "+ bloco" (16 kg, 3+3+3+2) | Leitura `3+3+3+2 = 11 reps`; 1 série válida |
| C7 | Digitar 16 kg no Bloco 1 | Blocos seguintes com 16 kg em azul de sugestão; reps vazias. Digitar 14 kg no Bloco 2 faz esse bloco deixar de acompanhar o Bloco 1 |
| C8 | TS1 com cluster 3+3+3 digitado → modo direto → cluster de novo | No direto, os valores do último treino em azul (R10); de volta ao cluster, o 3+3+3 continua lá (R9) |
| C9 | TS2 volta do cluster para o direto, sugestões sem confirmar, salvar o treino | A série não é gravada (não feita, R10); o treino salva com as outras séries |
| C10 | Cluster do TS2 incompleto (bloco com peso sem reps); confirmar TS1 e Back-off | TS1 e Back-off confirmam normalmente; só o TS2 mostra o aviso de preenchimento (R13) |
| C11 | Esforço marcado no TS1 em cluster; trocar o modo do TS2 | Esforço do TS1 permanece; só o do TS2 é limpo (R12) |
| C12 | Exemplo real: TS1 em cluster com 20 kg no Bloco 1, sem histórico do Back-off | TS2 não copia os 20 kg; Back-off sugere **18 kg** (90% do Bloco 1, R11) |
| C13 | TS1 em cluster com 2 blocos e TS2 direto; fechar o app e reabrir | Cada série volta no modo em que estava, com tudo o que foi digitado (R14) |
| C14 | Registro antigo em cluster (`cluster1`/`cluster2`, 4 blocos); marcar o chip no exercício atual, confirmar o Top Set 1 e marcar o chip de novo | Registro antigo lido igual, mesmos valores e volume, sem conversão (R7); o primeiro toque liga só o Top Set 1 (série atual); com o Top Set 1 confirmado, o segundo liga o Top Set 2 e o Top Set 1 segue em cluster (R1, R6) |
| C15 | Abrir o **?** das técnicas e ler o trecho do Cluster Set | O texto do Cluster (`[ajuda_cluster]`) aparece dentro do balão das técnicas, sem verbo de ordem; não existe o botão "O que é Cluster Set?" (R15) |
| C16 | Exportar CSV de treino com TS1 em cluster (3 blocos) e TS2 direto | Uma linha por bloco do cluster com a coluna `bloco` preenchida; série direta com `bloco` vazia (decisão 1) |
| C17 | Abrir o exercício e olhar o rótulo **Técnicas** | O **?** aparece ao lado do rótulo, com nome acessível "O que são as técnicas?" (R19) |
| C18 | Ligar o cluster no TS1 (começa com 3 blocos) e deixar o Bloco 3 vazio | O bloco vazio mostra "× Excluir bloco" visível, com `aria-label` "Excluir bloco 3". Clicar remove o bloco e a série segue com 2 (R17) |
| C19 | Preencher o Bloco 1 com 16 kg × 3 e olhar o botão de excluir do Bloco 1 | Bloco com valores não mostra "× Excluir bloco"; a série nunca fica com menos de 1 bloco (R17) |
| C20 | TS1 em cluster 16 kg 3+3+3 → **"Confirmar e fazer outro cluster"** | TS1 gravado como `top1` em cluster, **144** kg·reps, 1 série válida. TS2 abre em cluster com 3 blocos vazios, sem copiar os 16 kg, e o chip Cluster Set aparece marcado (R18, R11, R1) |
| C21 | TS1 em cluster 16 kg 3+3+3 → **"Confirmar cluster e voltar para Top Set 2 (sem técnica)"** | TS1 gravado como `top1` em cluster, **144** kg·reps, 1 série válida. TS2 abre direto, com a sugestão azul do último treino e sem copiar os 16 kg (R18, R10) |
| C22 | TS1 cluster 16 kg 3+3+3 → outro cluster → TS2 cluster 16 kg 3+2+2 → **"Confirmar cluster e voltar para Back-off (sem técnica)"** → Back-off direto 14 kg × 10 | 3 séries válidas; volume **396** kg·reps (144 + 112 + 140), mesma conta do C2 |
| C23 | TS1 em cluster, confirmar, pular o TS2 e salvar com o Back-off preenchido | Abre `[series_nao_feitas]`; com "Salvar assim mesmo", salva com TS1 (cluster) e Back-off; o TS2 não é gravado e conta como não feito (RG24) |
| C24 | Clicar no **?** ao lado de **Técnicas** | Balão abre com os títulos "Deload" e "Cluster Set", cada um com seu texto; `aria-expanded` passa a `true` (R19, R20) |
| C25 | Ler o texto do Deload no balão | Descreve o que é e o efeito real do Deload no app (R20), sem verbo de ordem |
| C26 | Ler o texto do Cluster Set no balão | Explica blocos curtos na mesma carga, `3+3+3 = 9 reps`, 1 série válida, volume como soma dos blocos, "2 clusters valem 2 séries" e o marcador roxo no gráfico (R20, R23) |
| C27 | Abrir o **?** das técnicas e fechar com clique fora, com `Esc` e no X | Fecha das três formas; o foco volta ao botão **?** ao fechar com `Esc` e no X (R19) |
| C28 | Marcar o Deload, abrir e fechar o **?** das técnicas | Deload continua marcado e nenhum valor do treino muda (R19) |
| C29 | Com o TS1 em cluster, clicar no **?** das técnicas | O balão traz o Cluster Set (`3+3+3 = 9 reps`) e o Deload juntos; a série não tem **?** próprio (R15, R21) |
| C30 | Digitar 14 kg × 3 no Bloco 1 do TS2 em cluster, voltar ao TS1, preencher 16 kg 3+3+3 e clicar **"Confirmar e fazer outro cluster"** | O TS2 abre com 14 kg × 3 no Bloco 1, sem ser limpo para 3 blocos vazios (R18, R9) |
| C31 | Abrir um exercício e ligar o chip Cluster Set | O Top Set 1 abre em cluster com 3 blocos, não existe grupo "Modo Top Set 1" nem botões "Direto"/"Cluster" na série, e o chip aparece marcado (R1) |
| C32 | Contar os botões **?** no card do exercício em cluster | Existe só um **?** de técnica, com nome acessível "O que são as técnicas?", fora o **?** do esforço (R15) |
| C33 | Desligar o chip Cluster Set com 16 kg × 3 digitado no Bloco 1 do Top Set 1 | O Top Set 1 volta ao direto com a sugestão azul do último treino. Ao religar o chip, o Bloco 1 volta com 16 kg × 3 (R1, R9, R10) |
| C34 | Abrir o Top Set 1 em cluster e olhar o Bloco 1 | O rótulo "Bloco 1" e os campos "Top Set 1 bloco 1 kg" e "Top Set 1 bloco 1 reps" estão no mesmo bloco, e os campos usam o mesmo componente da série direta (R17) |
| C35 | Olhar o botão de excluir do Bloco 3 vazio | O botão tem o texto "× Excluir bloco", o `aria-label` "Excluir bloco 3" e o mesmo componente de estilo do "+ bloco", e vem depois dos campos do bloco na ordem do DOM (R17) |
| C36 | Preencher o Top Set 1 em cluster (16 kg, 3+3+3) e olhar os botões de confirmação | Aparecem "Confirmar e fazer outro cluster" e "Confirmar cluster e voltar para Top Set 2 (sem técnica)", nesta ordem (R18) |
| C37 | Clicar **"Confirmar cluster e voltar para Top Set 2 (sem técnica)"** | O Top Set 1 é gravado em cluster (144 kg·reps, 1 série válida), o Top Set 2 abre direto com a sugestão azul, e o chip Cluster Set aparece desmarcado (série atual direta) (R1, R18) |
| C38 | Olhar o campo Esforço no Top Set 1 em cluster e no Top Set 2 direto | As duas séries mostram o Esforço com o botão RPE/RIR, no mesmo formato (R22) |
| C39 | Abrir o **?** ao lado de **Técnicas** | O balão mostra exatamente os textos de Deload e Cluster Set da R23, incluindo "2 clusters valem 2 séries", e nenhum verbo de ordem (R23) |
| C40 | Fazer o Top Set 1 direto (16 kg × 9) e o Top Set 2 em cluster (16 kg, 3+2+2) e abrir o gráfico de Progressão | O ponto é normal (sem losango), entra na média e na tendência, e o tooltip mostra "Top Set 2 em cluster 3+2+2 = 7 reps" (R23) |
| C41 | Abrir o gráfico de Progressão com uma sessão em que o Top Set 1 foi em cluster | O ponto é um losango preenchido na cor `COR_CLUSTER` (roxo), diferente da linha de tendência, e a legenda "Cluster Set" usa a mesma cor (R24) |
| C42 | Abrir o gráfico Powerlifter com a mesma sessão | O mesmo losango roxo preenchido, com a mesma constante de cor, e a legenda na mesma cor (R24) |

**Teste manual (B.1, não automatizado):** em 360 px de largura, "Bloco 1" numa linha, Peso e Reps lado a lado, visíveis, sem nada sobreposto, "× Excluir bloco" do mesmo tamanho do "+ bloco" e sem rolagem horizontal.

Em todos: Volume Load marca o período com "Cluster Set" (R4); bloco vazio é ignorado; cluster sem bloco válido é série não feita.

### Decisões resolvidas (2026-11-30)

1. **Exportação CSV (EF_06):** a série em cluster sai com **uma linha por bloco**, com o `tipo` da série (`top1`, `top2`…) e uma coluna nova **`bloco`** no fim (número do bloco; vazia nas séries diretas). As colunas atuais ficam na mesma posição.
2. **Confirmação por série:** a série em cluster exige ≥ 1 bloco válido. Na **última série do plano**, usa o **mesmo botão de confirmar** da série direta (ex.: "Confirmar Back-off"); nas demais, mostra as duas saídas da **R18** (ajuste de 2026-12-01; textos de 2026-12-02). O fluxo "Finalizar Série 1 → Série 2" deixou de existir com a Tarefa B.
3. **Série que foi cluster no último treino abre no direto** (2026-12-01): o modo padrão é o do plano; o campo direto traz o peso do Bloco 1 e reps vazias (R10). O atleta liga o cluster de novo se quiser.

### Pendências registradas (2026-12-01)

1. **Cor do ponto de Deload — decidido: cinza** (2026-12-01, RG29: Deload é escolha do atleta, vermelho só para erro). EF_03 RG10 e EF_07 RG8 atualizadas. **Código ainda em vermelho** (`ChartCard.tsx`, `VolumeLoadCard.tsx`, `PowerliftChart/index.tsx`): falta a tarefa de testes e código.
2. **Deload no Powerlifter (EF_07):** o gráfico não tem média nem tendência; registrado na EF_07 RG8 o que existe hoje (o Deload entra no "1RM Atual" e na "Variação"). Em aberto: tirar o Deload (e o Top Set 1 em cluster) da "Variação", como na EF_03.
3. **Texto antigo do Cluster — resolvido** (2026-12-01): RG3, RG4, RG16, RG16.1, RG16.2, RG17, RG20, RG27 e as seções 4.3, 4.5 a 4.11 descrevem o cluster por série.
