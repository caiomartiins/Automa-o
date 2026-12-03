import Phaser from 'phaser';
import type { GameScene } from './scenes/GameScene';
import { CLASSES, type ClassId } from './data/classes';
import { ASC_PAIR, LEGACY_STYLE, styleById } from './data/styles';
import { ASCENDANCY, ASC_COST, ascSwapCost, neighbors, pnode } from './data/passivetree';
import { TREE, MAX_ACTIVE, MAX_PASSIVE, nodeMax, treeNode, type TreeId } from './data/skilltree';
import type { SkillId } from './data/skills';
import { gemLevelFromXp, gemXpReq } from './data/progression';
import { SUPPORT_LINKS, SUPPORT_MAX, SUPPORTS, type SupportId } from './data/supports';
import { baseWeapon, equipById, type EquipStats, type WeaponType } from './data/equipment';
import { weaponOk } from './data/skills';
import { activeChar, loadSave, writeSave, type CharSave } from './save';
import { ACTS, ACT_RES_BONUS, ATTR_FX } from './data/rpg';
import { BASE_STATS } from './data/stats';
import { RIFT_RES_PENALTY } from './data/endgame';
import type { Attr } from './data/rpg';

/**
 * O personagem salvo FORA da partida (área do personagem na home): mesma interface que o
 * GameScene usa nas telas da Árvore, Gemas e Ascensão, mas lendo e gravando o save.
 */
export class CharModel {
  readonly offline = true;
  events = new Phaser.Events.EventEmitter();
  gemNew = 0;
  zenyRun = 0;

  constructor(public c: CharSave) {}

  private save() {
    writeSave(loadSave());
  }

  /** Herói único: a "classe" é sempre a mesma; o que muda é o estilo e a Ascensão */
  get classId(): ClassId {
    return 'aprendiz';
  }

  get styleId(): string | null {
    return this.c.style ?? (this.c.classes[0] ? LEGACY_STYLE[this.c.classes[0]] ?? null : null);
  }

  get ascendancy(): ClassId | null {
    return this.c.asc ?? this.c.classes[1] ?? null;
  }

  get line() {
    return styleById(this.styleId)?.line ?? null;
  }

  heroTitle() {
    return this.ascendancy ? CLASSES[this.ascendancy].name : 'Aventureiro';
  }

  // ------------------------------------------------------------------ árvore de progressão

  get passivePoints() {
    return this.c.passivePoints;
  }

  get allocated() {
    return new Set(this.c.allocated);
  }

  passiveBlock(id: string): string | null {
    if (!pnode(id)) return 'Nó desconhecido';
    if (this.c.allocated.includes(id)) return 'Já escolhido';
    if (!neighbors(id).some((x) => this.c.allocated.includes(x))) return 'Precisa estar ligado a um nó escolhido';
    if (this.c.passivePoints <= 0) return 'Sem pontos (ganhe subindo o nível base)';
    return null;
  }

  allocatePassive(id: string) {
    if (this.passiveBlock(id)) return false;
    this.c.passivePoints--;
    this.c.allocated.push(id);
    this.save();
    return true;
  }

  // ------------------------------------------------------------------ Ascensão

  ascNodes() {
    return this.ascendancy ? ASCENDANCY[this.ascendancy] ?? [] : [];
  }

  get ascPoints() {
    return this.c.ascPoints;
  }

  get ascAlloc() {
    return new Set(this.c.ascAlloc);
  }

  get ascSwaps() {
    return this.c.ascSwaps;
  }

  ascBlock(id: string): string | null {
    if (!this.ascNodes().some((n) => n.id === id)) return 'Não é da sua Ascensão';
    if (this.c.ascAlloc.includes(id)) return 'Já escolhido';
    if (this.c.ascPoints < ASC_COST) return `Precisa de ${ASC_COST} pontos de Ascensão`;
    return null;
  }

  allocateAsc(id: string) {
    if (this.ascBlock(id)) return false;
    this.c.ascPoints -= ASC_COST;
    this.c.ascAlloc.push(id);
    this.save();
    return true;
  }

  ascSibling(): ClassId | null {
    return this.ascendancy ? ASC_PAIR[this.ascendancy] ?? null : null;
  }

  switchAscension() {
    const target = this.ascSibling();
    if (!target) return 'Sem Ascensão para trocar';
    const cost = ascSwapCost(this.c.ascSwaps);
    const save = loadSave();
    if (save.zeny < cost) return `Precisa de ${cost} zeny guardados`;
    save.zeny -= cost;
    this.c.ascPoints += this.c.ascAlloc.length * ASC_COST;
    this.c.ascAlloc = [];
    this.c.ascSwaps++;
    this.c.asc = target;
    this.save();
    return null;
  }

  afterScreens() {}

  /** Arma em uso: a equipada ou, sem nenhuma, a básica da linhagem */
  weaponType(): WeaponType {
    return equipById(loadSave().equip.arma)?.weapon ?? baseWeapon(this.line);
  }

  skillUsable(id: SkillId) {
    return weaponOk(id, this.weaponType());
  }

  // ------------------------------------------------------------------ gemas

  jobTotal() {
    return this.c.jobCarry + this.c.jobLevel;
  }

  canUseTab(_cls: ClassId) {
    return true;
  }

  canUseGem(id: TreeId) {
    return !!treeNode(id);
  }

  get gemBag() {
    return this.c.gemBag as TreeId[];
  }

  gemSocketed(id: TreeId) {
    return this.c.gems.includes(id);
  }

  gemOwned(id: TreeId) {
    return this.gemSocketed(id) || this.c.gemBag.includes(id);
  }

  gemTarget(id: TreeId) {
    return gemLevelFromXp(this.c.gemXp[id] ?? 0, nodeMax(treeNode(id)));
  }

  gemXpInfo(id: TreeId) {
    const max = nodeMax(treeNode(id));
    const lv = this.gemTarget(id);
    const xp = this.c.gemXp[id] ?? 0;
    if (lv >= max) return { lv, max, pct: 1, next: null as number | null };
    const a = gemXpReq(lv, max);
    const b = gemXpReq(lv + 1, max);
    return { lv, max, pct: (xp - a) / (b - a), next: b - xp };
  }

  nodeLevel(id: TreeId) {
    return this.gemSocketed(id) ? this.gemTarget(id) : 0;
  }

  private slots() {
    let active = 0;
    let passive = 0;
    for (const id of this.c.gems) {
      if (treeNode(id as TreeId).passive) passive++;
      else active++;
    }
    return { active, passive };
  }

  socketBlock(id: TreeId): string | null {
    const n = treeNode(id);
    if (this.gemSocketed(id)) return 'Já encaixada';
    if (!this.canUseGem(id)) return `Só funciona para ${CLASSES[n.cls].name}`;
    const c = this.slots();
    if (n.passive ? c.passive >= MAX_PASSIVE : c.active >= MAX_ACTIVE) return n.passive ? 'Slots de DEFESA cheios' : 'Slots de ATAQUE cheios';
    return null;
  }

  socketGem(id: TreeId) {
    if (this.socketBlock(id)) return false;
    this.c.gemBag = this.c.gemBag.filter((x) => x !== id);
    this.c.gems.push(id);
    this.save();
    return true;
  }

  unsocketGem(id: TreeId) {
    if (!this.gemSocketed(id)) return false;
    this.c.gems = this.c.gems.filter((x) => x !== id);
    for (const sup of this.c.supLinks[id] ?? []) if (!this.c.supBag.includes(sup)) this.c.supBag.push(sup);
    delete this.c.supLinks[id];
    if (!this.c.gemBag.includes(id)) this.c.gemBag.push(id);
    this.save();
    return true;
  }

  swapGem(out: TreeId, into: TreeId) {
    if (!!treeNode(out).passive !== !!treeNode(into).passive || !this.gemSocketed(out) || !this.canUseGem(into)) return false;
    this.unsocketGem(out);
    return this.socketGem(into);
  }

  gemShop() {
    return TREE.filter((n) => this.canUseTab(n.cls) && this.gemTarget(n.id) < nodeMax(n)).map((n) => n.id);
  }

  gemPrice(id: TreeId) {
    return Math.round((this.gemOwned(id) ? 700 : 450) * (1 + this.c.gemsBought * 0.3));
  }

  private pay(price: number): string | null {
    const save = loadSave();
    if (save.zeny < price) return `Precisa de ${price} zeny`;
    save.zeny -= price;
    this.c.gemsBought++;
    return null;
  }

  buyGem(id: TreeId): string | null {
    if (!this.gemShop().includes(id)) return 'Indisponível';
    const err = this.pay(this.gemPrice(id));
    if (err) return err;
    const n = treeNode(id);
    if (this.gemOwned(id)) this.c.gemXp[id] = gemXpReq(this.gemTarget(id) + 1, nodeMax(n));
    else if (!this.socketBlock(id)) this.c.gems.push(id);
    else this.c.gemBag.push(id);
    this.save();
    return null;
  }

  // ------------------------------------------------------------------ suportes

  get supBag() {
    return this.c.supBag as SupportId[];
  }

  get supLinks() {
    return this.c.supLinks as Partial<Record<SkillId, SupportId[]>>;
  }

  supportLevel(id: SupportId) {
    return gemLevelFromXp(this.c.supXp[id] ?? 0, SUPPORT_MAX);
  }

  supportsSocketed(): SupportId[] {
    return Object.values(this.c.supLinks).flat() as SupportId[];
  }

  supportOwned(id: SupportId) {
    return this.c.supBag.includes(id) || this.supportsSocketed().includes(id);
  }

  supportHost(id: SupportId): SkillId | null {
    for (const [sk, list] of Object.entries(this.c.supLinks)) if (list.includes(id)) return sk as SkillId;
    return null;
  }

  linkBlock(sup: SupportId, skill: SkillId): string | null {
    if (!this.gemSocketed(skill)) return 'Habilidade não encaixada';
    if (!this.c.supBag.includes(sup)) return 'O suporte não está na bolsa';
    if ((this.c.supLinks[skill]?.length ?? 0) >= SUPPORT_LINKS) return `Essa habilidade já tem ${SUPPORT_LINKS} suportes`;
    return null;
  }

  linkSupport(sup: SupportId, skill: SkillId) {
    if (this.linkBlock(sup, skill)) return false;
    this.c.supBag = this.c.supBag.filter((x) => x !== sup);
    this.c.supLinks[skill] = [...(this.c.supLinks[skill] ?? []), sup];
    this.save();
    return true;
  }

  unlinkSupport(sup: SupportId) {
    const host = this.supportHost(sup);
    if (!host) return false;
    this.c.supLinks[host] = this.c.supLinks[host].filter((x) => x !== sup);
    if (!this.c.supLinks[host].length) delete this.c.supLinks[host];
    if (!this.c.supBag.includes(sup)) this.c.supBag.push(sup);
    this.save();
    return true;
  }

  supportPrice(id: SupportId) {
    return Math.round((this.supportOwned(id) ? 800 : 600) * (1 + this.c.gemsBought * 0.3));
  }

  buySupport(id: SupportId): string | null {
    if (this.supportOwned(id) && this.supportLevel(id) >= SUPPORT_MAX) return 'Já no máximo';
    const err = this.pay(this.supportPrice(id));
    if (err) return err;
    if (this.supportOwned(id)) this.c.supXp[id] = gemXpReq(this.supportLevel(id) + 1, SUPPORT_MAX);
    else this.c.supBag.push(id);
    this.save();
    return null;
  }

  // ------------------------------------------------------------------ resumo para a área do personagem

  /** Atributos, resistências e área vindos da árvore, Ascensão e equipamento (sem cartas e mascote) */
  summary() {
    const attrs: Record<Attr, number> = { for: 5, agi: 5, vit: 5, int: 5, des: 5, sor: 5 };
    const res = { fogo: 0, agua: 0, vento: 0, terra: 0 };
    let area = 0;
    let hpPct = 0;
    let flatHp = BASE_STATS.maxHp;
    const st = styleById(this.styleId);
    if (st) flatHp += CLASSES[st.bonusFrom].statBonus.maxHp ?? 0;
    if (this.ascendancy) flatHp += CLASSES[this.ascendancy].statBonus.maxHp ?? 0;
    // recompensa da campanha: +5% em todas as resistências por ato concluído
    for (const e of Object.keys(res) as (keyof typeof res)[]) res[e] += this.c.acts.length * ACT_RES_BONUS;
    const fxs = [
      ...this.c.allocated.filter((id) => id !== 'origem' && pnode(id)).map((id) => pnode(id).fx),
      ...this.ascNodes().filter((n) => this.c.ascAlloc.includes(n.id)).map((n) => n.fx),
    ];
    for (const f of fxs) {
      for (const [a, v] of Object.entries(f.attrs ?? {})) attrs[a as Attr] += v ?? 0;
      for (const [e, v] of Object.entries(f.res ?? {})) res[e as keyof typeof res] += v ?? 0;
      area += f.area ?? 0;
      hpPct += f.hpPct ?? 0;
    }
    const save = loadSave();
    for (const id of Object.values(save.equip)) {
      const st: EquipStats | undefined = equipById(id)?.stats;
      if (!st) continue;
      for (const [a, v] of Object.entries(st.attrs ?? {})) attrs[a as Attr] += v ?? 0;
      res.fogo += st.resFogo ?? 0;
      res.agua += st.resAgua ?? 0;
      res.vento += st.resVento ?? 0;
      res.terra += st.resTerra ?? 0;
      for (const e of Object.keys(res) as (keyof typeof res)[]) res[e] += st.resAll ?? 0;
      flatHp += st.hp ?? 0;
    }
    // vida estimada (sem cartas e mascote), pela mesma fórmula do jogo
    const hp = Math.round((flatHp + (this.c.level - 1) * ATTR_FX.hpPerLevel) * (1 + attrs.vit / 100) * (1 + hpPct));
    return { attrs, res, area, hp };
  }

  /** Requisitos recomendados para entrar nas Fendas (endgame), com ✓/✖ */
  endgameChecklist() {
    const sum = this.summary();
    const ok = (e: keyof typeof sum.res) => sum.res[e] - RIFT_RES_PENALTY >= 0.75;
    const fmt = (e: keyof typeof sum.res) => `${Math.round((sum.res[e] - RIFT_RES_PENALTY) * 100)}%`;
    const atk = this.c.gems.filter((id) => !treeNode(id as TreeId).passive).length;
    const def = this.c.gems.length - atk;
    return [
      { ok: this.c.acts.length >= ACTS.length, label: `Campanha concluída (${this.c.acts.length}/${ACTS.length} atos)` },
      { ok: this.c.level >= ENDGAME_LEVEL, label: `Nível ${ENDGAME_LEVEL} ou mais (agora ${this.c.level})` },
      { ok: !!this.ascendancy, label: 'Ascensão escolhida (nível 15)' },
      { ok: ok('fogo') && ok('agua') && ok('vento') && ok('terra'), label: `Resistências em 75% nas Fendas (com −60%): Fogo ${fmt('fogo')} • Água ${fmt('agua')} • Vento ${fmt('vento')} • Terra ${fmt('terra')}` },
      { ok: sum.hp >= ENDGAME_HP, label: `Vida ${ENDGAME_HP} ou mais (estimada: ${sum.hp})` },
      { ok: atk >= MAX_ACTIVE && def >= MAX_PASSIVE, label: `Gemas completas: ${atk}/${MAX_ACTIVE} de ATAQUE e ${def}/${MAX_PASSIVE} de DEFESA` },
    ];
  }
}

/** Referências para o endgame (avisos, não bloqueiam) */
export const ENDGAME_LEVEL = 60;
export const ENDGAME_HP = 900;

export type Progress = GameScene | CharModel;

/** O personagem das telas de Árvore/Gemas/Ascensão: o da partida ou o salvo (fora da partida) */
export function progressFor(scene: Phaser.Scene, offline?: boolean): Progress {
  if (offline) return new CharModel(activeChar(loadSave()));
  return scene.scene.get('Game') as GameScene;
}

export { SUPPORTS };
