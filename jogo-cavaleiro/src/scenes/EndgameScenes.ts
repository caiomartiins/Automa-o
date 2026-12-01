import Phaser from 'phaser';
import { activeChar, loadSave, writeSave } from '../save';
import { ITEM_SLOT_NAME, slotsFor, type Slot } from '../data/equipment';
import {
  DOMINION, DOMINION_IDS, ORBS, ORB_IDS, REALMS, RIFT_MODS, RIFT_NODES, SIGILS_NEEDED,
  affixItemName, affixText, applyOrb, baseOf, fragmentReward, nodeById, nodeOpen,
  type AffixItem, type Fragment, type OrbId, type RiftNode, type RiftRewards,
} from '../data/endgame';
import { CharModel } from '../progress';
import { atmosphere, dim, glowTitle, isPortrait, onResize, uiButton, uiPanel, uiScale, uiWindow, WIN, wtext } from '../ui';

const BOSS_NAME: Record<string, string> = {
  zumbi: 'Carniçal', aranha: 'Rainha Magmática', bafome: 'Bafome', minotauro: 'Minotauro Brutal', lich: 'Lorde Ossário', arauto: 'Arauto do Vazio',
};
const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
const pct = (v: number) => `${Math.round(v * 100)}%`;
const rarityColor = (it: AffixItem) => (it.rarity === 'raro' ? WIN.gold : WIN.epic);

// ======================================================================= MAPA DAS FENDAS

interface AtlasData { sel?: string; frag?: string; mode?: 'mapa' | 'dominio' }

/** Mapa das Fendas: escolher a fenda e o fragmento, gastar Domínio, ir para a Bancada */
export class AtlasScene extends Phaser.Scene {
  private d: AtlasData = {};

  constructor() {
    super('Atlas');
  }

  init(data: AtlasData) {
    this.d = data ?? {};
  }

  private redraw(patch: Partial<AtlasData>) {
    this.scene.restart({ ...this.d, ...patch });
  }

  create() {
    const { width, height } = this.scale;
    const s = uiScale(this);
    const portrait = isPortrait(this);
    const save = loadSave();
    const eg = save.endgame;
    atmosphere(this, 'chao-caverna');
    dim(this, 0.25);
    const titleY = portrait ? 50 : 32;
    glowTitle(this, width / 2, titleY, 'FENDAS', Math.min(44, width / 12));

    const w = Math.min(width - 24, 1100);
    const x0 = (width - w) / 2;
    const top = titleY + (portrait ? 38 : 30);
    const btnH = 40 * s;
    const h = height - top - 12;
    const win = uiWindow(this, x0, top, w, h,
      `Domínio: ${eg.points} pt(s)   •   Sigilos ${eg.sigils}/${SIGILS_NEEDED}   •   Fragmentos ${eg.fragments.length}`, s);
    const c = win.c;
    const pad = 12;
    let y = win.top + 8;

    if (this.d.mode === 'dominio') {
      this.dominion(c, pad, y, w - pad * 2, h - win.top - btnH - 30, s);
    } else {
      // ---- mapa: 4 domínios com 4 fendas cada, e o Núcleo
      const cols = 4;
      const gap = 8;
      const cell = (w - pad * 2 - gap * (cols - 1)) / cols;
      const rowH = Math.min(cell * 0.62, 78 * s);
      const sel = this.d.sel ?? RIFT_NODES.find((n) => nodeOpen(eg, n) && !(eg.done[n.id] > 0))?.id ?? 'f1';
      REALMS.slice(0, 4).forEach((realm, r) => {
        c.add(wtext(this, pad, y, realm.name, 12 * s, hex(realm.color), true));
        y += 16 * s;
        for (let k = 0; k < 4; k++) {
          const node = RIFT_NODES[r * 4 + k];
          this.nodeButton(c, node, pad + k * (cell + gap), y, cell, rowH, s, node.id === sel);
        }
        y += rowH + 8;
      });
      const nuc = nodeById('nucleo');
      this.nodeButton(c, nuc, pad, y, w - pad * 2, rowH * 0.85, s, sel === 'nucleo');
      y += rowH * 0.85 + 10;

      // ---- detalhes da fenda escolhida e os fragmentos daquele tier
      this.details(c, nodeById(sel), pad, y, w - pad * 2, h - y - btnH - 24, s);
    }

    // ---- botões de baixo
    const by = h - 12 - btnH / 2;
    const bw = (w - pad * 2 - 16) / 3;
    const dom = this.d.mode === 'dominio';
    c.add(uiButton(this, pad + bw / 2, by, bw, btnH, 'Bancada', () => this.scene.start('Craft'), { size: 15 * s }).c);
    c.add(uiButton(this, w / 2, by, bw, btnH, dom ? 'Mapa' : `Domínio${eg.points ? ` (${eg.points})` : ''}`, () => this.redraw({ mode: dom ? 'mapa' : 'dominio' }), { size: 15 * s, primary: !dom && eg.points > 0 }).c);
    c.add(uiButton(this, w - pad - bw / 2, by, bw, btnH, 'Menu', () => this.scene.start('Menu'), { size: 15 * s }).c);
    onResize(this, () => this.scene.restart(this.d));
  }

  private nodeButton(c: Phaser.GameObjects.Container, node: RiftNode, x: number, y: number, w: number, h: number, s: number, sel: boolean) {
    const eg = loadSave().endgame;
    const open = nodeOpen(eg, node);
    const wins = eg.done[node.id] ?? 0;
    const color = REALMS[node.realm].color;
    const card = this.add.container(x, y);
    card.add(uiPanel(this, 0, 0, w, h, sel ? WIN.hover : open ? WIN.panel : WIN.iconBg));
    card.add(this.add.rectangle(1, 1, 5, h - 2, open ? color : 0x3a3f50).setOrigin(0));
    if (sel) card.add(this.add.rectangle(w / 2, h / 2, w - 2, h - 2).setStrokeStyle(2, WIN.select));
    const tier = node.id === 'nucleo' ? 'SUPREMO' : `T${node.tier}`;
    card.add(wtext(this, 10, 5, `${tier}${node.sigil ? '  ◆' : ''}`, 12 * s, open ? hex(color) : WIN.muted, true));
    card.add(wtext(this, 10, 5 + 16 * s, open ? node.name : '🔒 ' + node.name, 11 * s, open ? WIN.text : WIN.muted).setWordWrapWidth(w - 14));
    if (wins) card.add(wtext(this, w - 6, 5, `✓${wins}`, 11 * s, WIN.good, true).setOrigin(1, 0));
    const zone = this.add.zone(0, 0, w, h).setOrigin(0).setInteractive({ useHandCursor: true });
    zone.on('pointerup', () => this.redraw({ sel: node.id, frag: undefined }));
    card.add(zone);
    c.add(card);
  }

  private details(c: Phaser.GameObjects.Container, node: RiftNode, x: number, y: number, w: number, h: number, s: number) {
    const save = loadSave();
    const eg = save.endgame;
    c.add(uiPanel(this, x, y, w, h));
    const open = nodeOpen(eg, node);
    const supreme = node.id === 'nucleo';
    const head = supreme
      ? `Núcleo do Vazio — chefe supremo: Arauto do Vazio (exige ${SIGILS_NEEDED} Sigilos)`
      : `${node.name} (T${node.tier}) — guardião: ${BOSS_NAME[node.boss]}${node.sigil ? ' • solta um Sigilo na 1ª vitória' : ''}`;
    c.add(wtext(this, x + 10, y + 8, head, 13 * s, WIN.accent, true).setWordWrapWidth(w - 20));
    let yy = y + 12 + 34 * s;
    if (!open) {
      const why = supreme ? `Junte ${SIGILS_NEEDED} Sigilos vencendo os guardiões de domínio (T4, T8, T12 e T16). Você tem ${eg.sigils}.`
        : `Vença a fenda T${node.tier - 1} para liberar esta.`;
      c.add(wtext(this, x + 10, yy, why, 12 * s, WIN.label).setWordWrapWidth(w - 20));
      return;
    }
    // fragmentos que servem nesta fenda (mesmo tier). T1 e Núcleo podem ser abertos sem fragmento.
    const tier = supreme ? 16 : node.tier;
    const frags = eg.fragments.filter((f) => f.tier === tier).sort((a, b) => fragmentReward(b) - fragmentReward(a));
    const free = node.tier === 1 || supreme;
    const chosen = frags.find((f) => f.uid === this.d.frag) ?? null;
    c.add(wtext(this, x + 10, yy, frags.length
      ? `Fragmentos T${tier} (${frags.length}): toque em um para escolher`
      : free ? 'Sem fragmentos deste tier: pode abrir sem modificadores.' : `Você não tem fragmento T${tier}. Fragmentos caem ao vencer fendas.`, 12 * s, WIN.label));
    yy += 22 * s;
    const rowH = 30 * s;
    const maxRows = Math.max(1, Math.floor((y + h - 56 * s - yy) / (rowH + 4)));
    frags.slice(0, maxRows).forEach((f, i) => {
      const ry = yy + i * (rowH + 4);
      const on = chosen?.uid === f.uid;
      const row = this.add.container(x + 8, ry);
      row.add(uiPanel(this, 0, 0, w - 16, rowH, on ? WIN.hover : WIN.rowAlt));
      if (on) row.add(this.add.rectangle((w - 16) / 2, rowH / 2, w - 18, rowH - 2).setStrokeStyle(2, WIN.select));
      const mods = f.mods.length ? f.mods.map((m) => RIFT_MODS[m].name).join(', ') : 'sem modificadores';
      row.add(wtext(this, 8, rowH / 2, `+${pct(fragmentReward(f))} recomp.  •  ${mods}`, 11 * s, f.mods.length ? WIN.text : WIN.muted).setOrigin(0, 0.5)
        .setWordWrapWidth(w - 32));
      const zone = this.add.zone(0, 0, w - 16, rowH).setOrigin(0).setInteractive({ useHandCursor: true });
      zone.on('pointerup', () => this.redraw({ frag: f.uid }));
      row.add(zone);
      c.add(row);
    });
    if (chosen) {
      const det = chosen.mods.map((m) => RIFT_MODS[m].desc).join('  •  ');
      if (det) c.add(wtext(this, x + 10, y + h - 50 * s - 22 * s, det, 11 * s, WIN.bad).setWordWrapWidth(w - 20));
    }
    const canGo = !!chosen || free;
    const label = chosen ? `Abrir Fenda T${tier}` : free ? 'Abrir Fenda (sem fragmento)' : 'Escolha um fragmento';
    c.add(uiButton(this, x + w / 2, y + h - 10 - 20 * s, Math.min(w - 20, 360 * s), 40 * s, label, () => this.ready(node, chosen), { size: 15 * s, primary: canGo, enabled: canGo }).c);
  }

  /**
   * "Pronto para as Fendas?": confere os requisitos recomendados (campanha, nível, Ascensão,
   * resistências com -60%, vida e gemas). Tudo ✓ entra direto; senão avisa (dá para entrar mesmo assim).
   */
  private ready(node: RiftNode, chosen: Fragment | null) {
    const list = new CharModel(activeChar(loadSave())).endgameChecklist();
    if (list.every((r) => r.ok)) {
      this.start(node, chosen);
      return;
    }
    const { width, height } = this.scale;
    const s = uiScale(this);
    const layer = this.add.container(0, 0).setDepth(1000);
    layer.add(this.add.rectangle(0, 0, width, height, 0x000000, 0.7).setOrigin(0).setInteractive());
    const w = Math.min(width - 24, 620 * s);
    const rowH = 34 * s;
    const h = 60 * s + list.length * rowH + 70 * s;
    const win = uiWindow(this, (width - w) / 2, (height - h) / 2, w, h, 'Pronto para as Fendas?', s);
    layer.add(win.c);
    list.forEach((r, i) => {
      const y = win.top + 10 + i * rowH;
      win.c.add(wtext(this, 14, y + rowH / 2, r.ok ? '✓' : '✖', 16 * s, r.ok ? WIN.good : '#ff6a5a', true).setOrigin(0, 0.5));
      win.c.add(wtext(this, 14 + 24 * s, y + rowH / 2, r.label, 11.5 * s, r.ok ? WIN.text : '#ffb08a', !r.ok).setOrigin(0, 0.5).setWordWrapWidth(w - 40 - 24 * s));
    });
    win.c.add(wtext(this, w / 2, h - 58 * s, 'Nas Fendas as resistências caem 60% e os monstros são do nível da área (T1 = 65 ... T16 = 80).', 10.5 * s, WIN.muted).setOrigin(0.5, 1).setWordWrapWidth(w - 24));
    const bw = (w - 36) / 2;
    win.c.add(uiButton(this, 12 + bw / 2, h - 12 - 18 * s, bw, 36 * s, 'Voltar e preparar', () => layer.destroy(), { size: 13 * s }).c);
    win.c.add(uiButton(this, w - 12 - bw / 2, h - 12 - 18 * s, bw, 36 * s, 'Entrar mesmo assim', () => this.start(node, chosen), { size: 13 * s, primary: true }).c);
  }

  /** Abre a fenda: gasta o fragmento e começa a partida */
  private start(node: RiftNode, chosen: Fragment | null) {
    const save = loadSave();
    const frag: Fragment = chosen ?? { uid: 'livre', tier: node.id === 'nucleo' ? 16 : 1, mods: [] };
    if (chosen) save.endgame.fragments = save.endgame.fragments.filter((f) => f.uid !== chosen.uid);
    writeSave(save);
    this.scene.start('Game', { rift: { node, frag } });
  }

  private dominion(c: Phaser.GameObjects.Container, x: number, y: number, w: number, h: number, s: number) {
    const save = loadSave();
    const eg = save.endgame;
    c.add(uiPanel(this, x, y, w, h));
    c.add(wtext(this, x + 10, y + 8, `Pontos de Domínio: ${eg.points}  (1 ponto a cada fenda vencida pela 1ª vez)`, 13 * s, WIN.accent, true).setWordWrapWidth(w - 20));
    const rowH = 58 * s;
    DOMINION_IDS.forEach((id, i) => {
      const def = DOMINION[id];
      const lv = eg.dominion[id];
      const ry = y + 14 + 30 * s + i * (rowH + 6);
      c.add(uiPanel(this, x + 8, ry, w - 16, rowH, WIN.rowAlt));
      c.add(wtext(this, x + 18, ry + 6, `${def.name}  ${lv}/${def.max}`, 14 * s, WIN.text, true));
      c.add(wtext(this, x + 18, ry + 6 + 20 * s, lv ? def.per(lv) : def.per(1).replace(/^\+/, 'Nv 1: +'), 11 * s, WIN.label).setWordWrapWidth(w - 120 * s));
      const can = eg.points > 0 && lv < def.max;
      c.add(uiButton(this, x + w - 16 - 40 * s, ry + rowH / 2, 64 * s, 36 * s, '+1', () => {
        eg.points--;
        eg.dominion[id]++;
        writeSave(save);
        this.redraw({});
      }, { size: 16 * s, primary: can, enabled: can }).c);
    });
  }
}

// ======================================================================= BANCADA (criação)

interface CraftData { sel?: string; page?: number; msg?: string; drop?: string; from?: 'menu' }

/** Bancada: itens com afixos, equipar e usar orbes */
export class CraftScene extends Phaser.Scene {
  private d: CraftData = {};

  constructor() {
    super('Craft');
  }

  init(data: CraftData) {
    this.d = data ?? {};
  }

  private redraw(patch: Partial<CraftData>) {
    this.scene.restart({ ...this.d, ...patch });
  }

  create() {
    const { width, height } = this.scale;
    const s = uiScale(this);
    const portrait = isPortrait(this);
    const save = loadSave();
    const eg = save.endgame;
    atmosphere(this, 'chao-caverna');
    dim(this, 0.35);
    const w = Math.min(width - 24, 1100);
    const x0 = (width - w) / 2;
    const top = 10;
    const h = height - 20;
    const win = uiWindow(this, x0, top, w, h, `Bancada   •   Itens das Fendas ${eg.items.length}`, s);
    const c = win.c;
    const pad = 12;
    let y = win.top + 8;

    // ---- orbes
    const ow = (w - pad * 2 - 4 * 6) / 5;
    const oh = 44 * s;
    ORB_IDS.forEach((id, i) => {
      const ox = pad + i * (ow + 6);
      c.add(uiPanel(this, ox, y, ow, oh, WIN.rowAlt));
      c.add(this.add.circle(ox + 12 * s, y + oh / 2, 7 * s, ORBS[id].color));
      c.add(wtext(this, ox + 24 * s, y + oh / 2, `${ORBS[id].name.replace('Orbe ', '').replace('da ', '').replace('do ', '')}\nx${eg.orbs[id]}`, 11 * s, WIN.text, true).setOrigin(0, 0.5));
    });
    y += oh + 8;

    // ---- lista de itens (paginada)
    const listH = portrait ? h * 0.38 : h - y - 60 * s;
    const listW = portrait ? w - pad * 2 : w * 0.45;
    const rowH = 36 * s;
    const per = Math.max(1, Math.floor((listH - 40 * s) / (rowH + 4)));
    const items = [...eg.items].reverse();
    const pages = Math.max(1, Math.ceil(items.length / per));
    const page = Math.min(this.d.page ?? 0, pages - 1);
    const sel = items.find((it) => it.uid === this.d.sel) ?? items[page * per] ?? null;
    c.add(uiPanel(this, pad, y, listW, listH));
    if (!items.length) c.add(wtext(this, pad + 10, y + 10, 'Nenhum item ainda. Itens mágicos e raros caem ao vencer fendas.', 12 * s, WIN.muted).setWordWrapWidth(listW - 20));
    const equipped = new Set(Object.values(save.equip));
    items.slice(page * per, page * per + per).forEach((it, i) => {
      const ry = y + 6 + i * (rowH + 4);
      const on = sel?.uid === it.uid;
      const row = this.add.container(pad + 6, ry);
      row.add(uiPanel(this, 0, 0, listW - 12, rowH, on ? WIN.hover : WIN.rowAlt));
      if (on) row.add(this.add.rectangle((listW - 12) / 2, rowH / 2, listW - 14, rowH - 2).setStrokeStyle(2, WIN.select));
      const base = baseOf(it);
      row.add(this.add.image(16 * s, rowH / 2, base.icon).setScale((rowH * 0.7) / 32).setTint(it.rarity === 'raro' ? 0xffd24a : 0x7ab8ff));
      row.add(wtext(this, 32 * s, rowH / 2, `${equipped.has(`ax:${it.uid}`) ? '[E] ' : ''}${affixItemName(it)}`, 12 * s, rarityColor(it), true).setOrigin(0, 0.5).setWordWrapWidth(listW - 50 * s));
      const zone = this.add.zone(0, 0, listW - 12, rowH).setOrigin(0).setInteractive({ useHandCursor: true });
      zone.on('pointerup', () => this.redraw({ sel: it.uid, msg: undefined, drop: undefined }));
      row.add(zone);
      c.add(row);
    });
    if (pages > 1) {
      const py = y + listH - 18 * s;
      c.add(uiButton(this, pad + 40 * s, py, 60 * s, 28 * s, '◀', () => this.redraw({ page: (page - 1 + pages) % pages }), { size: 13 * s }).c);
      c.add(wtext(this, pad + listW / 2, py, `${page + 1}/${pages}`, 12 * s, WIN.label, true).setOrigin(0.5));
      c.add(uiButton(this, pad + listW - 40 * s, py, 60 * s, 28 * s, '▶', () => this.redraw({ page: (page + 1) % pages }), { size: 13 * s }).c);
    }

    // ---- detalhes do item escolhido, equipar e orbes
    const dx = portrait ? pad : pad + listW + 10;
    const dy = portrait ? y + listH + 8 : y;
    const dw = portrait ? w - pad * 2 : w - listW - pad * 2 - 10;
    const dh = portrait ? h - dy - 60 * s : listH;
    c.add(uiPanel(this, dx, dy, dw, dh));
    if (sel) {
      const base = baseOf(sel);
      const id = `ax:${sel.uid}`;
      const on = equipped.has(id);
      c.add(wtext(this, dx + 10, dy + 8, affixItemName(sel), 15 * s, rarityColor(sel), true).setWordWrapWidth(dw - 20));
      c.add(wtext(this, dx + 10, dy + 8 + 24 * s, `${sel.rarity === 'raro' ? 'Raro' : 'Mágico'} • ${ITEM_SLOT_NAME[base.slot]} • nível ${sel.ilvl}${on ? ' • EQUIPADO' : ''}`, 11 * s, WIN.label));
      const lines = sel.affixes.map((a) => `• ${affixText(a)}`);
      c.add(wtext(this, dx + 10, dy + 8 + 44 * s, lines.join('\n') || '(sem afixos)', 13 * s, WIN.text).setLineSpacing(4));
      // orbes: um botão para cada
      const bw = (dw - 20 - 4 * 6) / 5;
      const by = dy + dh - 10 - 20 * s - 46 * s;
      ORB_IDS.forEach((orb, i) => {
        const has = eg.orbs[orb] > 0;
        c.add(uiButton(this, dx + 10 + bw / 2 + i * (bw + 6), by, bw, 36 * s, ORBS[orb].name.replace('Orbe ', '').replace('da ', '').replace('do ', ''), () => this.useOrb(orb, sel), { size: 11 * s, enabled: has }).c);
      });
      const bw2 = (dw - 30) / 2;
      const by2 = dy + dh - 10 - 20 * s;
      c.add(uiButton(this, dx + 10 + bw2 / 2, by2, bw2, 38 * s, on ? 'Tirar' : 'Equipar', () => this.toggleEquip(sel), { size: 14 * s, primary: !on }).c);
      const armed = this.d.drop === sel.uid;
      c.add(uiButton(this, dx + 20 + bw2 * 1.5, by2, bw2, 38 * s, armed ? 'Toque de novo: descartar' : 'Descartar', () => this.discard(sel), { size: 12 * s }).c);
      if (this.d.msg) c.add(wtext(this, dx + 10, by - 26 * s - 18 * s, this.d.msg, 12 * s, WIN.accent, true).setWordWrapWidth(dw - 20));
    } else {
      c.add(wtext(this, dx + 10, dy + 10, 'Escolha um item na lista.', 12 * s, WIN.muted));
    }

    // aberta da home (campanha) volta para a home; das Fendas volta para o mapa das Fendas
    const back = this.d.from === 'menu' || !eg.unlocked ? 'Menu' : 'Atlas';
    c.add(uiButton(this, w / 2, h - 12 - 20 * s, Math.min(300 * s, w - 24), 40 * s, back === 'Menu' ? 'Voltar' : 'Voltar às Fendas', () => this.scene.start(back), { size: 15 * s, primary: true }).c);
    onResize(this, () => this.scene.restart(this.d));
  }

  private useOrb(orb: OrbId, item: AffixItem) {
    const save = loadSave();
    const it = save.endgame.items.find((x) => x.uid === item.uid);
    if (!it || save.endgame.orbs[orb] <= 0) return;
    const fail = applyOrb(orb, it);
    if (fail) {
      this.redraw({ msg: fail });
      return;
    }
    save.endgame.orbs[orb]--;
    writeSave(save);
    this.redraw({ sel: it.uid, msg: `${ORBS[orb].name} usada!` });
  }

  private toggleEquip(item: AffixItem) {
    const save = loadSave();
    const id = `ax:${item.uid}`;
    const slot = baseOf(item).slot;
    const where = Object.entries(save.equip).find(([, v]) => v === id)?.[0] as Slot | undefined;
    if (where) delete save.equip[where];
    else {
      const options = slotsFor(slot);
      const target = options.find((sl) => !save.equip[sl]) ?? options[0];
      save.equip[target] = id;
    }
    writeSave(save);
    this.redraw({ sel: item.uid, msg: where ? 'Item retirado' : 'Item equipado (vale nas próximas partidas)' });
  }

  private discard(item: AffixItem) {
    if (this.d.drop !== item.uid) {
      this.redraw({ drop: item.uid });
      return;
    }
    const save = loadSave();
    save.endgame.items = save.endgame.items.filter((x) => x.uid !== item.uid);
    writeSave(save);
    this.redraw({ sel: undefined, drop: undefined, msg: 'Item descartado' });
  }
}

// ======================================================================= VITÓRIA NA FENDA

interface RiftEndData { node: RiftNode; frag: Fragment; rewards: RiftRewards; time: number; kills: number }

/** Fenda fechada: mostra as recompensas por cima do jogo pausado */
export class RiftEndScene extends Phaser.Scene {
  private d!: RiftEndData;

  constructor() {
    super('RiftEnd');
  }

  init(data: RiftEndData) {
    this.d = data;
  }

  create() {
    const { width, height } = this.scale;
    const s = uiScale(this);
    dim(this, 0.6);
    const r = this.d.rewards;
    const w = Math.min(width - 24, 720);
    const lines: [string, string][] = [
      ['Fenda', this.d.node.id === 'nucleo' ? 'Núcleo do Vazio' : `${this.d.node.name} (T${this.d.node.tier})`],
      ['Tempo', `${Math.floor(this.d.time / 60000)}m ${String(Math.floor(this.d.time / 1000) % 60).padStart(2, '0')}s`],
      ['Fragmentos', r.fragments.map((f) => `T${f.tier}`).join(', ')],
      ['Itens', `${r.items.filter((i) => i.rarity === 'raro').length} raro(s), ${r.items.filter((i) => i.rarity === 'magico').length} mágico(s)`],
      ['Orbes', Object.entries(r.orbs).map(([k, v]) => `${v}x ${ORBS[k as OrbId].name.replace('Orbe ', '').replace('da ', '').replace('do ', '')}`).join(', ') || '—'],
    ];
    if (r.dominion) lines.push(['Domínio', `+${r.dominion} ponto`]);
    if (r.sigil) lines.push(['Sigilo', 'conquistado! ◆']);
    if (r.supreme) lines.push(['Arauto do Vazio', 'DERROTADO!']);
    const rowH = 30 * s;
    const h = 24 * s + 20 + lines.length * rowH + 70 * s;
    const win = uiWindow(this, (width - w) / 2, (height - h) / 2, w, h, 'FENDA FECHADA!', s);
    const c = win.c;
    c.add(uiPanel(this, 12, win.top + 8, w - 24, lines.length * rowH + 8));
    lines.forEach(([k, v], i) => {
      const y = win.top + 12 + i * rowH + rowH / 2;
      c.add(wtext(this, 24, y, k, 13 * s, WIN.label).setOrigin(0, 0.5));
      c.add(wtext(this, w - 24, y, v, 13 * s, k === 'Sigilo' || k === 'Arauto do Vazio' ? WIN.gold : WIN.text, true).setOrigin(1, 0.5).setWordWrapWidth(w * 0.6));
    });
    const go = (target: string) => {
      this.scene.stop('UI');
      this.scene.stop('Game');
      this.scene.start(target);
    };
    const bw = (w - 36) / 2;
    c.add(uiButton(this, 12 + bw / 2, h - 12 - 20 * s, bw, 40 * s, 'Bancada', () => go('Craft'), { size: 15 * s }).c);
    c.add(uiButton(this, w - 12 - bw / 2, h - 12 - 20 * s, bw, 40 * s, 'Voltar às Fendas', () => go('Atlas'), { size: 15 * s, primary: true }).c);
  }
}
