import type { StatusId } from './rpg';

/**
 * GEMAS DE SUPORTE: ligadas a uma gema de ATAQUE, mudam como a habilidade funciona
 * (área, projéteis, velocidade, dano...). Cada gema de ataque aceita até SUPPORT_LINKS suportes.
 * Os suportes também ganham XP com o personagem: cada nível deixa o efeito 8% mais forte.
 */
export type SupportId =
  | 'sup-area' | 'sup-multi' | 'sup-perfura' | 'sup-veloz'
  | 'sup-concentrado' | 'sup-critico' | 'sup-elemental' | 'sup-gelo' | 'sup-eco';

export const SUPPORT_LINKS = 2;
export const SUPPORT_MAX = 5;

/** Efeito de um suporte (multiplicadores aplicados só na habilidade ligada) */
export interface SupportFx {
  /** Dano (0.2 = +20%) */
  dmg?: number;
  /** Área (0.3 = +30%) */
  area?: number;
  /** Velocidade da habilidade: recarga e ritmo (0.25 = +25%) */
  speed?: number;
  /** Projéteis a mais (em leque) */
  shots?: number;
  /** Atravessa mais inimigos */
  pierce?: number;
  crit?: number;
  critDmg?: number;
  /** Dano extra se a habilidade for elemental */
  elemDmg?: number;
  status?: { id: StatusId; chance: number };
  /** Chance de lançar de novo na hora */
  echo?: number;
}

export interface SupportDef {
  id: SupportId;
  name: string;
  color: number;
  desc: string;
  fx: SupportFx;
}

export const SUPPORTS: Record<SupportId, SupportDef> = {
  'sup-area': { id: 'sup-area', name: 'Área Ampliada', color: 0x7ad0ff, desc: '+35% de área, -10% de dano', fx: { area: 0.35, dmg: -0.1 } },
  'sup-multi': { id: 'sup-multi', name: 'Projéteis Múltiplos', color: 0xffd27a, desc: '+2 projéteis em leque, -30% de dano (só habilidades que disparam projéteis)', fx: { shots: 2, dmg: -0.3 } },
  'sup-perfura': { id: 'sup-perfura', name: 'Perfuração', color: 0xc8c8ff, desc: 'Projéteis atravessam +2 inimigos, +10% de dano', fx: { pierce: 2, dmg: 0.1 } },
  'sup-veloz': { id: 'sup-veloz', name: 'Conjuração Veloz', color: 0x9aff8a, desc: '+30% de velocidade da habilidade (recarga), -10% de dano', fx: { speed: 0.3, dmg: -0.1 } },
  'sup-concentrado': { id: 'sup-concentrado', name: 'Dano Concentrado', color: 0xff7a5a, desc: '+40% de dano, -25% de área', fx: { dmg: 0.4, area: -0.25 } },
  'sup-critico': { id: 'sup-critico', name: 'Golpe Certeiro', color: 0xff6ab0, desc: '+8% de chance crítica e +30% de dano crítico', fx: { crit: 0.08, critDmg: 0.3 } },
  'sup-elemental': { id: 'sup-elemental', name: 'Fúria Elemental', color: 0xffa040, desc: '+30% de dano se a habilidade for de Fogo, Água, Vento, Terra ou Sagrado (senão +10%)', fx: { elemDmg: 0.3, dmg: 0.1 } },
  'sup-gelo': { id: 'sup-gelo', name: 'Toque Gélido', color: 0x9ae8ff, desc: '20% de chance de congelar o alvo, +5% de dano', fx: { status: { id: 'congelado', chance: 0.2 }, dmg: 0.05 } },
  'sup-eco': { id: 'sup-eco', name: 'Eco Arcano', color: 0xc890ff, desc: '25% de chance de a habilidade se repetir na hora, -15% de dano', fx: { echo: 0.25, dmg: -0.15 } },
};

export const SUPPORT_IDS = Object.keys(SUPPORTS) as SupportId[];
export const isSupport = (id: string): id is SupportId => id.startsWith('sup-');

/** Efeito somado de vários suportes, com o nível de cada um (+8% por nível acima do 1) */
export function combineSupports(list: { id: SupportId; lv: number }[]) {
  const out = { dmg: 1, area: 1, speed: 1, shots: 0, pierce: 0, crit: 0, critDmg: 0, elemDmg: 0, echo: 0, status: [] as { id: StatusId; chance: number }[] };
  for (const { id, lv } of list) {
    const f = SUPPORTS[id].fx;
    const k = 1 + (lv - 1) * 0.08;
    // bônus crescem com o nível; penalidades ficam fixas
    const up = (v: number | undefined) => (v === undefined ? 0 : v > 0 ? v * k : v);
    out.dmg *= 1 + up(f.dmg);
    out.area *= 1 + up(f.area);
    out.speed *= 1 + up(f.speed);
    out.shots += f.shots ?? 0;
    out.pierce += f.pierce ?? 0;
    out.crit += up(f.crit);
    out.critDmg += up(f.critDmg);
    out.elemDmg += up(f.elemDmg);
    out.echo += up(f.echo);
    if (f.status) out.status.push({ id: f.status.id, chance: f.status.chance * k });
  }
  return out;
}
export type SupportMods = ReturnType<typeof combineSupports>;
