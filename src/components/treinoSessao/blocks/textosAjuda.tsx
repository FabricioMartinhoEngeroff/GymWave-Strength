// Textos do balão "O que são as técnicas?" (EF_02 seção 6, R23; EF_09 §5.4). Neutros: informam, nunca mandam.
// O texto do Cluster Set ([ajuda_cluster]) é um só e aparece só dentro do [ajuda_tecnicas] (R15, R21).

/** [ajuda_cluster]: o trecho do Cluster Set no balão das técnicas (R23; marcador roxo, R24). */
export function TextoCluster() {
  return (
    <p>
      Uma série dividida em blocos curtos na mesma carga, ex.: 3+3+3 = 9 reps. Cada cluster conta 1 série válida, no
      lugar da série que ocupa: 2 clusters valem 2 séries (como Top Set 1 e Top Set 2), 3 clusters valem 3. O volume
      soma todos os blocos. No gráfico, o Top Set 1 em cluster vira marcador roxo e fica fora da média; cluster em
      outras séries aparece só no detalhe do ponto.
    </p>
  );
}

/** Deload no [ajuda_tecnicas] (R23): só o que o app já faz (EF_02 RG15, RG21, RG22; EF_03 RG10). */
export function TextoDeload() {
  return (
    <p>
      Sessão mais leve para recuperar. Só o Top Set 1 conta (1 série válida). Não gera aviso de subir carga nem recorde
      e fica fora da média do gráfico.
    </p>
  );
}
