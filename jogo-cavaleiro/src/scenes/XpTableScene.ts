import Phaser from 'phaser';
import { MAX_LEVEL, XP_TABLE, cumXp } from '../data/progression';
import { activeChar, loadSave } from '../save';
import { atmosphere, isPortrait, onResize, uiButton, uiPanel, uiScale, uiWindow, WIN, wtext } from '../ui';

/** Tabela de XP: quanto cada nível pede (cada nível pede mais que o anterior) */
export class XpTableScene extends Phaser.Scene {
  private page = -1;

  constructor() {
    super('XpTable');
  }

  init(data?: { page?: number }) {
    this.page = data?.page ?? -1;
  }

  create() {
    const { width, height } = this.scale;
    const s = uiScale(this);
    const portrait = isPortrait(this);
    atmosphere(this);
    const ch = activeChar(loadSave());
    const w = Math.min(width - 16, 900);
    const h = height - 16;
    const win = uiWindow(this, (width - w) / 2, 8, w, h, `Tabela de XP   •   ${ch.name} Nv ${ch.level}`, s);
    const c = win.c;
    const pad = 12;
    const btnH = 40 * s;
    const rowH = 22 * s;
    const top = win.top + 8 + 26 * s;
    const rows = Math.max(5, Math.floor((h - top - btnH - 30) / rowH));
    const cols = portrait ? 1 : 2;
    const per = rows * cols;
    const pages = Math.ceil((MAX_LEVEL - 1) / per);
    const page = this.page >= 0 ? this.page % pages : Math.floor((Math.min(ch.level, MAX_LEVEL - 1) - 1) / per);
    c.add(wtext(this, pad, win.top + 8, 'Cada nível pede mais XP que o anterior. Monstros mais fortes (personagem alto e atos avançados) dão mais XP.', 11 * s, WIN.label).setWordWrapWidth(w - pad * 2));
    const colW = (w - pad * 2 - 10 * (cols - 1)) / cols;
    for (let k = 0; k < per; k++) {
      const lv = page * per + k + 1;
      if (lv >= MAX_LEVEL) break;
      const col = Math.floor(k / rows);
      const r = k % rows;
      const x = pad + col * (colW + 10);
      const y = top + r * rowH;
      const cur = lv === ch.level;
      if (cur || r % 2) c.add(uiPanel(this, x, y, colW, rowH, cur ? 0x1d4a5a : WIN.rowAlt));
      c.add(wtext(this, x + 8, y + rowH / 2, `Nv ${lv} → ${lv + 1}`, 12 * s, cur ? '#5af0ff' : WIN.text, true).setOrigin(0, 0.5));
      c.add(wtext(this, x + colW * 0.5, y + rowH / 2, `${XP_TABLE[lv].toLocaleString('pt-BR')} XP`, 12 * s, WIN.gold, true).setOrigin(1, 0.5));
      c.add(wtext(this, x + colW - 8, y + rowH / 2, `total ${cumXp(lv + 1).toLocaleString('pt-BR')}`, 11 * s, WIN.muted).setOrigin(1, 0.5));
    }
    const by = h - 10 - btnH / 2;
    const bw = (w - pad * 2 - 20) / 3;
    c.add(uiButton(this, pad + bw / 2, by, bw, btnH, '◀', () => this.scene.restart({ page: (page - 1 + pages) % pages }), { size: 15 * s }).c);
    c.add(uiButton(this, pad + bw * 1.5 + 10, by, bw, btnH, `${page + 1}/${pages}`, () => this.scene.restart({ page: (page + 1) % pages }), { size: 14 * s }).c);
    c.add(uiButton(this, w - pad - bw / 2, by, bw, btnH, 'Voltar', () => this.scene.start('Menu'), { size: 15 * s, primary: true }).c);
    this.input.keyboard?.once('keydown-ESC', () => this.scene.start('Menu'));
    onResize(this, () => this.scene.restart({ page }));
  }
}
