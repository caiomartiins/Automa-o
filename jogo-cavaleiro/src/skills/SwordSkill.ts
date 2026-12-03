import Phaser from 'phaser';
import { Skill } from './Skill';

/** Golpe em arco na direção em que o herói está virado. */
export class SwordSkill extends Skill {
  readonly id = 'espada' as const;
  private timer = 300;
  /** Abertura do golpe: 115°, 160° a partir do Nv 8 */
  private get arc() { return Phaser.Math.DegToRad(this.level >= 8 ? 160 : 115); }

  get damage() { return (18 + 6 * (this.level - 1)) * this.g.stats.might; }
  get cooldown() { return (950 - 45 * (this.level - 1)) / this.g.atkHaste; }
  get range() { return (78 + 7 * (this.level - 1)) * this.g.stats.area; }

  update(dt: number) {
    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = this.cooldown;
    const angle = this.g.facing.angle();
    this.g.playerAttacked();
    if (this.g.mods.swordSpin) {
      // Carta Bafome: o golpe acerta tudo em volta
      this.swing(angle, Math.PI * 2);
      return;
    }
    this.swing(angle);
    if (this.level >= 5) this.swing(angle + Math.PI);
    // Nv 10: golpe duplo
    if (this.level >= 10) this.g.time.delayedCall(120, () => { this.swing(angle); this.swing(angle + Math.PI); });
  }

  private swing(angle: number, arc = this.arc) {
    const p = this.g.player;
    const r = this.range;
    const color = this.g.ascendancy === 'cavaleiro' || this.g.ascendancy === 'paladino' ? 0xffe9a0 : this.g.styleId === 'espada' ? 0xcfe0ff : 0xffffff;
    if (arc >= Math.PI * 2) {
      this.g.fx.ring(p.x, p.y, r * 0.5, 2, 220, color, 0.4);
    } else {
      this.g.fx.slash(p.x, p.y, angle, r, color);
    }

    for (const e of this.g.queryEnemies(p.x, p.y, r, this.near)) {
      if (!e.active) continue;
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      if (dx * dx + dy * dy > (r + e.def.radius) ** 2) continue;
      const diff = Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - angle);
      if (Math.abs(diff) <= arc / 2) this.g.damageEnemy(e, this.damage, 140, p.x, p.y, this.id);
    }
  }
}
