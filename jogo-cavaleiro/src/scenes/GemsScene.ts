import Phaser from 'phaser';
import type { GameScene } from './GameScene';
import { CLASSES } from '../data/classes';
import { SKILLS, type SkillId } from '../data/skills';
import { MAX_ACTIVE, MAX_PASSIVE, TREE, nodeColor, nodeMax, nodeName, treeNode, type TreeId } from '../data/skilltree';
import { loadSave } from '../save';
import { dim, hex, isPortrait, onResize, uiButton, uiPanel, uiScale, uiWindow, WIN, wtext } from '../ui';

interface GemsData {
  reason?: 'hud' | 'status';
  statusReason?: string;
  sel?: { k: 'slot' | 'bag' | 'shop'; id: TreeId };
  /** Em pé: qual lista aparece (bolsa ou loja) */
  tab?: 'bag' | 'shop';
  /** Página de cada lista (quando não cabe tudo) */
  page?: Partial<Record<'bag' | 'shop', number>>;
  msg?: string;
}

/**
 * Tela de GEMAS: 4 slots de ATAQUE (habilidades ativas) e 4 de DEFESA (passivas).
 * As gemas caem dos monstros e chefes ou são compradas aqui; sobem de nível sozinhas
 * com o nível de classe (gema repetida = +1 nível).
 */
export class GemsScene extends Phaser.Scene {
  private d: GemsData = {};

  constructor() {
    super('Gems');
  }

  init(data: GemsData) {
    this.d = data ?? {};
  }

  private redraw(patch: Partial<GemsData>) {
    this.scene.restart({ ...this.d, msg: undefined, ...patch });
  }

  private close() {
    const g = this.scene.get('Game') as GameScene;
    this.scene.stop();
    if (this.d.reason === 'status') this.scene.launch('Status', { reason: this.d.statusReason ?? 'pause' });
    else g.afterScreens();
  }

  create() {
    const g = this.scene.get('Game') as GameScene;
    g.gemNew = 0;
    const { width, height } = this.scale;
    const s = uiScale(this);
    const portrait = isPortrait(this);
    dim(this, 0.7);
    const zeny = loadSave().zeny + g.zenyRun;
    const w = Math.min(width - 16, 1100);
    const h = height - 16;
    const win = uiWindow(this, (width - w) / 2, 8, w, h, `Gemas   •   Nível de classe ${g.jobTotal()}   •   ${zeny} z`, s);
    const c = win.c;
    const pad = 12;
    const gap = 8;
    const btnH = 40 * s;
    const infoH = (portrait ? 128 : 96) * s;
    const sel = this.d.sel;
    const lv = (id: TreeId) => g.nodeLevel(id);

    // ---- colunas: em pé tudo numa coluna; deitado, slots à esquerda e bolsa/loja à direita
    const leftW = portrait ? w - pad * 2 : (w - pad * 3) * 0.52;
    const rightX = portrait ? pad : pad * 2 + leftW;
    const rightW = portrait ? w - pad * 2 : w - pad * 3 - leftW;
    let y = win.top + 8;

    const chip = (x: number, cy: number, cw: number, ch: number, id: TreeId | null, title: string, sub: string, color: number, selected: boolean, onTap: () => void, dimmed = false) => {
      c.add(uiPanel(this, x, cy, cw, ch, selected ? 0x1d4a5a : 0x161a2a));
      const r = this.add.rectangle(x, cy, cw, ch).setOrigin(0).setStrokeStyle(selected ? 3 : 2, selected ? 0x5af0ff : color, id ? 1 : 0.35);
      c.add(r);
      if (id) c.add(this.add.rectangle(x + 6, cy + 6, 8 * s, ch - 12, color, dimmed ? 0.4 : 1).setOrigin(0));
      c.add(wtext(this, x + 12 + 8 * s, cy + 6, title, 12 * s, id ? (dimmed ? WIN.muted : WIN.text) : WIN.muted, true).setWordWrapWidth(cw - 20 - 8 * s));
      if (sub) c.add(wtext(this, x + 12 + 8 * s, cy + ch - 6, sub, 10.5 * s, selected ? '#5af0ff' : WIN.label).setOrigin(0, 1));
      r.setInteractive({ useHandCursor: true }).on('pointerup', onTap);
    };

    // ---- slots
    const slotRow = (passive: boolean) => {
      const ids = TREE.filter((n) => !!n.passive === passive && lv(n.id) > 0).map((n) => n.id);
      const max = passive ? MAX_PASSIVE : MAX_ACTIVE;
      c.add(wtext(this, pad, y, `${passive ? 'DEFESA' : 'ATAQUE'}   ${ids.length}/${max}`, 13 * s, passive ? '#8ab0ff' : '#ff9a7a', true));
      y += 20 * s;
      const cols = portrait ? 2 : 2;
      const cw = (leftW - gap * (cols - 1)) / cols;
      const ch = 50 * s;
      for (let i = 0; i < max; i++) {
        const id = ids[i] ?? null;
        const x = pad + (i % cols) * (cw + gap);
        const cy = y + Math.floor(i / cols) * (ch + gap);
        if (id) {
          const n = treeNode(id);
          chip(x, cy, cw, ch, id, nodeName(n), `Nv ${lv(id)}/${nodeMax(n)}`, nodeColor(n), sel?.k === 'slot' && sel.id === id, () => {
            // gema da bolsa escolhida + toque num slot do mesmo tipo = troca
            if (sel?.k === 'bag' && !!treeNode(sel.id).passive === passive) {
              const ok = g.swapGem(id, sel.id);
              this.redraw({ sel: ok ? { k: 'slot', id: sel.id } : sel, msg: ok ? `${nodeName(treeNode(sel.id))} encaixada no lugar de ${nodeName(n)}` : 'Essa gema não funciona na sua classe' });
            } else this.redraw({ sel: { k: 'slot', id } });
          });
        } else {
          chip(x, cy, cw, ch, null, 'vazio', '', 0x3a4060, false, () => {
            if (sel?.k === 'bag' && !!treeNode(sel.id).passive === passive && g.socketGem(sel.id)) this.redraw({ sel: { k: 'slot', id: sel.id } });
          });
        }
      }
      y += Math.ceil(max / cols) * (ch + gap) + 4;
    };
    slotRow(false);
    slotRow(true);
    const leftEnd = y;

    // ---- bolsa e loja
    let ry = portrait ? y + 4 : win.top + 8;
    const listCols = portrait ? 2 : 2;
    const lw = (rightW - gap * (listCols - 1)) / listCols;
    const lh = 42 * s;
    const listBottom = portrait ? h - btnH - infoH - 28 : h - btnH - 20;
    const list = (title: string, ids: TreeId[], kind: 'bag' | 'shop', sub: (id: TreeId) => string) => {
      if (ry + 20 * s + lh > listBottom) return;
      if (!portrait) {
        c.add(wtext(this, rightX, ry, title, 13 * s, WIN.gold, true));
        ry += 20 * s;
      }
      if (!ids.length) {
        c.add(wtext(this, rightX, ry, kind === 'bag' ? 'Vazia: gemas que não cabem nos slots ficam aqui.' : 'Nada para comprar agora.', 11 * s, WIN.muted));
        ry += 22 * s;
        return;
      }
      const rows = Math.max(1, Math.floor((listBottom - ry + gap) / (lh + gap)));
      const fit = rows * listCols;
      // não cabe tudo: o último espaço vira "Ver mais" (páginas)
      const per = ids.length > fit ? fit - 1 : fit;
      const pages = Math.ceil(ids.length / per);
      const page = (this.d.page?.[kind] ?? 0) % pages;
      const shown = ids.slice(page * per, page * per + per);
      if (pages > 1) {
        const i = shown.length;
        const x = rightX + (i % listCols) * (lw + gap);
        const cy = ry + Math.floor(i / listCols) * (lh + gap);
        c.add(uiButton(this, x + lw / 2, cy + lh / 2, lw, lh, `Ver mais  (${page + 1}/${pages})`, () => this.redraw({ sel, page: { ...this.d.page, [kind]: page + 1 } }), { size: 12 * s }).c);
      }
      shown.forEach((id, i) => {
        const n = treeNode(id);
        const x = rightX + (i % listCols) * (lw + gap);
        const cy = ry + Math.floor(i / listCols) * (lh + gap);
        chip(x, cy, lw, lh, id, nodeName(n), sub(id), nodeColor(n), sel?.k === kind && sel.id === id, () => this.redraw({ sel: { k: kind, id }, page: this.d.page, tab: this.d.tab }), !g.canUseGem(id));
      });
      ry += Math.ceil((shown.length + (pages > 1 ? 1 : 0)) / listCols) * (lh + gap) + 6;
    };
    // não tidas primeiro, da classe atual primeiro
    const shop = g.gemShop().sort((a, b) => Number(g.gemOwned(a)) - Number(g.gemOwned(b)) || Number(treeNode(b).cls === g.classId) - Number(treeNode(a).cls === g.classId));
    const bagList = () => list(`BOLSA (${g.gemBag.length})`, g.gemBag, 'bag', (id) => `${treeNode(id).passive ? 'DEF' : 'ATQ'}  •  ${g.canUseGem(id) ? `Nv ${g.gemTarget(id)}/${nodeMax(treeNode(id))}` : `só ${CLASSES[treeNode(id).cls].name}`}`);
    const shopList = () => list('COMPRAR', shop, 'shop', (id) => `${treeNode(id).passive ? 'DEF' : 'ATQ'}  •  ${g.gemPrice(id)} z${g.gemOwned(id) ? '  • +1 nível' : ''}`);
    if (portrait) {
      // em pé não cabe tudo: abas Bolsa | Comprar
      const tab = this.d.tab ?? (g.gemBag.length ? 'bag' : 'shop');
      const tw = (rightW - gap) / 2;
      const th = 32 * s;
      c.add(uiButton(this, rightX + tw / 2, ry + th / 2, tw, th, `Bolsa (${g.gemBag.length})`, () => this.redraw({ tab: 'bag', sel }), { size: 13 * s, primary: tab === 'bag' }).c);
      c.add(uiButton(this, rightX + tw * 1.5 + gap, ry + th / 2, tw, th, `Comprar (${shop.length})`, () => this.redraw({ tab: 'shop', sel }), { size: 13 * s, primary: tab === 'shop' }).c);
      ry += th + 8;
      if (tab === 'bag') bagList();
      else shopList();
    } else {
      bagList();
      shopList();
    }

    // ---- detalhes da gema escolhida
    const ix = pad;
    const iy = portrait ? h - btnH - infoH - 18 : Math.max(leftEnd + 4, h - btnH - infoH - 18);
    const iw = leftW;
    const ih = portrait ? infoH : h - btnH - 18 - iy;
    c.add(uiPanel(this, ix, iy, iw, ih));
    if (sel) {
      const n = treeNode(sel.id);
      const max = nodeMax(n);
      const cur = sel.k === 'slot' ? lv(sel.id) : g.gemTarget(sel.id);
      const shown = Math.max(1, Math.min(max, sel.k === 'shop' && g.gemOwned(sel.id) ? cur + 1 : cur));
      const desc = n.passive ? `${n.passive.desc}\nNv ${shown}: ${n.passive.per(shown)}` : SKILLS[sel.id as SkillId].levelDesc[shown - 1] ?? '';
      c.add(wtext(this, ix + 10, iy + 8, `${nodeName(n)}  •  ${n.passive ? 'DEFESA' : 'ATAQUE'}  •  ${CLASSES[n.cls].name}  •  Nv ${shown}/${max}`, 13 * s, hex(nodeColor(n)), true).setWordWrapWidth(iw - 20));
      c.add(wtext(this, ix + 10, iy + 10 + 20 * s, desc, 11.5 * s, WIN.text).setWordWrapWidth(iw - 20 - (sel.k === 'shop' || sel.k === 'slot' || !g.socketBlock(sel.id) ? 130 * s : 0)));
      const bx = ix + iw - 10 - 62 * s;
      const by = iy + ih - 10 - 17 * s;
      if (sel.k === 'slot') {
        c.add(uiButton(this, bx, by, 124 * s, 34 * s, 'Tirar', () => {
          g.unsocketGem(sel.id);
          this.redraw({ sel: { k: 'bag', id: sel.id } });
        }, { size: 13 * s }).c);
      } else if (sel.k === 'bag') {
        const block = g.socketBlock(sel.id);
        if (!block) {
          c.add(uiButton(this, bx, by, 124 * s, 34 * s, 'Encaixar', () => {
            g.socketGem(sel.id);
            this.redraw({ sel: { k: 'slot', id: sel.id } });
          }, { size: 13 * s, primary: true }).c);
        } else {
          const hint = block.startsWith('Slots') ? `${block}: toque numa gema de ${n.passive ? 'DEFESA' : 'ATAQUE'} para trocar` : block;
          c.add(wtext(this, ix + 10, iy + ih - 8, hint, 11 * s, '#5af0ff', true).setOrigin(0, 1).setWordWrapWidth(iw - 20));
        }
      } else {
        const price = g.gemPrice(sel.id);
        c.add(uiButton(this, bx, by, 124 * s, 34 * s, `Comprar ${price} z`, () => {
          const err = g.buyGem(sel.id);
          this.redraw({ sel: err ? sel : g.gemSocketed(sel.id) ? { k: 'slot', id: sel.id } : { k: 'bag', id: sel.id }, msg: err ?? `Comprou: ${nodeName(n)}` });
        }, { size: 12 * s, primary: zeny >= price, enabled: zeny >= price }).c);
      }
    } else {
      c.add(wtext(this, ix + 10, iy + 10,
        'Gemas de ATAQUE são habilidades ativas; de DEFESA, passivas. Elas sobem de nível sozinhas com o nível de classe, e uma gema repetida dá +1 nível.\nCaem dos monstros (mais dos elites) e dos chefes, ou compre abaixo. Toque numa gema para ver e trocar.',
        11.5 * s, WIN.label).setWordWrapWidth(iw - 20));
    }
    if (this.d.msg) c.add(wtext(this, w / 2, iy - 6, this.d.msg, 12 * s, WIN.good, true).setOrigin(0.5, 1));

    // ---- botões
    const by = h - 10 - btnH / 2;
    const bw = (w - pad * 2 - 10) / 2;
    c.add(uiButton(this, pad + bw / 2, by, bw, btnH, g.passivePoints ? `Árvore (${g.passivePoints})` : 'Árvore', () => {
      this.scene.stop();
      this.scene.launch('Passives', { reason: this.d.reason, statusReason: this.d.statusReason });
    }, { size: 15 * s, primary: g.passivePoints > 0 }).c);
    c.add(uiButton(this, w - pad - bw / 2, by, bw, btnH, 'Voltar', () => this.close(), { size: 15 * s, primary: true }).c);
    this.input.keyboard?.once('keydown-ESC', () => this.close());
    onResize(this, () => this.scene.restart(this.d));
  }
}
