import Phaser from 'phaser';
import { FX_DEPTH, Skill } from './Skill';
import type { GameScene } from '../scenes/GameScene';

const COUNT_BY_LEVEL = [1, 2, 2, 3, 3, 4, 4, 5, 5, 6];

/** Escudos que orbitam o herói (habilidade do Guarda). */
export class ShieldSkill extends Skill {
  readonly id = 'escudo' as const;
  private shields: Phaser.GameObjects.Image[] = [];
  private angle = 0;

  constructor(g: GameScene) {
    super(g);
    this.syncShields();
  }

  get damage() { return (12 + 5 * (this.level - 1)) * this.g.stats.might; }
  get radius() { return (80 + 5 * (this.level - 1)) * this.g.stats.area; }
  get spin() { return 3 + 0.25 * (this.level - 1); }

  protected onLevelChanged() {
    this.syncShields();
  }

  private syncShields() {
    const count = COUNT_BY_LEVEL[this.level - 1];
    while (this.shields.length < count) {
      this.shields.push(this.g.add.image(0, 0, 'escudo').setDepth(FX_DEPTH));
    }
  }

  update(dt: number) {
    this.angle += (this.spin * dt) / 1000;
    const p = this.g.player;
    const r = this.radius;
    const n = this.shields.length;
    const scale = this.g.stats.area;
    const now = this.g.elapsed;

    // Paladino: escudos dourados (o mesmo do arremesso)
    const tex = this.g.ascendancy === 'paladino' ? 'proj-escudo' : 'escudo';
    for (let i = 0; i < n; i++) {
      const s = this.shields[i];
      if (s.texture.key !== tex) s.setTexture(tex);
      const a = this.angle + (i / n) * Math.PI * 2;
      s.setPosition(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r).setScale(scale * 0.5).setRotation(a + Math.PI / 2);
      for (const e of this.g.queryEnemies(s.x, s.y, 14 * scale, this.near)) {
        if (!e.active || e.shieldHitAt > now) continue;
        const hit = 14 * scale + e.def.radius;
        const dx = e.x - s.x;
        const dy = e.y - s.y;
        if (dx * dx + dy * dy < hit * hit) {
          e.shieldHitAt = now + 400;
          this.g.damageEnemy(e, this.damage, 220, p.x, p.y, this.id);
        }
      }
    }
  }

  destroy() {
    this.shields.forEach((s) => s.destroy());
  }
}
