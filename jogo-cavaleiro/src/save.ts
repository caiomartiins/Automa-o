/**
 * Progresso guardado entre partidas (zeny, compras da loja, refino, mascote, mapa).
 * Fica no armazenamento do navegador deste aparelho; se não estiver disponível
 * (aba anônima, por exemplo), o jogo funciona normalmente, só não guarda.
 */
import { dynamicItems, type Slot } from './data/equipment';
import { affixToEquip, emptyEndgame, rollFragment, type EndgameSave } from './data/endgame';
import type { ClassId } from './data/classes';

/**
 * Personagem salvo (estilo ARPG): a evolução continua de uma partida para a outra.
 * Guarda nível, classes, Ascensão, árvore de progressão e gemas.
 */
export interface CharSave {
  id: string;
  name: string;
  created: number;
  level: number;
  xp: number;
  jobLevel: number;
  jobXp: number;
  jobCarry: number;
  /** (Antigo) classes escolhidas; hoje o herói é único e usa `style` e `asc` */
  classes: ClassId[];
  /** Estilo de arma escolhido no nível 5 e Ascensão do nível 15 */
  style: string | null;
  asc: ClassId | null;
  allocated: string[];
  passivePoints: number;
  ascPoints: number;
  ascAlloc: string[];
  ascSwaps: number;
  /** Gemas encaixadas, na bolsa, níveis extras e contadores */
  gems: string[];
  gemBag: string[];
  /** XP de cada gema (o nível vem dele) */
  gemXp: Record<string, number>;
  /** Gemas de suporte: na bolsa, ligadas a cada habilidade e XP de cada uma */
  supBag: string[];
  supLinks: Record<string, string[]>;
  supXp: Record<string, number>;
  gemsFound: number;
  gemsBought: number;
  gemMeter: number;
  pendingTechnique: boolean;
  /** Campanha: atos (mapas) concluídos */
  acts: string[];
  /** Histórico */
  runs: number;
  kills: number;
  bestTime: number;
  bosses: number;
}

export const MAX_CHARS = 3;

export function newChar(name: string): CharSave {
  return {
    id: `c${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`, name, created: Date.now(),
    level: 1, xp: 0, jobLevel: 1, jobXp: 0, jobCarry: 0, classes: [], style: null, asc: null,
    allocated: ['origem'], passivePoints: 0, ascPoints: 0, ascAlloc: [], ascSwaps: 0,
    gems: [], gemBag: [], gemXp: {}, supBag: [], supLinks: {}, supXp: {}, gemsFound: 0, gemsBought: 0, gemMeter: 0, pendingTechnique: false,
    acts: [], runs: 0, kills: 0, bestTime: 0, bosses: 0,
  };
}

/** Personagem escolhido para jogar (cria um se ainda não houver nenhum) */
export function activeChar(data: SaveData): CharSave {
  let c = data.chars.find((x) => x.id === data.activeChar);
  if (!c) {
    c = data.chars[0];
    if (!c) {
      c = newChar('Herói 1');
      data.chars.push(c);
    }
    data.activeChar = c.id;
    writeSave(data);
  }
  return c;
}

export interface SaveData {
  zeny: number;
  /** Melhorias da loja antiga (descontinuadas; o zeny é devolvido) */
  up: Record<string, number>;
  /** Refino da arma equipada */
  refine: number;
  /** Refino guardado de cada arma que não está equipada */
  refines: Record<string, number>;
  /** Equipamentos comprados e o que está equipado em cada slot */
  owned: string[];
  equip: Partial<Record<Slot, string>>;
  /** Versão do save (para conversões) */
  v: number;
  pet: string | null;
  map: string;
  best: { time: number; level: number };
  /** Versão de teste já recebeu o zeny inicial */
  /** Versão de teste: quanto zeny inicial já foi dado (true = 5.000, das versões antigas) */
  testZeny?: boolean | number;
  /** Endgame (Fendas): fragmentos, itens com afixos, orbes, domínio e sigilos */
  endgame: EndgameSave;
  /** Personagens salvos (até 3) e o escolhido */
  chars: CharSave[];
  activeChar: string | null;
}

const KEY = 'ascensao-do-cavaleiro:save';

/** Zeny inicial (a versão de teste é gerada com VITE_START_ZENY=100000) */
const START_ZENY = Number(import.meta.env.VITE_START_ZENY ?? 0) || 0;

const fresh = (): SaveData => ({ zeny: START_ZENY, up: {}, refine: 0, refines: {}, owned: [], equip: {}, v: 2, pet: null, map: 'campo', best: { time: 0, level: 0 }, endgame: emptyEndgame(), chars: [], activeChar: null });

/** Registra os itens com afixos para o equipamento poder usá-los */
export function syncAffixItems(data: SaveData) {
  dynamicItems.clear();
  for (const it of data.endgame.items) dynamicItems.set(`ax:${it.uid}`, affixToEquip(it));
  // item equipado que não existe mais (vendido/descartado) sai da vaga
  for (const [slot, id] of Object.entries(data.equip)) if (id?.startsWith('ax:') && !dynamicItems.has(id)) delete data.equip[slot as Slot];
}

/** Custo das melhorias da loja antiga, para devolver o zeny gasto nelas */
const OLD_SHOP_COST: Record<string, (l: number) => number> = {
  vida: (l) => 80 + l * 70, dano: (l) => 100 + l * 90, pontos: (l) => 150 + l * 120, ima: (l) => 80 + l * 60,
  zeny: (l) => 120 + l * 100, asa: () => 300, pena: () => 700,
};

function migrate(data: SaveData) {
  if ((data.v ?? 1) >= 2) return;
  let refund = 0;
  for (const [id, lv] of Object.entries(data.up ?? {})) {
    const cost = OLD_SHOP_COST[id];
    if (cost) for (let l = 0; l < lv; l++) refund += cost(l);
  }
  data.zeny += refund;
  data.up = {};
  data.owned = data.owned ?? [];
  data.equip = data.equip ?? {};
  data.refines = data.refines ?? {};
  data.v = 2;
}

let cache: SaveData | null = null;

export function loadSave(): SaveData {
  if (cache) return cache;
  let data = fresh();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      data = { ...data, v: 1, ...JSON.parse(raw) };
      migrate(data);
      // versão de teste: garante o zeny inicial uma vez, mesmo com save antigo
      // versão de teste: completa o zeny até o valor atual (também quem já tinha o bônus antigo de 5.000)
      const given = data.testZeny === true ? 5000 : Number(data.testZeny) || 0;
      if (START_ZENY && given < START_ZENY) {
        data.zeny = Math.max(data.zeny, START_ZENY);
        data.testZeny = START_ZENY;
      }
    }
  } catch {
    /* sem armazenamento: segue com o padrão */
  }
  data.chars = (data.chars ?? []).map((c) => ({ ...newChar(c.name ?? 'Herói'), ...c }));
  data.activeChar = data.activeChar ?? null;
  data.endgame = { ...emptyEndgame(), ...(data.endgame ?? {}) };
  data.endgame.orbs = { ...emptyEndgame().orbs, ...data.endgame.orbs };
  data.endgame.dominion = { ...emptyEndgame().dominion, ...data.endgame.dominion };
  // versão de teste: Fendas já liberadas, com fragmentos e orbes para experimentar
  if (START_ZENY && !data.endgame.unlocked) {
    data.endgame.unlocked = true;
    for (let i = 0; i < 4; i++) data.endgame.fragments.push(rollFragment(1));
    data.endgame.fragments.push(rollFragment(2), rollFragment(3));
    data.endgame.orbs = { alquimia: 10, caos: 10, ascensao: 6, divina: 6, vazio: 6 };
  }
  syncAffixItems(data);
  cache = data;
  return data;
}

export function writeSave(data: SaveData) {
  cache = data;
  syncAffixItems(data);
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* sem armazenamento: o progresso vale só nesta sessão */
  }
}
