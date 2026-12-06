import Phaser from 'phaser';
import { heroDoll } from '../gearVisual';
import { CLASSES, LINES } from '../data/classes';
import { styleById } from '../data/styles';
import { ATTRS, ATTR_IDS } from '../data/rpg';
import { MAX_LEVEL, XP_TABLE } from '../data/progression';
import { TREE, nodeColor, nodeName, treeNode, type TreeId } from '../data/skilltree';
import { SUPPORTS } from '../data/supports';
import { scaleLabel, type SkillId } from '../data/skills';
import { heroScale } from '../sprites';
import { CharModel } from '../progress';
import { loadSave, type CharSave } from '../save';
import { darken, hex, uiBar, uiButton, uiPanel, WIN, wtext } from '../ui';

const RES_CAP = 0.75;

/**
 * ÁREA DO PERSONAGEM (home): retrato, nível e XP, atributos, resistências, gemas e
 * atalhos para Árvore, Gemas, Ascensão, Tabela de XP e troca de personagem.
 */
export function buildCharPanel(
  scene: Phaser.Scene, c: Phaser.GameObjects.Container, w: number, h: number, top: number, s: number, portrait: boolean,
  ch: CharSave, nav: (key: string) => void,
) {
  const m = new CharModel(ch);
  const sum = m.summary();
  const cls = CLASSES[m.classId];
  const line = m.line;
  const color = line ? LINES[line].color : 0xc8b890;
  const pad = 14;
  const gap = 10;

  // ---- colunas: em pé, tudo em sequência; deitado, retrato+dados à esquerda e gemas+botões à direita
  const leftW = portrait ? w - pad * 2 : (w - pad * 3) * 0.5;
  const rightX = portrait ? pad : pad * 2 + leftW;
  const rightW = portrait ? w - pad * 2 : w - pad * 3 - leftW;
  let y = top + 8;

  // retrato e dados principais
  const headH = (portrait ? 128 : 120) * s;
  c.add(uiPanel(scene, pad, y, leftW, headH));
  c.add(scene.add.rectangle(pad + 1, y + 1, leftW - 2, 4, color).setOrigin(0));
  const pw = Math.min(110 * s, leftW * 0.3);
  c.add(scene.add.rectangle(pad + 6, y + 8, pw, headH - 14, WIN.iconBg).setOrigin(0));
  const hk = Math.min(1, (headH - 18) / 175) * (heroScale(cls.texture) / 0.5);
  c.add(heroDoll(scene, pad + 6 + pw / 2, y + headH / 2 + 2, hk, loadSave().equip));
  const tx = pad + 16 + pw;
  const tw = leftW - pw - 26;
  c.add(wtext(scene, tx, y + 10, ch.name, 18 * s, darken(color), true));
  const st = styleById(m.styleId);
  const chain = `${m.heroTitle()}${st ? `  •  ${st.name}` : '  •  estilo no Nv 5'}`;
  const lvT = wtext(scene, tx, y + 12 + 22 * s, `Nível ${ch.level}  •  ${chain}`, 12.5 * s, WIN.text, true).setWordWrapWidth(tw);
  c.add(lvT);
  const need = ch.level >= MAX_LEVEL ? 0 : XP_TABLE[ch.level];
  const by = y + 16 + 22 * s + lvT.height;
  const bar = scene.add.graphics();
  uiBar(bar, tx, by, tw, 10 * s, need ? Math.min(1, ch.xp / need) : 1, 0x5af0ff);
  c.add(bar);
  c.add(wtext(scene, tx, by + 12 * s, need ? `XP ${Math.floor(ch.xp)} / ${need}  (${Math.floor((ch.xp / need) * 100)}%)` : 'Nível máximo', 11 * s, WIN.label));
  c.add(wtext(scene, tx, by + 28 * s, `Classe Nv ${ch.jobLevel}  •  Partidas ${ch.runs}  •  Chefes ${ch.bosses}`, 11 * s, WIN.muted));
  y += headH + gap;

  // atributos, resistências e área
  const statH = (portrait ? 104 : 104) * s;
  c.add(uiPanel(scene, pad, y, leftW, statH));
  const colW = (leftW - 20) / 3;
  ATTR_IDS.forEach((a, i) => {
    const x = pad + 10 + (i % 3) * colW;
    const ay = y + 8 + Math.floor(i / 3) * 22 * s;
    c.add(scene.add.rectangle(x, ay + 2, 4, 14 * s, ATTRS[a].color).setOrigin(0));
    c.add(wtext(scene, x + 10, ay, `${ATTRS[a].short} ${sum.attrs[a]}`, 13 * s, WIN.text, true));
  });
  const rv = (v: number) => `${Math.round(Math.min(RES_CAP, v) * 100)}%`;
  const fv = (v: number) => `${Math.round(Math.min(RES_CAP, v - 0.6) * 100)}%`;
  c.add(wtext(scene, pad + 10, y + 10 + 44 * s, `Resist. F/Á/V/T: ${rv(sum.res.fogo)} / ${rv(sum.res.agua)} / ${rv(sum.res.vento)} / ${rv(sum.res.terra)}  •  nas Fendas (−60%): ${fv(sum.res.fogo)} / ${fv(sum.res.agua)} / ${fv(sum.res.vento)} / ${fv(sum.res.terra)}`, 10.5 * s, '#ffb08a').setWordWrapWidth(leftW - 20));
  c.add(wtext(scene, pad + 10, y + statH - 8, `Vida ~${sum.hp}  •  Área +${Math.round(sum.area * 100)}%  •  Árvore: ${ch.allocated.length - 1} nós${ch.passivePoints ? `  (+${ch.passivePoints} pontos)` : ''}`, 10.5 * s, WIN.label).setOrigin(0, 1).setWordWrapWidth(leftW - 20));
  y += statH + gap;
  const leftEnd = y;

  // gemas encaixadas
  let ry = portrait ? y : top + 8;
  const btnRows = 4;
  const btnH = 38 * s;
  const btnBlock = btnRows * (btnH + 8);
  const gemsH = portrait ? Math.max(70 * s, h - ry - btnBlock - 14) : h - ry - btnBlock - 14;
  c.add(uiPanel(scene, rightX, ry, rightW, gemsH));
  c.add(wtext(scene, rightX + 10, ry + 6, 'GEMAS', 12.5 * s, WIN.gold, true));
  const gems = TREE.filter((n) => ch.gems.includes(n.id)).map((n) => n.id as TreeId);
  const atk = gems.filter((id) => !treeNode(id).passive);
  const def = gems.filter((id) => treeNode(id).passive);
  let gy = ry + 8 + 18 * s;
  const lineH = 17 * s;
  const maxLines = Math.floor((gemsH - 28 * s) / lineH);
  let lines = 0;
  const row = (txt: string, col: number) => {
    if (lines >= maxLines) return;
    c.add(wtext(scene, rightX + 12, gy, txt, 11 * s, hex(col), true).setWordWrapWidth(rightW - 24));
    gy += lineH;
    lines++;
  };
  if (!gems.length) row('Nenhuma gema ainda: elas caem dos monstros e chefes na campanha.', 0x9aa6c8);
  for (const id of atk) {
    const sups = (ch.supLinks[id as SkillId] ?? []).map((sp) => SUPPORTS[sp as keyof typeof SUPPORTS]?.name).filter(Boolean);
    row(`ATQ  ${nodeName(treeNode(id))}  Nv ${m.gemTarget(id)}  •  ${scaleLabel(id as SkillId)}${sups.length ? `   ◇ ${sups.join(', ')}` : ''}`, nodeColor(treeNode(id)));
  }
  for (const id of def) row(`DEF  ${nodeName(treeNode(id))}  Nv ${m.gemTarget(id)}`, nodeColor(treeNode(id)));
  if (ch.gemBag.length || ch.supBag.length) row(`Bolsa: ${ch.gemBag.length} gema(s), ${ch.supBag.length} suporte(s)`, 0x5af0ff);
  ry += gemsH + 8;

  // atalhos
  const asc = m.ascNodes().length > 0;
  const buttons: [string, () => void, boolean, boolean][] = [
    [ch.passivePoints ? `Árvore (${ch.passivePoints})` : 'Árvore', () => nav('Passives'), ch.passivePoints > 0, true],
    ['Gemas', () => nav('Gems'), false, true],
    [asc ? `Ascensão${ch.ascPoints ? ` (${ch.ascPoints})` : ''}` : 'Ascensão (Nv 15)', () => nav('Ascend'), asc && ch.ascPoints >= 2, asc],
    ['Tabela de XP', () => nav('XpTable'), false, true],
    ['Personagens', () => nav('Chars'), false, true],
    ['Como jogar', () => nav('classes'), false, true],
    [`Bancada${loadSave().endgame.items.length ? ` (${loadSave().endgame.items.length})` : ''}`, () => nav('Craft'), false, true],
    ['Equipamentos', () => nav('Shop'), false, true],
  ];
  const bw = (rightW - 8) / 2;
  buttons.forEach(([label, fn, primary, enabled], i) => {
    const bx = rightX + (i % 2) * (bw + 8) + bw / 2;
    const byy = ry + Math.floor(i / 2) * (btnH + 8) + btnH / 2;
    c.add(uiButton(scene, bx, byy, bw, btnH, label, fn, { size: 13.5 * s, primary, enabled }).c);
  });
  void leftEnd;
}
