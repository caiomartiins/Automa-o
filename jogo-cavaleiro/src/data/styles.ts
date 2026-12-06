import type { ClassId, LineId } from './classes';
import type { SkillId } from './skills';

/**
 * HERÓI ÚNICO: não há mais classes. A build vem da ARMA, da ÁRVORE e das GEMAS.
 * - Nível 5: o jogador escolhe um ESTILO de arma (ganha a arma e a 1ª gema dela).
 * - Nível 15: escolhe uma ASCENSÃO (especialização com notáveis próprios e uma gema de presente).
 * As antigas classes viram só nomes de Ascensão; o herói continua o mesmo.
 */

export interface StyleDef {
  id: string;
  name: string;
  /** Arma inicial (id do equipamento) e a gema de ataque que vem com ela */
  weapon: string;
  gem: SkillId;
  /** Família visual/arma básica e o bônus de status antigo da profissão */
  line: LineId;
  bonusFrom: ClassId;
  color: number;
  desc: string;
  /** Atributo(s) da build da arma (o que escala o dano) */
  build: string;
}

export const STYLES: StyleDef[] = [
  { id: 'espada', name: 'Espada e Escudo', weapon: 'espada-curta', gem: 'escudo', line: 'espadachim', bonusFrom: 'espadachim', color: 0xcfe0ff, desc: 'Equilibrado: golpes de espada e um escudo que gira em volta. +30 Vida, +2 Armadura.', build: 'FOR (+DES) • Escudo: VIT' },
  { id: 'lanca', name: 'Lança', weapon: 'lanca-ferro', gem: 'perfurar', line: 'espadachim', bonusFrom: 'espadachim', color: 0xffd04a, desc: 'Alcance e perfuração em linha. +30 Vida, +2 Armadura.', build: 'AGI (+FOR)' },
  { id: 'espadao', name: 'Espadão', weapon: 'espadao-ferro', gem: 'fulminante', line: 'espadachim', bonusFrom: 'espadachim', color: 0xfff0c0, desc: 'Golpes lentos e pesados de duas mãos. +30 Vida, +2 Armadura.', build: 'FOR (+VIT)' },
  { id: 'maca', name: 'Maça Sagrada', weapon: 'maca-ferro', gem: 'aura', line: 'espadachim', bonusFrom: 'espadachim', color: 0xfff0a0, desc: 'Luz sagrada em volta do herói. +30 Vida, +2 Armadura.', build: 'VIT (+FOR)' },
  { id: 'arco', name: 'Arco', weapon: 'arco-curto', gem: 'flecha', line: 'arqueiro', bonusFrom: 'arqueiro', color: 0x9aff8a, desc: 'Ataques à distância rápidos e críticos. +15 Velocidade.', build: 'DES (+AGI) • Armadilha: INT • Falcão: SOR' },
  { id: 'cajado', name: 'Cajado', weapon: 'varinha', gem: 'fogo', line: 'mago', bonusFrom: 'mago', color: 0x9ab8ff, desc: 'Magias elementais em área. +10% de dano, -10 Vida.', build: 'INT' },
];
export const styleById = (id: string | null | undefined) => STYLES.find((s) => s.id === id);

/** Personagens antigos: profissão salva → estilo */
export const LEGACY_STYLE: Partial<Record<ClassId, string>> = { espadachim: 'espada', mago: 'cajado', arqueiro: 'arco' };

/** Ascensões (nível 15): só especialização; o herói não muda de classe */
export const ASC_IDS: ClassId[] = ['cavaleiro', 'paladino', 'bruxo', 'professor', 'patrulheiro', 'cacador'];
/** Cada Ascensão pode ser trocada pela "irmã" pagando zeny */
export const ASC_PAIR: Partial<Record<ClassId, ClassId>> = {
  cavaleiro: 'paladino', paladino: 'cavaleiro', bruxo: 'professor', professor: 'bruxo', patrulheiro: 'cacador', cacador: 'patrulheiro',
};
export const ASC_DESC: Partial<Record<ClassId, string>> = {
  cavaleiro: 'Lança e espadão: carga, força bruta e fúria.',
  paladino: 'Defesa sagrada: escudo, fé, cura e retaliação.',
  bruxo: 'Elementos puros: Fogo, Água/Gelo e Raio em potência máxima.',
  professor: 'Sabedoria: Terra, livros, atributos e proteção.',
  patrulheiro: 'Atirador de Elite: mira, crítico e rajadas.',
  cacador: 'Caçador de Sombras: esquiva, veneno, armadilhas (INT) e golpes furtivos.',
};
