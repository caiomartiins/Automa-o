import Phaser from 'phaser';
import { Enemy } from '../objects/Enemy';
import { Pickup } from '../objects/Pickup';
import { ZUMBI, ARANHA, BAFOME, MINOTAURO, LICH, BOSS_LEVEL_EVERY, MINI_LEVEL_EVERY, MINI_LEVEL_OFFSET, MINI_ROTATION, BOSS_ROTATION, HARD_FROM, SHOP_LEVEL_EVERY, levelScale, ENEMIES, MAX_ENEMY_RADIUS, dmgScale, hpScale, speedScale, threatLevel, type EnemyDef } from '../data/enemies';
import { BafomeAI } from '../boss';
import { ZombieAI } from '../miniboss';
import { MinotaurAI } from '../minotaur';
import { LichAI } from '../lich';
import { SpiderAI } from '../aranha';
import { CLASSES, LINES, PROFESSION_LEVEL, SECOND_CLASS_LEVEL, lineOf, type ClassDef, type ClassId, type LineId } from '../data/classes';
import { feetOffset, heroScale, needsShadow } from '../sprites';
import { BASE_STATS, type Stats } from '../data/stats';
import { SKILLS, scaleLabel, skillScale, weaponOk, weaponReq, type SkillId } from '../data/skills';
import type { Upgrade } from '../data/upgrades';
import { EQUIPMENT, RARE_DUPLICATE_ZENY, activeSets, collectionBonuses, baseWeapon, equipById, type EquipDef, type EquipStats, type WeaponType } from '../data/equipment';
import type { Skill } from '../skills/Skill';
import { createSkill } from '../skills';
import { MAX_ACTIVE, MAX_PASSIVE, POINT_CAP_FIRST, POINT_CAP_SECOND, TREE, TREE_CLASSES, TREE_PARENT, nodeColor, nodeMax, nodeName, treeNode, type PassiveFx, type PassiveId, type TreeId } from '../data/skilltree';
import { isTouch, onResize } from '../ui';
import { SpatialGrid } from '../spatialGrid';
import { Fx, FX_DEPTH } from '../fx';
import { Projectiles } from '../projectiles';
import {
  ATTRS, ATTR_FX, ATTR_IDS, DROPS, attrCost, matkRange, statusAtk, MAPS, ACTS, ACT_RES_BONUS, actResPenalty, actScale, actUnlocked, PETS, REFINE_DMG, STATUS, cardOf, elementMult, emptyMods,
  type Attr, type Attrs, type Element as Elem, type MapDef, type Mods, type PetDef, type RpgHost, type StatusId,
} from '../data/rpg';
import { activeChar, loadSave, writeSave, type CharSave } from '../save';
import { ASCENDANCY, ASC_COST, ascPointsAt, ascSwapCost, neighbors, passivePointsAt, pnode } from '../data/passivetree';
import { PASSIVE_NODES } from '../data/passivetree';
import { RIFT_ELEM, RIFT_MODS, RIFT_RES_PENALTY, affixItemName, affixText, grantRewards, riftAreaLevel, rollAffixItem, rollFragment, rollRewards, type Fragment, type ModId, type RiftNode } from '../data/endgame';
import type { ItemKind } from '../data/rpg';

import { GearLayers } from '../gearVisual';
import { ASC_DESC, ASC_IDS, ASC_PAIR, LEGACY_STYLE, STYLES, styleById } from '../data/styles';
import { MAX_LEVEL, gemLevelFromXp, gemXpReq, xpForLevel } from '../data/progression';
import { SUPPORTS, SUPPORT_IDS, SUPPORT_LINKS, SUPPORT_MAX, combineSupports, isSupport, type SupportId, type SupportMods } from '../data/supports';
export { xpForLevel };

const PLAYER_RADIUS = 12;
const PLAYER_IFRAMES = 500;
const GRID_CELL = 64;
/** Maior raio entre os monstros comuns (a busca de vizinhos não precisa do raio dos chefes) */
const COMMON_MAX_RADIUS = Math.max(...ENEMIES.map((d) => d.radius));

/**
 * Limites de desempenho. No celular começam menores e, durante a partida,
 * diminuem sozinhos se o FPS cair (ver adaptQuality).
 */
const PERF = {
  desktop: { maxEnemies: 400, maxPickups: 600, maxNumbers: 60, minEnemies: 200 },
  mobile: { maxEnemies: 220, maxPickups: 300, maxNumbers: 25, minEnemies: 110 },
};

export interface LevelUpData {
  level: number;
  promotion: ClassDef | null;
  options: Upgrade[];
  /** Cartas de nível: 'attr' (nível base) ou 'skill' (nível de classe) */
  cardKind?: 'attr' | 'skill';
  /** Preenchidos na tela de escolha de classe */
  choiceTitle?: string;
  choiceSubtitle?: string;
}

export interface RunResult {
  time: number;
  level: number;
  className: string;
  kills: number;
  line: LineId | null;
  zeny: number;
  zenyTotal: number;
  cards: number;
  /** A partida era uma Fenda (o fragmento foi perdido) */
  rift?: boolean;
  /** Personagem salvo: nome e níveis ganhos nesta partida */
  charName?: string;
  levelsGained?: number;
}

/** Itens raros por monstro */
const RARE_BY_MONSTER = new Map<string, EquipDef[]>();
for (const item of EQUIPMENT) {
  if (!item.drop) continue;
  const list = RARE_BY_MONSTER.get(item.drop.monster) ?? [];
  list.push(item);
  RARE_BY_MONSTER.set(item.drop.monster, list);
}

/** Experiência para o próximo nível de classe */
export const jobForLevel = (j: number) => 10 + j * 8;
export const MAX_JOB = 50;
/** Nível de classe (somando as classes) em que as gemas chegam ao nível máximo */
const GEM_FULL_JOB = 40;
/** Abates para a 1ª gema cair (cresce 20% a cada gema) */
const GEM_KILLS_BASE = 45;
const GEM_MAXED_ZENY = 200;
/** Resistência elemental máxima do jogador */
export const RES_CAP = 0.75;
export type ResElem = 'fogo' | 'agua' | 'vento' | 'terra';
/** Elemento dos ataques especiais de cada chefe (as resistências reduzem) */
const BOSS_ELEM: Record<string, ResElem> = { bafome: 'fogo', minotauro: 'terra', lich: 'agua', aranha: 'terra', zumbi: 'terra' };

export class GameScene extends Phaser.Scene implements RpgHost {
  player!: Phaser.GameObjects.Sprite;
  enemies!: Phaser.GameObjects.Group;
  pickups!: Phaser.GameObjects.Group;
  fx!: Fx;

  // estado da partida (zerado em create(), pois a cena é reutilizada ao reiniciar)
  stats!: Stats;
  hp = 0;
  level = 1;
  xp = 0;
  xpNext = 0;
  classId: ClassId = 'aprendiz';
  /** Herói único: estilo de arma escolhido no nível 5 e Ascensão do nível 15 */
  styleId: string | null = null;
  ascendancy: ClassId | null = null;
  skills = new Map<SkillId, Skill>();
  passives: Record<string, number> = {};
  facing = new Phaser.Math.Vector2(1, 0);
  /** O jogador está andando neste quadro */
  isMoving = false;
  elapsed = 0;
  kills = 0;

  // ---- sistemas de RPG
  mods: Mods = emptyMods();
  attrs: Attrs = { for: 1, agi: 1, vit: 1, int: 1, des: 1, sor: 1 };
  /** Pontos de atributo ainda não distribuídos */
  attrPoints = 0;
  /** Escolha de gema esperando (1ª técnica do Espadachim e gema da Ascensão) */
  pendingTechnique = false;
  /** Gemas fora dos slots, níveis extras de gemas repetidas, contadores de queda */
  gemBag: TreeId[] = [];
  /** XP de cada gema (sobe o nível dela) */
  gemXp: Partial<Record<TreeId, number>> = {};
  /** Gemas de suporte: na bolsa, ligadas a cada habilidade de ataque e XP de cada uma */
  supBag: SupportId[] = [];
  supLinks: Partial<Record<SkillId, SupportId[]>> = {};
  supportXp: Partial<Record<SupportId, number>> = {};
  private supCache = new Map<SkillId, SupportMods>();
  gemsFound = 0;
  gemsBought = 0;
  gemMeter = 0;
  /** Gemas que foram para a bolsa e ainda não foram vistas (aviso no HUD) */
  gemNew = 0;
  /** Níveis de classe das classes anteriores (as gemas continuam subindo) */
  jobCarry = 0;
  /** Personagem salvo desta partida, classes escolhidas e nível com que a partida começou */
  char: CharSave | null = null;
  classChain: ClassId[] = [];
  startLevel = 1;
  private saveTimer = 0;
  /** Equipamento desenhado sobre o herói (chapéu, elmo, capa) */
  private gear: GearLayers | null = null;
  /** Tipo da arma equipada (null = a arma básica da linhagem) */
  private weaponEquipped: WeaponType | null = null;
  /** Ato da campanha (índice do mapa; 0 = Ato I) */
  act = 0;
  private bossesKilled = 0;
  /** Bônus de atributo vindos de equipamento e cartas (não custam pontos) */
  bonusAttrs: Attrs = { for: 0, agi: 0, vit: 0, int: 0, des: 0, sor: 0 };
  /** Soma dos efeitos do equipamento usado nesta partida */
  equipTotals: Required<Omit<EquipStats, 'attrs'>> = { atk: 0, matk: 0, def: 0, hp: 0, speed: 0, crit: 0, flee: 0, aspd: 0, regen: 0, magnet: 0, resFogo: 0, resAgua: 0, resVento: 0, resTerra: 0, resAll: 0 };
  /** Penalidade nas resistências pela etapa (atos da campanha; Fendas -60%) */
  resPenalty = 0;
  /** Resistências elementais somadas (o efeito vai até RES_CAP) */
  playerRes: Record<ResElem, number> = { fogo: 0, agua: 0, vento: 0, terra: 0 };
  /** Cartas coletadas (id do monstro), na ordem */
  cards: string[] = [];
  items = { asa: 0, pena: 0 };
  zenyRun = 0;
  jobLevel = 1;
  jobXp = 0;
  /** Pontos de habilidade da árvore (1 por nível de classe na linha do Mago) */
  skillPoints = 0;
  /** Nível das habilidades passivas da árvore */
  passiveLv: Partial<Record<PassiveId, number>> = {};
  /** Redução do dano recebido (Barreira Arcana) */
  private dmgTakenRed = 0;
  /** Flee extra (Vendaval) */
  private skillFlee = 0;
  /** HP máximo extra em % (Dilúvio, Fé...) */
  private hpPct = 0;
  /** Bônus das passivas: HIT, dano do crítico, veneno, revide, fúria, Lembrança Arcana */
  private skillHit = 0;
  private critDmg = 0;
  private poisonChance = 0;
  private counterChance = 0;
  /** Bônus de lança (Perícia com Lança), dano em médios e se está montado */
  private spearDmg = 0;
  private swordDmg = 0;
  private twoHandDmg = 0;
  private idleRegen = 0;
  private potionBonus = 0;
  private statusResist = 0;
  /** Impacto Explosivo: golpes com fogo até `fireUntil` (+fireBonus de dano) */
  private fireUntil = 0;
  private fireBonus = 0;
  private vsMedium = 0;
  private mounted = 0;
  private berserk = 0;
  private recall = 0;
  /** Pontos de habilidade já ganhos na classe atual (há um teto por classe) */
  classPoints = 0;
  /** Níveis comprados com pontos (o que volta ao esquecer a habilidade) */
  paidLv: Partial<Record<TreeId, number>> = {};
  /** Atributos e pontos já confirmados (o que passar disso ainda pode ser desfeito) */
  private committedAttrs: Attrs = { for: 1, agi: 1, vit: 1, int: 1, des: 1, sor: 1 };
  private committedPoints = 0;
  pet: PetDef | null = null;
  map!: MapDef;
  /** Estados do jogador */
  curseUntil = 0;
  poisonUntil = 0;
  private nextPoisonTick = 0;
  private nextPoisonFx = 0;
  private petSprite: Phaser.GameObjects.Sprite | null = null;
  private petAttackAt = 0;
  private darkness!: Phaser.GameObjects.Rectangle;

  /** Inimigos ativos neste frame e grade para achar os próximos rapidamente */
  private live: Enemy[] = [];
  private grid = new SpatialGrid<Enemy>(GRID_CELL);
  private nearBuf: Enemy[] = [];

  /** Uma tela de nível/classe está aberta */
  choosing = false;
  over = false;
  private spawnTimer = 0;
  /** Monstros da horda esperando para entrar (espalhados por vários quadros) */
  private hordeQueue: { def: EnemyDef; angle?: number }[] = [];
  private hitStopUntil = 0;
  /** Horda já avisada (contagem regressiva) */
  private hordeWarned = -1;
  private nextWaveAt = 60;
  /** Calendário de chefes: a cada 2 min, alternando mini-chefe e chefe */
  /** Chefes por nível: a cada 4 níveis, alternando mini-chefe e chefe */
  private miniDone = 0;
  private pendingMini = 0;
  private bossDone = 0;
  private pendingBoss = 0;
  /** Loja durante a partida a cada 10 níveis */
  private shopVisits = 0;
  private pendingShop = false;
  /** Zeny desta partida já guardado na conta ao usar a loja no meio da partida */
  zenyBanked = 0;
  private appliedEquip: Record<string, string | undefined> = {};
  private appliedStats: EquipStats[] = [];
  /** Brilho da arma mítica */
  private glowFx: Phaser.FX.Glow | null = null;
  private glowTween: Phaser.Tweens.Tween | null = null;
  private glowAura: Phaser.GameObjects.Image | null = null;
  private glowColor = 0;
  private appliedRefine = 0;
  private bossRound: Record<string, number> = {};
  private bossAIs: { update(dt: number): boolean }[] = [];
  /** Chefe vivo no momento (a barra de vida aparece no HUD) */
  boss: Enemy | null = null;
  /** Linhagem escolhida no nível 5 (null enquanto ainda é Aprendiz) */
  line: LineId | null = null;
  private shadow!: Phaser.GameObjects.Image;
  projectiles!: Projectiles;
  private invulnUntil = 0;
  private hurtUntil = 0;
  private frame = 0;
  private maxEnemies = 0;
  private minEnemies = 0;
  private qualityTimer = 0;
  private attackUntil = 0;
  private sparks!: Phaser.GameObjects.Particles.ParticleEmitter;
  /** Faíscas permitidas por frame (menos no celular) */
  private sparkBudget = 0;
  private sparkMax = 12;
  /** Decoração do chão: imagens por célula do mapa, reaproveitadas */
  private decor = new Map<number, Phaser.GameObjects.Image[]>();
  private decorPool: Phaser.GameObjects.Image[] = [];

  private bg!: Phaser.GameObjects.TileSprite;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>;
  private move = new Phaser.Math.Vector2();
  private joyOrigin: Phaser.Math.Vector2 | null = null;
  private joyVec = new Phaser.Math.Vector2();
  private joyBase!: Phaser.GameObjects.Arc;
  private joyKnob!: Phaser.GameObjects.Arc;

  constructor() {
    super('Game');
  }

  init(data?: { rift?: { node: RiftNode; frag: Fragment } }) {
    this.line = null;
    this.rift = data?.rift ?? null;
  }

  // ---------------------------------------------------------------- fendas (endgame)

  /** Partida de Fenda (endgame) ou null numa partida normal */
  rift: { node: RiftNode; frag: Fragment } | null = null;
  /** Abates na fenda e quantos enchem a barra (aí vem o guardião) */
  riftKills = 0;
  riftNeed = 0;
  private riftGuardian: Enemy | null = null;
  private riftDone = false;
  private riftEliteAt = 0;
  private riftStormAt = 0;
  /** Terra Seca: multiplicador da regeneração */
  private regenMult = 1;

  riftHas(m: ModId) {
    return !!this.rift?.frag.mods.includes(m);
  }

  /** Começo da fenda: tempo/ameaça avançados pelo tier e os modificadores do fragmento */
  private setupRift() {
    const { node, frag } = this.rift!;
    this.riftKills = 0;
    this.riftNeed = node.id === 'nucleo' ? 220 : Math.round(200 + node.tier * 25);
    this.riftGuardian = null;
    this.riftDone = false;
    this.elapsed = (60 + Math.min(16, node.tier) * 20) * 1000;
    this.nextWaveAt = this.elapsed / 1000 + 30;
    this.riftEliteAt = this.elapsed + 30000;
    this.riftStormAt = this.elapsed + 4000;
    this.regenMult = this.riftHas('semregen') ? 0.4 : 1;
    if (this.riftHas('maldito')) this.mods.dmgAll -= 0.2;
    if (this.riftHas('fragil')) this.changeAttr(() => { this.hpPct -= 0.25; });
    this.hp = this.stats.maxHp;
    const mods = frag.mods.map((m) => RIFT_MODS[m].name).join(' • ');
    this.time.delayedCall(400, () => this.events.emit('announce', `FENDA T${Math.min(16, node.tier)}: ${node.name.toUpperCase()}${mods ? `\n${mods}` : ''}`));
  }

  /** Raios da Tempestade do Vazio e elites de escolta */
  private updateRift() {
    if (!this.rift || this.riftDone) return;
    const T = Math.min(16, this.rift.node.tier);
    if (this.riftHas('elites') && this.elapsed >= this.riftEliteAt) {
      this.riftEliteAt = this.elapsed + 30000;
      this.spawnEnemy(ENEMIES.find((d) => d.elite)!, undefined, undefined, true);
    }
    if (this.riftHas('tempestade') && this.elapsed >= this.riftStormAt) {
      this.riftStormAt = this.elapsed + 2400;
      for (let k = 0; k < 2; k++) {
        const a = Math.random() * Math.PI * 2;
        const d = 40 + Math.random() * 200;
        const x = this.player.x + Math.cos(a) * d;
        const y = this.player.y + Math.sin(a) * d;
        this.fx.warnCircle(x, y, 60, 950, 0xb070ff);
        this.time.delayedCall(950, () => {
          this.fx.splash('fx-raio', x, y + 14, 1.25, 260, { originY: 1 });
          if (Phaser.Math.Distance.Between(x, y, this.player.x, this.player.y) < 66) this.hurtPlayer(20 * (1 + T * 0.18), true);
        });
      }
    }
  }

  /** Cada abate enche a barra da fenda; cheia, aparece o guardião */
  private riftProgress() {
    if (!this.rift || this.riftGuardian || this.riftDone) return;
    this.riftKills++;
    if (this.riftKills < this.riftNeed) return;
    const { node } = this.rift;
    const T = Math.min(16, node.tier) + (node.id === 'nucleo' ? 6 : 0);
    const extra = { hp: (1 + T * 0.6) * (this.riftHas('furia') ? 1.5 : 1), dmg: 1 + T * 0.12, enraged: this.riftHas('furia') };
    if (node.boss === 'zumbi' || node.boss === 'aranha') this.spawnMiniBoss(node.boss, extra);
    else this.spawnBoss(node.boss === 'arauto' ? 'lich' : node.boss, extra);
    this.riftGuardian = this.boss;
    const g = this.riftGuardian;
    if (g && node.boss === 'arauto') {
      g.def = { ...g.def, name: 'Arauto do Vazio', tint: 0xc080ff };
      g.restoreTint(this.elapsed);
      g.setScale(g.scaleX * 1.2);
      g.hp = g.maxHp = Math.ceil(g.maxHp * 3);
    }
    this.time.delayedCall(1800, () => this.events.emit('toast', 'O GUARDIÃO DA FENDA SURGIU! Derrote-o para fechar a fenda.', '#ff9ad0'));
  }

  /** Guardião derrotado: recompensas e tela de vitória */
  private riftComplete() {
    if (!this.rift || this.riftDone || this.over) return;
    this.riftDone = true;
    const { node, frag } = this.rift;
    const save = loadSave();
    const eg = save.endgame;
    const rewards = rollRewards(eg, node, frag);
    grantRewards(eg, node, rewards);
    this.saveChar(true);
    save.zeny += this.zenyRun;
    this.zenyBanked += this.zenyRun;
    this.zenyRun = 0;
    writeSave(save);
    this.choosing = true;
    this.scene.pause();
    this.scene.launch('RiftEnd', { node, frag, rewards, time: this.elapsed, kills: this.kills });
  }

  create() {
    const perf = isTouch(this) ? PERF.mobile : PERF.desktop;
    this.stats = { ...BASE_STATS };
    this.bonusAttrs = { for: 0, agi: 0, vit: 0, int: 0, des: 0, sor: 0 };
    this.attrs = { for: 1, agi: 1, vit: 1, int: 1, des: 1, sor: 1 };
    this.level = 1;
    // O HP máximo = (HP fixo + HP por nível) × (1 + VIT/100), como no clássico.
    // Somar no maxHp (classe, equipamento, cartas) mexe só na parte fixa.
    let flatHp = this.stats.maxHp;
    Object.defineProperty(this.stats, 'maxHp', {
      configurable: true, enumerable: true,
      get: () => this.effectiveHp(flatHp),
      set: (v: number) => { flatHp += v - this.effectiveHp(flatHp); },
    });
    this.hp = this.stats.maxHp;
    this.level = 1;
    this.xp = 0;
    this.xpNext = xpForLevel(1);
    this.classId = 'aprendiz';
    this.styleId = null;
    this.ascendancy = null;
    // bônus da classe inicial (ex.: magos começam com menos vida)
    for (const [k, v] of Object.entries(CLASSES[this.classId].statBonus) as [keyof Stats, number][]) this.stats[k] += v;
    this.hp = this.stats.maxHp;
    this.skills = new Map();
    this.passives = {};
    this.facing.set(1, 0);
    this.elapsed = 0;
    this.kills = 0;
    this.live = [];
    this.choosing = false;
    this.over = false;
    this.spawnTimer = 600;
    this.hordeQueue = [];
    this.hitStopUntil = 0;
    this.hordeWarned = -1;
    this.nextWaveAt = 60;
    this.miniDone = this.pendingMini = this.bossDone = this.pendingBoss = 0;
    this.shopVisits = 0;
    this.pendingShop = false;
    this.zenyBanked = 0;
    this.appliedEquip = {};
    this.glowFx = null;
    this.glowTween = null;
    this.glowAura = null;
    this.glowColor = 0;
    this.appliedRefine = 0;
    this.bossRound = {};
    this.boss = null;
    this.bossAIs = [];
    this.invulnUntil = 0;
    this.hurtUntil = 0;
    this.frame = 0;
    this.maxEnemies = perf.maxEnemies;
    this.minEnemies = perf.minEnemies;
    this.qualityTimer = 0;
    this.attackUntil = 0;
    this.sparkMax = isTouch(this) ? 6 : 12;
    this.decor = new Map();
    this.decorPool = [];
    this.mods = emptyMods();
    this.gear = null;
    this.playerRes = { fogo: 0, agua: 0, vento: 0, terra: 0 };
    this.attrs = { for: 1, agi: 1, vit: 1, int: 1, des: 1, sor: 1 };
    // sem pontos para distribuir: atributos vêm da árvore de progressão
    this.attrPoints = 0;
    this.passivePoints = 0;
    this.gemBag = [];
    this.gemXp = {};
    this.supBag = [];
    this.supLinks = {};
    this.supportXp = {};
    this.supCache = new Map();
    this.gemsFound = 0;
    this.gemsBought = 0;
    this.gemMeter = 0;
    this.gemNew = 0;
    this.jobCarry = 0;
    this.classChain = [];
    this.startLevel = 1;
    this.allocated = new Set(['origem']);
    this.ascPoints = 0;
    this.ascAlloc = new Set();
    this.ascSwaps = 0;
    this.pendingTechnique = false;
    this.cards = [];
    this.items = { asa: 0, pena: 0 };
    this.zenyRun = 0;
    this.jobLevel = 1;
    this.jobXp = 0;
    this.skillPoints = 0;
    this.passiveLv = {};
    this.dmgTakenRed = this.skillFlee = this.hpPct = 0;
    this.skillHit = this.critDmg = this.poisonChance = this.counterChance = this.berserk = this.recall = 0;
    this.spearDmg = this.vsMedium = this.mounted = 0;
    this.swordDmg = this.twoHandDmg = this.idleRegen = this.potionBonus = this.statusResist = this.fireUntil = this.fireBonus = 0;
    this.classPoints = 0;
    this.paidLv = {};
    this.committedAttrs = { ...this.attrs };
    this.committedPoints = this.attrPoints;
    this.pet = null;
    this.petSprite = null;
    this.curseUntil = this.poisonUntil = this.nextPoisonTick = 0;

    // progresso entre partidas: loja, refino, mascote e mapa escolhido
    const save = loadSave();
    this.map = MAPS.find((m) => m.id === (this.rift ? this.rift.node.map : save.map)) ?? MAPS[0];
    // campanha: ato ainda trancado para este personagem volta para o Ato I
    if (!this.rift && !actUnlocked(activeChar(save).acts, MAPS.indexOf(this.map))) this.map = MAPS[0];
    this.act = this.rift ? 0 : Math.max(0, MAPS.indexOf(this.map));
    this.resPenalty = this.rift ? RIFT_RES_PENALTY : actResPenalty(this.act);
    this.bonusAttrs = { for: 0, agi: 0, vit: 0, int: 0, des: 0, sor: 0 };
    this.applyEquipment(save.equip, save.refine);
    this.hp = this.stats.maxHp;

    const { width, height } = this.scale;
    this.bg = this.add.tileSprite(0, 0, width, height, this.map.ground).setOrigin(0).setScrollFactor(0).setDepth(-1e7);
    this.darkness = this.add.rectangle(0, 0, width, height, 0x05040a, this.map.darkness).setOrigin(0).setScrollFactor(0).setDepth(FX_DEPTH - 5);
    onResize(this, () => {
      this.bg.setSize(this.scale.width, this.scale.height);
      this.darkness.setSize(this.scale.width, this.scale.height);
    });

    this.fx = new Fx(this, perf.maxNumbers);
    const startTex = CLASSES[this.classId].texture;
    this.shadow = this.add.image(0, 0, 'fx-sombra').setAlpha(0.45);
    this.player = this.add.sprite(0, 0, startTex, 'idle0').setScale(heroScale(startTex));
    // equipamento visível no herói (chapéu, elmo, capa)
    this.gear = new GearLayers(this, this.player);
    this.gear.setEquip(this.appliedEquip);
    this.player.play(`${startTex}-idle`);
    this.updateWeaponGlow();
    this.projectiles = new Projectiles(this);
    this.sparks = this.add.particles(0, 0, 'fx-spark', {
      speed: { min: 70, max: 220 },
      lifespan: 280,
      scale: { start: 0.9, end: 0 },
      alpha: { start: 1, end: 0 },
      tint: [0xfff2b0, 0xffffff, 0xffd060],
      blendMode: 'ADD',
      emitting: false,
    }).setDepth(FX_DEPTH);
    this.cameras.main.startFollow(this.player, true, 0.15, 0.15);

    this.enemies = this.add.group({ classType: Enemy, maxSize: perf.maxEnemies });
    this.pickups = this.add.group({ classType: Pickup, maxSize: perf.maxPickups });

    const kb = this.input.keyboard!;
    this.cursors = kb.createCursorKeys();
    this.wasd = kb.addKeys('W,A,S,D') as typeof this.wasd;
    this.setupJoystick();

    this.addSkill(CLASSES[this.classId].grantsSkill!);
    if (save.pet && PETS[save.pet]) this.equipPet(save.pet, false);
    kb.on('keydown-Q', () => this.useWing());

    // Atalho de teste: L sobe um nível (só no modo de desenvolvimento)
    if (import.meta.env.DEV) kb.on('keydown-L', () => this.gainXp(this.xpNext - this.xp));

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.skills.forEach((s) => s.destroy());
      kb.removeAllListeners('keydown-L');
      kb.removeAllListeners('keydown-Q');
    });

    this.scene.launch('UI');
    // começo da partida: distribuir os 48 pontos iniciais
    // todos os atributos começam em 5 (antes vinham dos pontos iniciais)
    for (const a of ATTR_IDS) this.raiseAttr(a, 4);
    // personagem salvo: continua de onde parou
    this.char = activeChar(loadSave());
    this.restoreChar(this.char);
    this.saveTimer = 0;
    this.bossesKilled = 0;
    if (this.rift) this.setupRift();
    if (this.pendingTechnique) this.time.delayedCall(300, () => this.openLevelScreens());
  }

  /**
   * Hit-stop: o mundo quase para por alguns milissegundos nos golpes importantes
   * (chefe derrotado, golpe pesado recebido). Dá peso ao impacto.
   */
  hitStop(ms: number) {
    this.hitStopUntil = Math.max(this.hitStopUntil, this.time.now + ms);
  }

  /** Vibração curta no celular (quando o aparelho permite) */
  haptic(pattern: number | number[]) {
    if (!isTouch(this)) return;
    try {
      navigator.vibrate?.(pattern);
    } catch {
      /* sem vibração */
    }
  }

  update(_time: number, delta: number) {
    if (this.over || !this.cameras?.main) return;
    const dt = Math.min(delta, 50) * (this.time.now < this.hitStopUntil ? 0.08 : 1);
    this.elapsed += dt;
    this.frame++;
    this.sparkBudget = this.sparkMax;
    // personagem salvo a cada 5 s (e a agenda dos chefes por tempo, para personagens já altos)
    this.saveTimer += dt;
    if (this.saveTimer >= 5000) {
      this.saveTimer = 0;
      this.saveChar();
      this.checkSchedule();
    }
    if (this.frame % 8 === 1) this.updateDecor();

    this.collectEnemies();
    let alive = 0;
    for (const ai of this.bossAIs) if (ai.update(dt)) this.bossAIs[alive++] = ai;
    this.bossAIs.length = alive;
    this.updatePlayer(dt);
    this.updatePet(dt);
    this.skills.forEach((s) => {
      // habilidade de arma (lança, espadão, arco...) só funciona com a arma certa
      if (!this.skillUsable(s.id)) return;
      const m = this.supCache.get(s.id);
      if (!m) {
        s.update(dt);
        return;
      }
      // gemas de suporte: área, projéteis e velocidade só desta habilidade
      const area = this.stats.area;
      const casts = this.castCount;
      this.stats.area = area * m.area;
      this.projectiles.extraShots = m.shots;
      this.projectiles.extraPierce = m.pierce;
      s.update(dt * m.speed);
      this.stats.area = area;
      this.projectiles.extraShots = 0;
      this.projectiles.extraPierce = 0;
      // Eco Arcano: chance de repetir na hora
      if (m.echo && this.castCount > casts && Math.random() < m.echo) s.trigger();
    });
    this.updateGlowAura();
    this.projectiles.update(dt);
    this.updateEnemies(dt);
    this.updatePickups(dt);
    this.updateSpawner(dt);
    this.fx.update(dt);
    this.adaptQuality(dt);

    const cam = this.cameras.main;
    this.bg.setTilePosition(cam.scrollX, cam.scrollY);
  }

  /** Chamado pela espada: mostra a pose de ataque por um instante */
  /** Quantas vezes o jogador atacou (para o Eco Arcano saber que a habilidade foi lançada) */
  castCount = 0;

  playerAttacked() {
    this.castCount++;
    const tex = CLASSES[this.classId].texture;
    // herói em camadas: o movimento do ataque depende da arma (corte, estocada, arco ou magia)
    const w = this.weaponType();
    const fam = w === 'lanca' ? 'estocada' : w === 'arco' ? 'arco' : w === 'cajado' ? 'magia' : 'corte';
    const anim = this.anims.get(`${tex}-attack-${fam}`) ?? this.anims.get(`${tex}-attack`);
    if (anim) {
      // sprite com animação de ataque de verdade: toca ela inteira
      if (this.elapsed < this.attackUntil) return;
      this.player.play(anim.key);
      this.attackUntil = this.elapsed + anim.duration;
      return;
    }
    this.attackUntil = this.elapsed + 150;
  }

  private burst(x: number, y: number, n: number) {
    if (this.sparkBudget <= 0) return;
    const count = Math.min(n, this.sparkBudget);
    this.sparkBudget -= count;
    this.sparks.explode(count, x, y);
  }

  // ---------------------------------------------------------------- decoração do chão

  /**
   * Espalha tufos, flores, pedras, arbustos e cogumelos pelo mapa infinito.
   * Cada célula do mapa sempre recebe a mesma decoração (sorteio pela posição),
   * e só as células perto da câmera existem de fato.
   */
  private updateDecor() {
    const C = 200;
    const view = this.cameras.main.worldView;
    const x0 = Math.floor((view.x - C) / C);
    const x1 = Math.floor((view.right + C) / C);
    const y0 = Math.floor((view.y - C) / C);
    const y1 = Math.floor((view.bottom + C) / C);
    const key = (cx: number, cy: number) => (cx + 50000) * 100000 + (cy + 50000);

    for (const [k, imgs] of this.decor) {
      const cx = Math.floor(k / 100000) - 50000;
      const cy = (k % 100000) - 50000;
      if (cx < x0 || cx > x1 || cy < y0 || cy > y1) {
        for (const img of imgs) this.decorPool.push(img.setVisible(false));
        this.decor.delete(k);
      }
    }

    for (let cx = x0; cx <= x1; cx++) {
      for (let cy = y0; cy <= y1; cy++) {
        const k = key(cx, cy);
        if (this.decor.has(k)) continue;
        const rnd = cellRandom(cx, cy);
        const imgs: Phaser.GameObjects.Image[] = [];
        const put = (type: string, x: number, y: number, scale: number, depth?: number) => {
          const img = this.decorPool.pop() ?? this.add.image(0, 0, type);
          img.setTexture(type).setPosition(x, y).setScale(scale).setFlipX(rnd() < 0.5).setVisible(true).setAlpha(1).clearTint();
          // arbustos ficam "em pé" (o herói passa na frente ou atrás); o resto fica no chão
          img.setDepth(depth ?? (TALL_DECOR.has(type) ? y + 8 : -200000));
          imgs.push(img);
          return img;
        };
        // mancha suave no chão (quebra o piso liso e repetido)
        if (rnd() < 0.45) {
          const sw = 4 + rnd() * 5;
          put('fx-sombra', (cx + rnd()) * C, (cy + rnd()) * C, 1, -210000).setScale(sw, sw * (1.6 + rnd() * 1.4)).setAlpha(0.07 + rnd() * 0.06);
        }
        // moitas orgânicas: um ponto central com várias peças em volta (nada de "bolinhas" espalhadas)
        const clusters = rnd() < 0.35 ? 0 : rnd() < 0.75 ? 1 : 2;
        for (let q = 0; q < clusters; q++) {
          const mx = (cx + 0.15 + rnd() * 0.7) * C;
          const my = (cy + 0.15 + rnd() * 0.7) * C;
          const lead = pickWeighted(this.map.decor, rnd());
          const n = 3 + Math.floor(rnd() * 5);
          const spread = 18 + rnd() * 26;
          for (let j = 0; j < n; j++) {
            // a peça principal domina a moita; o resto vem da paleta do mapa (tufos, flores, pedrinhas)
            const type = j < 2 || rnd() < 0.45 ? lead : pickWeighted(this.map.decor, rnd());
            const a = rnd() * Math.PI * 2;
            const r = spread * Math.sqrt(rnd());
            const tall = TALL_DECOR.has(type);
            put(type, mx + Math.cos(a) * r * 1.5, my + Math.sin(a) * r * 0.8, (tall ? 0.42 : 0.36) + rnd() * 0.2);
          }
        }
        // às vezes uma peça solta (pedrinha, tufo)
        if (rnd() < 0.3) put(pickWeighted(this.map.decor, rnd()), (cx + rnd()) * C, (cy + rnd()) * C, 0.35 + rnd() * 0.15);
        this.decor.set(k, imgs);
      }
    }
  }

  /** Inimigos ativos perto de um ponto (usado pelas habilidades) */
  queryEnemies(x: number, y: number, r: number, out: Enemy[]): Enemy[] {
    return this.grid.query(x, y, r + MAX_ENEMY_RADIUS, out);
  }

  // ---------------------------------------------------------------- jogador

  private updatePlayer(dt: number) {
    const m = this.move.set(0, 0);
    if (this.cursors.left.isDown || this.wasd.A.isDown) m.x -= 1;
    if (this.cursors.right.isDown || this.wasd.D.isDown) m.x += 1;
    if (this.cursors.up.isDown || this.wasd.W.isDown) m.y -= 1;
    if (this.cursors.down.isDown || this.wasd.S.isDown) m.y += 1;
    if (m.lengthSq() === 0 && this.joyVec.lengthSq() > 0) m.copy(this.joyVec);

    const moving = (this.isMoving = m.lengthSq() > 0);
    if (moving) {
      m.normalize();
      this.facing.copy(m);
      if (m.x !== 0) this.player.setFlipX(m.x < 0);
      const slow = this.elapsed < this.curseUntil ? 0.6 : 1;
      const step = (this.stats.speed * slow * dt) / 1000;
      this.player.x += m.x * step;
      this.player.y += m.y * step;
    }
    // animação: pose de ataque por um instante, senão andando ou parado
    const tex = CLASSES[this.classId].texture;
    if (this.elapsed < this.attackUntil) {
      if (!this.anims.exists(`${tex}-attack`) && this.player.frame.name !== 'atk') {
        this.player.stop();
        this.player.setFrame('atk');
      }
    } else {
      const anim = `${tex}-${moving ? 'walk' : 'idle'}`;
      if (!this.player.anims.isPlaying || this.player.anims.currentAnim?.key !== anim) this.player.play(anim);
    }
    this.player.setDepth(this.player.y);
    this.gear?.update();
    // sombra no chão para os sprites que não têm sombra desenhada
    this.shadow.setVisible(needsShadow(tex)).setPosition(this.player.x, this.player.y + feetOffset(tex) - 2).setDepth(this.player.y - 1);

    if (this.elapsed < this.hurtUntil) this.player.setTintFill(0xff5555);
    else if (this.elapsed < this.curseUntil) this.player.setTint(0xb080ff);
    else if (this.elapsed < this.poisonUntil) this.player.setTint(0xa0ff8a);
    else this.player.clearTint();

    // veneno: perde vida aos poucos
    if (this.elapsed < this.poisonUntil && this.elapsed >= this.nextPoisonTick) {
      this.nextPoisonTick = this.elapsed + 1000;
      this.hp = Math.max(1, this.hp - 4);
      this.fx.number(this.player.x, this.player.y - 30, '-4', 0x7aff6a, true);
    }
    this.player.setAlpha(this.elapsed < this.invulnUntil ? 0.6 + 0.4 * Math.sin(this.elapsed / 30) : 1);

    // Aumentar Recuperação de HP: regenera mais parado
    const regen = (this.stats.regen + (this.isMoving ? 0 : this.idleRegen)) * this.regenMult;
    this.hp = Math.min(this.stats.maxHp, this.hp + (regen * dt) / 1000);
  }

  private onEnemyTouch(e: Enemy) {
    if (e.isStopped(this.elapsed)) return;
    // Contra-Ataque: bloqueia o golpe (sem dano) e revida com um golpe crítico
    if (this.counterChance && this.elapsed >= this.invulnUntil && Math.random() < this.counterChance) {
      this.invulnUntil = this.elapsed + PLAYER_IFRAMES;
      this.fx.ring(this.player.x, this.player.y, 22, 1.8, 220, 0xffa060, 0.6);
      this.fx.slash(this.player.x, this.player.y, Math.atan2(e.y - this.player.y, e.x - this.player.x), 70, 0xffa060);
      this.damageEnemy(e, (40 + this.level * 2) * this.stats.might * (1.5 + this.critDmg), 260, this.player.x, this.player.y, 'espada');
      return;
    }
    // monstro provocado bate 10% mais forte
    const el = this.rift && !(e.def.element in this.playerRes) ? RIFT_ELEM[this.map.id] : e.def.element;
    const hit = this.hurtPlayer(e.damage * (e.tauntUntil > this.elapsed ? 1.1 : 1), false, e.hit, el);
    // cogumelos podem envenenar
    if (hit && e.def.id === 'cogumelo' && Math.random() < 0.2) this.afflictPlayer('veneno', 3000);
  }

  /** Aplica maldição (lentidão) ou veneno no jogador; VIT dá chance de resistir */
  afflictPlayer(kind: 'maldicao' | 'veneno' | 'teia', ms: number) {
    if (Math.random() < Math.min(0.75, this.attr('vit') * ATTR_FX.vitResist + this.statusResist)) {
      this.fx.miss(this.player.x, this.player.y - 44);
      return;
    }
    if (kind === 'veneno') this.poisonUntil = this.elapsed + ms;
    else this.curseUntil = this.elapsed + ms;
    const msg = { maldicao: ['Amaldiçoado! (mais lento)', '#c8a0ff'], veneno: ['Envenenado!', '#9aff7a'], teia: ['Preso na teia! (mais lento)', '#f0e8d8'] }[kind];
    this.events.emit('toast', msg[0], msg[1]);
  }

  /** Dano no jogador (contato, ataques do chefe). `heavy` ignora parte da armadura. */
  /** Resistência efetiva a um elemento (até 75%) */
  resistance(e: string) {
    return e in this.playerRes ? Math.max(-0.75, Math.min(RES_CAP, this.playerRes[e as ResElem] - this.resPenalty)) : 0;
  }

  hurtPlayer(amount: number, heavy = false, monsterHit = 20, elem?: string): boolean {
    if (this.over || this.elapsed < this.invulnUntil) return false;
    // golpes de chefe sem elemento informado usam o elemento do chefe atual
    const el = elem ?? (heavy && this.boss ? BOSS_ELEM[this.boss.def.id] : undefined);
    if (el) {
      // Fendas: penetração reduz a resistência; Fúria Elemental aumenta o dano elemental
      const pen = this.rift && this.riftHas('penetracao') ? 0.15 : 0;
      amount *= (1 - Math.min(RES_CAP, this.resistance(el) - pen)) * (this.rift && this.riftHas('elemental') ? 1.3 : 1);
    }
    // ataques de chefe (avisados) só podem ser evitados pela esquiva perfeita; golpes comuns usam Flee
    const dodge = heavy ? this.perfectDodge() : this.evadeChance(monsterHit) + this.perfectDodge();
    if (Math.random() < dodge) {
      this.invulnUntil = this.elapsed + 250;
      this.fx.miss(this.player.x, this.player.y - 34);
      // Caçador de Sombras: some numa nuvem de sombra ao esquivar
      if (this.shadowFx) this.fx.anim('fx-cacador', ['fumaca0', 'fumaca1', 'fumaca2', 'fumaca3'], this.player.x, this.player.y - 18, 420, 0.55, { depth: this.player.y + 2, hold: 0.5 });
      return false;
    }
    if (Math.random() < this.mods.ignoreHit) {
      this.invulnUntil = this.elapsed + PLAYER_IFRAMES;
      this.fx.ring(this.player.x, this.player.y, 22, 1.6, 250, 0xc8c8ff, 0.5);
      return false;
    }
    // DEF dura (%) e DEF macia (VIT); ataques de chefe ignoram metade da DEF dura
    const dmg = Math.max(1, Math.round(amount * (1 - Math.min(0.6, this.dmgTakenRed)) * (1 - this.hardDef() * (heavy ? 0.5 : 1)) - this.softDef()));
    this.hp -= dmg;
    this.invulnUntil = this.elapsed + PLAYER_IFRAMES;
    this.hurtUntil = this.elapsed + 100;
    this.cameras.main.shake(heavy ? 140 : 90, heavy ? 0.008 : 0.004);
    this.fx.number(this.player.x, this.player.y - 30, `-${dmg}`, 0xff3a3a);
    if (heavy) {
      this.hitStop(70);
      this.haptic(40);
    }
    this.events.emit('player-hurt', heavy);
    if (this.hp <= 0) {
      if (this.items.pena > 0) this.revive();
      else this.gameOver();
    }
    return true;
  }

  // ---------------------------------------------------------------- fórmulas no estilo clássico

  private effectiveHp(flat: number) {
    return Math.round((flat + (this.level - 1) * ATTR_FX.hpPerLevel) * (1 + this.attr('vit') / 100) * (1 + this.hpPct));
  }

  /** Atq de status físico (corpo a corpo usa FOR, à distância usa DES) */
  physAtk(kind: 'melee' | 'ranged') {
    return kind === 'ranged'
      ? statusAtk(this.attr('des'), this.attr('for'), this.attr('sor'))
      : statusAtk(this.attr('for'), this.attr('des'), this.attr('sor'));
  }

  /** Atq de status pela VIT (habilidades de escudo e sagradas do Paladino) */
  vitAtk() {
    return statusAtk(this.attr('vit'), this.attr('for'), this.attr('sor'));
  }

  /** Atq de status da habilidade pelo atributo da arma (Lança AGI, Armadilha INT, Maça VIT...) */
  skillAtk(id: SkillId) {
    const [a, b] = skillScale(id);
    return statusAtk(this.attr(a), this.attr(b), this.attr('sor'));
  }

  matk(): [number, number] {
    return matkRange(this.attr('int'));
  }

  /** Bônus de dano dos atributos (Atq ou Matq ÷ 40) para cada tipo de dano */
  attrDamage(kind: 'melee' | 'ranged' | 'magic') {
    if (kind === 'magic') {
      const [a, b] = this.matk();
      return (a + b) / 2 / ATTR_FX.atkDiv;
    }
    return this.physAtk(kind) / ATTR_FX.atkDiv;
  }

  /** HIT do jogador: nível + DES + SOR/3 */
  hit() {
    return this.level + this.attr('des') + Math.floor(this.attr('sor') / 3) + this.skillHit;
  }

  /** Flee do jogador: nível + AGI + SOR/5 */
  flee() {
    return this.level + this.attr('agi') + Math.floor(this.attr('sor') / 5) + this.skillFlee;
  }

  /** Esquiva perfeita: 0,1% por ponto de SOR (desvia até de chefes) */
  perfectDodge() {
    return this.attr('sor') * 0.001;
  }

  /** Chance de o golpe de um monstro acertar o jogador */
  monsterHitChance(monsterHit: number) {
    return Phaser.Math.Clamp(ATTR_FX.hitBase + monsterHit - this.flee(), 5, 95) / 100;
  }

  /** Chance de esquivar de um monstro comum (Flee + bônus de equipamento e mascote) */
  evadeChance(monsterHit = 20) {
    return Math.min(0.95, 1 - this.monsterHitChance(monsterHit) + this.mods.evade);
  }

  critChance() {
    return Math.min(0.6, (1 + this.attr('sor') * 0.3) / 100 + this.mods.crit);
  }

  /** DEF dura: redução em % (equipamento e classe) */
  hardDef() {
    return Math.min(0.6, this.stats.armor * 0.02);
  }

  /** DEF macia: VIT/2, subtraída do dano */
  softDef() {
    return Math.floor(this.attr('vit') / 2);
  }

  /** Pena da Ressurreição: volta com metade da vida */
  private revive() {
    this.items.pena--;
    this.hp = this.stats.maxHp * 0.5;
    this.invulnUntil = this.elapsed + 2500;
    this.cameras.main.flash(600, 255, 255, 220);
    this.fx.ring(this.player.x, this.player.y, 30, 8, 600, 0xfff0a0, 0.6);
    for (const e of this.queryEnemies(this.player.x, this.player.y, 220, this.nearBuf).slice()) {
      if (e.active && !e.def.boss) this.damageEnemy(e, 0, 600, this.player.x, this.player.y);
    }
    this.events.emit('announce', 'A Pena da Ressurreição te trouxe de volta!');
  }

  /** Asa de Teletransporte: some e reaparece longe da horda */
  useWing() {
    if (this.over || this.items.asa <= 0 || this.choosing || !this.scene.isActive()) return;
    this.items.asa--;
    this.fx.ring(this.player.x, this.player.y, 20, 3, 300, 0x9fe6ff, 0.6);
    const a = Math.random() * Math.PI * 2;
    this.player.x += Math.cos(a) * 520;
    this.player.y += Math.sin(a) * 520;
    this.cameras.main.centerOn(this.player.x, this.player.y);
    this.invulnUntil = this.elapsed + 1200;
    this.fx.ring(this.player.x, this.player.y, 20, 3, 300, 0x9fe6ff, 0.6);
  }

  private setupJoystick() {
    // joystick virtual simples para celular: toque e arraste em qualquer lugar
    this.joyBase = this.add.circle(0, 0, 50, 0xffffff, 0.12).setScrollFactor(0).setDepth(FX_DEPTH + 10).setVisible(false);
    this.joyKnob = this.add.circle(0, 0, 22, 0xffffff, 0.35).setScrollFactor(0).setDepth(FX_DEPTH + 11).setVisible(false);
    // só o primeiro dedo controla (um segundo toque, num botão por exemplo, não mexe no joystick)
    let joyId = -1;
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (!p.wasTouch || this.joyOrigin) return;
      joyId = p.id;
      this.joyOrigin = new Phaser.Math.Vector2(p.x, p.y);
      this.joyBase.setPosition(p.x, p.y).setVisible(true);
      this.joyKnob.setPosition(p.x, p.y).setVisible(true);
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!this.joyOrigin || !p.isDown || p.id !== joyId) return;
      let dx = p.x - this.joyOrigin.x;
      let dy = p.y - this.joyOrigin.y;
      let d = Math.hypot(dx, dy);
      if (d < 8) {
        this.joyVec.set(0, 0);
        this.joyKnob.setPosition(p.x, p.y);
        return;
      }
      // joystick flutuante: passando do limite, a base vem atrás do dedo (virar é instantâneo)
      if (d > 60) {
        this.joyOrigin.x = p.x - (dx / d) * 60;
        this.joyOrigin.y = p.y - (dy / d) * 60;
        this.joyBase.setPosition(this.joyOrigin.x, this.joyOrigin.y);
        dx = p.x - this.joyOrigin.x;
        dy = p.y - this.joyOrigin.y;
        d = 60;
      }
      const len = Math.min(d, 50);
      this.joyVec.set(dx / d, dy / d);
      this.joyKnob.setPosition(this.joyOrigin.x + this.joyVec.x * len, this.joyOrigin.y + this.joyVec.y * len);
    });
    const release = (p: Phaser.Input.Pointer) => {
      if (p.id !== joyId) return;
      joyId = -1;
      this.joyOrigin = null;
      this.joyVec.set(0, 0);
      this.joyBase.setVisible(false);
      this.joyKnob.setVisible(false);
    };
    this.input.on('pointerup', release);
    this.input.on('pointerupoutside', release);
  }

  // ---------------------------------------------------------------- inimigos

  private collectEnemies() {
    this.live.length = 0;
    this.grid.clear();
    const all = this.enemies.getChildren() as Enemy[];
    for (let i = 0; i < all.length; i++) {
      const e = all[i];
      if (!e.active) continue;
      this.live.push(e);
      this.grid.insert(e);
    }
  }

  private updateEnemies(dt: number) {
    const px = this.player.x;
    const py = this.player.y;
    const s = dt / 1000;
    const cam = this.cameras.main;
    const farSq = (Math.hypot(cam.width, cam.height) * 0.9) ** 2;
    const sortDepth = this.frame % 3 === 0;
    const parity = this.frame & 1;
    const live = this.live;

    for (let i = 0; i < live.length; i++) {
      const e = live[i];
      if (!e.active) continue;
      const dx = px - e.x;
      const dy = py - e.y;
      const d2 = dx * dx + dy * dy;

      // inimigos que ficaram muito para trás reaparecem na frente do jogador
      if (d2 > farSq) {
        const p = this.ringPosition();
        e.setPosition(p.x, p.y);
        continue;
      }

      // contato com o jogador
      const touch = PLAYER_RADIUS + e.def.radius;
      if (d2 < touch * touch) this.onEnemyTouch(e);

      // afastamento entre inimigos: metade deles por frame, alternando
      if ((i & 1) === parity) this.computeSeparation(e);

      if (e.hasStatus) this.tickStatus(e);
      if (this.elapsed > e.knockUntil) {
        if (e.isStopped(this.elapsed)) {
          e.vx = e.vy = 0;
        } else {
          const d = Math.sqrt(d2) || 1;
          const speed = e.speed * (e.statusUntil.envenenado > this.elapsed ? STATUS.envenenado.slow! : 1) * (e.statusUntil.lento > this.elapsed ? STATUS.lento.slow! : 1);
          e.vx = (dx / d) * speed + e.sepX;
          e.vy = (dy / d) * speed + e.sepY;
        }
      }
      if (!e.active) continue;
      e.x += e.vx * s;
      e.y += e.vy * s;
      e.setFlipX(dx < 0);
      e.syncShadow();
      if (sortDepth) e.setDepth(e.y);
      if (e.flashUntil && this.elapsed > e.flashUntil) {
        e.restoreTint(this.elapsed);
        e.flashUntil = 0;
      }
    }
  }

  /** Empurra o inimigo para longe dos vizinhos para eles não se empilharem */
  private computeSeparation(e: Enemy) {
    // busca só no raio dos monstros comuns (o chefe, bem maior, é tratado à parte logo abaixo)
    const near = this.grid.query(e.x, e.y, e.def.radius + COMMON_MAX_RADIUS, this.nearBuf);
    let sx = 0;
    let sy = 0;
    let overlaps = 0;
    for (let j = 0; j < near.length && overlaps < 12; j++) {
      const o = near[j];
      if (o === e) continue;
      const dx = e.x - o.x;
      const dy = e.y - o.y;
      const min = e.def.radius + o.def.radius;
      const d2 = dx * dx + dy * dy;
      if (d2 >= min * min) continue;
      overlaps++;
      if (d2 < 0.01) {
        sx += Math.random() - 0.5;
        sy += Math.random() - 0.5;
        continue;
      }
      const d = Math.sqrt(d2);
      const push = (min - d) / min;
      sx += (dx / d) * push;
      sy += (dy / d) * push;
    }
    // os monstros comuns também se afastam do chefe (que tem raio maior)
    const b = this.boss;
    if (b && b !== e && b.active && !e.def.boss && !e.def.miniboss) {
      const dx = e.x - b.x;
      const dy = e.y - b.y;
      const min = e.def.radius + b.def.radius;
      const d2 = dx * dx + dy * dy;
      if (d2 < min * min && d2 > 0.01) {
        const d = Math.sqrt(d2);
        sx += (dx / d) * ((min - d) / min) * 2;
        sy += (dy / d) * ((min - d) / min) * 2;
      }
    }
    // elites quase não são empurrados
    const strength = e.def.elite ? 20 : 140;
    e.sepX = sx * strength;
    e.sepY = sy * strength;
  }

  /** Luta contra um chefe (não conta o mini-chefe): menos monstros, mas mais fortes */
  get bossFight() {
    return !!this.boss && this.boss.active && !!this.boss.def.boss;
  }

  private updateSpawner(dt: number) {
    const t = this.elapsed / 1000;
    const fight = this.bossFight;
    // monstros na fila (hordas e levas): até 8 por quadro, para o jogo não engasgar
    for (let n = 0; n < 8 && this.hordeQueue.length; n++) {
      const h = this.hordeQueue.shift()!;
      const p = this.ringPosition(h.angle ?? this.spawnAngle());
      this.spawnEnemy(h.def, p.x, p.y);
    }
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      // depois dos 4:00 os monstros vêm em maior número
      const lateMin = Math.max(0, t - HARD_FROM) / 60;
      this.spawnTimer = Math.max(lateMin > 0 ? 110 : 160, 1000 - t * 2.8) * (fight ? 1.8 : 1);
      let batch = 1 + Math.floor(t / 45) + Math.floor(lateMin * 1.5);
      // na luta contra o chefe: cerca de um terço dos monstros, e no máximo 35% do limite na tela
      if (fight) {
        batch = Math.max(1, Math.round(batch * 0.6));
        if (this.enemies.countActive(true) >= this.maxEnemies * 0.35) batch = 0;
      }
      for (let i = 0; i < batch; i++) this.hordeQueue.push({ def: this.pickEnemy(t) });
    }

    // durante a luta contra o chefe não vêm hordas (a próxima espera a luta acabar)
    if (fight && t >= this.nextWaveAt - 15) this.nextWaveAt = t + 15;

    // aviso da horda: contagem de 3 segundos antes (o jogador se prepara)
    if (!fight && t >= this.nextWaveAt - 3 && this.hordeWarned !== this.nextWaveAt) {
      this.hordeWarned = this.nextWaveAt;
      this.events.emit('horde-warn', 3);
      this.haptic([30, 80, 30]);
    }
    // a cada minuto, uma horda cerca o jogador
    if (t >= this.nextWaveAt) {
      this.nextWaveAt += 60;
      const common = ENEMIES.filter((d) => !d.elite && t >= d.from);
      const def = common[common.length - 1];
      const count = (24 + Math.floor(t / 30) * 2 + Math.floor(Math.max(0, t - HARD_FROM) / 60) * 8) * (this.riftHas('horda') ? 2 : 1);
      // a horda entra aos poucos (até 8 por quadro) para não engasgar o jogo
      for (let i = 0; i < count; i++) this.hordeQueue.push({ def, angle: (i / count) * Math.PI * 2 });
      const elite = ENEMIES.find((d) => d.elite)!;
      if (t >= 300) this.spawnEnemy(elite);
      {
        const horde = t >= 300 ? 'Uma horda e um Cavaleiro Negro se aproximam!' : 'Uma horda se aproxima!';
        if (Math.floor(t) >= HARD_FROM && Math.floor(t) < HARD_FROM + 60) this.events.emit('toast', 'A partir de agora os monstros vêm em maior número!', '#ff9a7a');
        this.events.emit('announce', `${horde}\nAmeaça ${threatLevel(t)}: os monstros ficaram mais fortes`);
      }
    }

    this.updateRift();
    // mini-chefe a cada 10 níveis e chefe a cada 20 (nas fendas só aparece o guardião)
    if (!this.choosing && !this.rift) {
      if (this.pendingMini > 0) {
        this.pendingMini--;
        this.spawnMiniBoss(MINI_ROTATION[this.miniDone % MINI_ROTATION.length]);
        this.miniDone++;
      }
      const bossAlive = !!this.boss && this.boss.active && !!this.boss.def.boss;
      if (this.pendingBoss > 0 && !bossAlive) {
        this.pendingBoss--;
        this.spawnBoss(BOSS_ROTATION[this.bossDone % BOSS_ROTATION.length]);
        this.bossDone++;
      }
    }
  }

  /**
   * Cada vez que o mesmo chefe nasce de novo, dobra vida, dano e velocidade
   * (2ª vez x2, 3ª x4, 4ª x8...). A velocidade para em x4 para continuar dando para fugir dele.
   */
  private powerUpBoss(e: Enemy, round: number) {
    if (round <= 0) return;
    const m = 2 ** round;
    e.hp = e.maxHp = Math.ceil(e.maxHp * m);
    e.damage = Math.round(e.damage * m);
    // as IAs leem a velocidade da ficha do chefe a cada quadro: a cópia já vem acelerada
    e.def = { ...e.def, speed: e.def.speed * Math.min(m, 4) };
    e.speed = e.def.speed;
  }

  /**
   * Nota do equipamento (0 a 1): soma das 8 vagas pela raridade do item
   * (comum 0,4 • lendário 0,8 • épico ou raro de chefe 1 • mítico 1,2), dividida por 8.
   */
  gearScore() {
    const equip = loadSave().equip as Record<string, string | undefined>;
    let sum = 0;
    for (const id of Object.values(equip)) {
      const it = equipById(id);
      if (!it) continue;
      sum += it.glow ? 1.2 : it.affix === 'raro' ? 1.1 : it.drop || it.epic ? 1 : it.legend || it.affix ? 0.8 : 0.4;
    }
    return Math.min(1, sum / 8);
  }

  /** Quanto do dano atravessa a Barreira Ossária (3% sem itens ... 100% com equipamento completo) */
  lichBarrier = 1;

  /** Campanha concluída (Ato IV): libera as Fendas e dá os primeiros fragmentos */
  private unlockRifts() {
    const save = loadSave();
    if (save.endgame.unlocked) return;
    save.endgame.unlocked = true;
    for (let i = 0; i < 3; i++) save.endgame.fragments.push(rollFragment(1));
    writeSave(save);
    this.time.delayedCall(3000, () => this.events.emit('announce', 'AS FENDAS SE ABRIRAM!\nEndgame no menu: Fendas (3 fragmentos de tier 1). Resistências -60% lá dentro!'));
  }

  /** Quantas vezes esse chefe já apareceu (cada volta fica mais forte) */
  private nextRound(id: string) {
    const r = this.bossRound[id] ?? 0;
    this.bossRound[id] = r + 1;
    return r;
  }

  private spawnMiniBoss(id: 'zumbi' | 'aranha' = 'zumbi', extra?: { hp: number; dmg: number; enraged: boolean }) {
    const round = this.nextRound(id);
    const def = id === 'aranha' ? ARANHA : ZUMBI;
    const p = this.ringPosition();
    const e = this.spawnEnemy(def, p.x, p.y, true);
    if (!e) return;
    this.powerUpBoss(e, round);
    if (extra) {
      e.hp = e.maxHp = Math.ceil(e.maxHp * extra.hp);
      e.damage = Math.round(e.damage * extra.dmg);
    }
    this.bossAIs.push(id === 'aranha' ? new SpiderAI(this, e, round ? 0.75 : 1) : new ZombieAI(this, e, round ? 0.7 : 1));
    if (!this.boss || !this.boss.active) this.boss = e;
    this.cameras.main.shake(250, 0.005);
    const name = id === 'aranha' ? 'A Rainha Magmática saiu do ninho!' : 'Um Carniçal faminto surgiu!';
    this.events.emit('announce', round ? `${def.name} voltou ${2 ** round}x mais forte! (${round + 1}ª vez)` : name);
  }

  private spawnBoss(id: 'bafome' | 'minotauro' | 'lich', extra?: { hp: number; dmg: number; enraged: boolean }) {
    const round = this.nextRound(id);
    const def = id === 'bafome' ? BAFOME : id === 'minotauro' ? MINOTAURO : LICH;
    const p = this.ringPosition();
    const e = this.spawnEnemy(def, p.x, p.y, true);
    if (!e) return;
    // da 2ª vez em diante: muito mais forte, já em fúria, ataques mais fortes e seguidos
    this.powerUpBoss(e, round);
    // força base dos ataques de cada chefe (o Lorde Ossário é o mais perigoso)
    const base = { bafome: 1.4, minotauro: 1.5, lich: 2.4 }[id];
    const power = { dmg: base * 2 ** round * (extra?.dmg ?? 1), cd: Math.max(0.5, 1 - round * 0.3), enraged: round > 0 || !!extra?.enraged };
    if (extra) {
      e.hp = e.maxHp = Math.ceil(e.maxHp * extra.hp);
      e.damage = Math.round(e.damage * extra.dmg);
    }
    this.boss = e;
    this.clearForBoss();
    this.bossAIs.push(id === 'bafome' ? new BafomeAI(this, e, power) : id === 'minotauro' ? new MinotaurAI(this, e, power) : new LichAI(this, e, power));
    this.cameras.main.shake(500, 0.008);
    const flash = { bafome: [80, 0, 90], minotauro: [120, 60, 20], lich: [30, 140, 70] }[id];
    this.cameras.main.flash(300, flash[0], flash[1], flash[2]);
    const name = { bafome: 'O BAFOME DESPERTOU!', minotauro: 'O MINOTAURO BRUTAL CHEGOU!', lich: 'O LORDE OSSÁRIO ERGUEU-SE DAS SOMBRAS!' }[id];
    this.events.emit('announce', round ? `${name}\nVOLTOU ${2 ** round}x MAIS FORTE! Desvie dos ataques!` : name);
    if (id === 'lich') {
      // equipamento completo (nota 0,9+) atravessa tudo; sem itens, só 3%
      this.lichBarrier = Phaser.Math.Clamp((this.gearScore() - 0.3) / 0.6, 0.03, 1);
      const pct = Math.round(this.lichBarrier * 100);
      this.time.delayedCall(2600, () => this.events.emit('announce', pct >= 100
        ? 'Seu equipamento atravessa a Barreira Ossária!'
        : `BARREIRA OSSÁRIA: só ${pct}% do seu dano passa.\nEquipamento completo (épico, raro de chefe ou mítico) atravessa tudo.`));
    }
  }

  /** O chefe chegou: 70% dos monstros comuns fogem (sem drop), menos os colados no jogador */
  private clearForBoss() {
    const p = this.player;
    for (const e of this.enemies.getChildren() as Enemy[]) {
      if (!e.active || e.def.boss || e.def.miniboss || e.def.elite) continue;
      if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 < 100 * 100 || Math.random() > 0.7) continue;
      this.fx.ring(e.x, e.y, e.def.radius, 1.5, 250, 0x2a1a3a, 0.4);
      e.kill();
    }
    this.time.delayedCall(2600, () => this.events.emit('toast', 'Os monstros recuaram... os que ficaram estão mais fortes!', '#ff9a7a'));
  }

  /** Poeira no chão (golpes pesados) */
  dust(x: number, y: number) {
    this.fx.ring(x, y, 18, 4, 450, 0xc8a070, 0.45);
    this.fx.ring(x, y, 10, 6, 600, 0xe8d0a0, 0.25);
    this.burst(x, y, 8);
  }

  private pickEnemy(t: number): EnemyDef {
    const pool = ENEMIES.filter((d) => t >= d.from);
    const w = (d: EnemyDef) => d.weight * (this.map.weights[d.id] ?? 1);
    const total = pool.reduce((s, d) => s + w(d), 0);
    let r = Math.random() * total;
    for (const d of pool) {
      r -= w(d);
      if (r <= 0) return d;
    }
    return pool[0];
  }

  /**
   * Direção em que um monstro nasce: metade das vezes à frente de quem está andando
   * (o jogador não fica fugindo para um campo vazio), senão em qualquer direção.
   */
  private spawnAngle() {
    if (this.isMoving && Math.random() < 0.5) return Math.atan2(this.facing.y, this.facing.x) + (Math.random() - 0.5) * 1.8;
    return Math.random() * Math.PI * 2;
  }

  /** Ponto logo fora da borda da tela, na direção `angle` a partir do jogador */
  private ringPosition(angle?: number) {
    const cam = this.cameras.main;
    const a = angle ?? Math.random() * Math.PI * 2;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    // distância até a borda do retângulo visível (funciona deitado e em pé)
    const toEdge = Math.min(
      Math.abs(cos) > 1e-6 ? cam.width / 2 / Math.abs(cos) : Infinity,
      Math.abs(sin) > 1e-6 ? cam.height / 2 / Math.abs(sin) : Infinity,
    );
    const r = toEdge + 60;
    return { x: this.player.x + cos * r, y: this.player.y + sin * r };
  }

  private spawnEnemy(def: EnemyDef, x?: number, y?: number, force = false): Enemy | null {
    if (!force && this.enemies.countActive(true) >= this.maxEnemies) return null;
    if (x === undefined || y === undefined) ({ x, y } = this.ringPosition(this.spawnAngle()));
    let e = this.enemies.get(x, y) as Enemy | null;
    if (!e && force) {
      // chefe com o grupo cheio: reaproveita o primeiro inimigo comum
      e = (this.enemies.getChildren() as Enemy[]).find((o) => !o.def?.boss) ?? null;
    }
    if (!e) return null;
    const t = this.elapsed / 1000;
    // chefes não ganham velocidade extra (já têm ataques próprios)
    // chefes e mini-chefes crescem na metade do ritmo (já têm muita vida e ataques próprios)
    const ts = def.boss || def.miniboss ? t / 2 : t;
    const boss = def.boss || def.miniboss;
    // Fendas: o nível da área vem do tier (T1 = 65 ... T16 = 80), não do nível do personagem
    const areaLv = this.rift ? riftAreaLevel(this.rift.node.tier) : this.level;
    const lv = boss ? { hp: 1, dmg: 1, speed: 0 } : levelScale(areaLv);
    // na luta contra um chefe, os monstros comuns que aparecem são mais fortes
    const fortify = !boss && this.bossFight;
    e.spawn(def, x, y, hpScale(ts) * lv.hp * (fortify ? 2 : 1), dmgScale(ts) * lv.dmg * (fortify ? 1.5 : 1), def.boss ? 1 : speedScale(t) + lv.speed);
    // fendas: monstros comuns mais fortes pelo tier e pelos modificadores
    if (this.rift && !boss) {
      const T = Math.min(22, this.rift.node.tier + (this.rift.node.id === 'nucleo' ? 5 : 0));
      e.hp = e.maxHp = Math.ceil(e.maxHp * (1 + T * 0.45) * (this.riftHas('robustos') ? 1.6 : 1));
      e.damage = Math.round(e.damage * (1 + T * 0.12) * (this.riftHas('brutais') ? 1.4 : 1));
      if (this.riftHas('veloz')) e.speed *= 1.3;
    }
    // campanha: atos mais avançados têm monstros comuns mais fortes
    if (!this.rift && !boss && this.act > 0) {
      const a = actScale(this.act);
      e.hp = e.maxHp = Math.ceil(e.maxHp * a.hp);
      e.damage = Math.round(e.damage * a.dmg);
    }
    // nível do monstro: define o acerto (HIT) e a esquiva (Flee)
    // (antes subia +2 por minuto e +2 por nível do jogador: no fim da partida os físicos erravam quase tudo)
    const mlv = (def.lv ?? 1) + Math.floor(t / 60) + Math.floor(Math.max(0, areaLv - 7) * 0.6);
    e.mlv = mlv;
    // esquiva: ágeis esquivam mais; chefes são grandes e esquivam menos
    e.flee = Math.round(mlv * (def.agile ? 1.2 : 0.6) * (boss ? 0.7 : 1));
    e.hit = Math.round(mlv + 20);
    e.setDepth(y);
    return e;
  }

  /** Servos invocados por chefes (ignoram o limite de inimigos) */
  spawnMinion(def: EnemyDef, x: number, y: number) {
    const e = this.spawnEnemy(def, x, y, true);
    if (e) this.fx.ring(x, y, 20, 2.5, 300, 0x6a1a7a, 0.5);
  }

  /** Os `n` inimigos mais próximos de (x, y), até `maxDist` */
  nearestEnemies(x: number, y: number, n: number, maxDist: number): Enemy[] {
    const maxSq = maxDist * maxDist;
    const found: { e: Enemy; d: number }[] = [];
    for (const e of this.live) {
      if (!e.active) continue;
      const d = (e.x - x) ** 2 + (e.y - y) ** 2;
      if (d > maxSq) continue;
      if (found.length < n) {
        found.push({ e, d });
        found.sort((a, b) => a.d - b.d);
      } else if (d < found[found.length - 1].d) {
        found[found.length - 1] = { e, d };
        found.sort((a, b) => a.d - b.d);
      }
    }
    return found.map((f) => f.e);
  }

  /** Explosão em área: fere todos os inimigos no raio (bola de fogo, meteoro) */
  explode(x: number, y: number, radius: number, damage: number, knockback: number, color: number, src?: SkillId) {
    // magias de fogo: explosão desenhada; o resto: onda colorida
    if (src === 'fogo' || src === 'meteoro') this.fx.splash('fx-explosao', x, y, (radius * 2.1) / 93, 320, { grow: true });
    else this.fx.ring(x, y, radius * 0.35, 2.8, 260, color, 0.55);
    this.burst(x, y, 6);
    const hits = this.queryEnemies(x, y, radius, this.nearBuf).slice();
    for (const e of hits) {
      if (e.active && (e.x - x) ** 2 + (e.y - y) ** 2 <= (radius + e.def.radius) ** 2) {
        this.damageEnemy(e, damage, knockback, x, y, src);
      }
    }
  }

  /** Aplica dano a um inimigo (usado por todas as habilidades) */
  damageEnemy(e: Enemy, amount: number, knockback: number, fromX: number, fromY: number, src?: SkillId) {
    if (!e.active) return;
    if (amount > 0) {
      // ---- fórmula de dano: atributos, elemento, raça, tamanho, refino, nível de classe e crítico
      const sk = src ? SKILLS[src] : null;
      const sup = src ? this.supCache.get(src) : undefined;
      let mult = (1 + this.mods.dmgAll) * (1 + (this.jobLevel - 1) * 0.02);
      let elemMult = 1;
      const crit = Math.random() < this.critChance() + (sup?.crit ?? 0);
      // magia e habilidades pela VIT (escudo e sagradas) nunca erram
      if (sk && sk.kind !== 'magic' && !sk.stat && !crit) {
        const chance = Phaser.Math.Clamp(ATTR_FX.hitBase + this.hit() - e.flee, 5, 95) / 100;
        if (Math.random() > chance) {
          this.fx.miss(e.x, e.y - 24);
          return;
        }
      }
      if (sk) {
        // Matq varia entre o mínimo e o máximo da INT
        const attrBonus = sk.kind === 'magic'
          ? Phaser.Math.Between(...this.matk()) / ATTR_FX.atkDiv
          : this.skillAtk(sk.id) / ATTR_FX.atkDiv;
        mult *= 1 + attrBonus + this.mods.kindDmg[sk.kind];
        elemMult = elementMult(sk.element, e.def.element);
        mult *= elemMult * (1 + (this.mods.elemDmg[sk.element] ?? 0));
        mult *= sk.sizeMod?.[e.def.size] ?? 1;
        // equilíbrio entre classes (Cavaleiro e Arqueiro sobem para perto do Mago)
        mult *= sk.power ?? 1;
        // Perícia com Lança (montado rende 25% a mais)
        if (sk.spear && this.spearDmg) mult *= 1 + this.spearDmg * (this.mounted > 0 ? 1.25 : 1);
        if (sk.sword && this.swordDmg) mult *= 1 + this.swordDmg;
        if (sk.twoHand && this.twoHandDmg) mult *= 1 + this.twoHandDmg;
        if (sup) mult *= sup.dmg * (1 + (sk.element !== 'neutro' ? sup.elemDmg : 0));
      }
      mult *= 1 + (this.mods.raceDmg[e.def.race] ?? 0);
      if (this.vsMedium && e.def.size === 'medio') mult *= 1 + this.vsMedium;
      // Provocar: o monstro provocado recebe mais dano
      if (e.tauntUntil > this.elapsed) mult *= 1 + e.tauntDef;
      // Impacto Explosivo: golpes com fogo por alguns segundos
      if (this.elapsed < this.fireUntil) mult *= 1 + this.fireBonus;
      if (crit) mult *= 1.5 + this.critDmg + (sup?.critDmg ?? 0);
      // Fúria: dano extra com menos da metade do HP
      if (this.berserk && this.hp < this.stats.maxHp / 2) mult *= 1 + this.berserk;
      if (e.blocking) mult *= 0.2;
      // Barreira Ossária: o Lorde Ossário só recebe o dano completo de quem está com equipamento completo;
      // e, sendo um mago morto-vivo, resiste a magia (-50%)
      if (e.def.id === 'lich') mult *= this.lichBarrier * (sk?.kind === 'magic' ? 0.5 : 1);
      const dmg = Math.max(1, Math.round(amount * mult * Phaser.Math.FloatBetween(0.9, 1.1)));
      e.hp -= dmg;
      e.setTintFill(0xffffff);
      e.flashUntil = this.elapsed + 70;
      // cor do número: crítico em dourado, fraqueza em laranja, resistência em cinza
      const color = crit ? 0xffd23b : elemMult > 1 ? 0xffa040 : elemMult < 1 ? 0x9a9a9a : 0xffffff;
      this.fx.number(e.x, e.y - 20, crit ? `${dmg}!` : `${dmg}`, color);
      this.burst(e.x, e.y, crit ? 5 : 2);

      // estados alterados
      if (e.hp > 0) {
        if (sk?.kind === 'ranged' && this.poisonChance && Math.random() < this.poisonChance) this.applyStatus(e, 'envenenado', dmg);
        if (sk?.status && Math.random() < sk.status.chance + (sk.statusPerLv ?? 0) * ((this.skills.get(sk.id)?.level ?? 1) - 1)) this.applyStatus(e, sk.status.id, dmg);
        // Golpe Fulminante: atordoa a partir do Nv 6
        const bashLv = sk?.id === 'fulminante' ? this.skills.get('fulminante')!.level : 0;
        if (bashLv >= 6 && Math.random() < 0.1 + 0.05 * (bashLv - 6)) this.applyStatus(e, 'atordoado', dmg);
        if (this.mods.freezeChance && Math.random() < this.mods.freezeChance) this.applyStatus(e, 'congelado', dmg);
        if (sup) for (const st of sup.status) if (Math.random() < st.chance) this.applyStatus(e, st.id, dmg);
      }
    }

    if (e.hp <= 0) {
      this.killEnemy(e);
      return;
    }
    const kb = knockback * e.def.knockback;
    if (kb > 0) {
      const a = Math.atan2(e.y - fromY, e.x - fromX);
      e.vx = Math.cos(a) * kb;
      e.vy = Math.sin(a) * kb;
      e.knockUntil = this.elapsed + 120;
    }
  }

  /** Aplica um estado alterado num inimigo (chefes sofrem bem menos com os que paralisam) */
  applyStatus(e: Enemy, id: StatusId, hitDamage: number) {
    const st = STATUS[id];
    // nuvem de veneno ao envenenar (só quando o inimigo ainda não estava envenenado)
    // (efeito opcional: no máximo 1 a cada 150 ms e só com folga no limite de animações)
    if (id === 'envenenado' && e.statusUntil.envenenado <= this.elapsed && this.elapsed >= this.nextPoisonFx && this.fx.animCount < 24) {
      this.nextPoisonFx = this.elapsed + 150;
      this.fx.anim('fx-cacador', ['veneno0', 'veneno1', 'veneno2'], e.x, e.y - e.def.radius - 6, 900, 0.32 * Math.max(1, e.def.radius / 14), { loop: 2, hold: 0.6 });
    }
    const dur = st.stops && (e.def.boss || e.def.elite) ? st.duration * 0.25 : st.duration;
    e.statusUntil[id] = Math.max(e.statusUntil[id], this.elapsed + dur);
    if (st.dot) e.statusDot[id] = Math.max(e.statusDot[id], Math.max(1, Math.round(hitDamage * st.dot)));
    if (!e.hasStatus) e.nextDot = this.elapsed + 500;
    e.hasStatus = true;
    if (!e.flashUntil) e.restoreTint(this.elapsed);
  }

  /** Dano contínuo dos estados e fim dos estados */
  private tickStatus(e: Enemy) {
    const now = this.elapsed;
    if (now < e.nextDot) return;
    e.nextDot = now + 500;
    let active = false;
    let total = 0;
    let color = 0xffffff;
    for (const id of ['queimando', 'envenenado', 'sangrando', 'atordoado', 'congelado', 'lento'] as StatusId[]) {
      if (e.statusUntil[id] <= now) continue;
      active = true;
      if (STATUS[id].dot) {
        total += e.statusDot[id];
        color = STATUS[id].tint;
      }
    }
    if (total > 0) {
      e.hp -= total;
      this.fx.number(e.x + 10, e.y - 8, `${total}`, color, true);
      if (e.hp <= 0) {
        this.killEnemy(e);
        return;
      }
    }
    if (!active) {
      e.hasStatus = false;
      for (const id of Object.keys(e.statusDot) as StatusId[]) e.statusDot[id] = 0;
    }
    if (!e.flashUntil) e.restoreTint(now);
  }

  private killEnemy(e: Enemy) {
    const { x, y } = e;
    const def = e.def;
    if (this.rift && e === this.riftGuardian) this.time.delayedCall(1600, () => this.riftComplete());
    e.kill();
    this.kills++;
    this.fx.ring(x, y, def.radius, 1.8, 200, 0xffffff, 0.5);
    this.burst(x, y, def.elite || def.boss ? 12 : 4);
    if (def.miniboss) {
      // mini-chefe: queda animada, gemas, zeny e chance de carta
      if (this.boss === e) this.boss = null;
      const corpse = this.add.sprite(x, y, def.texture).setScale(e.scaleX).setFlipX(e.flipX).setDepth(y).play(`${def.texture}-die`);
      // a aranha não tem quadro de morte: cai de pernas para o ar, escurecida
      if (def.id === 'aranha') this.time.delayedCall(600, () => corpse.active && corpse.setFlipY(true).setTint(0x6a4a40));
      this.tweens.add({ targets: corpse, alpha: 0, delay: 1600, duration: 600, onComplete: () => corpse.destroy() });
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        this.dropPickup('xp', Math.ceil(def.xp / 5), x + Math.cos(a) * 30, y + Math.sin(a) * 30);
      }
      this.dropPickup('zeny', 25 + Math.floor(Math.random() * 30), x, y + 20);
      if (Math.random() < 0.35) this.dropPickup('carta', 0, x + 24, y, def.id);
      if (this.usesTree()) this.dropPickup('gema', 0, x - 24, y);
      if (!this.rift && this.act >= 2 && Math.random() < 0.5) this.dropAffixItem(x + 24, y - 20);
      this.rollRare(def.id, x, y);
      this.gainJob(15);
      this.events.emit('toast', `${def.name} derrotada!`.replace('Carniçal derrotada', 'Carniçal derrotado'), '#9aff8a');
      this.hitStop(120);
      this.haptic(60);
      this.time.delayedCall(700, () => this.magnetAllXp());
      return;
    }
    if (def.boss) {
      // chefe derrotado: animação de morte, chuva de gemas e comida
      if (this.boss === e) this.boss = null;
      const dieAnim = `${def.texture}-die`;
      if (this.anims.exists(dieAnim)) {
        const corpse = this.add.sprite(x, y, def.texture).setScale(e.scaleX).setFlipX(e.flipX).setDepth(y).play(dieAnim);
        this.tweens.add({ targets: corpse, alpha: 0, delay: 1800, duration: 700, onComplete: () => corpse.destroy() });
      }
      this.cameras.main.flash(300, 255, 240, 200);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        this.dropPickup('xp', Math.ceil(def.xp / 8), x + Math.cos(a) * 40, y + Math.sin(a) * 40);
      }
      this.dropPickup('comida', 40, x, y);
      this.dropPickup('zeny', 60 + Math.floor(Math.random() * 60), x - 30, y + 10);
      if (cardOf(def.id)) this.dropPickup('carta', 0, x + 30, y + 10, def.id);
      if (def.id === 'bafome') this.dropPickup('pena', 1, x, y + 36);
      if (this.usesTree()) for (const dx of [-36, 36]) this.dropPickup('gema', 0, x + dx, y - 20);
      if (!this.rift && this.act >= 2) this.dropAffixItem(x, y - 40, true);
      this.rollRare(def.id, x, y);
      this.gainJob(50);
      this.bossesKilled++;
      this.events.emit('announce', `${def.name} foi derrotado!`);
      if (!this.rift) this.completeAct();
      this.hitStop(180);
      this.haptic([60, 40, 90]);
      // vitória: as gemas do mapa todo vêm até o jogador e os monstros perto recuam
      this.time.delayedCall(900, () => this.magnetAllXp());
      this.grantInvuln(1500);
      return;
    }
    this.gainJob(def.elite ? 5 : 1);
    this.gemTick(!!def.elite, x, y);
    this.riftProgress();
    if (this.mods.killHeal && Math.random() < 0.35) this.hp = Math.min(this.stats.maxHp, this.hp + this.mods.killHeal);
    this.dropPickup('xp', def.xp * (this.rift ? 1 : actScale(this.act).xp), x, y);
    if (Math.random() < (def.elite ? 0.35 : 0.0035)) this.dropPickup('comida', 20, x + 12, y);
    this.rollDrops(def, x, y);
  }

  // ---------------------------------------------------------------- itens e XP

  /** Sorteia zeny, poções, asas, penas, cartas e ovos (a Sorte aumenta as chances) */
  private rollDrops(def: EnemyDef, x: number, y: number) {
    const luck = 1 + this.attr('sor') * ATTR_FX.sorDrop + this.mods.drop;
    const elite = def.elite ? 10 : 1;
    const r = () => Math.random();
    const off = () => Phaser.Math.Between(-14, 14);
    if (r() < DROPS.zeny * (def.elite ? 3 : 1)) this.dropPickup('zeny', def.elite ? 15 + Math.floor(r() * 15) : 1 + Math.floor(r() * 3), x + off(), y + off());
    if (r() < DROPS.pocao1 * luck * elite) this.dropPickup('pocao1', 0, x + off(), y + off());
    if (r() < DROPS.pocao2 * luck * elite) this.dropPickup('pocao2', 0, x + off(), y + off());
    if (r() < DROPS.pocao3 * luck * elite) this.dropPickup('pocao3', 0, x + off(), y + off());
    if (r() < DROPS.asa * luck * elite) this.dropPickup('asa', 1, x + off(), y + off());
    if (r() < DROPS.pena * luck * elite) this.dropPickup('pena', 1, x + off(), y + off());
    if (cardOf(def.id) && r() < DROPS.carta * luck * (def.elite ? 12 : 1)) this.dropPickup('carta', 0, x, y, def.id);
    if (PETS[def.id] && r() < DROPS.ovo * luck) this.dropPickup('ovo', 0, x + off(), y + off(), def.id);
    // campanha (Atos III e IV): itens mágicos e raros com afixos (resistências!), como no endgame
    if (!this.rift && this.act >= 2 && r() < 0.0025 * luck * (def.elite ? 15 : 1)) this.dropAffixItem(x + off(), y + off());
    this.rollRare(def.id, x, y, luck);
  }

  /** Itens raros que só caem deste monstro */
  private rollRare(monster: string, x: number, y: number, luck = 1 + this.attr('sor') * ATTR_FX.sorDrop + this.mods.drop) {
    const list = RARE_BY_MONSTER.get(monster);
    if (!list) return;
    // armas míticas: a chance multiplica a cada volta do mesmo chefe (2ª vez = x2...)
    const round = Math.max(1, this.bossRound[monster] ?? 1);
    for (const item of list) {
      const chance = item.drop!.chance * luck * (item.glow ? round : 1);
      if (Math.random() >= chance) continue;
      const p = this.dropPickup('equip', 0, x + Phaser.Math.Between(-20, 20), y + Phaser.Math.Between(-10, 20), item.id);
      if (item.glow) {
        // arma mítica: coluna de luz, aviso e vem sozinha até o jogador
        if (p) p.magnetized = true;
        this.fx.ring(x, y, 20, 9, 900, item.glow, 0.6);
        this.cameras.main.flash(400, (item.glow >> 16) & 255, (item.glow >> 8) & 255, item.glow & 255);
        const from = [BAFOME, MINOTAURO, LICH, ZUMBI, ARANHA].find((d) => d.id === monster)?.name ?? 'chefe';
        this.events.emit('announce', `✦ ARMA MÍTICA! ${item.name} caiu do ${from}! ✦`);
      }
    }
  }

  /** Item com afixos da campanha: Ato III nível 4, Ato IV nível 8 (+1 a cada 20 níveis do personagem) */
  private dropAffixItem(x: number, y: number, rare = Math.random() < 0.3) {
    const ilvl = (this.act >= 3 ? 8 : 4) + Math.floor(this.level / 20);
    const p = this.dropPickup('afixo', rare ? 1 : 0, x, y, String(ilvl));
    if (p) this.fx.beam(x, y, rare ? 0xffd24a : 0x7ab8ff, 3000);
  }

  /** Pegou um item com afixos: vai para a Bancada (equipar nela, na home) */
  private collectAffixItem(ilvl: number, rare: boolean) {
    const item = rollAffixItem(ilvl, rare);
    const save = loadSave();
    save.endgame.items.push(item);
    writeSave(save);
    const name = affixItemName(item);
    this.events.emit('announce', `${rare ? 'Item RARO' : 'Item mágico'}: ${name}\n${item.affixes.map((a) => affixText(a)).join(' • ')}\n(equipe na Bancada)`);
  }

  /** Pegou um equipamento raro: entra na coleção (ou vira zeny, se repetido) */
  private collectEquip(id: string) {
    const item = equipById(id);
    if (!item) return;
    const save = loadSave();
    if (save.owned.includes(id)) {
      const z = item.glow ? RARE_DUPLICATE_ZENY * 6 : RARE_DUPLICATE_ZENY;
      this.zenyRun += z;
      this.events.emit('toast', `${item.name} repetido: +${z} zeny`, '#ffd27a');
      return;
    }
    save.owned.push(id);
    writeSave(save);
    this.events.emit('announce', `${item.glow ? '✦ Arma mítica' : 'Item raro'}: ${item.name}! Equipe na loja. (Coleção ${save.owned.length}/${EQUIPMENT.length})`);
    this.cameras.main.flash(250, 255, 230, 150);
  }

  private dropPickup(kind: ItemKind, value: number, x: number, y: number, extra = '') {
    const p = this.pickups.get(x, y) as Pickup | null;
    if (!p) {
      if (kind === 'xp') this.gainXp(value);
      else if (kind !== 'comida') this.collect(kind, value, extra);
      return null;
    }
    p.place(kind, value, x, y, extra);
    // equipamento raro no chão: coluna de luz na cor da raridade
    if (kind === 'gema') {
      this.fx.beam(x, y, 0x5af0ff, 2500);
      p.magnetized = true;
    }
    if (kind === 'equip') {
      const it = equipById(extra);
      const color = it?.glow ?? (it?.drop ? 0xb07aff : it?.epic ? 0x5ab0ff : it?.legend ? 0xffc84a : 0xffffff);
      this.fx.beam(x, y, color, 3500);
      this.fx.ring(x, y, 14, 3, 500, color, 0.6);
    }
    return p;
  }

  /** Efeito de pegar um item do chão */
  private collect(kind: ItemKind, value: number, extra: string) {
    const px = this.player.x;
    const py = this.player.y;
    const heal = (n: number) => {
      const v = Math.round(Math.min(n * (1 + this.potionBonus), this.stats.maxHp - this.hp));
      this.hp += v;
      this.fx.number(px, py - 30, `+${v}`, 0x7dff6b);
    };
    switch (kind) {
      // monstros mais fortes (personagem alto) dão mais XP: a evolução continua nas partidas seguintes
      case 'xp': this.gainXp(value * (1 + this.mods.xp) * (1 + Math.max(0, this.level - 15) * 0.04)); break;
      case 'comida': heal(value); break;
      case 'pocao1': heal(20); break;
      case 'pocao2': heal(45); break;
      case 'pocao3': heal(this.stats.maxHp * 0.3); break;
      case 'asa':
        this.items.asa++;
        this.events.emit('toast', 'Asa de Teletransporte! (Q ou botão para usar)', '#9fe6ff');
        break;
      case 'pena':
        this.items.pena++;
        this.events.emit('toast', 'Pena da Ressurreição!', '#fff0a0');
        break;
      case 'zeny': {
        const z = Math.max(1, Math.round(value * (1 + this.mods.zeny)));
        this.zenyRun += z;
        this.fx.number(px, py - 36, `+${z}z`, 0xffd23b);
        break;
      }
      case 'carta': this.collectCard(extra); break;
      case 'ovo': this.equipPet(extra, true); break;
      case 'equip': this.collectEquip(extra); break;
      case 'afixo': this.collectAffixItem(Number(extra) || 4, value === 1); break;
      case 'gema': {
        const id = extra || this.rollAnyGem();
        if (id && isSupport(id)) this.gainSupport(id);
        else if (id) this.gainGem(id as TreeId);
        else this.zenyRun += GEM_MAXED_ZENY;
        break;
      }
    }
  }

  collectCard(monster: string) {
    const card = cardOf(monster);
    if (!card) return;
    this.cards.push(monster);
    card.apply(this);
    this.cameras.main.flash(250, 255, 220, 120);
    this.events.emit('announce', `${card.name}: ${card.desc}`);
  }

  // ---------------------------------------------------------------- equipamento e atributos

  /** Soma ou remove (sign = -1) uma lista de efeitos (itens, conjuntos, coleção) */
  private equipEffects(list: EquipStats[], sign: 1 | -1) {
    const t = { atk: 0, matk: 0, def: 0, hp: 0, speed: 0, crit: 0, flee: 0, aspd: 0, regen: 0, magnet: 0, resFogo: 0, resAgua: 0, resVento: 0, resTerra: 0, resAll: 0 };
    for (const st of list) {
      for (const key of Object.keys(t) as (keyof typeof t)[]) t[key] += st[key] ?? 0;
      for (const [a, v] of Object.entries(st.attrs ?? {})) this.addAttr(a as Attr, sign * v!);
    }
    this.mods.kindDmg.melee += sign * t.atk;
    this.mods.kindDmg.ranged += sign * t.atk;
    this.mods.kindDmg.magic += sign * t.matk;
    this.stats.armor += sign * t.def;
    this.stats.maxHp += sign * t.hp;
    this.stats.speed += sign * t.speed;
    this.mods.crit += sign * t.crit;
    this.mods.evade += sign * t.flee;
    this.stats.haste += sign * t.aspd;
    this.stats.regen += sign * t.regen;
    this.playerRes.fogo += sign * (t.resFogo + t.resAll);
    this.playerRes.agua += sign * (t.resAgua + t.resAll);
    this.playerRes.vento += sign * (t.resVento + t.resAll);
    this.playerRes.terra += sign * (t.resTerra + t.resAll);
    if (sign > 0) this.stats.magnet *= 1 + t.magnet;
    else this.stats.magnet /= 1 + t.magnet;
    return t;
  }

  /** Efeitos do equipamento: itens equipados + conjuntos completos + bônus da coleção */
  private equipStatsList(equip: Record<string, string | undefined>) {
    const list: EquipStats[] = [];
    for (const id of Object.values(equip)) {
      const item = equipById(id);
      if (item) list.push(item.stats);
    }
    for (const st of activeSets(equip)) list.push(st.bonus);
    for (const m of collectionBonuses(loadSave().owned.length)) list.push(m.bonus);
    return list;
  }

  /**
   * Arma mítica equipada: o herói ganha um contorno brilhante pulsando (WebGL)
   * e uma aura no chão com faíscas da cor da arma.
   */
  updateWeaponGlow() {
    // o herói ainda não existe no começo do create(); chamado de novo depois
    if (!this.player?.scene) return;
    const weapon = equipById(this.appliedEquip.arma);
    const color = weapon?.glow;
    if (this.glowFx) {
      this.player.preFX?.remove(this.glowFx);
      this.glowFx = null;
    }
    this.glowTween?.remove();
    this.glowTween = null;
    this.glowColor = color ?? 0;
    this.glowAura?.setVisible(!!color);
    if (!color) return;
    const fx = this.player.preFX?.addGlow(color, 3, 0, false, 0.1, 10) ?? null;
    this.glowFx = fx;
    if (fx) this.glowTween = this.tweens.add({ targets: fx, outerStrength: 6, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    if (!this.glowAura) this.glowAura = this.add.image(0, 0, 'fx-ring');
    this.glowAura.setTint(color).setAlpha(0.28).setScale(2.2, 0.8).setVisible(true);
  }

  /** Acompanha a aura e solta faíscas da arma mítica */
  private updateGlowAura() {
    if (!this.glowColor || !this.glowAura) return;
    const p = this.player;
    const t = this.elapsed / 700;
    this.glowAura.setPosition(p.x, p.y + feetOffset(p.texture.key) - 2).setDepth(p.y - 2).setAlpha(0.2 + 0.12 * Math.sin(t * Math.PI));
    if (this.frame % 9 === 0) {
      const a = Math.random() * Math.PI * 2;
      this.fx.ring(p.x + Math.cos(a) * 18, p.y - 20 + Math.sin(a) * 26, 2.5, 1.6, 420, this.glowColor, 0.9);
    }
  }

  /** Aplica os itens equipados, conjuntos, coleção e o refino da arma */
  private applyEquipment(equip: Record<string, string | undefined>, refine: number) {
    this.appliedStats = this.equipStatsList(equip);
    this.equipTotals = this.equipEffects(this.appliedStats, 1);
    this.appliedEquip = { ...equip };
    this.weaponEquipped = equipById(equip.arma)?.weapon ?? null;
    if (this.player?.scene) {
      this.gear ??= new GearLayers(this, this.player);
      this.gear.setEquip(equip);
    }
    this.updateWeaponGlow();
    // o refino só vale se houver uma arma equipada
    this.appliedRefine = equip.arma ? refine * REFINE_DMG : 0;
    this.mods.dmgAll += this.appliedRefine;
  }

  /** Arma em uso: a equipada ou, sem nenhuma, a básica da linhagem */
  weaponType(): WeaponType {
    return this.weaponEquipped ?? baseWeapon(this.line);
  }

  /** A habilidade funciona com a arma atual? */
  skillUsable(id: SkillId) {
    return weaponOk(id, this.weaponType());
  }

  /** Depois de comprar na loja no meio da partida: troca os efeitos antigos pelos novos */
  reapplyEquipment() {
    const save = loadSave();
    this.equipEffects(this.appliedStats, -1);
    this.mods.dmgAll -= this.appliedRefine;
    this.applyEquipment(save.equip, save.refine);
    this.hp = Math.min(this.hp, this.stats.maxHp);
  }

  /** Abre a loja no meio da partida: o zeny da partida vai para a conta */
  bankZeny() {
    const save = loadSave();
    save.zeny += this.zenyRun;
    this.zenyBanked += this.zenyRun;
    this.zenyRun = 0;
    writeSave(save);
  }

  /** A loja precisa abrir agora? (consome o pedido) */
  takeShopVisit() {
    const v = this.pendingShop;
    this.pendingShop = false;
    return v;
  }

  /** Valor total do atributo (pontos gastos + equipamento e cartas) */
  attr(a: Attr) {
    return this.attrs[a] + this.bonusAttrs[a];
  }

  /** Efeitos fixos que mudam quando um atributo muda */
  private attrEffects(a: Attr, n: number) {
    if (a === 'vit') this.stats.regen += ATTR_FX.vitRegen * n;
  }

  /** Muda um atributo mantendo a vida atual proporcional ao novo HP máximo */
  private changeAttr(fn: () => void) {
    const before = this.stats.maxHp;
    fn();
    this.hp += this.stats.maxHp - before;
  }

  /** Bônus de atributo de equipamento ou carta (não gasta pontos) */
  addAttr(a: Attr, n: number) {
    this.changeAttr(() => {
      this.bonusAttrs[a] += n;
      this.attrEffects(a, n);
    });
  }

  /** Custo em pontos para subir o atributo */
  attrCostOf(a: Attr) {
    return attrCost(this.attrs[a]);
  }

  /** Gasta pontos de status para subir um atributo (o custo cresce a cada 10) */
  spendAttr(a: Attr) {
    const cost = this.attrCostOf(a);
    if (this.attrPoints < cost || this.attrs[a] >= 99) return false;
    this.attrPoints -= cost;
    this.changeAttr(() => {
      this.attrs[a]++;
      this.attrEffects(a, 1);
    });
    return true;
  }

  /** Pontos colocados no atributo desde a última confirmação */
  pendingAttr(a: Attr) {
    return this.attrs[a] - this.committedAttrs[a];
  }

  hasPendingAttrs() {
    return ATTR_IDS.some((a) => this.pendingAttr(a) > 0);
  }

  /** Tira 1 ponto ainda não confirmado do atributo (botão −) e devolve o custo */
  unspendAttr(a: Attr) {
    if (this.pendingAttr(a) <= 0) return false;
    this.changeAttr(() => {
      this.attrs[a]--;
      this.attrEffects(a, -1);
    });
    this.attrPoints += attrCost(this.attrs[a]);
    return true;
  }

  /** Confirma a distribuição (não dá mais para desfazer) */
  commitAttrs() {
    this.committedAttrs = { ...this.attrs };
    this.committedPoints = this.attrPoints;
  }

  /** Desfaz tudo o que não foi confirmado */
  revertAttrs() {
    for (const a of ATTR_IDS) while (this.unspendAttr(a));
  }

  /** Gasta vários pontos de uma vez (botão +5); devolve quantos subiu */
  spendAttrMany(a: Attr, times: number) {
    let n = 0;
    while (n < times && this.spendAttr(a)) n++;
    return n;
  }

  // ---------------------------------------------------------------- nível de classe

  gainJob(n: number) {
    if (this.jobLevel >= MAX_JOB) return;
    this.jobXp += n;
    let jobUp = false;
    while (this.jobXp >= jobForLevel(this.jobLevel) && this.jobLevel < MAX_JOB) {
      this.jobXp -= jobForLevel(this.jobLevel);
      this.jobLevel++;
      jobUp = true;
    }
    if (jobUp) {
      if (this.jobLevel % 5 === 0) {
        this.fx.ring(this.player.x, this.player.y, 24, 4, 450, 0xffd27a, 0.5);
        this.events.emit('toast', `Nível de classe ${this.jobLevel}! +${(this.jobLevel - 1) * 2}% de dano`, '#ffd27a');
      }
    }
  }

  // ---------------------------------------------------------------- árvore de habilidades

  /** Velocidade dos ataques físicos: AGI (forte) e DES (leve) */
  get atkHaste() {
    return this.stats.haste * (1 + this.attr('agi') * ATTR_FX.agiAspd + this.attr('des') * ATTR_FX.dexAspd);
  }

  /** Velocidade de conjuração (magias): DES (forte) e AGI (leve) */
  get castHaste() {
    return this.stats.haste * (1 + this.attr('des') * ATTR_FX.dexCast + this.attr('agi') * ATTR_FX.agiCast);
  }

  /** Impacto Explosivo: os golpes ficam com fogo (+bonus de dano) por `ms` */
  fireBuff(bonus: number, ms: number) {
    this.fireBonus = bonus;
    this.fireUntil = this.elapsed + ms;
  }

  /** Invulnerável por um instante (avanços e esquivas de habilidades) */
  grantInvuln(ms: number) {
    this.invulnUntil = Math.max(this.invulnUntil, this.elapsed + ms);
  }

  /** Caçador de Sombras: flechas e efeitos sombrios */
  get shadowFx() {
    return this.ascendancy === 'cacador';
  }

  /** Textura das flechas do jogador */
  get arrowTex() {
    return this.shadowFx ? 'proj-sombra' : 'proj-flecha';
  }

  /** Teto de pontos de habilidade da classe atual */
  classPointCap() {
    return TREE_PARENT[this.classId] ? POINT_CAP_SECOND : POINT_CAP_FIRST;
  }

  /** Quantas habilidades ativas e passivas estão aprendidas (com o nível dado) */
  slotCount(level: (id: TreeId) => number) {
    let active = 0;
    let passive = 0;
    for (const n of TREE) {
      if (level(n.id) <= 0) continue;
      if (n.passive) passive++;
      else active++;
    }
    return { active, passive };
  }

  /** A classe atual usa a árvore de habilidades */
  usesTree() {
    return true;
  }

  /** Nível atual de uma habilidade da árvore (ativa ou passiva) */
  nodeLevel(id: TreeId) {
    const n = treeNode(id);
    return n.passive ? (this.passiveLv[id as PassiveId] ?? 0) : (this.skills.get(id as SkillId)?.level ?? 0);
  }

  /** A aba (classe) pode receber pontos agora? (a 1ª classe continua valendo depois da 2ª) */
  canUseTab(_cls: ClassId) {
    // herói único: toda gema serve para todos (o que limita é a arma)
    return true;
  }

  /**
   * Por que não dá para subir a habilidade (ou null se dá).
   * `level` devolve o nível considerado (incluindo mudanças ainda não confirmadas).
   */
  learnBlock(id: TreeId, level: (id: TreeId) => number, pointsLeft: number): string | null {
    const n = treeNode(id);
    if (!this.canUseTab(n.cls)) return `Só para ${CLASSES[n.cls].name}`;
    if (level(id) >= nodeMax(n)) return 'Nível máximo';
    for (const r of n.req) if (level(r.id) < r.lv) return 'Faltam requisitos';
    // limite de build: 4 ativas e 4 passivas
    if (level(id) === 0) {
      const c = this.slotCount(level);
      if (n.passive && c.passive >= MAX_PASSIVE) return `Limite de ${MAX_PASSIVE} passivas`;
      if (!n.passive && c.active >= MAX_ACTIVE) return `Limite de ${MAX_ACTIVE} ativas`;
    }
    if (pointsLeft <= 0) return 'Sem pontos';
    return null;
  }

  /** Aplica as mudanças confirmadas na árvore (id → níveis a subir) */
  learnTree(plan: Partial<Record<TreeId, number>>) {
    let spent = 0;
    // na ordem da árvore, para os requisitos virem antes
    for (const node of TREE) {
      const n = plan[node.id] ?? 0;
      for (let i = 0; i < n; i++) {
        if (this.skillPoints <= 0 || this.learnBlock(node.id, (x) => this.nodeLevel(x), this.skillPoints)) break;
        this.skillPoints--;
        this.paidLv[node.id] = (this.paidLv[node.id] ?? 0) + 1;
        spent++;
        if (node.passive) this.addPassive(node.id as PassiveId);
        else this.addSkill(node.id as SkillId);
      }
    }
    return spent;
  }

  /** Sobe 1 nível de uma passiva e soma o bônus de um nível */
  private addPassive(id: PassiveId) {
    this.passiveLv[id] = (this.passiveLv[id] ?? 0) + 1;
    this.passiveFx(id, 1);
  }

  /** Soma (sign 1) ou tira (sign -1) o bônus de UM nível de uma passiva */
  private passiveFx(id: PassiveId, sign: 1 | -1) {
    this.applyFx(treeNode(id).passive!.fx, sign);
  }

  /** Soma (sign 1) ou tira (sign -1) um efeito de passiva (cartas, árvore de passivas, Ascensão) */
  private applyFx(f: PassiveFx, sign: 1 | -1) {
    const m = this.mods;
    m.kindDmg.melee += sign * (f.melee ?? 0);
    m.kindDmg.ranged += sign * (f.ranged ?? 0);
    m.kindDmg.magic += sign * (f.magic ?? 0);
    for (const [e, v] of Object.entries(f.elem ?? {}) as [Elem, number][]) m.elemDmg[e] = (m.elemDmg[e] ?? 0) + sign * v;
    for (const [r, v] of Object.entries(f.race ?? {}) as [keyof Mods['raceDmg'], number][]) m.raceDmg[r] = (m.raceDmg[r] ?? 0) + sign * v;
    m.crit += sign * (f.crit ?? 0);
    for (const [a, v] of Object.entries(f.attrs ?? {}) as [Attr, number][]) this.addAttr(a, sign * v);
    if (f.hpPct) this.changeAttr(() => { this.hpPct += sign * f.hpPct!; });
    this.stats.regen += sign * (f.regen ?? 0);
    this.stats.haste += sign * (f.haste ?? 0);
    if (f.speedPct) this.stats.speed = sign > 0 ? this.stats.speed * (1 + f.speedPct) : this.stats.speed / (1 + f.speedPct);
    this.dmgTakenRed += sign * (f.dmgTaken ?? 0);
    this.skillFlee += sign * (f.flee ?? 0);
    this.skillHit += sign * (f.hit ?? 0);
    this.critDmg += sign * (f.critDmg ?? 0);
    this.poisonChance += sign * (f.poison ?? 0);
    this.counterChance += sign * (f.counter ?? 0);
    this.berserk += sign * (f.berserk ?? 0);
    this.recall += sign * (f.recall ?? 0);
    this.spearDmg += sign * (f.spear ?? 0);
    this.vsMedium += sign * (f.vsMedium ?? 0);
    this.mounted += sign * (f.mount ?? 0);
    this.swordDmg += sign * (f.sword ?? 0);
    this.twoHandDmg += sign * (f.twoHand ?? 0);
    this.idleRegen += sign * (f.idleRegen ?? 0);
    this.potionBonus += sign * (f.potion ?? 0);
    this.statusResist += sign * (f.resist ?? 0);
    for (const [e, v] of Object.entries(f.res ?? {}) as [ResElem, number][]) this.playerRes[e] += sign * v;
    if (f.area) this.stats.area += sign * f.area;
    if (this.hp > this.stats.maxHp) this.hp = this.stats.maxHp;
  }

  /** Por que não dá para esquecer a habilidade (ou null se dá) */
  forgetBlock(id: TreeId): string | null {
    if (this.nodeLevel(id) <= 0) return 'Não aprendida';
    const dep = TREE.find((m) => this.nodeLevel(m.id) > 0 && m.req.some((r) => r.id === id));
    if (dep) return `${dep.passive?.name ?? SKILLS[dep.id as SkillId].name} depende dela`;
    return null;
  }

  /** Esquece a habilidade: libera a vaga e devolve os pontos gastos nela */
  forget(id: TreeId) {
    if (this.forgetBlock(id)) return 0;
    const n = treeNode(id);
    if (n.passive) {
      const pid = id as PassiveId;
      for (let i = this.passiveLv[pid] ?? 0; i > 0; i--) this.passiveFx(pid, -1);
      delete this.passiveLv[pid];
    } else {
      this.skills.get(id as SkillId)!.destroy();
      this.skills.delete(id as SkillId);
    }
    const refund = this.paidLv[id] ?? 0;
    this.skillPoints += refund;
    delete this.paidLv[id];
    return refund;
  }

  /** Nível "da partida": níveis ganhos desde o começo (personagem novo = o próprio nível) */
  runLevel() {
    return this.level - this.startLevel + 1;
  }

  /**
   * Mini-chefes e chefes: pelo nível ganho na partida (1º chefe no nível 20 de um personagem novo).
   * Personagem que já começa alto também recebe pelo tempo (mini aos 3:30, chefe aos 7:00, e assim por diante).
   */
  private checkSchedule() {
    const lv = this.runLevel();
    const t = this.elapsed / 1000;
    const late = this.startLevel > 1;
    const minis = Math.max(Math.floor((lv + MINI_LEVEL_OFFSET) / MINI_LEVEL_EVERY), late ? Math.floor((t + 210) / 420) : 0);
    if (minis > this.miniDone + this.pendingMini) this.pendingMini = minis - this.miniDone;
    const bosses = Math.max(Math.floor(lv / BOSS_LEVEL_EVERY), late ? Math.floor(t / 420) : 0);
    if (bosses > this.bossDone + this.pendingBoss) this.pendingBoss = bosses - this.bossDone;
  }

  // ---------------------------------------------------------------- personagem salvo

  /** Aplica o personagem salvo: nível, classes, Ascensão, árvore e gemas */
  private restoreChar(c: CharSave) {
    if (c.level <= 1 && !c.classes.length && c.allocated.length <= 1 && !c.gems.length) {
      this.startLevel = 1;
      return;
    }
    this.level = c.level;
    this.xp = c.xp;
    this.xpNext = xpForLevel(c.level);
    // estilo e Ascensão (personagens antigos: deduz das classes salvas)
    const legacy = c.classes ?? [];
    const st = styleById(c.style ?? (legacy[0] ? LEGACY_STYLE[legacy[0]] : null));
    if (st) {
      this.styleId = st.id;
      this.line = st.line;
      this.addStats(st.bonusFrom, 1);
    }
    const asc = (c.asc ?? legacy[1] ?? null) as ClassId | null;
    if (asc && CLASSES[asc]) {
      this.ascendancy = asc;
      this.addStats(asc, 1);
    }
    this.jobLevel = c.jobLevel;
    this.jobXp = c.jobXp;
    this.jobCarry = c.jobCarry;
    // gemas: troca a habilidade inicial pelas gemas salvas
    for (const sk of this.skills.values()) sk.destroy();
    this.skills.clear();
    this.gemXp = { ...c.gemXp } as Partial<Record<TreeId, number>>;
    this.gemsFound = c.gemsFound;
    this.gemsBought = c.gemsBought;
    this.gemMeter = c.gemMeter;
    const valid = new Set(TREE.map((n) => n.id as string));
    for (const id of c.gems) if (valid.has(id) && this.canUseGem(id as TreeId)) this.socketGem(id as TreeId);
    this.gemBag = c.gemBag.filter((id) => valid.has(id) && !this.gemSocketed(id as TreeId)) as TreeId[];
    this.syncGems();
    this.supportXp = { ...c.supXp } as Partial<Record<SupportId, number>>;
    this.supBag = c.supBag.filter((id) => id in SUPPORTS) as SupportId[];
    for (const [sk, list] of Object.entries(c.supLinks)) {
      const ok = list.filter((id) => id in SUPPORTS) as SupportId[];
      if (this.skills.has(sk as SkillId)) this.supLinks[sk as SkillId] = ok.slice(0, SUPPORT_LINKS);
      else this.supBag.push(...ok);
    }
    this.refreshSupports();
    // árvore: nós que não existem mais devolvem o ponto
    let refund = 0;
    const nodes = new Set(PASSIVE_NODES.map((n) => n.id));
    for (const id of c.allocated) {
      if (id === 'origem') continue;
      if (!nodes.has(id)) { refund++; continue; }
      this.allocated.add(id);
      this.applyFx(pnode(id).fx, 1);
    }
    this.passivePoints = c.passivePoints + refund;
    for (const id of c.ascAlloc) {
      const n = this.ascNodes().find((x) => x.id === id);
      if (!n) continue;
      this.ascAlloc.add(id);
      this.applyFx(n.fx, 1);
    }
    this.ascPoints = c.ascPoints;
    this.ascSwaps = c.ascSwaps;
    this.pendingTechnique = c.pendingTechnique;
    // recompensa da campanha: +5% em todas as resistências por ato concluído
    for (const e of Object.keys(this.playerRes) as ResElem[]) this.playerRes[e] += c.acts.length * ACT_RES_BONUS;
    // chefes, mini-chefes e loja contam a partir do nível em que a partida começou
    this.startLevel = c.level;
    this.hp = this.stats.maxHp;
  }

  /** Campanha: vencer um chefe conclui o ato e libera o próximo */
  private completeAct() {
    if (!this.char || this.char.acts.includes(this.map.id)) return;
    this.char.acts.push(this.map.id);
    for (const e of Object.keys(this.playerRes) as ResElem[]) this.playerRes[e] += ACT_RES_BONUS;
    const next = ACTS[this.act + 1];
    this.time.delayedCall(2200, () => this.events.emit('announce', next
      ? `ATO ${ACTS[this.act].roman} CONCLUÍDO! +5% em todas as resistências\nAto ${next.roman} liberado: ${next.name}`
      : 'CAMPANHA CONCLUÍDA! +5% em todas as resistências'));
    // fim da campanha (Ato IV): o endgame se abre
    if (!next) this.unlockRifts();
    this.saveChar();
  }

  /** Guarda o estado do personagem (a cada 5 s, ao upar e no fim da partida) */
  saveChar(end = false) {
    if (!this.char) return;
    const save = loadSave();
    const c = save.chars.find((x) => x.id === this.char!.id);
    if (!c) return;
    c.acts = [...new Set([...c.acts, ...(this.char?.acts ?? [])])];
    Object.assign(c, {
      level: this.level, xp: this.xp, jobLevel: this.jobLevel, jobXp: this.jobXp, jobCarry: this.jobCarry,
      classes: [], style: this.styleId, asc: this.ascendancy, allocated: [...this.allocated], passivePoints: this.passivePoints,
      ascPoints: this.ascPoints, ascAlloc: [...this.ascAlloc], ascSwaps: this.ascSwaps,
      gems: TREE.filter((n) => this.gemSocketed(n.id)).map((n) => n.id), gemBag: [...this.gemBag], gemXp: { ...this.gemXp }, supBag: [...this.supBag], supLinks: { ...this.supLinks } as Record<string, string[]>, supXp: { ...this.supportXp },
      gemsFound: this.gemsFound, gemsBought: this.gemsBought, gemMeter: this.gemMeter, pendingTechnique: this.pendingTechnique,
    });
    if (end) {
      c.runs++;
      c.kills += this.kills;
      c.bosses += this.bossesKilled;
      c.bestTime = Math.max(c.bestTime, this.elapsed);
    }
    this.char = c;
    writeSave(save);
  }

  // ---------------------------------------------------------------- gemas: 4 de ATAQUE + 4 de DEFESA

  /** Nível de classe somado de todas as classes (as gemas sobem com ele) */
  jobTotal() {
    return this.jobCarry + this.jobLevel;
  }

  gemSocketed(id: TreeId) {
    return this.nodeLevel(id) > 0;
  }

  gemOwned(id: TreeId) {
    return this.gemSocketed(id) || this.gemBag.includes(id);
  }

  /** A gema funciona na classe atual? (a 1ª classe continua valendo; o Aprendiz usa o Golpe de Espada) */
  canUseGem(id: TreeId) {
    return !!treeNode(id);
  }

  /** Nível da gema pelo XP dela (as encaixadas ganham o XP do personagem) */
  gemTarget(id: TreeId) {
    return gemLevelFromXp(this.gemXp[id] ?? 0, nodeMax(treeNode(id)));
  }

  /** XP atual da gema e o necessário para o próximo nível (null no máximo) */
  gemXpInfo(id: TreeId) {
    const max = nodeMax(treeNode(id));
    const lv = this.gemTarget(id);
    const xp = this.gemXp[id] ?? 0;
    if (lv >= max) return { lv, max, pct: 1, next: null as number | null };
    const a = gemXpReq(lv, max);
    const b = gemXpReq(lv + 1, max);
    return { lv, max, pct: (xp - a) / (b - a), next: b - xp };
  }

  /** As gemas encaixadas ganham XP */
  private gainGemXp(amount: number) {
    let up = false;
    for (const id of this.socketedGems()) {
      const before = this.gemTarget(id);
      this.gemXp[id] = (this.gemXp[id] ?? 0) + amount;
      if (this.gemTarget(id) > before) up = true;
    }
    let supUp = false;
    for (const id of this.supportsSocketed()) {
      const before = this.supportLevel(id);
      this.supportXp[id] = (this.supportXp[id] ?? 0) + amount;
      if (this.supportLevel(id) > before) supUp = true;
    }
    if (supUp) this.refreshSupports();
    if (up) this.syncGems();
  }

  /** Gemas encaixadas (ativas e passivas) */
  socketedGems(): TreeId[] {
    const out: TreeId[] = [...this.skills.keys()];
    for (const [id, lv] of Object.entries(this.passiveLv)) if ((lv ?? 0) > 0) out.push(id as TreeId);
    return out;
  }

  /** Sobe as gemas encaixadas até o nível que elas devem ter */
  syncGems() {
    for (const n of TREE) {
      let cur = this.nodeLevel(n.id);
      if (cur <= 0) continue;
      const target = this.gemTarget(n.id);
      if (cur < target && this.char) this.events.emit('toast', `◆ ${nodeName(n)} subiu para o Nv ${target}!`, '#5af0ff');
      while (cur < target) {
        if (n.passive) this.addPassive(n.id as PassiveId);
        else this.addSkill(n.id as SkillId);
        cur++;
      }
    }
  }

  /** Por que a gema não pode ser encaixada agora (ou null se pode) */
  socketBlock(id: TreeId): string | null {
    const n = treeNode(id);
    if (this.gemSocketed(id)) return 'Já encaixada';
    if (!this.canUseGem(id)) return `Só funciona para ${CLASSES[n.cls].name}`;
    const c = this.slotCount((x) => this.nodeLevel(x));
    if (n.passive ? c.passive >= MAX_PASSIVE : c.active >= MAX_ACTIVE) return n.passive ? 'Slots de DEFESA cheios' : 'Slots de ATAQUE cheios';
    return null;
  }

  socketGem(id: TreeId) {
    if (this.socketBlock(id)) return false;
    this.gemBag = this.gemBag.filter((x) => x !== id);
    if (treeNode(id).passive) this.addPassive(id as PassiveId);
    else this.addSkill(id as SkillId);
    this.syncGems();
    return true;
  }

  /** Tira a gema do slot e guarda na bolsa */
  unsocketGem(id: TreeId) {
    if (!this.gemSocketed(id)) return false;
    if (treeNode(id).passive) {
      const pid = id as PassiveId;
      for (let i = this.passiveLv[pid] ?? 0; i > 0; i--) this.passiveFx(pid, -1);
      delete this.passiveLv[pid];
    } else {
      this.skills.get(id as SkillId)!.destroy();
      this.skills.delete(id as SkillId);
      for (const sup of this.supLinks[id as SkillId] ?? []) if (!this.supBag.includes(sup)) this.supBag.push(sup);
      delete this.supLinks[id as SkillId];
      this.refreshSupports();
    }
    if (!this.gemBag.includes(id)) this.gemBag.push(id);
    return true;
  }

  /** Troca a gema de um slot pela da bolsa (mesmo tipo) */
  swapGem(out: TreeId, into: TreeId) {
    if (!!treeNode(out).passive !== !!treeNode(into).passive || !this.gemSocketed(out) || !this.canUseGem(into)) return false;
    this.unsocketGem(out);
    return this.socketGem(into);
  }

  /** Ganhou uma gema: encaixa se houver slot, repetida sobe 1 nível, senão vai para a bolsa */
  gainGem(id: TreeId) {
    this.gemsFound++;
    const n = treeNode(id);
    const name = nodeName(n);
    if (this.gemOwned(id)) {
      if (this.gemTarget(id) >= nodeMax(n)) {
        this.zenyRun += GEM_MAXED_ZENY;
        this.events.emit('toast', `Gema ${name} já está no máximo: +${GEM_MAXED_ZENY} zeny`, '#ffd27a');
        return;
      }
      // gema repetida: XP suficiente para o próximo nível
      this.gemXp[id] = gemXpReq(this.gemTarget(id) + 1, nodeMax(n));
      this.syncGems();
      this.events.emit('toast', `◆ Gema repetida: ${name} sobe para o Nv ${this.gemTarget(id)}!`, '#5af0ff');
      return;
    }
    if (this.socketGem(id)) {
      const warn = !n.passive && !this.skillUsable(id as SkillId) ? ` (precisa de ${weaponReq(id as SkillId)})` : '';
      this.events.emit('toast', `◆ Nova gema de ${n.passive ? 'DEFESA' : 'ATAQUE'}: ${name}!${warn}`, warn ? '#ffb08a' : '#5af0ff');
      return;
    }
    this.gemBag.push(id);
    this.gemNew++;
    this.events.emit('toast', `◆ ${name} foi para a bolsa: troque na tela de Gemas`, '#5af0ff');
  }

  // ---------------------------------------------------------------- gemas de suporte

  supportLevel(id: SupportId) {
    return gemLevelFromXp(this.supportXp[id] ?? 0, SUPPORT_MAX);
  }

  /** Suportes ligados a alguma habilidade */
  supportsSocketed(): SupportId[] {
    return Object.values(this.supLinks).flat() as SupportId[];
  }

  supportOwned(id: SupportId) {
    return this.supBag.includes(id) || this.supportsSocketed().includes(id);
  }

  /** A qual habilidade o suporte está ligado */
  supportHost(id: SupportId): SkillId | null {
    for (const [sk, list] of Object.entries(this.supLinks)) if (list?.includes(id)) return sk as SkillId;
    return null;
  }

  /** Recalcula o efeito dos suportes de cada habilidade */
  refreshSupports() {
    this.supCache.clear();
    for (const [sk, list] of Object.entries(this.supLinks) as [SkillId, SupportId[]][]) {
      if (!list?.length || !this.skills.has(sk)) continue;
      this.supCache.set(sk, combineSupports(list.map((id) => ({ id, lv: this.supportLevel(id) }))));
    }
  }

  linkBlock(sup: SupportId, skill: SkillId): string | null {
    if (!this.skills.has(skill)) return 'Habilidade não encaixada';
    if (!this.supBag.includes(sup)) return 'O suporte não está na bolsa';
    if ((this.supLinks[skill]?.length ?? 0) >= SUPPORT_LINKS) return `Essa habilidade já tem ${SUPPORT_LINKS} suportes`;
    return null;
  }

  linkSupport(sup: SupportId, skill: SkillId) {
    if (this.linkBlock(sup, skill)) return false;
    this.supBag = this.supBag.filter((x) => x !== sup);
    this.supLinks[skill] = [...(this.supLinks[skill] ?? []), sup];
    this.refreshSupports();
    return true;
  }

  unlinkSupport(sup: SupportId) {
    const host = this.supportHost(sup);
    if (!host) return false;
    this.supLinks[host] = this.supLinks[host]!.filter((x) => x !== sup);
    if (!this.supLinks[host]!.length) delete this.supLinks[host];
    if (!this.supBag.includes(sup)) this.supBag.push(sup);
    this.refreshSupports();
    return true;
  }

  /** Ganhou um suporte: repetido sobe 1 nível; novo liga numa habilidade com vaga (ou vai para a bolsa) */
  gainSupport(id: SupportId) {
    this.gemsFound++;
    const name = SUPPORTS[id].name;
    if (this.supportOwned(id)) {
      const lv = this.supportLevel(id);
      if (lv >= SUPPORT_MAX) {
        this.zenyRun += GEM_MAXED_ZENY;
        this.events.emit('toast', `Suporte ${name} já está no máximo: +${GEM_MAXED_ZENY} zeny`, '#ffd27a');
        return;
      }
      this.supportXp[id] = gemXpReq(lv + 1, SUPPORT_MAX);
      this.refreshSupports();
      this.events.emit('toast', `◇ Suporte repetido: ${name} sobe para o Nv ${lv + 1}!`, '#c890ff');
      return;
    }
    this.supBag.push(id);
    const host = [...this.skills.keys()].find((sk) => (this.supLinks[sk]?.length ?? 0) < SUPPORT_LINKS);
    if (host && this.linkSupport(id, host)) {
      this.events.emit('toast', `◇ Suporte ${name} ligado em ${SKILLS[host].name}!`, '#c890ff');
      return;
    }
    this.gemNew++;
    this.events.emit('toast', `◇ Suporte ${name} foi para a bolsa: ligue na tela de Gemas`, '#c890ff');
  }

  /** Sorteia uma gema qualquer: 25% de chance de ser suporte (se ainda faltar algum) */
  rollAnyGem(): string | null {
    const sups = SUPPORT_IDS.filter((id) => !this.supportOwned(id) || this.supportLevel(id) < SUPPORT_MAX);
    if (sups.length && Math.random() < 0.25) return Phaser.Utils.Array.GetRandom(sups);
    return this.rollGem();
  }

  supportPrice(id: SupportId) {
    return Math.round((this.supportOwned(id) ? 800 : 600) * (1 + this.gemsBought * 0.3));
  }

  buySupport(id: SupportId): string | null {
    if (this.supportOwned(id) && this.supportLevel(id) >= SUPPORT_MAX) return 'Já no máximo';
    this.bankZeny();
    const save = loadSave();
    const price = this.supportPrice(id);
    if (save.zeny < price) return `Precisa de ${price} zeny`;
    save.zeny -= price;
    writeSave(save);
    this.gemsBought++;
    this.gainSupport(id);
    this.gemNew = 0;
    return null;
  }

  /** Sorteia uma gema da sua classe (as que você ainda não tem aparecem mais) */
  rollGem(): TreeId | null {
    const pool = TREE.filter((n) => this.canUseTab(n.cls)).map((n) => {
      const owned = this.gemOwned(n.id);
      const w = !owned ? 2 : this.gemTarget(n.id) >= nodeMax(n) ? 0 : 0.6;
      // gemas que funcionam com a arma atual (e da Ascensão) aparecem mais
      const fits = n.passive || this.skillUsable(n.id as SkillId);
      return { v: n.id, w: w * (fits ? 2 : 1) * (n.cls === this.ascendancy ? 1.3 : 1) };
    });
    return this.pickWeighted(pool, 1)[0] ?? null;
  }

  /** Gemas que dá para comprar agora (da sua classe; repetidas sobem de nível) */
  gemShop() {
    return TREE.filter((n) => this.canUseTab(n.cls) && this.gemTarget(n.id) < nodeMax(n)).map((n) => n.id);
  }

  gemPrice(id: TreeId) {
    return Math.round((this.gemOwned(id) ? 700 : 450) * (1 + this.gemsBought * 0.3));
  }

  /** Compra uma gema com o zeny (o da partida é guardado antes) */
  buyGem(id: TreeId): string | null {
    if (!this.gemShop().includes(id)) return 'Indisponível';
    this.bankZeny();
    const save = loadSave();
    const price = this.gemPrice(id);
    if (save.zeny < price) return `Precisa de ${price} zeny`;
    save.zeny -= price;
    writeSave(save);
    this.gemsBought++;
    this.gainGem(id);
    this.gemNew = 0;
    return null;
  }

  /** Quantos abates para a próxima gema cair (cresce a cada gema) */
  gemNeed() {
    return Math.round(GEM_KILLS_BASE * (1 + this.gemsFound * 0.2));
  }

  /** Conta o abate; ao encher, cai uma gema */
  private gemTick(elite: boolean, x: number, y: number) {
    if (!this.usesTree()) return;
    this.gemMeter += elite ? 12 : 1;
    if (elite && Math.random() < 0.2) this.dropPickup('gema', 0, x - 12, y);
    if (this.gemMeter < this.gemNeed()) return;
    this.gemMeter = 0;
    this.dropPickup('gema', 0, x, y);
  }

  /** Lembrança Arcana: ao arremessar livros, chance de lançar uma magia de Mago de graça */
  onBookCast() {
    if (!this.recall || Math.random() >= this.recall) return;
    const known = (['fogo', 'gelo', 'relampago'] as SkillId[]).map((id) => this.skills.get(id)).filter((sk) => !!sk);
    if (known.length) Phaser.Utils.Array.GetRandom(known).trigger();
  }

  // ---------------------------------------------------------------- mascote

  equipPet(id: string, announce: boolean) {
    const def = PETS[id];
    if (!def) return;
    if (this.pet) {
      const b = this.pet.bonus;
      if (b.magnet) this.stats.magnet /= 1 + b.magnet;
      if (b.regen) this.stats.regen -= b.regen;
      if (b.evade) this.mods.evade -= b.evade;
    }
    this.petSprite?.destroy();
    this.pet = def;
    const b = def.bonus;
    if (b.magnet) this.stats.magnet *= 1 + b.magnet;
    if (b.regen) this.stats.regen += b.regen;
    if (b.evade) this.mods.evade += b.evade;
    this.petSprite = this.add.sprite(this.player.x - 30, this.player.y - 20, def.texture).setScale(0.3).play(`${def.texture}-move`);
    const save = loadSave();
    save.pet = id;
    writeSave(save);
    if (announce) this.events.emit('announce', `Novo mascote: ${def.name}! ${def.desc}`);
  }

  private updatePet(dt: number) {
    const s = this.petSprite;
    if (!s || !this.pet) return;
    const tx = this.player.x - this.facing.x * 38;
    const ty = this.player.y - 24 - this.facing.y * 20;
    const k = Math.min(1, dt / 160);
    s.x += (tx - s.x) * k;
    s.y += (ty - s.y) * k + Math.sin(this.elapsed / 180) * 0.15;
    s.setFlipX(this.player.flipX).setDepth(s.y);
    const atk = this.pet.attack;
    if (atk && this.elapsed >= this.petAttackAt) {
      const target = this.nearestEnemies(s.x, s.y, 1, 260)[0];
      if (target) {
        this.petAttackAt = this.elapsed + atk.every;
        this.fx.bolt([{ x: s.x, y: s.y }, { x: target.x, y: target.y }], 0xc8a0ff);
        this.damageEnemy(target, (atk.damage + this.level * 1.5) * this.stats.might, 40, s.x, s.y);
      }
    }
  }

  /** Puxa todas as gemas de experiência do mapa até o jogador (depois de derrotar um chefe) */
  magnetAllXp() {
    for (const p of this.pickups.getChildren() as Pickup[]) if (p.active && p.kind === 'xp') p.magnetized = true;
  }

  private updatePickups(dt: number) {
    const px = this.player.x;
    const py = this.player.y;
    const magnetSq = this.stats.magnet ** 2;
    const step = (450 * dt) / 1000;
    const all = this.pickups.getChildren() as Pickup[];

    for (let i = 0; i < all.length; i++) {
      const p = all[i];
      if (!p.active) continue;
      const dx = px - p.x;
      const dy = py - p.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < 20 * 20) {
        p.release();
        this.collect(p.kind, p.value, p.extra);
        if (this.choosing) return;
        continue;
      }
      if (p.magnetized || d2 < magnetSq) {
        p.magnetized = true;
        const d = Math.sqrt(d2);
        p.x += (dx / d) * step;
        p.y += (dy / d) * step;
      }
    }
  }

  gainXp(amount: number) {
    if (this.over) return;
    // nas fendas a experiência vem bem mais rápido (a partida é curta)
    if (this.rift) amount *= 3 * (1 + loadSave().endgame.dominion.xp * 0.2);
    this.xp += amount;
    // as gemas encaixadas ganham o mesmo XP e sobem junto com o personagem
    this.gainGemXp(amount);
    let gained = 0;
    while (this.xp >= this.xpNext && this.level < MAX_LEVEL) {
      this.xp -= this.xpNext;
      const hpBefore = this.stats.maxHp;
      this.level++;
      this.hp += this.stats.maxHp - hpBefore;
      this.xpNext = xpForLevel(this.level);
      gained++;
      this.passivePoints += passivePointsAt(this.level);
      this.ascPoints += ascPointsAt(this.level);
      // cada nível de base também vale meio nível de classe (mais pontos de habilidade)
      this.gainJob(Math.ceil(jobForLevel(this.jobLevel) / 2));
    }
    if (gained > 0) {
      const shops = Math.floor(this.runLevel() / SHOP_LEVEL_EVERY);
      if (shops > this.shopVisits && !this.rift) {
        this.shopVisits = shops;
        this.pendingShop = true;
      }
      this.checkSchedule();
      this.saveChar();
      this.events.emit('levelup', this.level, gained);
      this.fx.ring(this.player.x, this.player.y, 24, 4, 450, 0x9fe6ff, 0.5);
      this.openLevelScreens();
    }
  }

  /**
   * Ao upar: só abre tela se for a hora da escolha de classe ou da loja.
   * Os pontos de status e de habilidade ficam esperando no botão do HUD.
   * No começo da partida abre a janela de Status para os pontos iniciais.
   */
  openLevelScreens() {
    if (this.choosing) return;
    if (!this.classChoice() && !this.pendingTechnique && !this.pendingShop) return;
    this.choosing = true;
    this.scene.pause();
    this.nextScreen();
  }

  /** Próxima tela da fila: escolha de classe, cartas de nível, loja ou volta ao jogo */
  nextScreen() {
    const choice = this.classChoice();
    if (choice) this.scene.launch('LevelUp', choice);
    else if (this.pendingTechnique) {
      const t = this.techniqueChoice();
      if (t.options.length) this.scene.launch('LevelUp', t);
      else {
        this.pendingTechnique = false;
        this.nextScreen();
      }
    }
    else this.afterScreens();
  }

  /** Pontos esperando no HUD: árvore de passivas, Ascensão e gemas novas na bolsa */
  pendingPoints() {
    return { attr: this.passivePoints, skill: this.ascNodes().length ? this.ascPoints : 0, gems: this.gemNew };
  }

  // ---------------------------------------------------------------- atributos

  /** Sobe o atributo base (cartas e início da partida), até 99 */
  raiseAttr(a: Attr, n: number) {
    const k = Math.min(n, 99 - this.attrs[a]);
    if (k <= 0) return;
    this.changeAttr(() => {
      this.attrs[a] += k;
      this.attrEffects(a, k);
    });
    this.commitAttrs();
  }

  /** Sorteio com pesos, sem repetir */
  private pickWeighted<T>(list: { v: T; w: number }[], n: number): T[] {
    const pool = list.filter((x) => x.w > 0);
    const out: T[] = [];
    while (out.length < n && pool.length) {
      let r = Math.random() * pool.reduce((s, x) => s + x.w, 0);
      let i = 0;
      while (i < pool.length - 1 && (r -= pool[i].w) > 0) i++;
      out.push(pool[i].v);
      pool.splice(i, 1);
    }
    return out;
  }

  // ---------------------------------------------------------------- árvore de passivas e Ascensão

  /** Pontos da árvore de passivas (nível base) e nós escolhidos */
  passivePoints = 0;
  allocated = new Set<string>(['origem']);
  /** Pontos de Ascensão (níveis 15, 30, 45, 60), notáveis escolhidos e trocas feitas */
  ascPoints = 0;
  ascAlloc = new Set<string>();
  ascSwaps = 0;

  /** Por que o nó não pode ser escolhido agora (ou null se pode) */
  passiveBlock(id: string): string | null {
    if (!pnode(id)) return 'Nó desconhecido';
    if (this.allocated.has(id)) return 'Já escolhido';
    if (!neighbors(id).some((x) => this.allocated.has(x))) return 'Precisa estar ligado a um nó escolhido';
    if (this.passivePoints <= 0) return 'Sem pontos (ganhe subindo o nível base)';
    return null;
  }

  allocatePassive(id: string) {
    if (this.passiveBlock(id)) return false;
    this.passivePoints--;
    this.allocated.add(id);
    this.applyFx(pnode(id).fx, 1);
    return true;
  }

  /** Notáveis da Ascensão atual (vazio antes da 2ª classe) */
  ascNodes() {
    return this.ascendancy ? ASCENDANCY[this.ascendancy] ?? [] : [];
  }

  ascBlock(id: string): string | null {
    if (!this.ascNodes().some((n) => n.id === id)) return 'Não é da sua Ascensão';
    if (this.ascAlloc.has(id)) return 'Já escolhido';
    if (this.ascPoints < ASC_COST) return `Precisa de ${ASC_COST} pontos de Ascensão`;
    return null;
  }

  allocateAsc(id: string) {
    if (this.ascBlock(id)) return false;
    this.ascPoints -= ASC_COST;
    this.ascAlloc.add(id);
    this.applyFx(this.ascNodes().find((n) => n.id === id)!.fx, 1);
    return true;
  }

  /** A Ascensão "irmã" (para trocar) */
  ascSibling(): ClassId | null {
    return this.ascendancy ? ASC_PAIR[this.ascendancy] ?? null : null;
  }

  /** Troca de Ascensão pagando zeny (do guardado): devolve os pontos e troca o bônus */
  switchAscension() {
    const target = this.ascSibling();
    if (!target || !this.ascendancy) return 'Sem Ascensão para trocar';
    const cost = ascSwapCost(this.ascSwaps);
    const save = loadSave();
    if (save.zeny < cost) return `Precisa de ${cost} zeny guardados`;
    save.zeny -= cost;
    writeSave(save);
    for (const id of this.ascAlloc) this.applyFx(this.ascNodes().find((n) => n.id === id)!.fx, -1);
    this.ascPoints += this.ascAlloc.size * ASC_COST;
    this.ascAlloc.clear();
    this.ascSwaps++;
    this.addStats(this.ascendancy, -1);
    this.addStats(target, 1);
    this.ascendancy = target;
    if (this.hp > this.stats.maxHp) this.hp = this.stats.maxHp;
    this.burst(this.player.x, this.player.y, 30);
    this.events.emit('toast', `Ascensão trocada: agora você é ${CLASSES[target].name}!`, '#ffd27a');
    return null;
  }

  /**
   * Depois de uma tela de nível/classe/status: abre a loja se for a vez (a cada 10 níveis)
   * ou volta ao jogo.
   */
  afterScreens() {
    if (this.takeShopVisit()) {
      this.bankZeny();
      this.scene.launch('Shop', { inRun: true });
      return;
    }
    this.scene.resume();
    this.closeLevelScreens();
    this.events.emit('status-closed');
  }

  /** Escolhas da progressão: estilo de arma (nível 5) e Ascensão (nível 15) */
  classChoice(): LevelUpData | null {
    if (!this.styleId && this.level >= PROFESSION_LEVEL) return this.styleChoice();
    if (!this.ascendancy && this.level >= SECOND_CLASS_LEVEL) return this.ascChoice();
    return null;
  }

  /** Nível 5: escolha do estilo de arma (a arma e a 1ª gema dela) */
  private styleChoice(): LevelUpData {
    const options: Upgrade[] = STYLES.map((st) => ({
      id: `estilo-${st.id}`, title: st.name, color: st.color,
      desc: `${st.desc}\nBuild: ${st.build}\nGanha: ${equipById(st.weapon)?.name} + gema ${SKILLS[st.gem].name}`,
      apply: (g: GameScene) => g.chooseStyle(st.id),
    }));
    return {
      level: this.level, promotion: null, options,
      choiceTitle: 'ESCOLHA SEU ESTILO',
      choiceSubtitle: `Nível ${this.level}: a arma define as habilidades. Dá para trocar depois (loja, gemas e árvore).`,
    };
  }

  /** Nível 15: escolha da Ascensão (especialização; o herói continua o mesmo) */
  private ascChoice(): LevelUpData {
    const options: Upgrade[] = ASC_IDS.map((id) => ({
      id: `asc-${id}`, title: CLASSES[id].name, color: LINES[lineOf(id)!].color,
      desc: `${ASC_DESC[id]}\nNotáveis: ${(ASCENDANCY[id] ?? []).map((n) => n.name).join(', ')}`,
      apply: (g: GameScene) => g.chooseAscension(id),
    }));
    return {
      level: this.level, promotion: null, options,
      choiceTitle: 'ESCOLHA SUA ASCENSÃO',
      choiceSubtitle: `Nível ${this.level}: notáveis poderosos (2 pontos nos níveis 15, 30, 45 e 60) e uma gema de presente`,
    };
  }

  /** Nome mostrado do herói: Aventureiro ou a Ascensão escolhida */
  heroTitle() {
    return this.ascendancy ? CLASSES[this.ascendancy].name : 'Aventureiro';
  }

  /** Chamado quando a janela de Status (do nível ou da pausa) fecha */
  closeLevelScreens() {
    this.choosing = false;
  }

  // ---------------------------------------------------------------- estilo e Ascensão (herói único)

  private addStats(cls: ClassId, sign: 1 | -1) {
    for (const [k, v] of Object.entries(CLASSES[cls].statBonus) as [keyof Stats, number][]) this.stats[k] += sign * v;
  }

  /** Estilo de arma: equipa a arma do estilo, dá a 1ª gema e o bônus de status */
  chooseStyle(id: string) {
    const st = styleById(id);
    if (!st) return;
    this.styleId = id;
    this.line = st.line;
    this.addStats(st.bonusFrom, 1);
    const save = loadSave();
    if (!save.owned.includes(st.weapon)) save.owned.push(st.weapon);
    save.equip.arma = st.weapon;
    writeSave(save);
    this.reapplyEquipment();
    // gemas de ataque que não funcionam com a arma nova vão para a bolsa (liberam o slot)
    for (const sk of [...this.skills.keys()]) if (!this.skillUsable(sk)) this.unsocketGem(sk);
    this.gainGem(st.gem);
    this.hp = this.stats.maxHp;
    this.celebrate();
    this.events.emit('toast', `Estilo: ${st.name}! ${equipById(st.weapon)?.name} equipada`, '#ffd27a');
  }

  /** Ascensão: libera os notáveis dela, dá o bônus de status e uma gema de presente */
  chooseAscension(id: ClassId) {
    this.ascendancy = id;
    this.addStats(id, 1);
    this.hp = this.stats.maxHp;
    this.pendingTechnique = true;
    this.celebrate();
    this.events.emit('toast', `Ascensão: ${CLASSES[id].name}! Notáveis no botão do HUD e uma gema de presente`, '#ffd27a');
  }

  /** Brilho e onda de choque das escolhas importantes */
  private celebrate() {
    this.sparkBudget = 40;
    this.burst(this.player.x, this.player.y, 40);
    this.cameras.main.flash(500, 255, 230, 150);
    this.fx.ring(this.player.x, this.player.y, 30, 8, 500, 0xffe9a0, 0.5);
    for (const e of this.queryEnemies(this.player.x, this.player.y, 240, this.nearBuf).slice()) {
      if (e.active && Phaser.Math.Distance.Between(e.x, e.y, this.player.x, this.player.y) < 240) {
        this.damageEnemy(e, 40 * this.stats.might, 500, this.player.x, this.player.y);
      }
    }
  }

  /** Gema de presente da Ascensão: as ativas dela que você ainda não tem */
  techniqueChoice(): LevelUpData {
    const ids = TREE.filter((n) => n.cls === this.ascendancy && !n.passive && !this.gemOwned(n.id)).map((n) => n.id);
    const options: Upgrade[] = ids.map((id) => {
      const n = treeNode(id);
      return {
        id: `tec-${id}`, title: nodeName(n), color: nodeColor(n),
        desc: SKILLS[id as SkillId].levelDesc[0] + `\n${scaleLabel(id as SkillId)}` + (weaponReq(id as SkillId) ? `\nArma: ${weaponReq(id as SkillId)}${this.skillUsable(id as SkillId) ? ' ✓' : ' (equipe uma)'}` : ''),
        apply: (g: GameScene) => g.gainGem(id),
      };
    });
    return {
      level: this.level, promotion: null, options,
      choiceTitle: `GEMA DE ${this.heroTitle().toUpperCase()}`,
      choiceSubtitle: 'Gema de ATAQUE de presente; as outras caem dos monstros e chefes ou são compradas (tela de Gemas)',
    };
  }

  addSkill(id: SkillId) {
    const existing = this.skills.get(id);
    if (existing) {
      if (existing.level < SKILLS[id].maxLevel) existing.levelUp();
    }
    else this.skills.set(id, createSkill(id, this));
  }

  // ---------------------------------------------------------------- desempenho

  /**
   * A cada 2 segundos confere o FPS real. Se estiver baixo, reduz o limite de
   * inimigos e de números de dano até o jogo voltar a rodar liso.
   */
  private adaptQuality(dt: number) {
    this.qualityTimer += dt;
    if (this.qualityTimer < 2000) return;
    this.qualityTimer = 0;
    const fps = this.game.loop.actualFps;
    if (fps < 45 && this.maxEnemies > this.minEnemies) {
      this.maxEnemies = Math.max(this.minEnemies, Math.round(this.maxEnemies * 0.85));
      this.fx.maxNumbers = Math.max(8, this.fx.maxNumbers - 5);
    }
  }

  private gameOver() {
    this.over = true;
    const dieAnim = `${CLASSES[this.classId].texture}-die`;
    if (this.anims.exists(dieAnim)) this.player.play(dieAnim);
    else this.player.setTint(0x555555);
    const save = loadSave();
    save.zeny += this.zenyRun;
    const runTotal = this.zenyRun + this.zenyBanked;
    if (this.elapsed > save.best.time) save.best.time = this.elapsed;
    if (this.level > save.best.level) save.best.level = this.level;
    writeSave(save);
    this.saveChar(true);
    const result: RunResult = {
      charName: this.char?.name,
      levelsGained: this.level - this.startLevel,
      time: this.elapsed,
      level: this.level,
      className: this.heroTitle(),
      kills: this.kills,
      line: this.line,
      zeny: runTotal,
      zenyTotal: save.zeny,
      cards: this.cards.length,
      rift: !!this.rift,
    };
    this.time.delayedCall(800, () => {
      this.scene.stop('UI');
      this.scene.start('GameOver', result);
    });
  }
}

/** Gerador pseudoaleatório fixo por célula do mapa (mesma célula = mesma decoração) */
function cellRandom(cx: number, cy: number) {
  let h = Math.imul(cx, 374761393) ^ Math.imul(cy, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Decorações "em pé" (o herói passa na frente ou atrás) */
const TALL_DECOR = new Set(['deco-arbusto', 'deco-cacto', 'deco-coluna', 'deco-cristal']);

/** Escolhe um item de uma lista [valor, peso] usando um número de 0 a 1 */
function pickWeighted(list: [string, number][], r: number) {
  const total = list.reduce((s, [, w]) => s + w, 0);
  let acc = r * total;
  for (const [v, w] of list) {
    acc -= w;
    if (acc <= 0) return v;
  }
  return list[list.length - 1][0];
}
