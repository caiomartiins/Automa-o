import Phaser from 'phaser';
import { CLASSES } from '../data/classes';
import { SKILLS, scaleLabel, skillScale, weaponReq, type SkillId } from '../data/skills';
import { ATTRS } from '../data/rpg';
import { WEAPON_NAMES } from '../data/equipment';
import { MAX_ACTIVE, MAX_PASSIVE, TREE, nodeColor, nodeMax, nodeName, treeNode, type TreeId } from '../data/skilltree';
import { SUPPORTS, SUPPORT_IDS, SUPPORT_LINKS, SUPPORT_MAX, type SupportId } from '../data/supports';
import { progressFor } from '../progress';
import { loadSave } from '../save';
import { atmosphere, dim, hex, isPortrait, onResize, uiButton, uiPanel, uiScale, uiWindow, WIN, wtext } from '../ui';

type SelKind = 'slot' | 'bag' | 'shop' | 'sup' | 'supbag' | 'supshop';

interface GemsData {
  reason?: 'hud' | 'status';
  statusReason?: string;
  sel?: { k: SelKind; id: string };
  /** Em pé: qual lista aparece (bolsa ou loja) */
  tab?: 'bag' | 'shop';
  /** Página de cada lista (quando não cabe tudo) */
  page?: Partial<Record<'bag' | 'shop', number>>;
  msg?: string;
  /** Aberto na área do personagem (fora da partida) */
  offline?: boolean;
}

/**
 * Tela de GEMAS: 4 slots de ATAQUE (habilidades ativas, cada uma com até 2 SUPORTES ligados)
 * e 4 de DEFESA (passivas). As gemas ganham XP junto com o personagem e sobem de nível;
 * caem dos monstros e chefes ou são compradas aqui.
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
    if (this.d.offline) {
      this.scene.start('Menu');
      return;
    }
    const g = progressFor(this);
    this.scene.stop();
    if (this.d.reason === 'status') this.scene.launch('Status', { reason: this.d.statusReason ?? 'pause' });
    else g.afterScreens();
  }

  create() {
    const g = progressFor(this, this.d.offline);
    g.gemNew = 0;
    const { width, height } = this.scale;
    const s = uiScale(this);
    const portrait = isPortrait(this);
    if (this.d.offline) atmosphere(this);
    dim(this, 0.7);
    const zeny = loadSave().zeny + g.zenyRun;
    const w = Math.min(width - 16, 1100);
    const h = height - 16;
    const win = uiWindow(this, (width - w) / 2, 8, w, h, `Gemas   •   Arma: ${WEAPON_NAMES[g.weaponType()]}   •   ${zeny} z`, s);
    const c = win.c;
    const pad = 12;
    const gap = 8;
    const btnH = 40 * s;
    const infoH = (portrait ? 132 : 100) * s;
    const sel = this.d.sel;
    const lv = (id: TreeId) => g.nodeLevel(id);
    const isSel = (k: SelKind, id: string) => sel?.k === k && sel.id === id;

    const leftW = portrait ? w - pad * 2 : (w - pad * 3) * 0.55;
    const rightX = portrait ? pad : pad * 2 + leftW;
    const rightW = portrait ? w - pad * 2 : w - pad * 3 - leftW;
    let y = win.top + 8;

    /** Etiqueta do atributo que escala o dano (gemas de ATAQUE) */
    const scaleTag = (id: string): [string, number] | undefined => {
      const n = treeNode(id as TreeId);
      if (n.passive || !SKILLS[id as SkillId]) return undefined;
      return [scaleLabel(id as SkillId), ATTRS[skillScale(id as SkillId)[0]].color];
    };
    const chip = (x: number, cy: number, cw: number, ch: number, filled: boolean, title: string, sub: string, color: number, selected: boolean, onTap: () => void, dimmed = false, tag?: [string, number], tagRight = false) => {
      c.add(uiPanel(this, x, cy, cw, ch, selected ? 0x1d4a5a : 0x161a2a));
      const r = this.add.rectangle(x, cy, cw, ch).setOrigin(0).setStrokeStyle(selected ? 3 : 2, selected ? 0x5af0ff : color, filled ? 1 : 0.35);
      c.add(r);
      if (filled) c.add(this.add.rectangle(x + 6, cy + 6, 8 * s, ch - 12, color, dimmed ? 0.4 : 1).setOrigin(0));
      c.add(wtext(this, x + 12 + 8 * s, cy + 5, title, 12 * s, filled ? (dimmed ? WIN.muted : WIN.text) : WIN.muted, true).setWordWrapWidth(cw - 20 - 8 * s));
      if (sub) c.add(wtext(this, x + 12 + 8 * s, cy + 5 + 17 * s, sub, 10.5 * s, selected ? '#5af0ff' : WIN.label));
      if (tag) {
        const t = wtext(this, tagRight ? x + cw - 8 : x + 12 + 8 * s, cy + 5 + (tagRight ? 17 : 31) * s, tag[0], 10 * s, hex(tag[1]), true);
        if (tagRight) t.setOrigin(1, 0);
        c.add(t);
      }
      r.setInteractive({ useHandCursor: true }).on('pointerup', onTap);
      return r;
    };

    // ---- ATAQUE (com suportes) e DEFESA
    const slotRow = (passive: boolean) => {
      const ids = TREE.filter((n) => !!n.passive === passive && lv(n.id) > 0).map((n) => n.id);
      const max = passive ? MAX_PASSIVE : MAX_ACTIVE;
      c.add(wtext(this, pad, y, `${passive ? 'DEFESA' : 'ATAQUE'}   ${ids.length}/${max}${passive ? '' : `   •   ◇ até ${SUPPORT_LINKS} suportes por gema`}`, 12.5 * s, passive ? '#8ab0ff' : '#ff9a7a', true));
      y += 19 * s;
      const cols = 2;
      const cw = (leftW - gap) / cols;
      const ch = (passive ? 46 : 70) * s;
      for (let i = 0; i < max; i++) {
        const id = ids[i] ?? null;
        const x = pad + (i % cols) * (cw + gap);
        const cy = y + Math.floor(i / cols) * (ch + gap);
        if (!id) {
          chip(x, cy, cw, ch, false, 'vazio', '', 0x3a4060, false, () => {
            if (sel?.k === 'bag' && !!treeNode(sel.id as TreeId).passive === passive && g.socketGem(sel.id as TreeId)) this.redraw({ sel: { k: 'slot', id: sel.id } });
          });
          continue;
        }
        const n = treeNode(id);
        const noWeapon = !passive && !g.skillUsable(id as SkillId);
        chip(x, cy, cw, ch, true, nodeName(n), `Nv ${lv(id)}/${nodeMax(n)}${noWeapon ? `  ✖ ${SKILLS[id as SkillId].weapon!.map((x) => WEAPON_NAMES[x].split(' ')[0]).join('/')}` : ''}`, noWeapon ? 0xff6a5a : nodeColor(n), isSel('slot', id), () => {
          if (sel?.k === 'bag' && !!treeNode(sel.id as TreeId).passive === passive) {
            const ok = g.swapGem(id, sel.id as TreeId);
            this.redraw({ sel: ok ? { k: 'slot', id: sel.id } : sel, msg: ok ? `${nodeName(treeNode(sel.id as TreeId))} encaixada no lugar de ${nodeName(n)}` : 'Essa gema não funciona na sua classe' });
          } else if (sel?.k === 'supbag' && !passive) {
            const err = g.linkBlock(sel.id as SupportId, id as SkillId);
            if (!err) g.linkSupport(sel.id as SupportId, id as SkillId);
            this.redraw({ sel: err ? sel : { k: 'sup', id: sel.id }, msg: err ?? `${SUPPORTS[sel.id as SupportId].name} ligado em ${nodeName(n)}` });
          } else this.redraw({ sel: { k: 'slot', id } });
        }, false, passive ? undefined : scaleTag(id), true);
        // barra de XP da gema
        const xi = g.gemXpInfo(id);
        const bar = this.add.graphics();
        const bx = x + 12 + 8 * s;
        const bw = cw - 24 - 8 * s;
        const by = cy + 5 + 33 * s;
        bar.fillStyle(WIN.track).fillRect(bx, by, bw, 4 * s).fillStyle(0x5af0ff).fillRect(bx, by, bw * xi.pct, 4 * s);
        c.add(bar);
        if (!passive) {
          // encaixes de suporte
          const links = g.supLinks[id as SkillId] ?? [];
          const sw = (bw - 6) / SUPPORT_LINKS;
          for (let k = 0; k < SUPPORT_LINKS; k++) {
            const sup = links[k];
            const sx = bx + k * (sw + 6);
            const sy = cy + ch - 6 - 20 * s;
            const col = sup ? SUPPORTS[sup].color : 0x3a4060;
            const box = this.add.rectangle(sx, sy, sw, 20 * s, sup ? 0x231a33 : 0x10131f).setOrigin(0).setStrokeStyle(isSel('sup', sup ?? '') ? 2 : 1, isSel('sup', sup ?? '') ? 0x5af0ff : col);
            c.add(box);
            c.add(wtext(this, sx + 5, sy + 10 * s, sup ? `◇ ${SUPPORTS[sup].name}` : '◇ suporte', 9.5 * s, sup ? hex(col) : WIN.muted, !!sup).setOrigin(0, 0.5).setWordWrapWidth(sw - 6));
            box.setInteractive({ useHandCursor: true }).on('pointerup', () => {
              if (sup) this.redraw({ sel: { k: 'sup', id: sup } });
              else if (sel?.k === 'supbag') {
                const err = g.linkBlock(sel.id as SupportId, id as SkillId);
                if (!err) g.linkSupport(sel.id as SupportId, id as SkillId);
                this.redraw({ sel: err ? sel : { k: 'sup', id: sel.id }, msg: err ?? `${SUPPORTS[sel.id as SupportId].name} ligado em ${nodeName(n)}` });
              } else this.redraw({ sel: { k: 'slot', id }, msg: 'Escolha um suporte na bolsa e toque aqui para ligar' });
            });
          }
        }
      }
      y += Math.ceil(max / cols) * (ch + gap) + 4;
    };
    slotRow(false);
    slotRow(true);
    const leftEnd = y;

    // ---- bolsa e loja (gemas e suportes juntos)
    let ry = portrait ? y + 4 : win.top + 8;
    const listCols = 2;
    const lw = (rightW - gap) / listCols;
    const lh = 56 * s;
    const listBottom = portrait ? h - btnH - infoH - 28 : h - btnH - 20;
    type Item = { kind: 'gem' | 'sup'; id: string };
    const list = (title: string, items: Item[], kind: 'bag' | 'shop') => {
      if (ry + lh > listBottom) return;
      if (!portrait) {
        c.add(wtext(this, rightX, ry, title, 13 * s, WIN.gold, true));
        ry += 20 * s;
      }
      if (!items.length) {
        c.add(wtext(this, rightX, ry, kind === 'bag' ? 'Vazia: gemas e suportes que não cabem ficam aqui.' : 'Nada para comprar agora.', 11 * s, WIN.muted));
        ry += 22 * s;
        return;
      }
      const rows = Math.max(1, Math.floor((listBottom - ry + gap) / (lh + gap)));
      const fit = rows * listCols;
      const per = items.length > fit ? fit - 1 : fit;
      const pages = Math.ceil(items.length / per);
      const page = (this.d.page?.[kind] ?? 0) % pages;
      const shown = items.slice(page * per, page * per + per);
      const pos = (i: number) => ({ x: rightX + (i % listCols) * (lw + gap), cy: ry + Math.floor(i / listCols) * (lh + gap) });
      if (pages > 1) {
        const p = pos(shown.length);
        c.add(uiButton(this, p.x + lw / 2, p.cy + lh / 2, lw, lh, `Ver mais  (${page + 1}/${pages})`, () => this.redraw({ sel, page: { ...this.d.page, [kind]: page + 1 } }), { size: 12 * s }).c);
      }
      shown.forEach((it, i) => {
        const p = pos(i);
        if (it.kind === 'sup') {
          const d = SUPPORTS[it.id as SupportId];
          const sub = kind === 'bag' ? `SUPORTE  •  Nv ${g.supportLevel(d.id)}/${SUPPORT_MAX}` : `SUPORTE  •  ${g.supportPrice(d.id)} z${g.supportOwned(d.id) ? '  • +1 nível' : ''}`;
          const k: SelKind = kind === 'bag' ? 'supbag' : 'supshop';
          chip(p.x, p.cy, lw, lh, true, `◇ ${d.name}`, sub, d.color, isSel(k, d.id), () => this.redraw({ sel: { k, id: d.id } }));
        } else {
          const id = it.id as TreeId;
          const n = treeNode(id);
          const wr = n.passive ? '' : SKILLS[id as SkillId].weapon;
          const tag = n.passive ? 'DEF' : wr ? `ATQ • ${wr.map((x) => WEAPON_NAMES[x].split(' ')[0]).join('/')}` : 'ATQ';
          const sub = kind === 'bag'
            ? `${tag}  •  ${g.canUseGem(id) ? `Nv ${g.gemTarget(id)}/${nodeMax(n)}` : `só ${CLASSES[n.cls].name}`}`
            : `${tag}  •  ${g.gemPrice(id)} z${g.gemOwned(id) ? '  • +1 nível' : ''}`;
          chip(p.x, p.cy, lw, lh, true, nodeName(n), sub, nodeColor(n), isSel(kind, id), () => this.redraw({ sel: { k: kind, id } }), !g.canUseGem(id), scaleTag(id));
        }
      });
      ry += Math.ceil((shown.length + (pages > 1 ? 1 : 0)) / listCols) * (lh + gap) + 6;
    };
    const bagItems: Item[] = [...g.gemBag.map((id) => ({ kind: 'gem' as const, id })), ...g.supBag.map((id) => ({ kind: 'sup' as const, id }))];
    const shopGems = g.gemShop().sort((a, b) => Number(g.gemOwned(a)) - Number(g.gemOwned(b)) || Number(treeNode(b).cls === g.classId) - Number(treeNode(a).cls === g.classId));
    const shopSups = SUPPORT_IDS.filter((id) => !g.supportOwned(id) || g.supportLevel(id) < SUPPORT_MAX).sort((a, b) => Number(g.supportOwned(a)) - Number(g.supportOwned(b)));
    const shopItems: Item[] = [...shopGems.map((id) => ({ kind: 'gem' as const, id })), ...shopSups.map((id) => ({ kind: 'sup' as const, id }))];
    if (portrait) {
      const tab = this.d.tab ?? (bagItems.length ? 'bag' : 'shop');
      const tw = (rightW - gap) / 2;
      const th = 32 * s;
      c.add(uiButton(this, rightX + tw / 2, ry + th / 2, tw, th, `Bolsa (${bagItems.length})`, () => this.redraw({ tab: 'bag', sel }), { size: 13 * s, primary: tab === 'bag' }).c);
      c.add(uiButton(this, rightX + tw * 1.5 + gap, ry + th / 2, tw, th, `Comprar (${shopItems.length})`, () => this.redraw({ tab: 'shop', sel }), { size: 13 * s, primary: tab === 'shop' }).c);
      ry += th + 8;
      if (tab === 'bag') list('BOLSA', bagItems, 'bag');
      else list('COMPRAR', shopItems, 'shop');
    } else {
      list(`BOLSA (${bagItems.length})`, bagItems, 'bag');
      list('COMPRAR', shopItems, 'shop');
    }

    // ---- detalhes do que foi escolhido
    const ix = pad;
    const iy = portrait ? h - btnH - infoH - 18 : Math.max(leftEnd + 4, h - btnH - infoH - 18);
    const iw = leftW;
    const ih = portrait ? infoH : h - btnH - 18 - iy;
    c.add(uiPanel(this, ix, iy, iw, ih));
    const bx = ix + iw - 10 - 62 * s;
    const by = iy + ih - 10 - 17 * s;
    const button = (label: string, fn: () => void, primary = false, enabled = true) =>
      c.add(uiButton(this, bx, by, 124 * s, 34 * s, label, fn, { size: 12.5 * s, primary, enabled }).c);
    let bodyY = iy + 10 + 20 * s;
    const title = (t: string, color: number) => {
      const tt = wtext(this, ix + 10, iy + 8, t, 13 * s, hex(color), true).setWordWrapWidth(iw - 20);
      c.add(tt);
      bodyY = iy + 12 + tt.height;
    };
    const body = (t: string, narrow: boolean) => c.add(wtext(this, ix + 10, bodyY, t, 11.5 * s, WIN.text).setWordWrapWidth(iw - 20 - (narrow ? 130 * s : 0)));
    const hint = (t: string) => c.add(wtext(this, ix + 10, iy + ih - 8, t, 11 * s, '#5af0ff', true).setOrigin(0, 1).setWordWrapWidth(iw - 150 * s));

    if (sel && (sel.k === 'sup' || sel.k === 'supbag' || sel.k === 'supshop')) {
      const d = SUPPORTS[sel.id as SupportId];
      const slv = g.supportLevel(d.id);
      const host = g.supportHost(d.id);
      title(`◇ ${d.name}  •  SUPORTE  •  Nv ${slv}/${SUPPORT_MAX}${host ? `  •  em ${SKILLS[host].name}` : ''}`, d.color);
      body(`${d.desc}. Cada nível deixa os bônus 8% mais fortes.`, true);
      if (sel.k === 'sup') button('Desligar', () => {
        g.unlinkSupport(d.id);
        this.redraw({ sel: { k: 'supbag', id: d.id } });
      });
      else if (sel.k === 'supbag') hint('Toque numa gema de ATAQUE para ligar');
      else {
        const price = g.supportPrice(d.id);
        button(`Comprar ${price} z`, () => {
          const err = g.buySupport(d.id);
          this.redraw({ sel: err ? sel : { k: g.supportHost(d.id) ? 'sup' : 'supbag', id: d.id }, msg: err ?? `Comprou: ${d.name}` });
        }, zeny >= price, zeny >= price);
      }
    } else if (sel) {
      const id = sel.id as TreeId;
      const n = treeNode(id);
      const max = nodeMax(n);
      const xi = g.gemXpInfo(id);
      const cur = sel.k === 'slot' ? lv(id) : xi.lv;
      const shown = Math.max(1, Math.min(max, sel.k === 'shop' && g.gemOwned(id) ? cur + 1 : cur));
      const req = n.passive ? '' : weaponReq(id as SkillId);
      const reqTxt = (n.passive ? '' : `\n${scaleLabel(id as SkillId)} — o dano sobe com esse atributo`) + (req ? `\nArma: ${req}${g.skillUsable(id as SkillId) ? ' ✓' : ` ✖ (você está com ${WEAPON_NAMES[g.weaponType()]})`}` : '');
      const desc = (n.passive ? `${n.passive.desc}\nNv ${shown}: ${n.passive.per(shown)}` : SKILLS[id as SkillId].levelDesc[shown - 1] ?? '') + reqTxt;
      const xpTxt = xi.next === null ? 'nível máximo' : `faltam ${Math.ceil(xi.next)} XP para o Nv ${xi.lv + 1}`;
      title(`${nodeName(n)}  •  ${n.passive ? 'DEFESA' : 'ATAQUE'}  •  ${CLASSES[n.cls].name}  •  Nv ${shown}/${max}  (${xpTxt})`, nodeColor(n));
      body(desc, true);
      if (sel.k === 'slot') {
        button('Tirar', () => {
          g.unsocketGem(id);
          this.redraw({ sel: { k: 'bag', id } });
        });
      } else if (sel.k === 'bag') {
        const block = g.socketBlock(id);
        if (!block) button('Encaixar', () => {
          g.socketGem(id);
          this.redraw({ sel: { k: 'slot', id } });
        }, true);
        else hint(block.startsWith('Slots') ? `${block}: toque numa gema de ${n.passive ? 'DEFESA' : 'ATAQUE'} para trocar` : block);
      } else {
        const price = g.gemPrice(id);
        button(`Comprar ${price} z`, () => {
          const err = g.buyGem(id);
          this.redraw({ sel: err ? sel : g.gemSocketed(id) ? { k: 'slot', id } : { k: 'bag', id }, msg: err ?? `Comprou: ${nodeName(n)}` });
        }, zeny >= price, zeny >= price);
      }
    } else {
      c.add(wtext(this, ix + 10, iy + 10,
        'Gemas de ATAQUE são habilidades; de DEFESA, passivas. Elas ganham o mesmo XP que o personagem e sobem de nível sozinhas (barra azul). ◇ SUPORTES ligam numa gema de ATAQUE e mudam a magia: mais área, mais projéteis, mais velocidade...\nCaem dos monstros e chefes, ou compre aqui.',
        11.5 * s, WIN.label).setWordWrapWidth(iw - 20));
    }
    if (this.d.msg) c.add(wtext(this, w / 2, iy - 6, this.d.msg, 12 * s, WIN.good, true).setOrigin(0.5, 1));

    // ---- botões
    const bby = h - 10 - btnH / 2;
    const bbw = (w - pad * 2 - 10) / 2;
    c.add(uiButton(this, pad + bbw / 2, bby, bbw, btnH, g.passivePoints ? `Árvore (${g.passivePoints})` : 'Árvore', () => {
      this.scene.stop();
      this.scene.launch('Passives', { reason: this.d.reason, statusReason: this.d.statusReason, offline: this.d.offline });
    }, { size: 15 * s, primary: g.passivePoints > 0 }).c);
    c.add(uiButton(this, w - pad - bbw / 2, bby, bbw, btnH, 'Voltar', () => this.close(), { size: 15 * s, primary: true }).c);
    this.input.keyboard?.once('keydown-ESC', () => this.close());
    onResize(this, () => this.scene.restart(this.d));
  }
}
