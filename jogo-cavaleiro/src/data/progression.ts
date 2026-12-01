/**
 * Tabelas de progressão: XP por nível do personagem (1 a 99) e XP das gemas.
 *
 * - Cada nível pede mais XP que o anterior. Até o nível 20 a curva é suave (a campanha
 *   começa rápida); depois dela uma parte quadrática deixa os níveis altos bem mais longos.
 * - As gemas encaixadas ganham o mesmo XP que o personagem ganha (estilo ARPG) e sobem
 *   de nível com ele. Uma gema chega ao nível máximo com o XP equivalente a GEM_SPAN níveis
 *   do personagem; gemas novas encaixadas num personagem alto sobem rápido, porque o XP
 *   ganho em níveis altos é muito maior.
 */

export const MAX_LEVEL = 99;

/** XP para ir do nível `l` para o `l + 1` */
export const xpForLevel = (l: number) =>
  Math.floor(4 + (l - 1) * 3 + Math.pow(l - 1, 1.5) + Math.pow(Math.max(0, l - 20), 2.1) * 0.6);

/** Tabela pronta: XP_TABLE[l] = XP do nível l para o l + 1 (índice 0 sem uso) */
export const XP_TABLE: number[] = Array.from({ length: MAX_LEVEL + 1 }, (_, l) => (l === 0 ? 0 : xpForLevel(l)));

const CUM: number[] = [0, 0];
for (let l = 2; l <= MAX_LEVEL; l++) CUM[l] = CUM[l - 1] + XP_TABLE[l - 1];
/** XP total para chegar ao nível `l` desde o nível 1 */
export const cumXp = (l: number) => CUM[Math.max(1, Math.min(MAX_LEVEL, Math.round(l)))];

/** Níveis do personagem (em XP) para uma gema ir do nível 1 ao máximo */
export const GEM_SPAN = 40;

/** XP total que a gema precisa para chegar ao nível `lv` (de `max`) */
export function gemXpReq(lv: number, max: number) {
  if (lv <= 1 || max <= 1) return 0;
  return cumXp(1 + ((lv - 1) * GEM_SPAN) / (max - 1));
}

/** Nível da gema pelo XP acumulado */
export function gemLevelFromXp(xp: number, max: number) {
  let lv = 1;
  while (lv < max && xp >= gemXpReq(lv + 1, max)) lv++;
  return lv;
}
