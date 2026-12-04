import Phaser from 'phaser';
import { equipById, type EquipDef } from './data/equipment';

/**
 * HERÓI EM CAMADAS (modelo 3D renderizado no Blender: `sprites/heroi3d/`).
 *
 * O corpo base (`heroi`) e cada peça (`heroi-<peça>`) são folhas com os MESMOS 21 quadros
 * (320 x 256, pés em y = 244): idle0-1, walk0-3, hurt, die0-1, corte0-2, estocada0-2,
 * arco0-2, magia0-2. O jogo empilha as peças do equipamento por cima do corpo e copia o
 * quadro do herói a cada frame. As peças são claras e recebem a cor (tint) de cada item.
 *
 * Ordem (de baixo para cima): capa, roupa, cabelo (some com algo na cabeça), cabeça, escudo, arma.
 */

const ORDER = ['capa', 'corpo', 'cabelo', 'cabeca', 'escudo', 'arma'] as const;
type Slot = (typeof ORDER)[number];

/** Qual folha cada item usa (null = o item não aparece no corpo) */
export function layerFor(slot: Slot, item?: EquipDef): string | null {
  if (slot === 'cabelo') return item ? null : 'heroi-cabelo';
  if (!item) return null;
  switch (slot) {
    case 'arma':
      return item.weapon ? `heroi-${item.weapon}` : null;
    case 'escudo':
      return item.icon === 'eq-escudo' ? 'heroi-escudo' : null;
    case 'capa':
      return 'heroi-capa';
    case 'corpo': {
      if (item.icon === 'eq-manto') return 'heroi-manto';
      const base = item.id.startsWith('ax:') ? '' : item.id;
      if (base === 'tunica') return 'heroi-tunica';
      if (base === 'couro-caca') return 'heroi-couro';
      if (base === 'malha') return 'heroi-malha';
      return item.legend || item.epic || item.drop ? 'heroi-placas' : 'heroi-malha';
    }
    case 'cabeca':
      if (item.icon === 'eq-chapeu') return item.id === 'chapeu-arquimago' ? 'heroi-chapeu' : 'heroi-gorro';
      if (item.icon === 'eq-tiara') return 'heroi-coroa';
      return 'heroi-elmo';
  }
  return null;
}

/** Peças (textura + cor) do equipamento atual, na ordem de desenho */
export function dollLayers(scene: Phaser.Scene, equip: Record<string, string | undefined>) {
  const out: { key: string; tint?: number; slot: Slot }[] = [];
  for (const slot of ORDER) {
    const item = slot === 'cabelo' ? equipById(equip.cabeca) : equipById(equip[slot]);
    const key = layerFor(slot, item);
    if (!key || !scene.textures.exists(key)) continue;
    out.push({ key, tint: slot === 'cabelo' || !item || item.affix ? undefined : item.tint, slot });
  }
  return out;
}

/** Camadas do equipamento que acompanham o herói na partida */
export class GearLayers {
  private layers: { img: Phaser.GameObjects.Sprite; slot: Slot }[] = [];
  private tints: (number | undefined)[] = [];

  constructor(private scene: Phaser.Scene, private hero: Phaser.GameObjects.Sprite) {}

  setEquip(equip: Record<string, string | undefined>) {
    this.destroy();
    for (const l of dollLayers(this.scene, equip)) {
      const spr = this.scene.add.sprite(0, 0, l.key, 'idle0');
      if (l.tint !== undefined) spr.setTint(l.tint);
      this.layers.push({ img: spr, slot: l.slot });
      this.tints.push(l.tint);
    }
    this.update();
  }

  update() {
    const h = this.hero;
    const fr = h.frame.name;
    this.layers.forEach((l, i) => {
      const s = l.img;
      if (s.texture.has(fr)) s.setFrame(fr);
      s.setPosition(h.x, h.y).setScale(h.scaleX, h.scaleY).setFlipX(h.flipX).setDepth(h.depth + 0.05 * (i + 1))
        .setVisible(h.visible).setAlpha(h.alpha);
      // pisca de dano junto com o herói
      if (h.tintFill) s.setTintFill(h.tintTopLeft);
      else if (s.tintFill) s.setTint(this.tints[i] ?? 0xffffff);
    });
  }

  destroy() {
    for (const l of this.layers) l.img.destroy();
    this.layers = [];
    this.tints = [];
  }
}

/**
 * Boneco parado (telas: home, status, personagens): corpo + peças no quadro idle0.
 * Devolve um container centrado em (x, y).
 */
export function heroDoll(scene: Phaser.Scene, x: number, y: number, scale: number, equip: Record<string, string | undefined>) {
  const c = scene.add.container(x, y);
  c.add(scene.add.sprite(0, 0, 'heroi', 'idle0').setScale(scale));
  for (const l of dollLayers(scene, equip)) {
    const s = scene.add.sprite(0, 0, l.key, 'idle0').setScale(scale);
    if (l.tint !== undefined) s.setTint(l.tint);
    c.add(s);
  }
  return c;
}
