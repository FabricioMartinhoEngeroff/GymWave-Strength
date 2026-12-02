# GymWave Strength — Especificações Funcionais

Documentação de todas as telas e funcionalidades do sistema GymWave Strength.

---

## Índice

| EF | Tela | Rota / Acesso | Arquivo |
|---|---|---|---|
| EF_01 | Login e Autenticação | `/` | [EF_01_Login.md](./EF_01_Login.md) |
| EF_02 | Registrar Treino (Aba Principal) | `/app` → aba Registrar | [EF_02_Registrar_Treino.md](./EF_02_Registrar_Treino.md) |
| EF_03 | Gráficos | `/app` → aba Gráficos · `/graficos` | [EF_03_Graficos.md](./EF_03_Graficos.md) |
| EF_04 | Volume Load por Músculo | `/app` → aba Volume | [EF_04_Volume_Load.md](./EF_04_Volume_Load.md) |
| EF_05 | Relatórios de Treinos | `/app` → aba Relatórios · `/relatorio` | [EF_05_Relatorios.md](./EF_05_Relatorios.md) |
| EF_06 | Exportar / Importar Dados | `/app` → aba Exportar | [EF_06_Exportar_Importar.md](./EF_06_Exportar_Importar.md) |
| EF_07 | Gráfico Powerlifter (Moderno) | `/grafico-powerlifter` | [EF_07_Grafico_Powerlifter.md](./EF_07_Grafico_Powerlifter.md) |
| EF_08 | Importação Admin | `/admin` | [EF_08_Admin_Import.md](./EF_08_Admin_Import.md) |
| EF_09 | Mensagens, Conquistas e Tela de Erro | Global | [EF_09_Mensagens_e_Erros.md](./EF_09_Mensagens_e_Erros.md) |

---

## Estrutura de Navegação

```
GymWave Strength
│
├── / ──────────────────── Login / Cadastro (EF_01)
│
├── /app ───────────────── Shell com BottomNav
│   ├── [aba Registrar] ── Registrar Treino (EF_02)
│   ├── [aba Gráficos]  ── Gráficos (EF_03)
│   ├── [aba Volume]    ── Volume Load (EF_04)
│   ├── [aba Relatórios]── Relatórios (EF_05)
│   └── [aba Exportar]  ── Exportar/Importar (EF_06)
│
├── /graficos ──────────── Gráficos (EF_03) — rota direta
├── /relatorio ─────────── Relatórios (EF_05) — rota direta
├── /grafico-powerlifter── Gráfico Powerlifter (EF_07)
└── /admin ─────────────── Importação Admin (EF_08) — sem auth
```

---

## Padrões do Sistema

### Armazenamento de dados

Cada usuário tem as próprias chaves, no formato `gw:{id do usuário}:{chave}`. Assim, contas diferentes no mesmo aparelho nunca misturam plano nem histórico (EF_01 RG9).

| Chave localStorage | Conteúdo |
|---|---|
| `registros` | **Histórico de treinos:** lista com um registro por exercício por treino salvo, nunca sobrescrito (EF_02 RG19) |
| `logbook_v1_backup` | Cópia do `logbook` antigo, feita na conversão automática para `registros` |
| `dadosTreino` | Registros legados por exercício e ciclo |
| `planoTreino` | Plano de treino importado via planilha (ordem e séries válidas por sessão) |
| `sessoes_config` | Sessões e exercícios do plano importado (faixas, cue, `clusterBlocos`, `rpeAlvo` (opcional, EF_06 RG14)…). Define os botões de sessão da tela de treino (EF_02 RG1.3) |
| `escala_esforco` | Escala em que o atleta vê o esforço: `RPE` ou `RIR` (EF_02 RG20). O dado gravado é sempre RPE |
| `registros_corrompido` / `dadosTreino_corrompido` | Cópia do original quando não pôde ser lido (EF_09 RG12) |
| `dadosTreino_backup` | Backup automático gerado antes de importações |
| `planoTreino_backup` / `sessoes_config_backup` | Backup do plano antes de importações |

### Formato de Data

Na tela, as datas aparecem e são digitadas no formato `DD/MM/AAAA` (pt-BR). Os `registros` guardam a data como `AAAA-MM-DD` (ISO), que ordena corretamente e é a mesma do CSV exportado.

**Regra única:** toda conversão de data passa por `utils/datas.ts`. Nenhuma tela lê ou monta data por conta própria.

- Uma data é válida quando tem dia, mês e ano com 4 dígitos e **existe no calendário**. `31/02/2026` e `04/11/26` são inválidas. `4/11/2026` é válida e é o mesmo dia que `04/11/2026`.
- Data inválida se comporta igual em todo o app: fica **fora** dos gráficos, do volume e do período. Nunca vira hoje nem outro dia.
- O registro com data inválida **não é apagado**. Nos Relatórios ele aparece no fim da lista, em qualquer período, para poder ser corrigido (EF_05).
- Treino novo com data inválida não é salvo (EF_02 RG26).

### Dados pessoais

O sistema guarda o mínimo possível: o cadastro pede só e-mail e senha, e o treino fica no aparelho do próprio usuário (EF_01 RG13 e RG14).

### Método de Treino

O sistema implementa o modelo de séries **v6** (2 Top Sets + Back-off). O plano pode definir de 1 a 4 séries válidas; com 1 válida, o exercício termina no Top Set 1 (EF_02 RG18):
- **Top Set 1:** primeira série pesada, na faixa de reps do exercício. É a série de referência para 1RM, PR e teto.
- **Top Set 2:** segunda série pesada, **no mesmo peso do Top Set 1**, na mesma faixa de reps.
- **Back-off:** série de volume, opcional — apenas para exercícios configurados com `seriesValidas = 3`. Tira ~10% da carga dos Top Sets (`backoffPct` = 0,9) e vai até a falha, com as mesmas repetições ou mais. Não conta para o teto.
- **Cluster Set:** alternativa às séries diretas (EF_02 RG16). Cada série cluster tem de 1 a 6 blocos (`MAX_BLOCOS_CLUSTER`), começa com 3 e vale como **uma série direta**: as reps somam (`3+3+3 = 9 reps`), o volume soma todos os blocos e conta **1 série válida**. Nos gráficos, o Top Set 1 em cluster aparece como losango roxo preenchido (`COR_CLUSTER`, EF_02 seção 6, R24) e fica fora da média e da tendência (EF_03 RG10.1, EF_07 RG10). Desde a Tarefa B, cada série pode ser direta ou cluster, em qualquer combinação, ocupando a série do plano; a técnica é escolhida só no card Técnicas: o chip Cluster Set vale para a série atual e os botões de confirmação escolhem o modo da seguinte (EF_02 RG16.3 e seção 6, ajuste B.1).
- **Teto de reps:** quando o atleta atinge o limite superior da faixa no Top Set 1, o card "Último treino" avisa, no treino seguinte, que dá para subir a carga, se o esforço não passou do alvo (EF_02 RG21). É só aviso: o peso salvo nunca muda sozinho.

### Avisos de treino

**Princípio:** o app **informa, nunca manda**. Quem treina há anos tem percepção própria. Aviso é dado do histórico em linguagem neutra; não dá ordem, não bloqueia o treino e não altera campo. Os avisos de progressão ficam no card "Último treino"; o bloco de registro não exibe status de resultado. Detalhes na EF_02 RG21 e RG29.

| Cor | Uso |
|---|---|
| Azul do sistema | Informação normal; sugestões de campo; Cluster Set nos gráficos de Progressão e Powerlifter |
| Verde | Só "dá para subir a carga" |
| Âmbar | Só atenção: fadiga (RG22) e regressão (RG30) |
| Cinza | Observações, textos de apoio e Deload (escolha do atleta) |
| Vermelho | Só erro de verdade (ex.: dado inválido), nunca aviso de treino |

Todo aviso tem marca (↑, !, i) **e** texto. Ainda não há tela de configuração: todos ficam sempre ligados.

### Mensagens Padrão (reutilizadas em múltiplas telas)

| Identificador | Texto |
|---|---|
| `[campos_obrigatorios]` | Existe um ou mais campos obrigatórios que não foram preenchidos. |
| `[sem_registros]` | Sem registros para listar. |
| `[alteracoes_nao_salvas]` | Você tem alterações não salvas. Sair mesmo assim? |
| `[sucesso]` | Operação realizada com sucesso. |
