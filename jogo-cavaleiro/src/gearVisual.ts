import Phaser from 'phaser';
import { equipById } from './data/equipment';

/**
 * VISUAL DO EQUIPAMENTO NO PERSONAGEM (camadas sobre o herói).
 *
 * - Se existir uma folha de sobreposição para o item (textura `ov-<id do item>` ou `ov-<ícone>`,
 *   com os MESMOS quadros do herói: idle0, walk0..., atk0..., hurt, die0...), ela é desenhada por
 *   cima (chapéu, elmo, armadura) ou por trás (capa) e segue o quadro do herói.
 * - Ou uma imagem única do item vestido (`ov-<id>`, sem quadros): posicionada na cabeça ou nas costas.
 * - Sem nenhuma das duas, usa o ícone do item como marcador: chapéu/elmo/tiara na cabeça e a capa nas costas.
 *
 * Medidas do padrão dos heróis (quadro 320 x 256, pés em y = 244, altura 196, escala 0,36):
 * a cabeça fica perto de y = 60 do quadro.
 */

const CELL_H = 256;
const HEAD_Y = 92;
const BACK_Y = 150;

interface Layer {
  img: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image;
  sheet: boolean;
  slot: 'cabeca' | 'capa' | 'corpo';
}

export class GearLayers {
  private layers: Layer[] = [];

  constructor(private scene: Phaser.Scene, private hero: Phaser.GameObjects.Sprite) {}

  /** Troca o visual pelo equipamento atual (slot → id do item) */
  setEquip(equip: Record<string, string | undefined>) {
    for (const l of this.layers) l.img.destroy();
    this.layers = [];
    for (const slot of ['capa', 'corpo', 'cabeca'] as const) {
      const item = equipById(equip[slot]);
      if (!item) continue;
      const ovKey = [`ov-${item.id}`, `ov-${item.icon}`].find((k) => this.scene.textures.exists(k));
      const own = !!ovKey && ovKey.endsWith(item.id);
      if (ovKey && this.scene.textures.get(ovKey).has('idle0')) {
        // folha completa com os quadros do herói
        const spr = this.scene.add.sprite(0, 0, ovKey);
        if (!own) spr.setTint(item.tint);
        this.layers.push({ img: spr, sheet: true, slot });
      } else if (slot !== 'corpo') {
        // imagem única do item vestido (ov-<id>) ou, sem ela, o ícone como marcador
        const img = this.scene.add.image(0, 0, ovKey ?? item.icon).setOrigin(0.5, slot === 'cabeca' ? 0.75 : 0.3);
        if (!own) img.setTint(item.tint);
        this.layers.push({ img, sheet: false, slot });
      }
    }
    this.update();
  }

  /** Acompanha o herói (posição, lado, quadro, cor de dano) */
  update() {
    const h = this.hero;
    const sc = h.scaleY;
    const flip = h.flipX ? -1 : 1;
    for (const l of this.layers) {
      if (l.sheet) {
        const s = l.img as Phaser.GameObjects.Sprite;
        if (s.texture.has(h.frame.name)) s.setFrame(h.frame.name);
        s.setPosition(h.x, h.y).setScale(h.scaleX, h.scaleY).setFlipX(h.flipX).setDepth(h.depth + (l.slot === 'capa' ? -0.5 : 0.5));
      } else if (l.slot === 'cabeca') {
        l.img.setPosition(h.x + flip * 4 * sc, h.y + (HEAD_Y - CELL_H / 2) * sc).setScale(sc * 1.55).setDepth(h.depth + 0.5);
        (l.img as Phaser.GameObjects.Image).setFlipX(h.flipX);
      } else {
        l.img.setPosition(h.x - flip * 22 * sc, h.y + (BACK_Y - CELL_H / 2) * sc).setScale(sc * 2.2).setDepth(h.depth - 0.5);
        (l.img as Phaser.GameObjects.Image).setFlipX(h.flipX);
      }
      l.img.setVisible(h.visible).setAlpha(h.alpha);
    }
  }

  destroy() {
    for (const l of this.layers) l.img.destroy();
    this.layers = [];
  }
}
