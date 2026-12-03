import Phaser from 'phaser';
import { progressFor } from '../progress';
import { CLASSES } from '../data/classes';
import { ASC_COST, PASSIVE_LINKS, PASSIVE_NODES, REGIONS, REGION_COLOR, ascSwapCost, pnode, type PNode, type RegionId } from '../data/passivetree';
import { loadSave } from '../save';
import { atmosphere, dim, isPortrait, onResize, uiButton, uiPanel, uiScale, uiWindow, WIN, wtext } from '../ui';

interface TreeData {
  /** De onde veio: 'hud' volta ao jogo; 'status' volta para a janela de Status */
  reason?: 'hud' | 'status';
  statusReason?: string;
  sel?: string;
  zoom?: number;
  ox?: number;
  oy?: number;
  armed?: boolean;
  /** Aberto na área do personagem (fora da partida): grava no save e volta para a home */
  offline?: boolean;
}

const KIND_R: Record<PNode['kind'], number> = { origem: 26, pequeno: 8, notavel: 14, chave: 18 };
const KIND_NAME: Record<PNode['kind'], string> = { origem: 'Centro', pequeno: 'Pequeno', notavel: 'Notável', chave: 'CHAVE' };
const REGION_NAME: Record<RegionId, string> = { kina: 'Kina', arqueiro: 'Arqueiro', mago: 'Mago', dourado: 'Híbrido', ponte: 'Ponte híbrida' };
/** Clareia uma cor (0..1 em direção ao branco) */
const lighten = (c: number, k: number) => {
  const r = (c >> 16) & 255;
  const g = (c >> 8) & 255;
  const b = c & 255;
  return (Math.round(r + (255 - r) * k) << 16) | (Math.round(g + (255 - g) * k) << 8) | Math.round(b + (255 - b) * k);
};

/** Fecha a tela da árvore e volta para onde estava */
function closeTo(scene: Phaser.Scene, d: TreeData) {
  if (d.offline) {
    scene.scene.start('Menu');
    return;
  }
  const g = progressFor(scene);
  scene.scene.stop();
  if (d.reason === 'status') scene.scene.launch('Status', { reason: d.statusReason ?? 'pause' });
  else g.afterScreens();
}

// ======================================================================= ÁRVORE DE PASSIVAS

export class PassivesScene extends Phaser.Scene {
  private d: TreeData = {};
  private dragging = false;

  constructor() {
    super('Passives');
  }

  init(data: TreeData) {
    this.d = data ?? {};
  }

  private redraw(patch: Partial<TreeData>) {
    this.scene.restart({ ...this.d, ...patch });
  }

  create() {
    const g = progressFor(this, this.d.offline);
    const { width, height } = this.scale;
    const s = uiScale(this);
    const portrait = isPortrait(this);
    if (this.d.offline) atmosphere(this);
    dim(this, 0.7);
    const w = width - 16;
    const h = height - 16;
    const win = uiWindow(this, 8, 8, w, h, `Árvore de Progressão   •   Pontos: ${g.passivePoints}`, s);
    const c = win.c;
    const pad = 10;
    const infoH = (portrait ? 150 : 110) * s;
    const btnH = 40 * s;
    const areaY = win.top + 6;
    const areaH = h - areaY - infoH - btnH - 28;
    const areaW = w - pad * 2;
    c.add(uiPanel(this, pad, areaY, areaW, areaH, 0x090b14));

    // ---- grafo: arrastar move, pinça/roda/botões mudam o zoom
    const ax = 8 + pad;
    const ay = 8 + areaY;
    const cx = ax + areaW / 2;
    const cy = ay + areaH / 2;
    const zoom = this.d.zoom ?? Math.min(areaW, areaH) / 2 / (6.2 * 62);
    const ox = this.d.ox ?? 0;
    const oy = this.d.oy ?? 0;
    const graph = this.add.container(cx + ox, cy + oy);
    const mask = this.make.graphics({ x: 0, y: 0 }, false).fillRect(ax, ay, areaW, areaH).createGeometryMask();
    graph.setMask(mask);
    const sel = this.d.sel ? pnode(this.d.sel) : null;
    const has = (id: string) => g.allocated.has(id);
    const colorOf = (n: PNode) => (n.kind === 'origem' ? 0xffd27a : REGION_COLOR[n.region]);

    // fundo: anéis e raios suaves de cada região
    const bg = this.add.graphics();
    for (const r of [4, 7.5, 11, 14.5, 18, 21.5]) bg.lineStyle(1, 0x2a3150, 0.5).strokeCircle(0, 0, r * 62 * zoom);
    for (const reg of REGIONS) {
      const rad = (reg.angle * Math.PI) / 180;
      bg.fillStyle(reg.color, 0.05).slice(0, 0, 22.5 * 62 * zoom, rad - 0.5, rad + 0.5).fillPath();
    }
    graph.add(bg);

    // ligações: cor da região, com brilho quando os dois lados estão escolhidos
    const lines = this.add.graphics();
    for (const l of PASSIVE_LINKS) {
      const a = pnode(l.a);
      const b = pnode(l.b);
      const col = a.kind === 'origem' ? colorOf(b) : a.region === 'ponte' || b.region === 'ponte' ? REGION_COLOR.ponte : colorOf(a);
      const on = has(a.id) && has(b.id);
      const half = has(a.id) || has(b.id);
      const x1 = a.x * zoom, y1 = a.y * zoom, x2 = b.x * zoom, y2 = b.y * zoom;
      if (on) {
        lines.lineStyle(10, col, 0.22).lineBetween(x1, y1, x2, y2);
        lines.lineStyle(4, lighten(col, 0.35), 1).lineBetween(x1, y1, x2, y2);
      } else lines.lineStyle(half ? 3 : 2.5, col, half ? 0.6 : 0.22).lineBetween(x1, y1, x2, y2);
    }
    graph.add(lines);

    // nós (um único Graphics: leve no celular)
    const dots = this.add.graphics();
    const k = Phaser.Math.Clamp(zoom * 1.6, 0.42, 1.4);
    const showNames = zoom >= 0.42;
    for (const n of PASSIVE_NODES) {
      if (n.kind === 'origem') continue;
      const r = KIND_R[n.kind] * k;
      const on = has(n.id);
      const can = !on && !g.passiveBlock(n.id);
      const col = colorOf(n);
      const x = n.x * zoom;
      const y = n.y * zoom;
      if (on) dots.fillStyle(col, 0.25).fillCircle(x, y, r + 6 * k);
      if (n.kind === 'chave') {
        dots.fillStyle(on ? col : 0x161a2a, 1).lineStyle(3, on ? 0xffffff : col, on ? 1 : 0.9);
        const pts: Phaser.Math.Vector2[] = [];
        for (let i = 0; i < 16; i++) {
          const rr = i % 2 ? r * 0.72 : r * 1.15;
          const t = (i / 16) * Math.PI * 2 - Math.PI / 2;
          pts.push(new Phaser.Math.Vector2(x + Math.cos(t) * rr, y + Math.sin(t) * rr));
        }
        dots.fillPoints(pts, true).strokePoints(pts, true);
      } else {
        dots.fillStyle(on ? col : 0x161a2a, 1).fillCircle(x, y, r);
        dots.lineStyle(n.kind === 'notavel' ? 3 : 2, on ? lighten(col, 0.6) : col, on ? 1 : 0.75).strokeCircle(x, y, r);
        if (n.kind === 'notavel') dots.lineStyle(1.5, on ? 0xffffff : col, on ? 0.8 : 0.45).strokeCircle(x, y, r * 0.6);
      }
      // disponível = anel ciano
      if (can) dots.lineStyle(2.5, 0x5af0ff, 1).strokeCircle(x, y, r + 4 * k);
      if (sel?.id === n.id) dots.lineStyle(3, 0xffffff, 1).strokeCircle(x, y, r + 8 * k);
      if (n.kind !== 'pequeno' && showNames) {
        graph.add(wtext(this, x, y + r + 3, n.name, 9.5 * s * Math.min(1.2, k), on ? '#ffffff' : '#' + lighten(col, 0.45).toString(16).padStart(6, '0'), true).setOrigin(0.5, 0));
      }
    }
    graph.addAt(dots, 2);

    // centro: anel rúnico do Aprendiz
    const rc = KIND_R.origem * k * 1.25;
    const ring = this.add.graphics();
    ring.fillStyle(0x1a1408, 1).fillCircle(0, 0, rc + 10 * k);
    ring.lineStyle(3, 0xffd27a, 1).strokeCircle(0, 0, rc + 10 * k);
    ring.lineStyle(1.5, 0xffd27a, 0.6).strokeCircle(0, 0, rc);
    for (let i = 0; i < 24; i++) {
      const t = (i / 24) * Math.PI * 2;
      const r1 = rc + 2 * k;
      const r2 = rc + (i % 3 ? 6 : 9) * k;
      ring.lineStyle(1.5, 0xffd27a, 0.8).lineBetween(Math.cos(t) * r1, Math.sin(t) * r1, Math.cos(t) * r2, Math.sin(t) * r2);
    }
    ring.fillStyle(0xffd27a, has('origem') ? 0.9 : 0.4).fillCircle(0, 0, rc * 0.55);
    const star: Phaser.Math.Vector2[] = [];
    for (let i = 0; i < 8; i++) {
      const rr = i % 2 ? rc * 0.14 : rc * 0.42;
      const t = (i / 8) * Math.PI * 2 - Math.PI / 2;
      star.push(new Phaser.Math.Vector2(Math.cos(t) * rr, Math.sin(t) * rr));
    }
    ring.fillStyle(0x2b1b05, 0.9).fillPoints(star, true);
    if (sel?.id === 'origem') ring.lineStyle(3, 0xffffff, 1).strokeCircle(0, 0, rc + 16 * k);
    graph.add(ring);
    if (k > 0.6) graph.add(wtext(this, 0, rc + 22 * k, 'APRENDIZ', Math.max(9, 11 * k) * s, '#ffd27a', true).setOrigin(0.5, 0));
    const rotor = this.add.graphics();
    for (let i = 0; i < 3; i++) rotor.lineStyle(2, 0xffd27a, 0.5).beginPath().arc(0, 0, rc + 15 * k, (i * 2 * Math.PI) / 3, (i * 2 * Math.PI) / 3 + 1.2).strokePath();
    graph.add(rotor);
    this.tweens.add({ targets: rotor, angle: 360, duration: 24000, repeat: -1 });

    // nomes das regiões
    for (const reg of REGIONS) {
      const rad = (reg.angle * Math.PI) / 180;
      const rr = 23 * 62 * zoom;
      graph.add(wtext(this, Math.cos(rad) * rr, Math.sin(rad) * rr, reg.name, Math.max(14, 30 * zoom) * s, '#' + reg.color.toString(16).padStart(6, '0'), true).setOrigin(0.5).setAlpha(0.9));
    }

    // toque: o nó mais próximo do dedo
    const pick = (px: number, py: number) => {
      const sc = graph.scale;
      const lx = (px - graph.x) / sc;
      const ly = (py - graph.y) / sc;
      let best: PNode | null = null;
      let bd = Infinity;
      for (const n of PASSIVE_NODES) {
        const d = Math.hypot(n.x * zoom - lx, n.y * zoom - ly) - (n.kind === 'origem' ? 20 : 0);
        if (d < bd) { bd = d; best = n; }
      }
      return best && bd < Math.max(24, KIND_R[best.kind] * k + 12) ? best : null;
    };
    const keep = () => ({ ox: graph.x - cx, oy: graph.y - cy });
    const zoomBy = (f: number) => {
      const nz = Phaser.Math.Clamp(zoom * f, 0.1, 1.6);
      const r = nz / zoom;
      const kk = keep();
      this.redraw({ zoom: nz, ox: kk.ox * r, oy: kk.oy * r });
    };

    // arrastar / pinça
    this.input.addPointer(1);
    const inArea = (p: Phaser.Input.Pointer) => p.x >= ax && p.x <= ax + areaW && p.y >= ay && p.y <= ay + areaH;
    let last: { x: number; y: number } | null = null;
    let moved = 0;
    let pinch0 = 0;
    let base = { ox: 0, oy: 0 };
    const touches = () => [this.input.pointer1, this.input.pointer2].filter((p) => p && p.isDown);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      const t = touches();
      if (t.length === 2) {
        pinch0 = Phaser.Math.Distance.Between(t[0].x, t[0].y, t[1].x, t[1].y);
        base = keep();
        this.dragging = true;
        last = null;
        return;
      }
      if (!inArea(p)) return;
      last = { x: p.x, y: p.y };
      moved = 0;
      this.dragging = false;
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      const t = touches();
      if (pinch0 && t.length === 2) {
        const f = Phaser.Math.Clamp(Phaser.Math.Distance.Between(t[0].x, t[0].y, t[1].x, t[1].y) / pinch0, 0.1 / zoom, 1.6 / zoom);
        graph.setScale(f);
        graph.setPosition(cx + base.ox * f, cy + base.oy * f);
        return;
      }
      if (!last || !p.isDown) return;
      const dx = p.x - last.x;
      const dy = p.y - last.y;
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 10) this.dragging = true;
      graph.x += dx;
      graph.y += dy;
      last = { x: p.x, y: p.y };
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (pinch0) {
        if (touches().length === 0) {
          const f = graph.scale;
          pinch0 = 0;
          graph.setScale(1);
          this.redraw({ zoom: zoom * f, ox: graph.x - cx, oy: graph.y - cy });
        }
        return;
      }
      if (last && !this.dragging && inArea(p)) {
        const n = pick(p.x, p.y);
        if (n) this.redraw({ ...keep(), sel: n.id, armed: false });
      }
      last = null;
      this.time.delayedCall(0, () => (this.dragging = false));
    });
    this.input.on('wheel', (_p: Phaser.Input.Pointer, _o: unknown, _dx: number, dy: number) => zoomBy(dy > 0 ? 1 / 1.15 : 1.15));
    // zoom e centralizar
    const zb = 38 * s;
    const zx = 8 + pad + areaW - zb / 2 - 6;
    const top: Phaser.GameObjects.GameObject[] = [
      uiButton(this, zx, ay + zb / 2 + 6, zb, zb, '+', () => zoomBy(1.25), { size: 18 * s }).c,
      uiButton(this, zx, ay + zb * 1.5 + 12, zb, zb, '−', () => zoomBy(1 / 1.25), { size: 18 * s }).c,
      uiButton(this, zx, ay + zb * 2.5 + 18, zb, zb, '◎', () => this.redraw({ ox: 0, oy: 0 }), { size: 16 * s }).c,
      wtext(this, ax + 8, ay + 6, 'Arraste para navegar • pinça para zoom', 11 * s, WIN.muted),
    ];
    // o grafo fica por cima da janela (ordem de desenho) e os botões de zoom por cima dele
    this.children.bringToTop(graph);
    for (const o of top) this.children.bringToTop(o);

    // ---- detalhes do nó escolhido
    const iy = areaY + areaH + 8;
    c.add(uiPanel(this, pad, iy, areaW, infoH));
    if (sel) {
      const block = g.passiveBlock(sel.id);
      c.add(wtext(this, pad + 10, iy + 8, `${sel.name}  •  ${sel.kind === 'origem' ? KIND_NAME.origem : `${KIND_NAME[sel.kind]} • ${REGION_NAME[sel.region]}`}`, 15 * s, sel.kind === 'chave' ? WIN.mythic : sel.kind === 'notavel' ? WIN.gold : WIN.text, true));
      c.add(wtext(this, pad + 10, iy + 8 + 24 * s, sel.desc, 13 * s, WIN.text).setWordWrapWidth(areaW - 20));
      const state = g.allocated.has(sel.id) ? 'Escolhido' : block ?? 'Disponível: 1 ponto';
      c.add(wtext(this, pad + 10, iy + infoH - 10 - 14 * s, state, 12 * s, block && !g.allocated.has(sel.id) ? WIN.muted : WIN.good, true).setOrigin(0, 0.5));
      if (!block) {
        c.add(uiButton(this, pad + areaW - 10 - 80 * s, iy + infoH - 10 - 18 * s, 150 * s, 36 * s, 'Escolher', () => {
          if (g.allocatePassive(sel.id)) this.redraw({ ...keep(), sel: sel.id });
        }, { size: 15 * s, primary: true }).c);
      }
    } else {
      c.add(wtext(this, pad + 10, iy + 10, 'Toque num nó para ver o que ele dá. Escolha nós ligados aos que você já tem (anel ciano).\nTodos partem do Aprendiz: Kina (vermelho), Mago (azul), Arqueiro (verde) e Híbrido (dourado); as pontes roxas misturam rotas.', 12 * s, WIN.label).setWordWrapWidth(areaW - 20));
    }

    // ---- botões
    const by = h - 10 - btnH / 2;
    const bw = (w - pad * 2 - 20) / 3;
    const hasAsc = g.ascNodes().length > 0;
    c.add(uiButton(this, pad + bw / 2, by, bw, btnH, g.gemNew ? `Gemas (${g.gemNew})` : 'Gemas', () => {
      this.scene.stop();
      this.scene.launch('Gems', { reason: this.d.reason, statusReason: this.d.statusReason, offline: this.d.offline });
    }, { size: 15 * s, primary: g.gemNew > 0 }).c);
    c.add(uiButton(this, pad + bw * 1.5 + 10, by, bw, btnH, hasAsc ? `Ascensão${g.ascPoints ? ` (${g.ascPoints})` : ''}` : 'Ascensão (Nv 15)', () => {
      this.scene.stop();
      this.scene.launch('Ascend', { ...this.d, sel: undefined });
    }, { size: 15 * s, enabled: hasAsc, primary: hasAsc && g.ascPoints >= ASC_COST }).c);
    c.add(uiButton(this, w - pad - bw / 2, by, bw, btnH, 'Voltar', () => closeTo(this, this.d), { size: 15 * s, primary: true }).c);
    this.input.keyboard?.once('keydown-ESC', () => closeTo(this, this.d));
    onResize(this, () => this.scene.restart(this.d));
  }
}

// ======================================================================= ASCENSÃO

export class AscendScene extends Phaser.Scene {
  private d: TreeData = {};

  constructor() {
    super('Ascend');
  }

  init(data: TreeData) {
    this.d = data ?? {};
  }

  private redraw(patch: Partial<TreeData>) {
    this.scene.restart({ ...this.d, ...patch });
  }

  create() {
    const g = progressFor(this, this.d.offline);
    const { width, height } = this.scale;
    const s = uiScale(this);
    const portrait = isPortrait(this);
    if (this.d.offline) atmosphere(this);
    dim(this, 0.7);
    const nodes = g.ascNodes();
    const ascName = g.ascendancy ? CLASSES[g.ascendancy].name : 'escolha no nível 15';
    const w = Math.min(width - 16, 1000);
    const h = height - 16;
    const win = uiWindow(this, (width - w) / 2, 8, w, h, `Ascensão: ${ascName}   •   Pontos: ${g.ascPoints}`, s);
    const c = win.c;
    const pad = 12;
    let y = win.top + 8;
    c.add(wtext(this, pad, y, `Notáveis poderosos da sua Ascensão. Cada um custa ${ASC_COST} pontos (ganhos nos níveis 15, 30, 45 e 60).`, 12 * s, WIN.label).setWordWrapWidth(w - pad * 2));
    y += 40 * s;
    const cols = portrait ? 1 : 2;
    const gap = 10;
    const cw = (w - pad * 2 - gap * (cols - 1)) / cols;
    const btnH = 40 * s;
    const ch = Math.min(110 * s, (h - y - btnH * 2 - 40 - gap * (Math.ceil(nodes.length / cols) - 1)) / Math.ceil(nodes.length / cols));
    nodes.forEach((n, i) => {
      const x = pad + (i % cols) * (cw + gap);
      const yy = y + Math.floor(i / cols) * (ch + gap);
      const on = g.ascAlloc.has(n.id);
      const block = g.ascBlock(n.id);
      const card = this.add.container(x, yy);
      card.add(uiPanel(this, 0, 0, cw, ch, on ? 0x3a2d10 : WIN.panel));
      card.add(this.add.rectangle(1, 1, 6, ch - 2, on ? 0xf2c45c : block ? 0x3a3f50 : 0x8aff9a).setOrigin(0));
      card.add(wtext(this, 16, 8, `${on ? '✦ ' : ''}${n.name}`, 15 * s, on ? WIN.gold : WIN.text, true));
      card.add(wtext(this, 16, 8 + 24 * s, n.desc, 12 * s, WIN.label).setWordWrapWidth(cw - 30));
      if (!on && !block) {
        card.add(uiButton(this, cw - 10 - 60 * s, ch - 8 - 16 * s, 110 * s, 32 * s, `Escolher (${ASC_COST})`, () => {
          if (g.allocateAsc(n.id)) this.redraw({});
        }, { size: 12 * s, primary: true }).c);
      } else if (!on) {
        card.add(wtext(this, cw - 10, ch - 8, block!, 11 * s, WIN.muted).setOrigin(1, 1));
      }
      c.add(card);
    });

    // ---- trocar de Ascensão (pagando zeny guardado; os pontos voltam)
    const sib = g.ascSibling();
    const by1 = h - 10 - btnH * 1.5 - 8;
    if (sib) {
      const cost = ascSwapCost(g.ascSwaps);
      const zeny = loadSave().zeny;
      const armed = this.d.armed;
      const label = armed ? `Confirmar: virar ${CLASSES[sib].name} (${cost} z)` : `Trocar para ${CLASSES[sib].name} (${cost} z)`;
      c.add(uiButton(this, w / 2, by1, Math.min(w - pad * 2, 460 * s), btnH, label, () => {
        if (!armed) return this.redraw({ armed: true });
        const fail = g.switchAscension();
        this.redraw({ armed: false });
        if (fail) g.events.emit('toast', fail, '#ff9a7a');
      }, { size: 14 * s, enabled: zeny >= cost, primary: armed }).c);
      if (zeny < cost) c.add(wtext(this, w / 2, by1 - btnH / 2 - 4, `Você tem ${zeny} zeny guardados`, 11 * s, WIN.muted).setOrigin(0.5, 1));
    }
    const by = h - 10 - btnH / 2;
    const bw = (w - pad * 2 - 10) / 2;
    c.add(uiButton(this, pad + bw / 2, by, bw, btnH, 'Árvore', () => {
      this.scene.stop();
      this.scene.launch('Passives', { ...this.d, sel: undefined, armed: false });
    }, { size: 15 * s }).c);
    c.add(uiButton(this, w - pad - bw / 2, by, bw, btnH, 'Voltar', () => closeTo(this, this.d), { size: 15 * s, primary: true }).c);
    this.input.keyboard?.once('keydown-ESC', () => closeTo(this, this.d));
    onResize(this, () => this.scene.restart(this.d));
  }
}
