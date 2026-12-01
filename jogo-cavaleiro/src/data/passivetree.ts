import type { ClassId } from './classes';
import type { PassiveFx } from './skilltree';

/**
 * ÁRVORE DE PROGRESSÃO (passiva pura, estilo ARPG). Todo personagem começa no APRENDIZ, no centro,
 * e pode seguir qualquer rota: KINA (vermelho, força/vida/corpo a corpo) no alto à direita,
 * ARQUEIRO (verde, agilidade/destreza/crítico) à esquerda, MAGO (azul, inteligência/elementos) embaixo
 * e o ramo DOURADO (híbrido, evasão/sorte) no alto. Pontes ligam as regiões vizinhas (builds híbridas).
 * Pontos: 1 por nível base (Lv 99 = 98 pontos).
 * Nós: pequenos (+atributo/+%), notáveis (bônus forte) e chaves (bônus enorme com um preço).
 *
 * E a ASCENSÃO (2ª classe, nível 15): árvore pequena de notáveis poderosos da Ascensão escolhida.
 * 2 pontos nos níveis 15, 30, 45 e 60 (8 no total); cada notável custa 2.
 */

export type NodeKind = 'origem' | 'pequeno' | 'notavel' | 'chave';
export type RegionId = 'kina' | 'arqueiro' | 'mago' | 'dourado' | 'ponte';

export interface PNode {
  id: string;
  name: string;
  kind: NodeKind;
  desc: string;
  fx: PassiveFx;
  /** Posição no desenho (unidades da árvore, centro = 0,0) */
  x: number;
  y: number;
  region: RegionId;
}

export interface PLink { a: string; b: string }

export interface RegionDef { id: RegionId; name: string; color: number; angle: number }
export const REGIONS: RegionDef[] = [
  { id: 'kina', name: 'KINA', color: 0xff4a3a, angle: -15 },
  { id: 'mago', name: 'MAGO', color: 0x3a8cff, angle: 75 },
  { id: 'arqueiro', name: 'ARQUEIRO', color: 0x3ee06a, angle: 165 },
  { id: 'dourado', name: 'HÍBRIDO', color: 0xffc23a, angle: 255 },
];
export const REGION_COLOR: Record<RegionId, number> = { kina: 0xff4a3a, mago: 0x3a8cff, arqueiro: 0x3ee06a, dourado: 0xffc23a, ponte: 0xc890ff };

// ------------------------------------------------------------------ descrição automática

const ATTR_N: Record<string, string> = { for: 'FOR', agi: 'AGI', vit: 'VIT', int: 'INT', des: 'DES', sor: 'SOR' };
const ELEM_N: Record<string, string> = { fogo: 'Fogo', agua: 'Água', vento: 'Vento', terra: 'Terra', sagrado: 'Sagrado' };
const pct = (v: number) => `${v > 0 ? '+' : '-'}${Math.round(Math.abs(v) * 100)}%`;
const num = (v: number) => `${v > 0 ? '+' : '-'}${String(Math.abs(v)).replace('.', ',')}`;
export function describeFx(f: PassiveFx): string {
  const out: string[] = [];
  if (f.attrs) {
    const vals = Object.entries(f.attrs);
    if (vals.length === 6 && vals.every(([, v]) => v === vals[0][1])) out.push(`${num(vals[0][1]!)} em todos os atributos`);
    else for (const [k, v] of vals) out.push(`${num(v!)} ${ATTR_N[k]}`);
  }
  const allDmg = f.melee !== undefined && f.melee === f.ranged && f.melee === f.magic;
  if (allDmg) out.push(`${pct(f.melee!)} de todo o dano`);
  else {
    if (f.melee) out.push(`${pct(f.melee)} de dano corpo a corpo`);
    if (f.ranged) out.push(`${pct(f.ranged)} de dano à distância`);
    if (f.magic) out.push(`${pct(f.magic)} de dano mágico`);
  }
  if (f.elem) {
    const e = Object.entries(f.elem);
    if (e.length >= 3 && e.every(([, v]) => v === e[0][1])) out.push(`${pct(e[0][1]!)} de dano elemental`);
    else for (const [k, v] of e) out.push(`${pct(v!)} de dano de ${ELEM_N[k]}`);
  }
  if (f.hpPct) out.push(`${pct(f.hpPct)} de vida máxima`);
  if (f.regen) out.push(`${num(f.regen)} vida/s`);
  if (f.dmgTaken) out.push(f.dmgTaken > 0 ? `-${Math.round(f.dmgTaken * 100)}% de dano recebido` : `+${Math.round(-f.dmgTaken * 100)}% de dano recebido`);
  if (f.haste) out.push(`${pct(f.haste)} de velocidade de ataque/conjuração`);
  if (f.speedPct) out.push(`${pct(f.speedPct)} de movimento`);
  if (f.crit) out.push(`${pct(f.crit)} de chance crítica`);
  if (f.critDmg) out.push(`${pct(f.critDmg)} de dano crítico`);
  if (f.flee) out.push(`${num(f.flee)} Flee`);
  if (f.hit) out.push(`${num(f.hit)} HIT`);
  if (f.poison) out.push(`${pct(f.poison)} de chance de envenenar`);
  if (f.berserk) out.push(`${pct(f.berserk)} de dano com vida abaixo de 50%`);
  if (f.resist) out.push(`${pct(f.resist)} de resistência a estados`);
  if (f.res) {
    const r = Object.entries(f.res);
    const RN: Record<string, string> = { fogo: 'Fogo', agua: 'Água', vento: 'Vento', terra: 'Terra' };
    if (r.length === 4 && r.every(([, v]) => v === r[0][1])) out.push(`${pct(r[0][1]!)} de todas as resistências`);
    else for (const [k, v] of r) out.push(`${pct(v!)} de resistência a ${RN[k]}`);
  }
  if (f.area) out.push(`${pct(f.area)} de área das habilidades`);
  if (f.race) {
    const RACE: Record<string, string> = { bruto: 'Bruto', inseto: 'Inseto', planta: 'Planta', mortovivo: 'Morto-vivo', demonio: 'Demônio', amorfo: 'Amorfo' };
    const r = Object.entries(f.race);
    out.push(`${pct(r[0][1]!)} de dano contra ${r.map(([k]) => RACE[k] ?? k).join(', ')}`);
  }
  if (f.spear) out.push(`${pct(f.spear)} de dano das habilidades de lança`);
  if (f.sword) out.push(`${pct(f.sword)} de dano dos golpes de espada`);
  if (f.twoHand) out.push(`${pct(f.twoHand)} de dano dos golpes de espadão`);
  if (f.counter) out.push(`${pct(f.counter)} de chance de revidar`);
  return out.join(', ');
}

// ------------------------------------------------------------------ temas das regiões

type N = [string, PassiveFx];
interface Theme {
  region: Exclude<RegionId, 'ponte'>;
  /** Atributos que TODO nó da região dá (os atributos agora vêm só da árvore) */
  implicit: Partial<Record<'for' | 'agi' | 'vit' | 'int' | 'des' | 'sor', number>>;
  smalls: N[];
  /** hub, lado A, lado B, cima, meio, baixo, ponta */
  notables: N[];
  keys: [N, N];
  /** Elemento das resistências da região e os 4 notáveis dos aglomerados externos (resistência ×2, área ×2) */
  resElem: 'fogo' | 'agua' | 'vento' | 'terra';
  outer: [N, N, N, N];
  /** Aglomerados em anel (pequeno repetido + notável no centro), na ordem A..F */
  clusters: [N, N][];
  /** Chaves dos aglomerados distantes */
  keys2: [N, N];
}
const ALL = (v: number) => ({ for: v, agi: v, vit: v, int: v, des: v, sor: v });
const ELEM = (v: number) => ({ fogo: v, agua: v, vento: v, terra: v });
const DMG = (v: number) => ({ melee: v, ranged: v, magic: v });
const RES = (v: number) => ({ fogo: v, agua: v, vento: v, terra: v });

const THEMES: Theme[] = [
  {
    region: 'kina',
    clusters: [
      [['Lâmina', { melee: 0.04 }], ['Golpe Esmagador', { melee: 0.15, critDmg: 0.15 }]],
      [['Vigor', { hpPct: 0.03 }], ['Sangue de Titã', { hpPct: 0.12, regen: 1.5 }]],
      [['Fúria', { haste: 0.03 }], ['Frenesi', { haste: 0.1, melee: 0.08 }]],
      [['Bastião', { dmgTaken: 0.02 }], ['Fortaleza', { dmgTaken: 0.08, res: RES(0.06) }]],
      [['Chamas', { elem: { fogo: 0.05 } }], ['Lâmina Ígnea', { elem: { fogo: 0.18 }, res: { fogo: 0.1 } }]],
      [['Ponta de Lança', { spear: 0.05 }], ['Mestre da Lança', { spear: 0.18, hit: 10 }]],
    ],
    keys2: [['Sede de Batalha', { berserk: 0.5, hpPct: -0.1 }], ['Pele de Pedra', { dmgTaken: 0.25, speedPct: -0.15, haste: -0.1 }]],
    resElem: 'fogo',
    outer: [['Pele de Brasa', { res: { fogo: 0.15 }, hpPct: 0.08 }], ['Couraça Rúnica', { res: RES(0.1) }], ['Golpe Sísmico', { area: 0.2, melee: 0.1 }], ['Muralha', { res: { terra: 0.12 }, dmgTaken: 0.06 }]],
    implicit: { for: 2, vit: 2 },
    smalls: [
      ['Força', { attrs: { for: 3 } }], ['Vitalidade', { attrs: { vit: 3 } }], ['Golpe Pesado', { melee: 0.05 }],
      ['Vida', { hpPct: 0.04 }], ['Fôlego', { regen: 0.4 }], ['Couraça', { dmgTaken: 0.02 }], ['Ímpeto', { haste: 0.02, melee: 0.02 }],
    ],
    notables: [
      ['Força Bruta', { attrs: { for: 6 }, melee: 0.1 }],
      ['Vigor de Ferro', { hpPct: 0.12, regen: 1 }],
      ['Encorajar', { haste: 0.08, speedPct: 0.06 }],
      ['Sopro do Dragão', { elem: { fogo: 0.15 }, melee: 0.1 }],
      ['Vontade Inabalável', { dmgTaken: 0.08, resist: 0.15 }],
      ['Mestre de Combate', { melee: 0.15, hit: 10 }],
      ['Coração de Guerreiro', { attrs: { for: 10, vit: 10 }, hpPct: 0.1 }],
    ],
    keys: [['Colosso Indomável', { hpPct: 0.5, speedPct: -0.2 }], ['Fúria Indomável', { melee: 0.4, dmgTaken: -0.15 }]],
  },
  {
    region: 'mago',
    clusters: [
      [['Brasa', { elem: { fogo: 0.05 } }], ['Inferno Interior', { elem: { fogo: 0.2 }, area: 0.05 }]],
      [['Gelo', { elem: { agua: 0.05 } }], ['Coração Glacial', { elem: { agua: 0.2 }, res: { agua: 0.1 } }]],
      [['Faísca', { elem: { vento: 0.05 } }], ['Sobrecarga', { elem: { vento: 0.2 }, crit: 0.03 }]],
      [['Arcano', { magic: 0.04 }], ['Erudito', { magic: 0.15, attrs: { int: 8 } }]],
      [['Expansão', { area: 0.04 }], ['Onda Arcana', { area: 0.2, magic: 0.06 }]],
      [['Mana', { regen: 0.3 }], ['Fonte Eterna', { regen: 2, dmgTaken: 0.05 }]],
    ],
    keys2: [['Conjurador Imóvel', { magic: 0.35, speedPct: -0.2 }], ['Prisma Elemental', { elem: ELEM(0.3), critDmg: -0.2 }]],
    resElem: 'agua',
    outer: [['Manto Gélido', { res: { agua: 0.15 }, elem: { agua: 0.1 } }], ['Proteção Arcana', { res: RES(0.1) }], ['Magia Expansiva', { area: 0.25 }], ['Tempestade Viva', { res: { vento: 0.15 }, elem: { vento: 0.1 } }]],
    implicit: { int: 3, des: 1 },
    smalls: [
      ['Inteligência', { attrs: { int: 3 } }], ['Concentração', { attrs: { des: 3 } }], ['Faísca', { magic: 0.05 }],
      ['Canalizar', { haste: 0.03 }], ['Chama', { elem: { fogo: 0.06 } }], ['Geada', { elem: { agua: 0.06 } }], ['Relâmpago', { elem: { vento: 0.06 } }],
    ],
    notables: [
      ['Sintonia Elemental', { elem: ELEM(0.1) }],
      ['Fluxo de Mana', { regen: 1.5, dmgTaken: 0.06 }],
      ['Mente Afiada', { attrs: { int: 8 } }],
      ['Maestria Arcana', { magic: 0.18 }],
      ['Escalonamento Arcano', { attrs: { int: 10 }, haste: 0.08 }],
      ['Foco Arcano', { critDmg: 0.2, crit: 0.03 }],
      ['Arquimago', { magic: 0.25, elem: ELEM(0.1) }],
    ],
    keys: [['Mente Ardente', { magic: 0.4, hpPct: -0.25 }], ['Eco Arcano', { haste: 0.3, speedPct: -0.15 }]],
  },
  {
    region: 'arqueiro',
    clusters: [
      [['Precisão', { hit: 4, ranged: 0.02 }], ['Olho Certeiro', { hit: 15, critDmg: 0.2 }]],
      [['Esquiva', { flee: 3 }], ['Dança das Lâminas', { flee: 12, speedPct: 0.06 }]],
      [['Disparo', { ranged: 0.04 }], ['Saraivada', { ranged: 0.15, haste: 0.05 }]],
      [['Veneno', { poison: 0.03 }], ['Toxinas', { poison: 0.12, ranged: 0.08 }]],
      [['Crítico', { crit: 0.015 }], ['Golpe Mortal', { crit: 0.05, critDmg: 0.2 }]],
      [['Caçada', { race: { bruto: 0.05, inseto: 0.05 } }], ['Predador', { race: { bruto: 0.15, inseto: 0.15, planta: 0.15 } }]],
    ],
    keys2: [['Mãos Firmes', { hit: 100, crit: -0.3, ranged: 0.2 }], ['Vento Veloz', { speedPct: 0.25, hpPct: -0.15 }]],
    resElem: 'vento',
    outer: [['Couro de Fera', { res: { terra: 0.12 }, flee: 6 }], ['Espírito Livre', { res: RES(0.1) }], ['Chuva Ampla', { area: 0.2, ranged: 0.08 }], ['Pés de Vento', { res: { vento: 0.15 }, speedPct: 0.06 }]],
    implicit: { des: 2, agi: 2 },
    smalls: [
      ['Agilidade', { attrs: { agi: 3 } }], ['Destreza', { attrs: { des: 3 } }], ['Tiro Firme', { ranged: 0.05 }],
      ['Reflexos', { flee: 4 }], ['Ponta Afiada', { crit: 0.02 }], ['Corda Tensa', { haste: 0.03 }], ['Pontaria', { hit: 5, ranged: 0.02 }],
    ],
    notables: [
      ['Olhar Atento', { attrs: { des: 6 }, ranged: 0.1 }],
      ['Evasão', { flee: 10, speedPct: 0.05 }],
      ['Velocidade de Ataque', { haste: 0.12 }],
      ['Precisão Crítica', { critDmg: 0.3, hit: 10 }],
      ['Flecha Silenciosa', { ranged: 0.15, poison: 0.1 }],
      ['Chance Crítica', { crit: 0.06 }],
      ['Maestria do Arco', { ranged: 0.25, attrs: { agi: 8 } }],
    ],
    keys: [['Olho do Falcão', { crit: 0.12, critDmg: 0.6, haste: -0.2 }], ['Tempestade de Flechas', { haste: 0.3, ...DMG(-0.15) }]],
  },
  {
    region: 'dourado',
    clusters: [
      [['Equilíbrio', DMG(0.03)], ['Versátil', { ...DMG(0.1), attrs: ALL(2) }]],
      [['Resistência', { res: RES(0.03) }], ['Escudo Prismático', { res: RES(0.12) }]],
      [['Sorte', { attrs: { sor: 3 } }], ['Fortuna', { attrs: { sor: 10 }, crit: 0.03 }]],
      [['Passos', { speedPct: 0.03 }], ['Andarilho', { speedPct: 0.1, flee: 6 }]],
      [['Vida', { hpPct: 0.03 }], ['Persistência', { hpPct: 0.1, regen: 1 }]],
      [['Alcance', { area: 0.04 }], ['Expansão', { area: 0.18, ...DMG(0.04) }]],
    ],
    keys2: [['Avatar Elemental', { res: RES(0.2), ...DMG(-0.1) }], ['Glória Efêmera', { ...DMG(0.3), hpPct: -0.2 }]],
    resElem: 'terra',
    outer: [['Ascendência Elemental', { res: RES(0.12) }], ['Corpo Fechado', { res: RES(0.08), hpPct: 0.06 }], ['Alcance Místico', { area: 0.2 }], ['Sorte do Andarilho', { attrs: { sor: 8 }, res: RES(0.06) }]],
    implicit: { agi: 2, sor: 2 },
    smalls: [
      ['Agilidade', { attrs: { agi: 2, sor: 2 } }], ['Esquiva', { flee: 3 }], ['Passo Leve', { speedPct: 0.03 }],
      ['Sorte', { attrs: { sor: 3 } }], ['Versátil', DMG(0.03)], ['Adaptação', { attrs: ALL(1) }], ['Resiliência', { hpPct: 0.03 }],
    ],
    notables: [
      ['Aprendiz Desperto', { attrs: ALL(3) }],
      ['Andarilho Evasivo', { flee: 8, speedPct: 0.08 }],
      ['Sorte Grande', { attrs: { sor: 10 }, crit: 0.03 }],
      ['Instinto Evasivo', { flee: 12, regen: 1 }],
      ['Versatilidade', DMG(0.08)],
      ['Sobrevivente', { hpPct: 0.1, dmgTaken: 0.05 }],
      ['Mestre de Todos', { attrs: ALL(5), ...DMG(0.1) }],
    ],
    keys: [['Equilíbrio Perfeito', { ...DMG(0.15), hpPct: -0.1 }], ['Passo Fantasma', { flee: 20, speedPct: 0.1, hpPct: -0.15 }]],
  },
];

// ------------------------------------------------------------------ molde de cada região
// coordenadas locais: x = para fora do centro, y = lado (+y = sentido horário). kind: s pequeno, n notável, k chave

const SLOTS: [string, 's' | 'n' | 'k' | 'r' | 'a' | 'o', number, number][] = [
  ['t1', 's', 1.5, 0], ['t2', 's', 2.5, 0], ['H', 'n', 3.5, 0],
  ['a1', 's', 2.9, -1.15], ['aN', 'n', 3.4, -1.7], ['b1', 's', 2.9, 1.15], ['bN', 'n', 3.4, 1.7],
  ['u1', 's', 4.4, -1.0], ['u2', 's', 5.2, -1.65], ['uN', 'n', 6.0, -2.3], ['u3', 's', 6.9, -2.75], ['u4', 's', 7.8, -3.1], ['K1', 'k', 8.8, -3.4],
  ['m1', 's', 4.6, 0], ['m2', 's', 5.6, 0], ['mN', 'n', 6.6, 0], ['m3', 's', 7.6, 0], ['m4', 's', 8.6, 0], ['m5', 's', 9.6, 0], ['M2', 'n', 10.7, 0],
  ['l1', 's', 4.4, 1.0], ['l2', 's', 5.2, 1.65], ['lN', 'n', 6.0, 2.3], ['l3', 's', 6.9, 2.75], ['l4', 's', 7.8, 3.1], ['K2', 'k', 8.8, 3.4],
  ['c1', 's', 6.5, -1.15], ['c2', 's', 6.5, 1.15], ['o1', 's', 8.9, -1.5], ['o2', 's', 8.9, 1.5],
  ['q1', 's', 11.5, -0.85], ['q2', 's', 11.5, 0.85],
  // aglomerados externos: resistências (v, w) e área (z, y)
  ['v1', 'r', 8.5, -4.3], ['v2', 'r', 9.4, -4.9], ['vN', 'o', 10.4, -5.3],
  ['w1', 'r', 8.5, 4.3], ['w2', 'r', 9.4, 4.9], ['wN', 'o', 10.4, 5.3],
  ['z1', 'a', 12.4, -1.4], ['z2', 'a', 13.3, -1.9], ['zN', 'o', 14.3, -2.2],
  ['y1', 'a', 12.4, 1.4], ['y2', 'a', 13.3, 1.9], ['yN', 'o', 14.3, 2.2],
];
const SLOT_LINKS: [string, string][] = [
  ['t1', 't2'], ['t2', 'H'], ['t1', 'a1'], ['a1', 'aN'], ['t1', 'b1'], ['b1', 'bN'],
  ['H', 'u1'], ['u1', 'u2'], ['u2', 'uN'], ['uN', 'u3'], ['u3', 'u4'], ['u4', 'K1'],
  ['H', 'm1'], ['m1', 'm2'], ['m2', 'mN'], ['mN', 'm3'], ['m3', 'm4'], ['m4', 'm5'], ['m5', 'M2'],
  ['H', 'l1'], ['l1', 'l2'], ['l2', 'lN'], ['lN', 'l3'], ['l3', 'l4'], ['l4', 'K2'],
  ['uN', 'c1'], ['c1', 'mN'], ['lN', 'c2'], ['c2', 'mN'], ['m4', 'o1'], ['o1', 'u4'], ['m4', 'o2'], ['o2', 'l4'],
  ['M2', 'q1'], ['M2', 'q2'],
  ['u4', 'v1'], ['v1', 'v2'], ['v2', 'vN'], ['l4', 'w1'], ['w1', 'w2'], ['w2', 'wN'],
  ['q1', 'z1'], ['z1', 'z2'], ['z2', 'zN'], ['q2', 'y1'], ['y1', 'y2'], ['y2', 'yN'],
];
const OUTER_ORDER = ['vN', 'wN', 'zN', 'yN'];
/** Pequenos dos aglomerados externos */
const RES_SMALL = (e: Theme['resElem']): N[] => [
  [`Resistência ${({ fogo: 'ao Fogo', agua: 'à Água', vento: 'ao Vento', terra: 'à Terra' })[e]}`, { res: { [e]: 0.06 } }],
  ['Resistências', { res: RES(0.04) }],
];
const AREA_SMALL: N[] = [['Alcance', { area: 0.05 }], ['Amplitude', { area: 0.04, ...DMG(0.02) }]];
const NOTABLE_ORDER = ['H', 'aN', 'bN', 'uN', 'mN', 'lN', 'M2'];

// ------------------------------------------------------------------ montagem

/** Aglomerados em anel de cada região (centro em coordenadas locais e de onde saem) */
const CLUSTERS: { key: string; c: [number, number]; from: string }[] = [
  { key: 'A', c: [12.6, -8.2], from: 'vN' },
  { key: 'B', c: [12.6, 8.2], from: 'wN' },
  { key: 'C', c: [17.8, -3.2], from: 'zN' },
  { key: 'D', c: [17.8, 3.2], from: 'yN' },
  { key: 'E', c: [15.8, -11.2], from: 'clA' },
  { key: 'F', c: [15.8, 11.2], from: 'clB' },
];
const KEYS2: { p: [number, number]; from: string }[] = [{ p: [20.8, -4.2], from: 'clC' }, { p: [20.8, 4.2], from: 'clD' }];
const CL_R = 1.25;
/** Ids dos 6 pequenos de cada aglomerado (para ligar aglomerados e pontes) */
const RING_IDS: Record<string, string[]> = {};

const U = 62;
const nodes: PNode[] = [];
const links: PLink[] = [];
const link = (a: string, b: string) => links.push({ a, b });
/** Soma os atributos implícitos da região ao efeito do nó */
const withImplicit = (fx: PassiveFx, imp: Theme['implicit']): PassiveFx => {
  const attrs = { ...(fx.attrs ?? {}) };
  for (const [k, v] of Object.entries(imp) as [keyof typeof attrs, number][]) attrs[k] = (attrs[k] ?? 0) + v;
  return { ...fx, attrs };
};
const add = (id: string, region: RegionId, kind: NodeKind, [name, fx]: N, x: number, y: number, prefix = '', imp: Theme['implicit'] = {}) => {
  const full = withImplicit(fx, imp);
  nodes.push({ id, name, kind, fx: full, desc: prefix + describeFx(full), x, y, region });
};

nodes.push({ id: 'origem', name: 'Aprendiz', kind: 'origem', desc: 'Ponto de partida de todos. Siga para qualquer região: Kina, Arqueiro, Mago ou o ramo Híbrido.', fx: {}, x: 0, y: 0, region: 'dourado' });

for (const th of THEMES) {
  const reg = REGIONS.find((r) => r.id === th.region)!;
  const rad = (reg.angle * Math.PI) / 180;
  const pos = (lx: number, ly: number) => ({ x: (lx * Math.cos(rad) - ly * Math.sin(rad)) * U, y: (lx * Math.sin(rad) + ly * Math.cos(rad)) * U });
  let si = 0;
  let ri = 0;
  let ai = 0;
  for (const [key, k, lx, ly] of SLOTS) {
    const { x, y } = pos(lx, ly);
    const id = `${th.region}-${key}`;
    if (k === 'r') add(id, th.region, 'pequeno', RES_SMALL(th.resElem)[ri++ % 2], x, y, '', th.implicit);
    else if (k === 'a') add(id, th.region, 'pequeno', AREA_SMALL[ai++ % 2], x, y, '', th.implicit);
    else if (k === 'o') add(id, th.region, 'notavel', th.outer[OUTER_ORDER.indexOf(key)], x, y, '', th.implicit);
    else if (k === 'n') add(id, th.region, 'notavel', th.notables[NOTABLE_ORDER.indexOf(key)], x, y, '', th.implicit);
    else if (k === 'k') add(id, th.region, 'chave', th.keys[key === 'K1' ? 0 : 1], x, y, 'CHAVE: ', th.implicit);
    else add(id, th.region, 'pequeno', th.smalls[si++ % th.smalls.length], x, y, '', th.implicit);
  }
  for (const [a, b] of SLOT_LINKS) link(`${th.region}-${a}`, `${th.region}-${b}`);
  link('origem', `${th.region}-t1`);

  // ---- aglomerados em anel (estilo ARPG): entrada, 6 pequenos em volta e o notável no centro
  const local: Record<string, [number, number]> = {};
  for (const [key, , lx, ly] of SLOTS) local[`${th.region}-${key}`] = [lx, ly];
  const putLocal = (id: string, kind: NodeKind, item: N, p: [number, number], prefix = '') => {
    const { x, y } = pos(p[0], p[1]);
    add(id, th.region, kind, item, x, y, prefix, th.implicit);
    local[id] = p;
  };
  const near = (ids: string[], p: [number, number]) => ids.reduce((b, id) => (Math.hypot(local[id][0] - p[0], local[id][1] - p[1]) < Math.hypot(local[b][0] - p[0], local[b][1] - p[1]) ? id : b));
  /** Liga `from` a `toId` (na posição `to`) com pequenos no meio, um a cada ~1 unidade */
  const connect = (from: string, toId: string, item: N) => {
    const a = local[from];
    const b = local[toId];
    const n = Math.max(0, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.0) - 1);
    let prev = from;
    for (let i = 1; i <= n; i++) {
      const id = `${toId}-e${i}`;
      putLocal(id, 'pequeno', item, [a[0] + ((b[0] - a[0]) * i) / (n + 1), a[1] + ((b[1] - a[1]) * i) / (n + 1)]);
      link(prev, id);
      prev = id;
    }
    link(prev, toId);
  };
  CLUSTERS.forEach((cl, ci) => {
    const [small, notable] = th.clusters[ci];
    const cid = `${th.region}-cl${cl.key}`;
    const src = cl.from.startsWith('cl') ? near(RING_IDS[`${th.region}-${cl.from}`], cl.c) : `${th.region}-${cl.from}`;
    const S = local[src];
    const a0 = Math.atan2(S[1] - cl.c[1], S[0] - cl.c[0]);
    const ring: string[] = [];
    for (let k = 0; k < 6; k++) {
      const t = a0 + (k * Math.PI) / 3;
      const id = `${cid}-r${k}`;
      putLocal(id, 'pequeno', small, [cl.c[0] + Math.cos(t) * CL_R, cl.c[1] + Math.sin(t) * CL_R]);
      ring.push(id);
    }
    for (let k = 0; k < 6; k++) link(ring[k], ring[(k + 1) % 6]);
    putLocal(cid, 'notavel', notable, cl.c);
    link(ring[3], cid);
    RING_IDS[cid] = ring;
    connect(src, ring[0], small);
  });
  // chaves distantes, depois dos aglomerados C e D
  KEYS2.forEach((k, i) => {
    const id = `${th.region}-K${i + 3}`;
    putLocal(id, 'chave', th.keys2[i], k.p, 'CHAVE: ');
    connect(near(RING_IDS[`${th.region}-${k.from}`], k.p), id, th.clusters[i === 0 ? 2 : 3][0]);
  });
}

// pontes híbridas: do lado B (+y) de uma região até o lado A (-y) da vizinha no sentido horário
const BRIDGES: [RegionId, RegionId, string, N[], N, Theme['implicit']][] = [
  ['kina', 'mago', 'lamina', [['Lâmina Rúnica', { attrs: { for: 2, int: 2 } }], ['Golpe Arcano', { melee: 0.04, magic: 0.04 }]],
    ['Lâmina Arcana', { melee: 0.12, magic: 0.12, attrs: { for: 3, int: 3 } }], { for: 2, int: 2 }],
  ['mago', 'arqueiro', 'flecha', [['Flecha Mística', { attrs: { int: 2, des: 2 } }], ['Olhar Arcano', { magic: 0.04, ranged: 0.04 }]],
    ['Flecha Arcana', { magic: 0.12, ranged: 0.12, attrs: { int: 3, des: 3 } }], { int: 2, des: 2 }],
  ['arqueiro', 'dourado', 'batedor', [['Passos do Batedor', { attrs: { agi: 2, sor: 2 } }], ['Olhos Rápidos', { flee: 4, ranged: 0.03 }]],
    ['Batedor Evasivo', { flee: 10, ranged: 0.1, speedPct: 0.05 }], { agi: 2, sor: 2 }],
  ['dourado', 'kina', 'duelista', [['Guerreiro Ágil', { attrs: { for: 2, agi: 2 } }], ['Esgrima', { melee: 0.04, flee: 3 }]],
    ['Investida Veloz', { melee: 0.1, speedPct: 0.08, flee: 6 }], { for: 2, agi: 2 }],
];
for (const [ra, rb, key, smalls, notable, imp] of BRIDGES) {
  const A = nodes.find((n) => n.id === `${ra}-bN`)!;
  const B = nodes.find((n) => n.id === `${rb}-aN`)!;
  let a0 = Math.atan2(A.y, A.x);
  let a1 = Math.atan2(B.y, B.x);
  if (a1 < a0) a1 += Math.PI * 2;
  const r0 = Math.hypot(A.x, A.y);
  const r1 = Math.hypot(B.x, B.y);
  const arc = ((a1 - a0) * (r0 + r1)) / 2 / U;
  const count = Math.max(3, Math.min(7, Math.round(arc / 1.0) - 1));
  let prev = A.id;
  for (let i = 1; i <= count; i++) {
    const t = i / (count + 1);
    const ang = a0 + (a1 - a0) * t;
    const r = r0 + (r1 - r0) * t + Math.sin(Math.PI * t) * 1.3 * U;
    const id = `ponte-${key}-${i}`;
    const mid = i === Math.ceil(count / 2);
    if (mid) add(id, 'ponte', 'notavel', notable, Math.cos(ang) * r, Math.sin(ang) * r, '', imp);
    else add(id, 'ponte', 'pequeno', smalls[(i - 1) % smalls.length], Math.cos(ang) * r, Math.sin(ang) * r, '', imp);
    link(prev, id);
    prev = id;
  }
  link(prev, B.id);
}


// pontes externas (resistências): do aglomerado w de uma região ao v da vizinha
function pnodeRaw(id: string) {
  return nodes.find((n) => n.id === id)!;
}
const OUTER_BRIDGES: [RegionId, RegionId, string][] = [['kina', 'mago', 'ext1'], ['mago', 'arqueiro', 'ext2'], ['arqueiro', 'dourado', 'ext3'], ['dourado', 'kina', 'ext4']];
for (const [ra, rb, key] of OUTER_BRIDGES) {
  const A = nodes.find((n) => n.id === `${ra}-wN`)!;
  const B = nodes.find((n) => n.id === `${rb}-vN`)!;
  let a0 = Math.atan2(A.y, A.x);
  let a1 = Math.atan2(B.y, B.x);
  if (a1 < a0) a1 += Math.PI * 2;
  const r0 = Math.hypot(A.x, A.y);
  const r1 = Math.hypot(B.x, B.y);
  const count = Math.max(3, Math.min(7, Math.round((((a1 - a0) * (r0 + r1)) / 2 / U) / 1.0) - 1));
  let prev = A.id;
  for (let i = 1; i <= count; i++) {
    const t = i / (count + 1);
    const ang = a0 + (a1 - a0) * t;
    const r = r0 + (r1 - r0) * t + Math.sin(Math.PI * t) * 0.8 * U;
    const id = `ponte-${key}-${i}`;
    if (i === Math.ceil(count / 2)) add(id, 'ponte', 'notavel', ['Equilíbrio Elemental', { res: RES(0.08), area: 0.05 }], Math.cos(ang) * r, Math.sin(ang) * r);
    else add(id, 'ponte', 'pequeno', ['Resistências', { res: RES(0.04) }], Math.cos(ang) * r, Math.sin(ang) * r);
    link(prev, id);
    prev = id;
  }
  link(prev, B.id);
}


// pontes distantes: do aglomerado F de uma região ao E da vizinha
for (const [ra, rb, key] of OUTER_BRIDGES) {
  const ringA = RING_IDS[`${ra}-clF`];
  const ringB = RING_IDS[`${rb}-clE`];
  const cB = pnodeRaw(`${rb}-clE`);
  const cA = pnodeRaw(`${ra}-clF`);
  const dist = (id: string, c: PNode) => Math.hypot(pnodeRaw(id).x - c.x, pnodeRaw(id).y - c.y);
  const A = ringA.reduce((b, id) => (dist(id, cB) < dist(b, cB) ? id : b));
  const B = ringB.reduce((b, id) => (dist(id, cA) < dist(b, cA) ? id : b));
  const pa = pnodeRaw(A);
  const pb = pnodeRaw(B);
  const count = Math.max(1, Math.round(Math.hypot(pb.x - pa.x, pb.y - pa.y) / U) - 1);
  let prev = A;
  for (let i = 1; i <= count; i++) {
    const t = i / (count + 1);
    const id = `ponte-far${key}-${i}`;
    const mid = i === Math.ceil(count / 2);
    add(id, 'ponte', mid ? 'notavel' : 'pequeno', mid ? ['Confluência', { res: RES(0.06), ...DMG(0.06), area: 0.05 }] : ['Elo Distante', { res: RES(0.03), ...DMG(0.02) }], pa.x + (pb.x - pa.x) * t, pa.y + (pb.y - pa.y) * t);
    link(prev, id);
    prev = id;
  }
  link(prev, B);
}

const byId = new Map(nodes.map((n) => [n.id, n]));
const adj = new Map<string, string[]>();
for (const l of links) {
  adj.set(l.a, [...(adj.get(l.a) ?? []), l.b]);
  adj.set(l.b, [...(adj.get(l.b) ?? []), l.a]);
}

export const PASSIVE_NODES = nodes;
export const PASSIVE_LINKS = links;
export const pnode = (id: string) => byId.get(id)!;
export const neighbors = (id: string) => adj.get(id) ?? [];

/** Pontos de passiva ganhos ao chegar no nível `level` (1 por nível base até o 99) */
export const passivePointsAt = (level: number) => (level >= 2 && level <= 99 ? 1 : 0);

// ------------------------------------------------------------------ ascensões

export interface AscNode { id: string; name: string; desc: string; fx: PassiveFx }

/** Notáveis de cada Ascensão (2ª classe). Cada um custa 2 pontos; 8 pontos = 4 notáveis. */
export const ASCENDANCY: Partial<Record<ClassId, AscNode[]>> = {
  cavaleiro: [
    { id: 'cav-carga', name: 'Carga Imparável', desc: '+25% de dano de lança e +10% de movimento', fx: { spear: 0.25, speedPct: 0.1 } },
    { id: 'cav-titan', name: 'Força do Titã', desc: '+30% de dano de espadão e +6 FOR', fx: { twoHand: 0.3, attrs: { for: 6 } } },
    { id: 'cav-bastiao', name: 'Bastião', desc: '-12% de dano recebido e +15% de vida máxima', fx: { dmgTaken: 0.12, hpPct: 0.15 } },
    { id: 'cav-furia', name: 'Fúria do Campeão', desc: '+30% de dano com vida abaixo de 50% e +15% de dano crítico', fx: { berserk: 0.3, critDmg: 0.15 } },
    { id: 'cav-mestre', name: 'Mestre de Armas', desc: '+20% de dano corpo a corpo e +15 HIT', fx: { melee: 0.2, hit: 15 } },
    { id: 'cav-ira', name: 'Ira Incansável', desc: '+15% de velocidade de ataque e +1,5 vida/s', fx: { haste: 0.15, regen: 1.5 } },
  ],
  paladino: [
    { id: 'pal-egide', name: 'Égide Divina', desc: '-15% de dano recebido e +20% de dano Sagrado', fx: { dmgTaken: 0.15, elem: { sagrado: 0.2 } } },
    { id: 'pal-fe', name: 'Fé Inabalável', desc: '+8 VIT e +20% de resistência a estados', fx: { attrs: { vit: 8 }, resist: 0.2 } },
    { id: 'pal-luz', name: 'Luz Purificadora', desc: '+35% de dano contra mortos-vivos e demônios', fx: { race: { mortovivo: 0.35, demonio: 0.35 } } },
    { id: 'pal-reflexo', name: 'Retaliação Sagrada', desc: '20% de chance de bloquear e revidar', fx: { counter: 0.2 } },
    { id: 'pal-vida', name: 'Bênção da Vida', desc: '+20% de vida máxima e +2 vida/s', fx: { hpPct: 0.2, regen: 2 } },
    { id: 'pal-cruzado', name: 'Cruzado', desc: '+20% de dano corpo a corpo e +10% Sagrado', fx: { melee: 0.2, elem: { sagrado: 0.1 } } },
  ],
  bruxo: [
    { id: 'bru-inferno', name: 'Inferno', desc: '+30% de dano de Fogo', fx: { elem: { fogo: 0.3 } } },
    { id: 'bru-zero', name: 'Zero Absoluto', desc: '+30% de dano de Água/Gelo', fx: { elem: { agua: 0.3 } } },
    { id: 'bru-tempestade', name: 'Olho da Tempestade', desc: '+30% de dano de Vento/Raio', fx: { elem: { vento: 0.3 } } },
    { id: 'bru-poder', name: 'Poder Arcano', desc: '+20% de dano mágico e +6 INT', fx: { magic: 0.2, attrs: { int: 6 } } },
    { id: 'bru-ritmo', name: 'Conjuração Veloz', desc: '+18% de velocidade de conjuração', fx: { haste: 0.18 } },
    { id: 'bru-escudo', name: 'Escudo Elemental', desc: '-12% de dano recebido e +12% de vida máxima', fx: { dmgTaken: 0.12, hpPct: 0.12 } },
  ],
  professor: [
    { id: 'pro-sabio', name: 'Sabedoria Antiga', desc: '+20% de dano mágico e +20% de dano de Terra', fx: { magic: 0.2, elem: { terra: 0.2 } } },
    { id: 'pro-lembranca', name: 'Memória Perfeita', desc: '+15% de chance de lançar uma magia de Mago de graça ao arremessar livros', fx: { recall: 0.15 } },
    { id: 'pro-tutor', name: 'Tutor', desc: '+5 em todos os atributos', fx: { attrs: { for: 5, agi: 5, vit: 5, int: 5, des: 5, sor: 5 } } },
    { id: 'pro-encanto', name: 'Encanto Protetor', desc: '-15% de dano recebido e +1,5 vida/s', fx: { dmgTaken: 0.15, regen: 1.5 } },
    { id: 'pro-vento', name: 'Vendaval', desc: '+20% de dano de Vento e +10% de movimento', fx: { elem: { vento: 0.2 }, speedPct: 0.1 } },
    { id: 'pro-livros', name: 'Biblioteca Viva', desc: '+15% de velocidade e +15% de dano crítico', fx: { haste: 0.15, critDmg: 0.15 } },
  ],
  patrulheiro: [
    { id: 'ati-mira', name: 'Mira Perfeita', desc: '+25% de dano à distância e +15 HIT', fx: { ranged: 0.25, hit: 15 } },
    { id: 'ati-critico', name: 'Tiro Certeiro', desc: '+6% de crítico e +30% de dano crítico', fx: { crit: 0.06, critDmg: 0.3 } },
    { id: 'ati-rajada', name: 'Rajada Contínua', desc: '+18% de velocidade de ataque', fx: { haste: 0.18 } },
    { id: 'ati-gigantes', name: 'Caçador de Gigantes', desc: '+25% de dano em monstros médios', fx: { vsMedium: 0.25 } },
    { id: 'ati-colete', name: 'Colete Reforçado', desc: '-10% de dano recebido e +12% de vida máxima', fx: { dmgTaken: 0.1, hpPct: 0.12 } },
    { id: 'ati-foco', name: 'Foco Absoluto', desc: '+8 DES e +8 SOR', fx: { attrs: { des: 8, sor: 8 } } },
  ],
  cacador: [
    { id: 'cac-sombra', name: 'Manto das Sombras', desc: '+12 Flee e +12% de movimento', fx: { flee: 12, speedPct: 0.12 } },
    { id: 'cac-veneno', name: 'Toxina Letal', desc: '20% de chance de envenenar e +15% à distância', fx: { poison: 0.2, ranged: 0.15 } },
    { id: 'cac-presa', name: 'Instinto de Presa', desc: '+30% de dano contra brutos e insetos', fx: { race: { bruto: 0.3, inseto: 0.3 } } },
    { id: 'cac-letal', name: 'Golpe Furtivo', desc: '+5% de crítico e +25% de dano crítico', fx: { crit: 0.05, critDmg: 0.25 } },
    { id: 'cac-sobrevivente', name: 'Sobrevivente', desc: '+15% de vida máxima e +1,5 vida/s', fx: { hpPct: 0.15, regen: 1.5 } },
    { id: 'cac-sombrio', name: 'Lâminas Sombrias', desc: '+20% de dano à distância e corpo a corpo', fx: { ranged: 0.2, melee: 0.2 } },
  ],
};
export const ASC_COST = 2;
/** Pontos de Ascensão nos níveis 15, 30, 45 e 60 */
export const ascPointsAt = (level: number) => (level >= 15 && level <= 60 && level % 15 === 0 ? 2 : 0);
/** Custo em zeny para trocar de Ascensão (dobra a cada troca na mesma partida) */
export const ascSwapCost = (swaps: number) => 1500 * 2 ** swaps;
