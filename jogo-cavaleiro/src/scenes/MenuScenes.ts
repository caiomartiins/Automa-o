import Phaser from 'phaser';
import { heroDoll } from '../gearVisual';
import { createFxTextures } from '../textures';
import { createArt } from '../art';
import { packAtlas } from '../atlas';
import { heroScale, preloadSprites, setupSprites } from '../sprites';
import { CLASSES, LINES, PROFESSION_LEVEL } from '../data/classes';
import { SKILLS } from '../data/skills';
import { ACTS, MAPS, actUnlocked } from '../data/rpg';
import { buildCharPanel } from './hubPanel';
import { ASC_IDS, STYLES } from '../data/styles';
import { loadSave, writeSave } from '../save';
import type { RunResult } from './GameScene';
import { atmosphere, darken, dim, glowTitle, headline, isPortrait, isTouch, onResize, uiButton, uiPanel, uiScale, uiWindow, WIN, wtext } from '../ui';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    preloadSprites(this);
  }

  create() {
    setupSprites(this);
    createArt(this);
    createFxTextures(this);
    // junta as texturas pequenas numa folha só (menos chamadas de desenho no celular)
    packAtlas(this);
    this.scene.start('Menu');
  }
}


export class MenuScene extends Phaser.Scene {
  private started = false;
  /** Home: área do personagem ou informação das classes */
  private view: 'char' | 'classes' = 'char';

  constructor() {
    super('Menu');
  }

  init(data?: { view?: 'char' | 'classes' }) {
    this.view = data?.view ?? 'char';
  }

  create() {
    this.started = false;
    const { width, height } = this.scale;
    const portrait = height > width;
    const touch = isTouch(this);
    const s = uiScale(this);
    atmosphere(this);

    const titleY = portrait ? 56 : 34;
    glowTitle(this, width / 2, titleY, 'ASCENSÃO DO CAVALEIRO', Math.min(44, (width - 40) / 14));

    // ---- janela principal: classes
    const rifts = loadSave().endgame.unlocked;
    // em pé, com as Fendas liberadas, a janela de baixo ganha uma linha para o botão
    const bottomH = portrait ? 104 + 90 * s + (rifts ? 30 * s : 0) : 96;
    const winW = Math.min(1240, width - 30);
    const winX = (width - winW) / 2;
    const winY = titleY + (portrait ? 40 : 28);
    const winH = height - winY - bottomH - 16;
    const hasChars = loadSave().chars.length > 0;
    const win = uiWindow(this, winX, winY, winW, winH, this.view === 'char' && hasChars ? 'Personagem' : 'Como jogar', s);
    const c = win.c;

    const save0 = loadSave();
    const curChar = save0.chars.find((x) => x.id === save0.activeChar) ?? save0.chars[0];
    if (this.view === 'char' && curChar) {
      if (save0.activeChar !== curChar.id) {
        save0.activeChar = curChar.id;
        writeSave(save0);
      }
      // área do personagem: as telas abrem fora da partida e gravam no save
      buildCharPanel(this, c, winW, winH, win.top, s, portrait, curChar, (key) => {
        if (key === 'classes') this.scene.restart({ view: 'classes' });
        else if (key === 'Chars' || key === 'XpTable') this.scene.start(key);
        else if (key === 'Craft') this.scene.start('Craft', { from: 'menu' });
        else if (key === 'Shop') this.scene.start('Shop', { inRun: false });
        else this.scene.start(key, { offline: true });
      });
    } else this.buildClasses(c, win.top, winW, winH, s, portrait, !!curChar);

    // ---- janela de baixo: mapa, loja e jogar
    const save = loadSave();
    // campanha: só os atos liberados para o personagem escolhido
    const done = save.chars.find((x) => x.id === save.activeChar)?.acts ?? [];
    const open = ACTS.map((_, i) => i).filter((i) => actUnlocked(done, i));
    let mapIdx = Math.max(0, MAPS.findIndex((m) => m.id === save.map));
    if (!open.includes(mapIdx)) {
      mapIdx = open[open.length - 1] ?? 0;
      save.map = MAPS[mapIdx].id;
      writeSave(save);
    }
    const bw = Math.min(winW, portrait ? winW : 900);
    const cur = save.chars.find((x) => x.id === save.activeChar);
    const bot = uiWindow(this, (width - bw) / 2, height - bottomH - 6, bw, bottomH, `Campanha   •   ${open.length}/${ACTS.length} atos   •   Zeny: ${save.zeny} z`, s);
    const bh = 36 * s;
    const rowY = bot.top + (portrait ? 28 : (bottomH - bot.top) / 2);
    const mapW = portrait ? bw - 120 : 270;
    const mapCx = portrait ? bw / 2 : 20 + 34 + mapW / 2;
    bot.c.add(uiPanel(this, mapCx - mapW / 2, rowY - bh / 2, mapW, bh));
    const mapText = wtext(this, mapCx, rowY, '', 15 * s, WIN.text, true).setOrigin(0.5);
    bot.c.add(mapText);
    const showMap = () => mapText.setText(`Ato ${ACTS[mapIdx].roman} • ${MAPS[mapIdx].name}`);
    showMap();
    const shift = (d: number) => {
      const k = open.indexOf(mapIdx);
      mapIdx = open[(k + d + open.length) % open.length];
      save.map = MAPS[mapIdx].id;
      writeSave(save);
      showMap();
    };
    bot.c.add(uiButton(this, mapCx - mapW / 2 - 22 * s, rowY, 34 * s, bh, '◀', () => shift(-1)).c);
    bot.c.add(uiButton(this, mapCx + mapW / 2 + 22 * s, rowY, 34 * s, bh, '▶', () => shift(1)).c);

    const go = (target: string) => {
      if (this.started) return;
      this.started = true;
      this.scene.start(target, target === 'Shop' ? { inRun: false } : undefined);
    };
    const row2 = portrait ? rowY + bh + 18 : rowY;
    const shopCx = portrait ? bw / 2 - 110 * s : bw - 20 - 150 * s - 12 - 85 * s;
    const playCx = portrait ? bw / 2 + 110 * s : bw - 20 - 75 * s;
    bot.c.add(uiButton(this, shopCx, row2, 170 * s, bh, 'Equipamentos', () => go('Shop'), { size: 14 * s }).c);
    bot.c.add(uiButton(this, playCx, row2, 150 * s, bh + 6, touch ? 'JOGAR' : 'JOGAR  [Espaço]', () => go(cur ? 'Game' : 'Chars'), { size: 16 * s, primary: true }).c);
    if (portrait && rifts) {
      const fb = uiButton(this, bw / 2, row2 + bh + 8 + 20 * s, bw - 40, bh + 4, '◆  FENDAS (endgame)', () => go('Atlas'), { size: 16 * s, primary: true });
      bot.c.add(fb.c);
      this.tweens.add({ targets: fb.c, scale: 1.03, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    } else if (portrait) {
      bot.c.add(wtext(this, bw / 2, row2 + bh + 8, 'Toque e arraste para andar  •  Ataques automáticos', 12 * s, WIN.muted).setOrigin(0.5, 0));
    } else {
      wtext(this, width / 2, height - 4, touch ? 'Toque e arraste para andar  •  Ataques automáticos'
        : 'WASD / Setas para andar  •  Ataques automáticos  •  P pausa  •  Q usa a Asa', 12, '#dfe7f5').setOrigin(0.5, 1);
    }

    // endgame: depois de vencer o Lorde Ossário, as Fendas ficam no canto de cima
    if (save.endgame.unlocked && !portrait) {
      const fw = 150 * s;
      const fb = uiButton(this, width - 12 - fw / 2, titleY + (portrait ? 0 : 2), fw, 34 * s, '◆ FENDAS', () => go('Atlas'), { size: 15 * s, primary: true });
      this.tweens.add({ targets: fb.c, scale: 1.06, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }

    const kb = this.input.keyboard!;
    kb.once('keydown-SPACE', () => go(cur ? 'Game' : 'Chars'));
    kb.once('keydown-ENTER', () => go(cur ? 'Game' : 'Chars'));
    onResize(this, () => this.scene.restart());
  }

  /** Como jogar: herói único; a arma, a árvore e as gemas definem a build */
  private buildClasses(c: Phaser.GameObjects.Container, winTop: number, winW: number, winH: number, s: number, portrait: boolean, hasChar: boolean) {
    const pad = 16;
    const ap = CLASSES.aprendiz;
    let y = winTop + 10;
    const heroK = (heroScale(ap.texture) / 0.5) * (portrait ? 0.62 : 0.55);
    c.add(heroDoll(this, pad + 50 * s, y + 52 * s, heroK, loadSave().equip));
    c.add(wtext(this, pad + 110 * s, y + 18 * s, 'Um herói, muitos caminhos', 18 * s, WIN.gold, true));
    c.add(wtext(this, pad + 110 * s, y + 44 * s, 'Não há classes: a ARMA, a ÁRVORE e as GEMAS definem a sua build.', 12.5 * s, WIN.text).setWordWrapWidth(winW - pad * 2 - 110 * s));
    y += 112 * s;
    const blocks: [string, string, number][] = [
      ['Nível 5 • Estilo de arma', STYLES.map((st) => st.name).join(' • ') + '. Você ganha a arma e a 1ª gema dela.', 0xffd27a],
      ['Arma = habilidades', 'Cada gema de ataque só funciona com a arma certa. Builds: Espada FOR • Lança AGI • Espadão FOR • Maça VIT • Arco DES (minas INT) • Cajado INT.', 0x9fe6ff],
      ['Nível 15 • Ascensão', ASC_IDS.map((id) => CLASSES[id].name).join(' • ') + '. Notáveis poderosos e uma gema de presente.', 0xc890ff],
      ['Árvore e gemas', 'Todos começam no Aprendiz da árvore e seguem qualquer rota. Gemas caem dos monstros, sobem com o seu XP e aceitam suportes.', 0x9aff8a],
    ];
    const bh = Math.min(92 * s, (winH - (y - winTop) - 70 * s) / blocks.length - 8);
    for (const [t, d, col] of blocks) {
      c.add(uiPanel(this, pad, y, winW - pad * 2, bh));
      c.add(this.add.rectangle(pad + 1, y + 1, 4, bh - 2, col).setOrigin(0));
      c.add(wtext(this, pad + 14, y + 8, t, 14 * s, `#${col.toString(16).padStart(6, '0')}`, true));
      // o texto encolhe até caber no bloco (nada estourando a caixa)
      let fs = 11.5 * s;
      const body = wtext(this, pad + 14, y + 10 + 18 * s, d, fs, WIN.label).setWordWrapWidth(winW - pad * 2 - 28);
      while (body.height > bh - 16 - 18 * s && fs > 8.5 * s) body.setFontSize(Math.round((fs -= 0.5 * s)));
      c.add(body);
      y += bh + 8;
    }
    if (hasChar) c.add(uiButton(this, winW / 2, winH - 30 * s, Math.min(winW - 40, 320 * s), 40 * s, '◂ Personagem', () => this.scene.restart({ view: 'char' }), { size: 15 * s, primary: true }).c);
    else {
      const b = uiButton(this, winW / 2, winH - 30 * s, Math.min(winW - 40, 320 * s), 40 * s, '+  Criar personagem', () => this.scene.start('Chars'), { size: 15 * s, primary: true });
      c.add(b.c);
      this.tweens.add({ targets: b.c, scale: 1.04, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }
  }

  /** Começa a partida (também usado pelos testes) */
  start() {
    if (this.started) return;
    this.started = true;
    this.scene.start('Game');
  }
}

export class GameOverScene extends Phaser.Scene {
  private result!: RunResult;

  constructor() {
    super('GameOver');
  }

  init(data: RunResult) {
    this.result = data;
  }

  create() {
    const { width, height } = this.scale;
    const r = this.result;
    const s = uiScale(this);
    const touch = isTouch(this);
    atmosphere(this);
    dim(this, 0.35);

    // em pé: janela na largura toda, linhas e botões maiores (mais fáceis de ler e tocar)
    const portrait = isPortrait(this);
    const w = portrait ? width - 24 : Math.min(520 * s, width - 30);
    const rows: [string, string][] = [
      ...(r.charName ? [['Personagem', `${r.charName}  (+${r.levelsGained ?? 0} níveis, salvo)`] as [string, string]] : []),
      ['Tempo sobrevivido', `${Math.floor(r.time / 60000)}m ${String(Math.floor(r.time / 1000) % 60).padStart(2, '0')}s`],
      ['Nível alcançado', `${r.level}`],
      ['Classe', r.className],
      ['Inimigos derrotados', `${r.kills}`],
      ['Zeny ganhos', `${r.zeny} z`],
      ['Zeny guardado', `${r.zenyTotal} z`],
    ];
    if (r.rift) rows.unshift(['Fenda', 'a fenda se fechou: o fragmento foi perdido']);
    const rowH = (portrait ? 36 : 26) * s;
    const fs = (portrait ? 17 : 14) * s;
    const btnH = (portrait ? 48 : 34) * s;
    // em pé os botões ficam um embaixo do outro, na largura toda
    const btnArea = portrait ? btnH * 2 + 14 + 24 : 50 * s;
    const h = 24 * s + 16 + rows.length * rowH + 20 + btnArea;
    if (portrait) {
      glowTitle(this, width / 2, (height - h) / 2 - 60 * s, 'FIM DE JOGO', 34 * s);
    }
    const win = uiWindow(this, (width - w) / 2, (height - h) / 2, w, h, 'Você caiu em batalha', s);
    const pad = 14;
    const py = win.top + 10;
    win.c.add(uiPanel(this, pad, py, w - pad * 2, rows.length * rowH + 8));
    rows.forEach(([k, v], i) => {
      const y = py + 4 + i * rowH;
      if (i % 2) win.c.add(this.add.rectangle(pad + 1, y, w - pad * 2 - 2, rowH, WIN.rowAlt).setOrigin(0));
      win.c.add(wtext(this, pad + 12, y + rowH / 2, k, fs, WIN.label).setOrigin(0, 0.5));
      win.c.add(wtext(this, w - pad - 12, y + rowH / 2, v, fs, WIN.text, true).setOrigin(1, 0.5));
    });

    let gone = false;
    const go = (target: string) => {
      if (gone) return;
      gone = true;
      this.scene.start(target);
    };
    const by = h - 28 * s;
    const bw = portrait ? w - pad * 2 : 160 * s;
    const ay = portrait ? h - 12 - btnH * 1.5 - 14 : by;
    const my = portrait ? h - 12 - btnH / 2 : by;
    const again = uiButton(this, portrait ? w / 2 : w / 2 + 90 * s, ay, bw, btnH, r.rift ? 'Voltar às Fendas' : touch ? 'Continuar' : 'Continuar [Espaço]', () => go(r.rift ? 'Atlas' : 'Game'), { size: (portrait ? 17 : 13) * s, primary: true, enabled: false });
    const menu = uiButton(this, portrait ? w / 2 : w / 2 - 90 * s, my, bw, btnH, touch ? 'Menu' : 'Menu [M]', () => go('Menu'), { size: (portrait ? 16 : 13) * s, enabled: false });
    win.c.add([menu.c, again.c]);

    // pequena espera para o jogador não reiniciar sem querer
    this.time.delayedCall(600, () => {
      again.setEnabled(true);
      menu.setEnabled(true);
      this.input.keyboard!.once('keydown-SPACE', () => go('Game'));
      this.input.keyboard!.once('keydown-ENTER', () => go('Game'));
      this.input.keyboard!.once('keydown-M', () => go('Menu'));
    });
    onResize(this, () => this.scene.restart(this.result));
  }
}
