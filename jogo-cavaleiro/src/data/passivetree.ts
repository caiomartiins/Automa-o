import type { ClassId, LineId } from './classes';
import type { PassiveFx } from './skilltree';

/**
 * Árvore de passivas COMPARTILHADA (estilo ARPG): todas as classes usam a mesma árvore,
 * cada linhagem começa num canto. Pontos: 1 por nível base até o 20, depois 1 a cada 2 níveis.
 * Nós: pequenos (+atributo/+%), notáveis (bônus forte) e chaves (bônus enorme com um preço).
 *
 * E a ASCENSÃO (2ª classe, nível 15): árvore pequena de notáveis poderosos da Ascensão escolhida.
 * 2 pontos nos níveis 15, 30, 45 e 60 (8 no total); cada notável custa 2.
 */

export type NodeKind = 'origem' | 'inicio' | 'pequeno' | 'notavel' | 'chave';

export interface PNode {
  id: string;
  name: string;
  kind: NodeKind;
  desc: string;
  fx: PassiveFx;
  /** Posição no desenho (unidades da árvore, centro = 0,0) */
  x: number;
  y: number;
  /** Linhagem cujo início é este nó */
  line?: LineId;
}

export interface PLink { a: string; b: string }

// ------------------------------------------------------------------ montagem da árvore

const nodes: PNode[] = [];
const links: PLink[] = [];
const link = (a: string, b: string) => links.push({ a, b });

nodes.push({ id: 'origem', name: 'Origem', kind: 'origem', desc: 'Ponto de partida de todas as classes.', fx: {}, x: 0, y: 0 });

interface ArmTheme {
  line: LineId;
  angle: number;
  start: string;
  path: [string, PassiveFx, string][];
  smalls: [string, PassiveFx, string][];
  notables: [string, PassiveFx, string][];
  side: [string, PassiveFx, string];
  keystone: [string, PassiveFx, string];
}

const ARMS: ArmTheme[] = [
  {
    line: 'espadachim', angle: -150, start: 'Caminho da Espada',
    path: [['Vigor', { attrs: { vit: 2 } }, '+2 VIT'], ['Força', { attrs: { for: 2 } }, '+2 FOR'], ['Têmpera', { hpPct: 0.03 }, '+3% de vida máxima']],
    smalls: [
      ['Golpe Pesado', { melee: 0.05 }, '+5% de dano corpo a corpo'], ['Músculos', { attrs: { for: 3 } }, '+3 FOR'],
      ['Couraça', { dmgTaken: 0.03 }, '-3% de dano recebido'], ['Robustez', { attrs: { vit: 3 } }, '+3 VIT'],
      ['Fôlego', { regen: 0.4 }, '+0,4 vida/s'], ['Fio da Lâmina', { melee: 0.05, hit: 3 }, '+5% corpo a corpo e +3 HIT'],
      ['Ombros Largos', { hpPct: 0.04 }, '+4% de vida máxima'],
    ],
    notables: [
      ['Lâmina Firme', { melee: 0.15, hit: 10 }, '+15% de dano corpo a corpo e +10 HIT'],
      ['Pele de Aço', { hpPct: 0.12, dmgTaken: 0.06 }, '+12% de vida máxima e -6% de dano recebido'],
      ['Sede de Sangue', { berserk: 0.2, regen: 1 }, '+20% de dano com vida abaixo de 50% e +1 vida/s'],
    ],
    side: ['Guarda Alta', { dmgTaken: 0.05, attrs: { vit: 2 } }, '-5% de dano recebido e +2 VIT'],
    keystone: ['Coração de Ferro', { hpPct: 0.4, speedPct: -0.15 }, 'CHAVE: +40% de vida máxima, mas -15% de velocidade de movimento'],
  },
  {
    line: 'mago', angle: -30, start: 'Caminho Arcano',
    path: [['Intelecto', { attrs: { int: 2 } }, '+2 INT'], ['Concentração', { attrs: { des: 2 } }, '+2 DES'], ['Canalizar', { haste: 0.03 }, '+3% de velocidade de ataque/conjuração']],
    smalls: [
      ['Faísca', { magic: 0.05 }, '+5% de dano mágico'], ['Sabedoria', { attrs: { int: 3 } }, '+3 INT'],
      ['Ritmo Arcano', { haste: 0.04 }, '+4% de velocidade'], ['Destreza Mental', { attrs: { des: 3 } }, '+3 DES'],
      ['Chama Viva', { elem: { fogo: 0.08 } }, '+8% de dano de Fogo'], ['Gelo Eterno', { elem: { agua: 0.08 } }, '+8% de dano de Água/Gelo'],
      ['Eletricidade', { elem: { vento: 0.08 } }, '+8% de dano de Vento/Raio'],
    ],
    notables: [
      ['Fluxo Arcano', { magic: 0.15, haste: 0.08 }, '+15% de dano mágico e +8% de velocidade'],
      ['Mente Elemental', { elem: { fogo: 0.12, agua: 0.12, vento: 0.12, terra: 0.12 } }, '+12% de dano de Fogo, Água, Vento e Terra'],
      ['Barreira de Mana', { dmgTaken: 0.08, regen: 1 }, '-8% de dano recebido e +1 vida/s'],
    ],
    side: ['Estudo Profundo', { attrs: { int: 2 }, critDmg: 0.1 }, '+2 INT e +10% de dano crítico'],
    keystone: ['Mente Ardente', { magic: 0.4, hpPct: -0.25 }, 'CHAVE: +40% de dano mágico, mas -25% de vida máxima'],
  },
  {
    line: 'arqueiro', angle: 90, start: 'Caminho da Flecha',
    path: [['Pontaria', { attrs: { des: 2 } }, '+2 DES'], ['Agilidade', { attrs: { agi: 2 } }, '+2 AGI'], ['Passo Rápido', { speedPct: 0.03 }, '+3% de movimento']],
    smalls: [
      ['Tiro Firme', { ranged: 0.05 }, '+5% de dano à distância'], ['Mira', { attrs: { des: 3 } }, '+3 DES'],
      ['Reflexos', { flee: 4 }, '+4 Flee'], ['Pés Ligeiros', { attrs: { agi: 3 } }, '+3 AGI'],
      ['Ponta Afiada', { crit: 0.02 }, '+2% de crítico'], ['Corda Tensa', { ranged: 0.05, hit: 3 }, '+5% à distância e +3 HIT'],
      ['Sorte do Caçador', { attrs: { sor: 3 } }, '+3 SOR'],
    ],
    notables: [
      ['Olho de Águia', { ranged: 0.15, crit: 0.03 }, '+15% de dano à distância e +3% de crítico'],
      ['Passos Leves', { speedPct: 0.1, flee: 6 }, '+10% de movimento e +6 Flee'],
      ['Precisão Letal', { critDmg: 0.25, hit: 10 }, '+25% de dano crítico e +10 HIT'],
    ],
    side: ['Veneno nas Pontas', { poison: 0.08, ranged: 0.04 }, '8% de chance de envenenar e +4% à distância'],
    keystone: ['Chuva Eterna', { haste: 0.3, ranged: -0.12, melee: -0.12, magic: -0.12 }, 'CHAVE: +30% de velocidade de ataque, mas -12% de dano'],
  },
];

const U = 62;
ARMS.forEach((arm, ai) => {
  const rad = (arm.angle * Math.PI) / 180;
  const put = (id: string, name: string, kind: NodeKind, fx: PassiveFx, desc: string, lx: number, ly: number, line?: LineId) => {
    const x = (lx * Math.cos(rad) - ly * Math.sin(rad)) * U;
    const y = (lx * Math.sin(rad) + ly * Math.cos(rad)) * U;
    nodes.push({ id, name, kind, fx, desc, x, y, line });
  };
  const p = (k: number) => `${arm.line}-p${k}`;
  arm.path.forEach(([name, fx, desc], k) => put(p(k), name, 'pequeno', fx, desc, k + 1, 0));
  link('origem', p(0));
  link(p(0), p(1));
  link(p(1), p(2));
  const start = `${arm.line}-inicio`;
  put(start, arm.start, 'inicio', {}, `Início da linhagem ${arm.line === 'espadachim' ? 'do Espadachim' : arm.line === 'mago' ? 'do Mago' : 'do Arqueiro'} (liberado ao escolher a profissão).`, 4, 0, arm.line);
  link(p(2), start);
  // lateral perto do centro
  put(`${arm.line}-lado`, arm.side[0], 'notavel', arm.side[1], arm.side[2], 2.3, 1.25);
  link(p(1), `${arm.line}-lado`);
  // três ramos a partir do início
  const s = arm.smalls;
  const branch = (b: string, pts: [number, number][], items: [string, PassiveFx, string][], notable: [string, PassiveFx, string]) => {
    let prev = start;
    items.forEach(([name, fx, desc], k) => {
      const id = `${arm.line}-${b}${k}`;
      put(id, name, 'pequeno', fx, desc, pts[k][0], pts[k][1]);
      link(prev, id);
      prev = id;
    });
    const nid = `${arm.line}-${b}N`;
    const last = pts[pts.length - 1];
    put(nid, notable[0], 'notavel', notable[1], notable[2], last[0] + 1, last[1] + Math.sign(last[1]) * 0.4);
    link(prev, nid);
    return nid;
  };
  branch('a', [[5, -1], [6, -1.5]], [s[0], s[1]], arm.notables[0]);
  const mid = branch('b', [[5, 0], [6, 0]], [s[2], s[3]], arm.notables[1]);
  branch('c', [[5, 1], [6, 1.5]], [s[4], s[5]], arm.notables[2]);
  // chave no fim do ramo do meio (com um pequeno antes)
  put(`${arm.line}-b2`, s[6][0], 'pequeno', s[6][1], s[6][2], 8, 0);
  link(mid, `${arm.line}-b2`);
  put(`${arm.line}-chave`, arm.keystone[0], 'chave', arm.keystone[1], arm.keystone[2], 9.2, 0);
  link(`${arm.line}-b2`, `${arm.line}-chave`);
  void ai;
});

// pontes entre as linhagens (builds híbridas), ligando o 2º nó de cada caminho
const BRIDGES: [LineId, LineId, [string, PassiveFx, string], [string, PassiveFx, string]][] = [
  ['espadachim', 'mago', ['Lâmina Rúnica', { attrs: { for: 2, int: 2 } }, '+2 FOR e +2 INT'], ['Golpe Arcano', { melee: 0.04, magic: 0.04 }, '+4% corpo a corpo e mágico']],
  ['mago', 'arqueiro', ['Flecha Mística', { attrs: { int: 2, des: 2 } }, '+2 INT e +2 DES'], ['Olhar Arcano', { magic: 0.04, ranged: 0.04 }, '+4% mágico e à distância']],
  ['arqueiro', 'espadachim', ['Batedor', { attrs: { agi: 2, vit: 2 } }, '+2 AGI e +2 VIT'], ['Mercenário', { melee: 0.04, ranged: 0.04 }, '+4% corpo a corpo e à distância']],
];
for (const [a, b, n1, n2] of BRIDGES) {
  const na = nodes.find((n) => n.id === `${a}-p1`)!;
  const nb = nodes.find((n) => n.id === `${b}-p1`)!;
  const id1 = `ponte-${a}-${b}-1`;
  const id2 = `ponte-${a}-${b}-2`;
  // dois nós no arco entre os caminhos, um pouco para fora
  const mid = (t: number) => {
    const x = na.x + (nb.x - na.x) * t;
    const y = na.y + (nb.y - na.y) * t;
    const len = Math.hypot(x, y) || 1;
    return { x: (x / len) * 2.8 * U, y: (y / len) * 2.8 * U };
  };
  const m1 = mid(0.33);
  const m2 = mid(0.67);
  nodes.push({ id: id1, name: n1[0], kind: 'pequeno', fx: n1[1], desc: n1[2], x: m1.x, y: m1.y });
  nodes.push({ id: id2, name: n2[0], kind: 'pequeno', fx: n2[1], desc: n2[2], x: m2.x, y: m2.y });
  link(na.id, id1);
  link(id1, id2);
  link(id2, nb.id);
}

export const PASSIVE_NODES = nodes;
export const PASSIVE_LINKS = links;
export const pnode = (id: string) => nodes.find((n) => n.id === id)!;
export const neighbors = (id: string) => links.filter((l) => l.a === id || l.b === id).map((l) => (l.a === id ? l.b : l.a));

/** Pontos de passiva ganhos ao chegar no nível `level` */
export const passivePointsAt = (level: number) => (level <= 20 ? 1 : level % 2 === 0 ? 1 : 0);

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
