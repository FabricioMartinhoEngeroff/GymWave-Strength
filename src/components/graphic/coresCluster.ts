/**
 * Cor do Cluster Set nos gráficos (EF_02 seção 6, R24; EF_03 RG10.1; EF_07 RG10): uma constante só,
 * usada no marcador, na legenda e no tooltip da Progressão e do Powerlifter. Roxo, para não se
 * confundir com a linha tracejada azul da tendência.
 * Contraste: o app só tem tema escuro (fundos de #191919 a #343434); #c084fc dá de 4,7:1 a 6,7:1.
 */
export const COR_CLUSTER = "#c084fc";
/** Borda do marcador, um tom mais escuro. */
export const COR_CLUSTER_BORDA = "#7c3aed";

/** Losango centrado em (cx, cy): o formato do marcador do Cluster Set nos dois gráficos. */
export const losango = (cx: number, cy: number, r: number) =>
  `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`;
