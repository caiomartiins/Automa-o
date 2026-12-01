import { EQUIPMENT, type EquipDef, type EquipStats, type ItemSlot } from './equipment';
import type { Attr } from './rpg';

/**
 * Endgame: as FENDAS (inspirado nos jogos de "mapas" do gênero ARPG, com nomes e regras próprios).
 *
 * 1) Fendas: partidas curtas abertas com um Fragmento de Fenda (tier 1 a 16), com modificadores.
 * 2) Itens com afixos sorteados (mágicos e raros), que caem nas Fendas.
 * 3) Orbes de criação para mexer nos afixos (na Bancada).
 * 4) Mapa das Fendas (16 regiões em 4 domínios) e pontos de Domínio para gastar em bônus.
 * 5) Guardiões de domínio (soltam Sigilos) e o chefe supremo, o Arauto do Vazio (4 Sigilos).
 */

// ------------------------------------------------------------------ mapa das fendas

export type BossId = 'zumbi' | 'aranha' | 'bafome' | 'minotauro' | 'lich' | 'arauto';

export interface RiftNode {
  id: string;
  name: string;
  tier: number;
  /** Domínio (região) a que pertence: 0 a 3; 4 = Núcleo */
  realm: number;
  /** Piso e monstros (id de MAPS) */
  map: string;
  /** Guardião que aparece quando a barra da fenda enche */
  boss: BossId;
  /** Guardião de domínio: solta um Sigilo na primeira vitória */
  sigil?: boolean;
}

export const REALMS = [
  { name: 'Domínio Verdejante', color: 0x7ad07a },
  { name: 'Domínio das Areias', color: 0xe8b860 },
  { name: 'Domínio Rubro', color: 0xe86a5a },
  { name: 'Domínio Abissal', color: 0xb07aff },
  { name: 'Núcleo do Vazio', color: 0xff6ab0 },
];

const NAMES = [
  ['Clareira Antiga', 'Bosque dos Ecos', 'Vale das Raízes', 'Coração do Bosque'],
  ['Dunas Quebradas', 'Oásis Seco', 'Templo Soterrado', 'Trono de Areia'],
  ['Forja Rubra', 'Rio de Cinzas', 'Cidadela em Chamas', 'Altar Escarlate'],
  ['Abismo Silente', 'Câmara Ossária', 'Espiral Sombria', 'Portão do Vazio'],
];
const REALM_MAP = ['campo', 'deserto', 'ruinas', 'caverna'];
const REALM_BOSSES: BossId[][] = [
  ['zumbi', 'aranha', 'zumbi', 'bafome'],
  ['aranha', 'bafome', 'zumbi', 'minotauro'],
  ['bafome', 'minotauro', 'aranha', 'lich'],
  ['minotauro', 'lich', 'bafome', 'lich'],
];

/** 16 fendas em sequência (tier 1 a 16) e o Núcleo (tier 17, chefe supremo) */
export const RIFT_NODES: RiftNode[] = [
  ...NAMES.flatMap((row, realm) => row.map((name, k) => ({
    id: `f${realm * 4 + k + 1}`, name, tier: realm * 4 + k + 1, realm, map: REALM_MAP[realm],
    boss: REALM_BOSSES[realm][k], sigil: k === 3,
  }))),
  { id: 'nucleo', name: 'Núcleo do Vazio', tier: 17, realm: 4, map: 'caverna', boss: 'arauto' },
];
export const nodeById = (id: string) => RIFT_NODES.find((n) => n.id === id)!;
export const SIGILS_NEEDED = 4;

// ------------------------------------------------------------------ modificadores das fendas

export type ModId = 'veloz' | 'robustos' | 'brutais' | 'horda' | 'semregen' | 'furia' | 'maldito' | 'elites' | 'fragil' | 'tempestade' | 'penetracao' | 'elemental';

export interface RiftMod {
  id: ModId;
  name: string;
  desc: string;
  /** Bônus de quantidade de recompensas (0.2 = +20%) */
  reward: number;
}

export const RIFT_MODS: Record<ModId, RiftMod> = {
  veloz: { id: 'veloz', name: 'Monstros Velozes', desc: 'Monstros +30% de velocidade', reward: 0.15 },
  robustos: { id: 'robustos', name: 'Monstros Robustos', desc: 'Monstros +60% de vida', reward: 0.2 },
  brutais: { id: 'brutais', name: 'Monstros Brutais', desc: 'Monstros +40% de dano', reward: 0.2 },
  horda: { id: 'horda', name: 'Horda Dupla', desc: 'Hordas com o dobro de monstros', reward: 0.25 },
  semregen: { id: 'semregen', name: 'Terra Seca', desc: 'Você regenera 60% menos vida', reward: 0.15 },
  furia: { id: 'furia', name: 'Guardião Furioso', desc: 'O guardião já chega em fúria e com +50% de vida', reward: 0.2 },
  maldito: { id: 'maldito', name: 'Maldição Fraca', desc: 'Você causa 20% menos dano', reward: 0.25 },
  elites: { id: 'elites', name: 'Escolta de Elite', desc: 'Um Cavaleiro Negro a cada 30 s', reward: 0.2 },
  fragil: { id: 'fragil', name: 'Corpo Frágil', desc: 'Você tem 25% menos vida máxima', reward: 0.2 },
  tempestade: { id: 'tempestade', name: 'Tempestade do Vazio', desc: 'Raios caem em volta de você (fuja das marcas)', reward: 0.2 },
  penetracao: { id: 'penetracao', name: 'Penetração Elemental', desc: 'O dano dos monstros penetra 15% das suas resistências', reward: 0.2 },
  elemental: { id: 'elemental', name: 'Fúria Elemental', desc: 'Monstros causam +30% de dano elemental', reward: 0.2 },
};

/** Nível da área de cada tier de fenda (T1 = 65 ... T16 = 80), como os mapas do endgame */
export const riftAreaLevel = (tier: number) => 64 + Math.max(1, Math.min(16, tier));
/** Penalidade de resistência nas Fendas (endgame) */
export const RIFT_RES_PENALTY = 0.6;
/** Elemento do dano dos monstros em cada mapa das Fendas */
export const RIFT_ELEM: Record<string, 'fogo' | 'agua' | 'vento' | 'terra'> = { campo: 'terra', deserto: 'fogo', caverna: 'agua', ruinas: 'vento' };
export const MOD_IDS = Object.keys(RIFT_MODS) as ModId[];

export interface Fragment {
  uid: string;
  tier: number;
  mods: ModId[];
}

/** Recompensa extra de um fragmento (soma dos modificadores) */
export const fragmentReward = (f: Fragment) => f.mods.reduce((s, m) => s + RIFT_MODS[m].reward, 0);

const uid = () => Math.random().toString(36).slice(2, 10);
const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];

/** Fragmento novo: 0 a 4 modificadores (tiers altos tendem a ter mais) */
export function rollFragment(tier: number): Fragment {
  const n = Math.min(4, Math.floor(Math.random() * (1.5 + tier / 5)));
  const mods = [...MOD_IDS].sort(() => Math.random() - 0.5).slice(0, n);
  return { uid: uid(), tier: Math.max(1, Math.min(16, tier)), mods };
}

// ------------------------------------------------------------------ itens com afixos

export type AffixStat = Exclude<keyof EquipStats, 'attrs'> | `attr:${Attr}`;

interface AffixDef {
  /** Chance relativa de aparecer (padrão 1; "Todas as resistências" é mais rara) */
  weight?: number;
  stat: AffixStat;
  name: string;
  /** Faixas de valor por nível de afixo (1 a 5) */
  ranges: [number, number][];
  /** Vagas onde pode aparecer (vazio = todas) */
  slots?: ItemSlot[];
}

const PCT: [number, number][] = [[0.04, 0.07], [0.07, 0.11], [0.11, 0.16], [0.16, 0.22], [0.22, 0.3]];
const RES_R: [number, number][] = [[0.05, 0.08], [0.08, 0.12], [0.12, 0.17], [0.17, 0.23], [0.23, 0.3]];
const ATTR_R: [number, number][] = [[1, 2], [2, 4], [4, 6], [6, 9], [9, 13]];

export const AFFIXES: AffixDef[] = [
  { stat: 'atk', name: 'Atq', ranges: PCT },
  { stat: 'matk', name: 'Matq', ranges: PCT },
  { stat: 'def', name: 'Def', ranges: [[1, 2], [2, 4], [4, 6], [6, 8], [8, 11]], slots: ['cabeca', 'corpo', 'escudo', 'capa', 'calcado'] },
  { stat: 'hp', name: 'Vida', ranges: [[8, 15], [15, 25], [25, 40], [40, 60], [60, 85]] },
  { stat: 'crit', name: 'Crítico', ranges: [[0.01, 0.02], [0.02, 0.03], [0.03, 0.045], [0.045, 0.06], [0.06, 0.08]] },
  { stat: 'aspd', name: 'Vel. ataque', ranges: [[0.02, 0.04], [0.04, 0.06], [0.06, 0.09], [0.09, 0.12], [0.12, 0.16]] },
  { stat: 'flee', name: 'Esquiva', ranges: [[0.01, 0.02], [0.02, 0.03], [0.03, 0.04], [0.04, 0.055], [0.055, 0.07]] },
  { stat: 'speed', name: 'Movimento', ranges: [[4, 7], [7, 11], [11, 16], [16, 22], [22, 30]], slots: ['calcado', 'capa', 'acessorio'] },
  { stat: 'regen', name: 'Regen/s', ranges: [[0.2, 0.4], [0.4, 0.7], [0.7, 1], [1, 1.4], [1.4, 2]] },
  { stat: 'resAll', name: 'Todas as resist.', ranges: [[0.03, 0.05], [0.05, 0.07], [0.07, 0.09], [0.09, 0.11], [0.11, 0.13]], slots: ['acessorio', 'escudo'], weight: 0.35 },
  { stat: 'resFogo', name: 'Res. Fogo', ranges: RES_R },
  { stat: 'resAgua', name: 'Res. Água', ranges: RES_R },
  { stat: 'resVento', name: 'Res. Vento', ranges: RES_R },
  { stat: 'resTerra', name: 'Res. Terra', ranges: RES_R },
  { stat: 'attr:for', name: 'FOR', ranges: ATTR_R },
  { stat: 'attr:agi', name: 'AGI', ranges: ATTR_R },
  { stat: 'attr:vit', name: 'VIT', ranges: ATTR_R },
  { stat: 'attr:int', name: 'INT', ranges: ATTR_R },
  { stat: 'attr:des', name: 'DES', ranges: ATTR_R },
  { stat: 'attr:sor', name: 'SOR', ranges: ATTR_R },
];

export interface Affix {
  stat: AffixStat;
  /** Nível do afixo (1 a 5) */
  tier: number;
  value: number;
}

export interface AffixItem {
  uid: string;
  /** Item comum que serve de base (vaga, ícone e status próprio) */
  base: string;
  /** Nível do item (tier da fenda onde caiu): limita o nível dos afixos */
  ilvl: number;
  rarity: 'magico' | 'raro';
  affixes: Affix[];
  /** Nome sorteado (itens raros) */
  name: string;
}

export const MAX_AFFIXES = 6;
/** Bases: os itens comuns da loja (sem raros, lendários, épicos e míticos) */
export const AFFIX_BASES = EQUIPMENT.filter((e) => !e.drop && !e.glow && !e.legend && !e.epic && e.price > 0);

const NAME_A = ['Sombra', 'Brasa', 'Tormenta', 'Eco', 'Presságio', 'Fúria', 'Aurora', 'Ruína', 'Vigília', 'Lamento', 'Juramento', 'Abismo'];
const NAME_B = ['Rubra', 'Silente', 'Eterna', 'Partida', 'Feroz', 'Antiga', 'Celeste', 'Voraz', 'Oculta', 'Ferida', 'Errante', 'Sagrada'];

/** Nível máximo de afixo pelo nível do item */
const maxAffixTier = (ilvl: number) => Math.min(5, 1 + Math.floor(ilvl / 4));

function rollValue(def: AffixDef, tier: number) {
  const [a, b] = def.ranges[tier - 1];
  const v = a + Math.random() * (b - a);
  return a < 1 ? Math.round(v * 1000) / 1000 : Math.round(v);
}

/** Sorteia um afixo que ainda não está no item */
function rollAffix(item: AffixItem): Affix | null {
  const slot = baseOf(item).slot;
  const pool = AFFIXES.filter((d) => (!d.slots || d.slots.includes(slot)) && !item.affixes.some((x) => x.stat === d.stat));
  if (!pool.length) return null;
  let r = Math.random() * pool.reduce((t, d) => t + (d.weight ?? 1), 0);
  const def = pool.find((d) => (r -= d.weight ?? 1) <= 0) ?? pool[pool.length - 1];
  const top = maxAffixTier(item.ilvl);
  // níveis altos são mais raros
  let tier = 1;
  while (tier < top && Math.random() < 0.55) tier++;
  return { stat: def.stat, tier, value: rollValue(def, tier) };
}

export const baseOf = (item: AffixItem) => EQUIPMENT.find((e) => e.id === item.base)!;

/** Item novo com afixos (raro com 3 a 4 afixos; mágico com 1 a 2) */
export function rollAffixItem(ilvl: number, rare = Math.random() < 0.45): AffixItem {
  const base = pick(AFFIX_BASES);
  const item: AffixItem = { uid: uid(), base: base.id, ilvl, rarity: rare ? 'raro' : 'magico', affixes: [], name: '' };
  const n = rare ? 3 + (Math.random() < 0.35 ? 1 : 0) : 1 + (Math.random() < 0.5 ? 1 : 0);
  for (let i = 0; i < n; i++) {
    const a = rollAffix(item);
    if (a) item.affixes.push(a);
  }
  item.name = rare ? `${pick(NAME_A)} ${pick(NAME_B)}` : '';
  return item;
}

export const affixDef = (stat: AffixStat) => AFFIXES.find((d) => d.stat === stat)!;

/** Texto de um afixo ("Matq +18%", "FOR +6") */
export function affixText(a: Affix) {
  const d = affixDef(a.stat);
  if (a.stat === 'regen') return `${d.name} +${a.value.toFixed(1)}  (N${a.tier})`;
  const pct = d.ranges[0][1] < 1;
  return `${d.name} +${pct ? Math.round(a.value * 100) + '%' : a.value}  (N${a.tier})`;
}

/** Nome mostrado do item */
export function affixItemName(item: AffixItem) {
  const base = baseOf(item).name;
  return item.rarity === 'raro' ? `${item.name} — ${base}` : `${base} Mágico(a)`;
}

/** Converte o item com afixos num equipamento comum (para somar no herói) */
export function affixToEquip(item: AffixItem): EquipDef {
  const base = baseOf(item);
  const stats: EquipStats = { ...base.stats, attrs: { ...(base.stats.attrs ?? {}) } };
  for (const a of item.affixes) {
    if (a.stat.startsWith('attr:')) {
      const at = a.stat.slice(5) as Attr;
      stats.attrs![at] = (stats.attrs![at] ?? 0) + a.value;
    } else {
      const k = a.stat as Exclude<keyof EquipStats, 'attrs'>;
      (stats as Record<string, number>)[k] = ((stats as Record<string, number>)[k] ?? 0) + a.value;
    }
  }
  return {
    id: `ax:${item.uid}`, name: affixItemName(item), slot: base.slot, price: 0, icon: base.icon, weapon: base.weapon,
    tint: item.rarity === 'raro' ? 0xffd24a : 0x7ab8ff, stats, affix: item.rarity,
  };
}

// ------------------------------------------------------------------ orbes de criação

export type OrbId = 'caos' | 'ascensao' | 'divina' | 'vazio' | 'alquimia';

export const ORBS: Record<OrbId, { name: string; desc: string; color: number }> = {
  alquimia: { name: 'Orbe da Alquimia', desc: 'Transforma um item mágico em raro (3 a 4 afixos novos)', color: 0xe8c060 },
  caos: { name: 'Orbe do Caos', desc: 'Sorteia de novo todos os afixos de um item raro', color: 0xd07a3a },
  ascensao: { name: 'Orbe da Ascensão', desc: `Adiciona um afixo (até ${MAX_AFFIXES})`, color: 0x7ad0ff },
  divina: { name: 'Orbe Divina', desc: 'Sorteia de novo só os valores, mantendo os afixos', color: 0xfff0a0 },
  vazio: { name: 'Orbe do Vazio', desc: 'Remove um afixo ao acaso', color: 0x9a6aff },
};
export const ORB_IDS = Object.keys(ORBS) as OrbId[];

/** Aplica um orbe no item. Devolve o motivo se não der para usar (ou null se deu certo). */
export function applyOrb(orb: OrbId, item: AffixItem): string | null {
  switch (orb) {
    case 'alquimia':
      if (item.rarity !== 'magico') return 'Só em itens mágicos';
      item.rarity = 'raro';
      item.affixes = [];
      for (let i = 0; i < 3 + (Math.random() < 0.35 ? 1 : 0); i++) {
        const a = rollAffix(item);
        if (a) item.affixes.push(a);
      }
      item.name = `${pick(NAME_A)} ${pick(NAME_B)}`;
      return null;
    case 'caos': {
      if (item.rarity !== 'raro') return 'Só em itens raros';
      const n = 3 + Math.floor(Math.random() * 2) + (Math.random() < 0.2 ? 1 : 0);
      item.affixes = [];
      for (let i = 0; i < n; i++) {
        const a = rollAffix(item);
        if (a) item.affixes.push(a);
      }
      item.name = `${pick(NAME_A)} ${pick(NAME_B)}`;
      return null;
    }
    case 'ascensao': {
      if (item.affixes.length >= (item.rarity === 'raro' ? MAX_AFFIXES : 2)) return item.rarity === 'raro' ? 'O item já tem 6 afixos' : 'Itens mágicos têm no máximo 2 afixos';
      const a = rollAffix(item);
      if (!a) return 'Não há afixo novo possível';
      item.affixes.push(a);
      return null;
    }
    case 'divina':
      if (!item.affixes.length) return 'O item não tem afixos';
      for (const a of item.affixes) a.value = rollValue(affixDef(a.stat), a.tier);
      return null;
    case 'vazio':
      if (!item.affixes.length) return 'O item não tem afixos';
      item.affixes.splice(Math.floor(Math.random() * item.affixes.length), 1);
      return null;
  }
}

// ------------------------------------------------------------------ domínio (bônus do mapa)

export type DominionId = 'qtd' | 'orbes' | 'tier' | 'raros' | 'xp';

export const DOMINION: Record<DominionId, { name: string; max: number; per: (lv: number) => string }> = {
  qtd: { name: 'Fartura', max: 5, per: (l) => `+${l * 10}% de recompensas nas fendas` },
  orbes: { name: 'Alquimista', max: 3, per: (l) => `+${l} orbe(s) extra por fenda concluída` },
  tier: { name: 'Ascensão', max: 5, per: (l) => `+${l * 10}% de chance do fragmento cair 1 tier acima` },
  raros: { name: 'Caçador de Relíquias', max: 5, per: (l) => `+${l * 15}% de chance de item raro extra` },
  xp: { name: 'Sabedoria', max: 5, per: (l) => `+${l * 20}% de experiência nas fendas` },
};
export const DOMINION_IDS = Object.keys(DOMINION) as DominionId[];

// ------------------------------------------------------------------ progresso salvo

export interface EndgameSave {
  unlocked: boolean;
  fragments: Fragment[];
  items: AffixItem[];
  orbs: Record<OrbId, number>;
  /** Fendas concluídas (id → maior quantidade de vitórias) */
  done: Record<string, number>;
  sigils: number;
  dominion: Record<DominionId, number>;
  /** Pontos de domínio ainda não gastos */
  points: number;
  /** Vitórias contra o Arauto do Vazio */
  supreme: number;
}

export const emptyEndgame = (): EndgameSave => ({
  unlocked: false, fragments: [], items: [], orbs: { alquimia: 0, caos: 0, ascensao: 0, divina: 0, vazio: 0 },
  done: {}, sigils: 0, dominion: { qtd: 0, orbes: 0, tier: 0, raros: 0, xp: 0 }, points: 0, supreme: 0,
});

export const MAX_FRAGMENTS = 40;
export const MAX_ITEMS = 40;

/** A fenda pode ser aberta? (a 1ª sempre; as outras depois de vencer a anterior; o Núcleo com 4 Sigilos) */
export function nodeOpen(eg: EndgameSave, node: RiftNode) {
  if (node.id === 'nucleo') return eg.sigils >= SIGILS_NEEDED;
  if (node.tier === 1) return true;
  return (eg.done[`f${node.tier - 1}`] ?? 0) > 0;
}

/** Recompensas ao concluir uma fenda */
export interface RiftRewards {
  fragments: Fragment[];
  items: AffixItem[];
  orbs: Partial<Record<OrbId, number>>;
  dominion: number;
  sigil: boolean;
  supreme: boolean;
}

export function rollRewards(eg: EndgameSave, node: RiftNode, frag: Fragment): RiftRewards {
  const bonus = 1 + fragmentReward(frag) + eg.dominion.qtd * 0.1;
  const first = !(eg.done[node.id] > 0);
  const tier = Math.min(16, node.tier);
  const r: RiftRewards = { fragments: [], items: [], orbs: {}, dominion: first ? 1 : 0, sigil: !!node.sigil && first, supreme: node.id === 'nucleo' };
  // fragmentos: sempre um do mesmo tier ou acima; na 1ª vitória, garante o do tier seguinte
  const nFrag = Math.max(1, Math.round((1 + Math.random() * 1.5) * bonus));
  for (let i = 0; i < nFrag; i++) {
    const up = Math.random() < 0.2 + eg.dominion.tier * 0.1;
    r.fragments.push(rollFragment(tier + (up ? 1 : 0)));
  }
  if (first && node.tier < 16) r.fragments.push(rollFragment(node.tier + 1));
  // itens com afixos
  const nItems = Math.max(1, Math.round((1 + Math.random() + (Math.random() < eg.dominion.raros * 0.15 ? 1 : 0)) * bonus));
  for (let i = 0; i < nItems; i++) r.items.push(rollAffixItem(tier + (node.id === 'nucleo' ? 4 : 0), Math.random() < 0.35 + tier * 0.02));
  // orbes (os raros só nos tiers maiores)
  const nOrbs = Math.round((2 + tier / 3) * bonus) + eg.dominion.orbes;
  for (let i = 0; i < nOrbs; i++) {
    const roll = Math.random();
    const orb: OrbId = roll < 0.3 ? 'alquimia' : roll < 0.55 ? 'caos' : roll < 0.75 ? 'vazio' : roll < 0.9 ? 'divina' : 'ascensao';
    r.orbs[orb] = (r.orbs[orb] ?? 0) + 1;
  }
  return r;
}

/** Guarda as recompensas no progresso (respeitando os limites de inventário) */
export function grantRewards(eg: EndgameSave, node: RiftNode, r: RiftRewards) {
  eg.done[node.id] = (eg.done[node.id] ?? 0) + 1;
  eg.fragments.push(...r.fragments);
  eg.fragments = eg.fragments.slice(-MAX_FRAGMENTS);
  eg.items.push(...r.items);
  eg.items = eg.items.slice(-MAX_ITEMS);
  for (const [k, v] of Object.entries(r.orbs)) eg.orbs[k as OrbId] += v!;
  eg.points += r.dominion;
  if (r.sigil) eg.sigils++;
  if (r.supreme) eg.supreme++;
}
