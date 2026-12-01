import Phaser from 'phaser';
import type { GameScene } from './GameScene';
import { CLASSES, LINES } from '../data/classes';
import { ASC_COST, PASSIVE_LINKS, PASSIVE_NODES, ascSwapCost, pnode, type PNode } from '../data/passivetree';
import { loadSave } from '../save';
import { dim, isPortrait, onResize, uiButton, uiPanel, uiScale, uiWindow, WIN, wtext } from '../ui';

interface TreeData {
  /** De onde veio: 'hud' volta ao jogo; 'status' volta para a janela de Status */
  reason?: 'hud' | 'status';
  statusReason?: string;
  sel?: string;
  zoom?: number;
  ox?: number;
  oy?: number;
  armed?: boolean;
}

const KIND_R: Record<PNode['kind'], number> = { origem: 15, inicio: 14, pequeno: 9, notavel: 15, chave: 19 };
const KIND_NAME: Record<PNode['kind'], string> = { origem: 'Origem', inicio: 'Início de linhagem', pequeno: 'Pequeno', notavel: 'Notável', chave: 'CHAVE' };

/** Fecha a tela da árvore e volta para onde estava */
function closeTo(scene: Phaser.Scene, d: TreeData) {
  const g = scene.scene.get('Game') as GameScene;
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
    const g = this.scene.get('Game') as GameScene;
    const { width, height } = this.scale;
    const s = uiScale(this);
    const portrait = isPortrait(this);
    dim(this, 0.7);
    const w = width - 16;
    const h = height - 16;
    const win = uiWindow(this, 8, 8, w, h, `Árvore de Passivas   •   Pontos: ${g.passivePoints}`, s);
    const c = win.c;
    const pad = 10;
    const infoH = (portrait ? 150 : 110) * s;
    const btnH = 40 * s;
    const areaY = win.top + 6;
    const areaH = h - areaY - infoH - btnH - 28;
    const areaW = w - pad * 2;
    c.add(uiPanel(this, pad, areaY, areaW, areaH, 0x0f1220));

    // ---- grafo: arrastar move, botões mudam o zoom
    const zoom = this.d.zoom ?? (portrait ? 0.95 : 0.8) * s * 0.75;
    const start = g.line ? pnode(`${g.line}-inicio`) : pnode('origem');
    const ox = this.d.ox ?? -start.x * zoom * 0.6;
    const oy = this.d.oy ?? -start.y * zoom * 0.6;
    const graph = this.add.container(8 + pad + areaW / 2 + ox, 8 + areaY + areaH / 2 + oy);
    const mask = this.make.graphics({ x: 0, y: 0 }, false).fillRect(8 + pad, 8 + areaY, areaW, areaH).createGeometryMask();
    graph.setMask(mask);
    const lines = this.add.graphics();
    for (const l of PASSIVE_LINKS) {
      const a = pnode(l.a);
      const b = pnode(l.b);
      const on = g.allocated.has(a.id) && g.allocated.has(b.id);
      const half = g.allocated.has(a.id) || g.allocated.has(b.id);
      lines.lineStyle(on ? 5 : 3, on ? 0xf2c45c : half ? 0x6a7aa0 : 0x353b52, 1).lineBetween(a.x * zoom, a.y * zoom, b.x * zoom, b.y * zoom);
    }
    graph.add(lines);
    const sel = this.d.sel ? pnode(this.d.sel) : null;
    for (const n of PASSIVE_NODES) {
      const r = KIND_R[n.kind] * Math.max(0.8, zoom / s);
      const on = g.allocated.has(n.id);
      const can = !g.passiveBlock(n.id);
      const lineColor = n.line ? LINES[n.line].color : n.kind === 'chave' ? 0xff6ab0 : n.kind === 'notavel' ? 0xffd27a : 0x9aa6c8;
      const x = n.x * zoom;
      const y = n.y * zoom;
      if (n.kind === 'chave') graph.add(this.add.star(x, y, 8, r * 0.6, r * 1.15, on ? 0xf2c45c : 0x2a2f45).setStrokeStyle(2, lineColor));
      // disponível = contorno ciano (não confunde com a cor de nenhuma linhagem)
      const circle = this.add.circle(x, y, r, on ? 0xf2c45c : can ? 0x1d4a5a : 0x22263a).setStrokeStyle(can ? 3 : 2, can ? 0x5af0ff : on ? 0xfff0b0 : lineColor);
      graph.add(circle);
      if (n.kind === 'notavel' || n.kind === 'inicio' || n.kind === 'origem') {
        graph.add(this.add.circle(x, y, r * 0.45, on ? 0x2b1b05 : lineColor, on ? 0.6 : 0.9));
      }
      if (sel?.id === n.id) graph.add(this.add.circle(x, y, r + 5).setStrokeStyle(3, 0xffffff));
      if (n.kind !== 'pequeno') graph.add(wtext(this, x, y + r + 4, n.name, 10 * s, on ? WIN.gold : WIN.label, true).setOrigin(0.5, 0));
      circle.setInteractive({ useHandCursor: true }).on('pointerup', () => {
        if (!this.dragging) this.redraw({ sel: n.id, ox: graph.x - (8 + pad + areaW / 2), oy: graph.y - (8 + areaY + areaH / 2), armed: false });
      });
    }
    // arrastar para navegar
    const drag = this.add.zone(8 + pad, 8 + areaY, areaW, areaH).setOrigin(0).setInteractive();
    this.children.sendToBack(drag);
    let last: { x: number; y: number } | null = null;
    let moved = 0;
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (p.y < 8 + areaY || p.y > 8 + areaY + areaH) return;
      last = { x: p.x, y: p.y };
      moved = 0;
      this.dragging = false;
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!last || !p.isDown) return;
      const dx = p.x - last.x;
      const dy = p.y - last.y;
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 10) this.dragging = true;
      graph.x += dx;
      graph.y += dy;
      last = { x: p.x, y: p.y };
    });
    this.input.on('pointerup', () => {
      last = null;
      this.time.delayedCall(0, () => (this.dragging = false));
    });
    // zoom
    const zb = 38 * s;
    const zx = pad + areaW - zb / 2 - 6;
    const keep = () => ({ ox: graph.x - (8 + pad + areaW / 2), oy: graph.y - (8 + areaY + areaH / 2) });
    c.add(uiButton(this, zx, areaY + zb / 2 + 6, zb, zb, '+', () => { const k = keep(); this.redraw({ zoom: zoom * 1.25, ox: k.ox * 1.25, oy: k.oy * 1.25 }); }, { size: 18 * s }).c);
    c.add(uiButton(this, zx, areaY + zb * 1.5 + 12, zb, zb, '−', () => { const k = keep(); this.redraw({ zoom: zoom / 1.25, ox: k.ox / 1.25, oy: k.oy / 1.25 }); }, { size: 18 * s }).c);
    c.add(wtext(this, pad + 8, areaY + 6, 'Arraste para navegar', 11 * s, WIN.muted));
    // o container do grafo fica por cima da janela (ordem de desenho)
    this.children.bringToTop(graph);

    // ---- detalhes do nó escolhido
    const iy = areaY + areaH + 8;
    c.add(uiPanel(this, pad, iy, areaW, infoH));
    if (sel) {
      const block = g.passiveBlock(sel.id);
      c.add(wtext(this, pad + 10, iy + 8, `${sel.name}  •  ${KIND_NAME[sel.kind]}`, 15 * s, sel.kind === 'chave' ? WIN.mythic : sel.kind === 'notavel' ? WIN.gold : WIN.text, true));
      c.add(wtext(this, pad + 10, iy + 8 + 24 * s, sel.desc, 13 * s, WIN.text).setWordWrapWidth(areaW - 20));
      const state = g.allocated.has(sel.id) ? 'Escolhido' : block ?? 'Disponível: 1 ponto';
      c.add(wtext(this, pad + 10, iy + infoH - 10 - 14 * s, state, 12 * s, block && !g.allocated.has(sel.id) ? WIN.muted : WIN.good, true).setOrigin(0, 0.5));
      if (!block) {
        c.add(uiButton(this, pad + areaW - 10 - 80 * s, iy + infoH - 10 - 18 * s, 150 * s, 36 * s, 'Escolher', () => {
          if (g.allocatePassive(sel.id)) this.redraw({ ...keep(), sel: sel.id });
        }, { size: 15 * s, primary: true }).c);
      }
    } else {
      c.add(wtext(this, pad + 10, iy + 10, 'Toque num nó para ver o que ele dá. Escolha nós ligados aos que você já tem (os de contorno ciano).\nCada linhagem começa no seu canto; as pontes no meio misturam linhagens.', 12 * s, WIN.label).setWordWrapWidth(areaW - 20));
    }

    // ---- botões
    const by = h - 10 - btnH / 2;
    const bw = (w - pad * 2 - 10) / 2;
    const hasAsc = g.ascNodes().length > 0;
    c.add(uiButton(this, pad + bw / 2, by, bw, btnH, hasAsc ? `Ascensão${g.ascPoints ? ` (${g.ascPoints})` : ''}` : 'Ascensão (nível 15)', () => {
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
    const g = this.scene.get('Game') as GameScene;
    const { width, height } = this.scale;
    const s = uiScale(this);
    const portrait = isPortrait(this);
    dim(this, 0.7);
    const nodes = g.ascNodes();
    const cls = CLASSES[g.classId];
    const w = Math.min(width - 16, 1000);
    const h = height - 16;
    const win = uiWindow(this, (width - w) / 2, 8, w, h, `Ascensão: ${cls.name}   •   Pontos: ${g.ascPoints}`, s);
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
    c.add(uiButton(this, pad + bw / 2, by, bw, btnH, 'Árvore de Passivas', () => {
      this.scene.stop();
      this.scene.launch('Passives', { ...this.d, sel: undefined, armed: false });
    }, { size: 15 * s }).c);
    c.add(uiButton(this, w - pad - bw / 2, by, bw, btnH, 'Voltar', () => closeTo(this, this.d), { size: 15 * s, primary: true }).c);
    this.input.keyboard?.once('keydown-ESC', () => closeTo(this, this.d));
    onResize(this, () => this.scene.restart(this.d));
  }
}
