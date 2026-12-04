import Phaser from 'phaser';
import { heroDoll } from '../gearVisual';
import { CLASSES, LINES } from '../data/classes';
import { styleById } from '../data/styles';
import { CharModel } from '../progress';
import { heroScale } from '../sprites';
import { MAX_CHARS, loadSave, newChar, writeSave, type CharSave } from '../save';
import { atmosphere, darken, isPortrait, onResize, uiButton, uiPanel, uiScale, uiWindow, WIN, wtext } from '../ui';

/** Nomes sugeridos para personagens novos */
const NAMES = ['Aldren', 'Lyra', 'Kael', 'Mira', 'Doran', 'Selene', 'Taron', 'Iris', 'Bram', 'Nara'];

const fmtTime = (ms: number) => `${Math.floor(ms / 60000)}m ${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}s`;

/**
 * Personagens salvos (até 3): cada um guarda nível, estilo, Ascensão, árvore e gemas.
 * Jogar continua a evolução do personagem escolhido.
 */
export class CharsScene extends Phaser.Scene {
  private confirmDel: string | null = null;
  private leaving = false;

  constructor() {
    super('Chars');
  }

  init(data?: { confirmDel?: string | null }) {
    this.confirmDel = data?.confirmDel ?? null;
    this.leaving = false;
  }

  create() {
    const { width, height } = this.scale;
    const s = uiScale(this);
    const portrait = isPortrait(this);
    atmosphere(this);
    const save = loadSave();
    const w = Math.min(width - 16, 1200);
    const h = height - 16;
    const win = uiWindow(this, (width - w) / 2, 8, w, h, `Personagens   •   ${save.chars.length}/${MAX_CHARS}`, s);
    const c = win.c;
    const pad = 12;
    const gap = 10;
    const btnH = 40 * s;
    const top = win.top + 8;
    const areaH = h - top - btnH - 24;
    const cols = portrait ? 1 : MAX_CHARS;
    const cw = (w - pad * 2 - gap * (cols - 1)) / cols;
    const ch = portrait ? (areaH - gap * (MAX_CHARS - 1)) / MAX_CHARS : areaH;

    for (let i = 0; i < MAX_CHARS; i++) {
      const x = pad + (portrait ? 0 : i * (cw + gap));
      const y = top + (portrait ? i * (ch + gap) : 0);
      const ch_ = save.chars[i];
      if (ch_) this.card(c, ch_, x, y, cw, ch, s, portrait, ch_.id === save.activeChar);
      else {
        c.add(uiPanel(this, x, y, cw, ch, 0x10131f));
        c.add(wtext(this, x + cw / 2, y + ch / 2 - 30 * s, 'Vaga livre', 14 * s, WIN.muted, true).setOrigin(0.5));
        c.add(uiButton(this, x + cw / 2, y + ch / 2 + 10 * s, Math.min(cw - 30, 260 * s), 40 * s, '+  Novo personagem', () => {
          const used = new Set(save.chars.map((x) => x.name));
          const name = NAMES.find((n) => !used.has(n)) ?? `Herói ${save.chars.length + 1}`;
          const nc = newChar(name);
          save.chars.push(nc);
          save.activeChar = nc.id;
          writeSave(save);
          this.scene.restart({});
        }, { size: 14 * s, primary: !save.chars.length }).c);
      }
    }

    c.add(uiButton(this, w / 2, h - 10 - btnH / 2, Math.min(w - pad * 2, 260 * s), btnH, 'Voltar', () => this.go('Menu'), { size: 15 * s }).c);
    this.input.keyboard?.once('keydown-ESC', () => this.go('Menu'));
    onResize(this, () => this.scene.restart({ confirmDel: this.confirmDel }));
  }

  private go(key: string) {
    if (this.leaving) return;
    this.leaving = true;
    this.scene.start(key);
  }

  private card(c: Phaser.GameObjects.Container, ch: CharSave, x: number, y: number, w: number, h: number, s: number, portrait: boolean, active: boolean) {
    const m = new CharModel(ch);
    const def = CLASSES.aprendiz;
    const line = m.line;
    const color = line ? LINES[line].color : 0xc8b890;
    c.add(uiPanel(this, x, y, w, h, active ? 0x182238 : 0x131726));
    c.add(this.add.rectangle(x + 1, y + 1, w - 2, 4, color).setOrigin(0));
    if (active) c.add(this.add.rectangle(x, y, w, h).setOrigin(0).setStrokeStyle(2, 0x5af0ff));

    // retrato
    const portraitW = portrait ? Math.min(w * 0.3, h * 0.9) : w;
    const heroH = portrait ? h - 16 : Math.min(h * 0.38, 220 * s);
    const hk = Math.min(1.2, heroH / 175) * (heroScale(def.texture) / 0.5);
    const hx = portrait ? x + portraitW / 2 + 6 : x + w / 2;
    const hy = portrait ? y + h / 2 + 4 : y + 14 + heroH / 2;
    // o equipamento é da conta (compartilhado): o boneco mostra o que está equipado
    c.add(heroDoll(this, hx, hy, hk, loadSave().equip));

    // dados
    const tx = portrait ? x + portraitW + 14 : x + 14;
    let ty = portrait ? y + 12 : y + 24 + heroH;
    const tw = portrait ? w - portraitW - 24 : w - 28;
    const chain = `${m.heroTitle()}${styleById(m.styleId) ? ` • ${styleById(m.styleId)!.name}` : ''}`;
    c.add(wtext(this, tx, ty, ch.name, 18 * s, darken(color), true));
    ty += 24 * s;
    const lv = wtext(this, tx, ty, `Nível ${ch.level}  •  ${chain}`, 13 * s, WIN.text, true).setWordWrapWidth(tw);
    c.add(lv);
    ty += lv.height + 6 * s;
    const nodes = Math.max(0, ch.allocated.length - 1);
    const info = [
      `Árvore: ${nodes} nós${ch.passivePoints ? `  (+${ch.passivePoints} pontos)` : ''}`,
      `Gemas: ${ch.gems.length} encaixadas${ch.gemBag.length ? `, ${ch.gemBag.length} na bolsa` : ''}`,
      `Partidas: ${ch.runs}  •  Abates: ${ch.kills}${ch.bosses ? `  •  Chefes: ${ch.bosses}` : ''}`,
      ch.bestTime ? `Melhor tempo: ${fmtTime(ch.bestTime)}` : '',
    ].filter(Boolean);
    c.add(wtext(this, tx, ty, info.join('\n'), 11.5 * s, WIN.label).setWordWrapWidth(tw).setLineSpacing(3 * s));

    // botões
    const bh = 36 * s;
    const by = y + h - 10 - bh / 2;
    const bw = portrait ? Math.min(140 * s, (tw - 10) / 2) : (w - 34) / 2;
    const bx1 = portrait ? x + w - 12 - bw * 1.5 - 8 : x + 12 + bw / 2;
    const bx2 = portrait ? x + w - 12 - bw / 2 : x + w - 12 - bw / 2;
    const confirming = this.confirmDel === ch.id;
    c.add(uiButton(this, bx1, by, bw, bh, confirming ? 'Apagar mesmo?' : 'Apagar', () => {
      if (!confirming) {
        this.scene.restart({ confirmDel: ch.id });
        return;
      }
      const save = loadSave();
      save.chars = save.chars.filter((x) => x.id !== ch.id);
      if (save.activeChar === ch.id) save.activeChar = save.chars[0]?.id ?? null;
      writeSave(save);
      this.scene.restart({});
    }, { size: 13 * s }).c);
    c.add(uiButton(this, bx2, by, bw, bh, active ? 'Escolhido ✓' : 'Escolher', () => {
      const save = loadSave();
      save.activeChar = ch.id;
      writeSave(save);
      this.go('Menu');
    }, { size: 15 * s, primary: true }).c);
  }
}
