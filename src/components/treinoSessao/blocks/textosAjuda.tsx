// Textos dos balões de ajuda das técnicas (EF_09 §5.4). Neutros: informam, nunca mandam.
// O texto do Cluster Set ([ajuda_cluster]) é um só e aparece só dentro do [ajuda_tecnicas] (R15, R21).

/** [ajuda_cluster]: o trecho do Cluster Set no balão das técnicas. */
export function TextoCluster() {
  return (
    <>
      <p><strong>O que é:</strong> uma série quebrada em blocos curtos, com pausas curtas entre eles, na mesma carga (ex.: 3 blocos de 3 reps).</p>
      <p><strong>Como anotar:</strong> peso e reps de cada bloco; blocos vazios são ignorados e dá para usar 2, 3 ou mais blocos.</p>
      <p><strong>Como conta:</strong> 3+3+3 = 9 reps, 1 série válida; o volume é a soma de todos os blocos.</p>
      <p>Cada série do exercício pode ser cluster ou direta, em qualquer combinação, inclusive mais de um cluster.</p>
      <p><strong>Nos gráficos:</strong> a sessão com o Top Set 1 em cluster aparece com losango azul e fica fora da média e da tendência de progressão.</p>
    </>
  );
}

/** Deload no [ajuda_tecnicas]: só o que o app já faz (EF_02 RG15, RG21, RG22, RG30; EF_03 RG10). */
export function TextoDeload() {
  return (
    <>
      <p>Sessão mais leve, com carga ou volume reduzidos para recuperar.</p>
      <p>Com o Deload marcado, só o Top Set 1 é registrado e conta 1 série válida.</p>
      <p>
        O treino não gera aviso de subir carga nem recorde e reinicia a contagem dos avisos de fadiga e regressão; o
        treino seguinte parte do último treino normal.
      </p>
      <p>Nos gráficos aparece com marcador próprio, fora da média e da tendência.</p>
    </>
  );
}
