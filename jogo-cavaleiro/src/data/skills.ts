export type SkillId =
  | 'espada' | 'escudo' | 'lanca' | 'impacto' | 'aura'
  | 'fogo' | 'raio' | 'meteoro' | 'livro'
  | 'gelo' | 'relampago' | 'alma' | 'parede' | 'congelar' | 'tempestade'
  | 'nevasca' | 'trovao' | 'pantano' | 'espinhos'
  | 'explosao' | 'brandir' | 'bumerangue' | 'cruz'
  | 'duplo' | 'rajada' | 'armadilha' | 'falcao' | 'explosiva'
  | 'investida' | 'cortex' | 'turbilhao'
  | 'flecha' | 'chuva' | 'tiro'
  | 'perfurar' | 'estocada' | 'lancabum' | 'titan' | 'fulminante' | 'provocar';

import { ATTRS, type Attr, type DamageKind, type Element, type Size, type StatusId } from './rpg';
import { WEAPON_NAMES, type WeaponType } from './equipment';

export interface SkillDef {
  id: SkillId;
  name: string;
  maxLevel: number;
  /** levelDesc[n] descreve o que o nível n+1 faz (índice 0 = ao ganhar a habilidade) */
  levelDesc: string[];
  color: number;
  element: Element;
  kind: DamageKind;
  /** Estado que a habilidade pode aplicar e a chance */
  status?: { id: StatusId; chance: number };
  /** Chance extra do estado por nível da habilidade */
  statusPerLv?: number;
  /** Multiplicador de dano por tamanho do alvo */
  sizeMod?: Partial<Record<Size, number>>;
  /** Atributo do dano físico: 'vit' = habilidades de escudo e sagradas do Paladino (dano pela VIT, nunca erram) */
  stat?: 'vit';
  /** Habilidade de lança (ganha o bônus da Perícia com Lança) */
  spear?: boolean;
  /** Golpe de espadão (ganha o bônus da Perícia com Espada de Duas Mãos) */
  twoHand?: boolean;
  /** Golpe de espada de uma mão (ganha o bônus da Perícia com Espada) */
  sword?: boolean;
  /** Multiplicador de poder da habilidade (equilíbrio entre classes) */
  power?: number;
  /** Armas com que a habilidade funciona (sem isso: qualquer arma) */
  weapon?: WeaponType[];
}

export const SKILLS: Record<SkillId, SkillDef> = {
  // ---- Cavaleiro
  espada: {
    power: 2.8,
    id: 'espada', name: 'Golpe de Espada', maxLevel: 10, color: 0xd8d8e8, element: 'neutro', kind: 'melee', sword: true, status: { id: 'sangrando', chance: 0.1 }, sizeMod: { grande: 0.85 },
    levelDesc: [
      'Golpe em arco na direção em que você anda.',
      '+6 dano, ataques mais rápidos, +alcance.',
      '+6 dano, ataques mais rápidos, +alcance.',
      '+6 dano, ataques mais rápidos, +alcance.',
      'Golpeia também para trás! +6 dano.',
      '+6 dano, ataques mais rápidos, +alcance.',
      '+6 dano, ataques mais rápidos, +alcance.',
      'Arco bem mais largo! +6 dano.',
      '+6 dano, ataques mais rápidos, +alcance.',
      'Golpe duplo (corta duas vezes)! +6 dano.',
    ],
  },
  escudo: {
    power: 2.8,
    id: 'escudo', name: 'Escudo Giratório', maxLevel: 10, color: 0x5a8cff, element: 'neutro', kind: 'melee', stat: 'vit', status: { id: 'atordoado', chance: 0.08 },
    levelDesc: [
      'Um escudo gira ao seu redor ferindo inimigos. Dano pelo maior entre FOR e VIT.',
      '+1 escudo, +5 dano.',
      '+5 dano, gira mais rápido, +raio.',
      '+1 escudo, +5 dano.',
      '+5 dano, gira mais rápido, +raio.',
      '+1 escudo, +5 dano.',
      '+5 dano, gira mais rápido, +raio.',
      '+1 escudo, +5 dano.',
      '+5 dano, gira mais rápido, +raio.',
      '+1 escudo (6 no total), +5 dano.',
    ],
  },
  lanca: {
    power: 2.8,
    id: 'lanca', name: 'Investida de Lança', maxLevel: 5, color: 0xffd04a, element: 'neutro', kind: 'melee', status: { id: 'sangrando', chance: 0.2 }, sizeMod: { grande: 1.25 },
    levelDesc: [
      'Estocada longa que atravessa todos os inimigos.',
      '+15 dano, recarga menor.',
      'Estoca para frente e para trás! +15 dano.',
      '+15 dano, recarga menor, +alcance.',
      'Estoca em 4 direções! +15 dano.',
    ],
  },

  impacto: {
    power: 2.8,
    id: 'impacto', name: 'Golpe Devastador', maxLevel: 5, color: 0xffc04a, element: 'terra', kind: 'melee', status: { id: 'atordoado', chance: 0.3 }, sizeMod: { pequeno: 0.8, grande: 1.3 },
    levelDesc: [
      'Golpe com o espadão que explode no chão à sua frente.',
      '+20 dano, área maior.',
      'Segunda onda de choque logo depois! +20 dano.',
      '+20 dano, área maior.',
      '+20 dano, recarga menor.',
    ],
  },
  aura: {
    power: 2.8,
    id: 'aura', name: 'Aura Sagrada', maxLevel: 5, color: 0xfff0a0, element: 'sagrado', kind: 'melee', stat: 'vit',
    levelDesc: [
      'Uma aura ao seu redor fere os inimigos e cura você aos poucos.',
      '+3 dano, área maior, cura mais.',
      '+3 dano, área maior, cura mais.',
      '+3 dano, área maior, cura mais.',
      '+3 dano, área bem maior, cura mais.',
    ],
  },

  // ---- Mago
  fogo: {
    id: 'fogo', name: 'Bola de Fogo', maxLevel: 5, color: 0xff8a3a, element: 'fogo', kind: 'magic', status: { id: 'queimando', chance: 0.35 },
    levelDesc: [
      'Lança bolas de fogo no inimigo mais próximo. Explodem em área.',
      '+1 bola de fogo, +6 dano.',
      '+6 dano, explosão maior.',
      '+1 bola de fogo, +6 dano.',
      '+1 bola de fogo, +6 dano, recarga menor.',
    ],
  },
  raio: {
    id: 'raio', name: 'Corrente de Raios', maxLevel: 5, color: 0x7ad8ff, element: 'vento', kind: 'magic', status: { id: 'atordoado', chance: 0.2 },
    levelDesc: [
      'Um raio atinge um inimigo e salta para outros próximos.',
      '+1 salto, +8 dano.',
      '+1 salto, +8 dano, recarga menor.',
      '+1 salto, +8 dano.',
      'Dois raios por vez! +8 dano.',
    ],
  },
  meteoro: {
    id: 'meteoro', name: 'Chuva de Meteoros', maxLevel: 5, color: 0xff5a3a, element: 'fogo', kind: 'magic', status: { id: 'queimando', chance: 0.5 },
    levelDesc: [
      'Meteoros caem sobre os inimigos causando grande dano em área.',
      '+1 meteoro, +25 dano.',
      '+25 dano, área maior.',
      '+1 meteoro, +25 dano.',
      '+2 meteoros, +25 dano, recarga menor.',
    ],
  },

  livro: {
    id: 'livro', name: 'Livros Voadores', maxLevel: 5, color: 0xc98a4a, element: 'fantasma', kind: 'magic', status: { id: 'atordoado', chance: 0.1 },
    levelDesc: [
      'Arremessa livros pesados que atravessam os inimigos.',
      '+1 livro, +7 dano.',
      'Os livros atravessam +1 inimigo. +7 dano.',
      '+1 livro, +7 dano.',
      '+1 livro, +7 dano, recarga menor.',
    ],
  },

  // ---- Mago: árvore de habilidades (pontos de classe)
  gelo: {
    id: 'gelo', name: 'Lança de Gelo', maxLevel: 5, color: 0x8fd8ff, element: 'agua', kind: 'magic', status: { id: 'congelado', chance: 0.08 }, statusPerLv: 0.02,
    levelDesc: [
      'Dispara lanças de gelo em leque no inimigo mais próximo. Podem congelar.',
      '+1 lança, +3 dano.',
      '+1 lança, +3 dano.',
      '+1 lança, +3 dano.',
      '+1 lança, +3 dano, recarga menor.',
    ],
  },
  relampago: {
    id: 'relampago', name: 'Relâmpago', maxLevel: 5, color: 0xd8f0ff, element: 'vento', kind: 'magic', status: { id: 'atordoado', chance: 0.12 },
    levelDesc: [
      'Raios caem do céu nos inimigos mais próximos. Podem atordoar.',
      '+1 raio, +7 dano.',
      '+7 dano, recarga menor.',
      '+1 raio, +7 dano.',
      '+1 raio, +7 dano.',
    ],
  },
  alma: {
    id: 'alma', name: 'Ataque Espiritual', maxLevel: 5, color: 0xc8c8ff, element: 'fantasma', kind: 'magic',
    levelDesc: [
      'Esferas espirituais atravessam os inimigos. Muito fortes contra mortos-vivos.',
      '+1 esfera, +4 dano.',
      'Atravessam +1 inimigo. +4 dano.',
      '+1 esfera, +4 dano.',
      '+1 esfera, +4 dano, recarga menor.',
    ],
  },
  parede: {
    id: 'parede', name: 'Parede de Fogo', maxLevel: 5, color: 0xff7a2a, element: 'fogo', kind: 'magic', status: { id: 'queimando', chance: 0.3 },
    levelDesc: [
      'Ergue uma parede de fogo à sua frente que queima e empurra quem encosta.',
      'Parede mais larga, +3 dano, dura mais.',
      'Parede mais larga, +3 dano, dura mais.',
      'Parede mais larga, +3 dano, recarga menor.',
      'Duas paredes (frente e costas)! +3 dano.',
    ],
  },
  congelar: {
    id: 'congelar', name: 'Rajada Congelante', maxLevel: 5, color: 0x6ad0ff, element: 'agua', kind: 'magic', status: { id: 'congelado', chance: 0.35 }, statusPerLv: 0.08,
    levelDesc: [
      'Uma grande lança de gelo atravessa a fila de inimigos e congela.',
      '+8 dano, atravessa +1, congela mais.',
      '+8 dano, atravessa +1, congela mais.',
      '+8 dano, atravessa +1, recarga menor.',
      'Duas rajadas! +8 dano.',
    ],
  },
  tempestade: {
    id: 'tempestade', name: 'Tempestade de Raios', maxLevel: 5, color: 0xa8e0ff, element: 'vento', kind: 'magic', status: { id: 'atordoado', chance: 0.1 },
    levelDesc: [
      'Uma chuva de raios cai sobre o grupo de inimigos mais próximo.',
      '+1 raio, +5 dano, área maior.',
      '+1 raio, +5 dano, área maior.',
      '+1 raio, +5 dano, recarga menor.',
      '+2 raios, +5 dano.',
    ],
  },

  // ---- Bruxo
  nevasca: {
    id: 'nevasca', name: 'Nevasca', maxLevel: 5, color: 0xbff0ff, element: 'agua', kind: 'magic', status: { id: 'congelado', chance: 0.2 }, statusPerLv: 0.04,
    levelDesc: [
      'Uma nevasca gira sobre os inimigos, ferindo várias vezes e congelando.',
      '+5 dano, área maior.',
      '+1 golpe da nevasca, +5 dano.',
      '+5 dano, área maior, recarga menor.',
      '+1 golpe da nevasca, +5 dano.',
    ],
  },
  trovao: {
    id: 'trovao', name: 'Fúria dos Céus', maxLevel: 5, color: 0xfff27a, element: 'vento', kind: 'magic', status: { id: 'atordoado', chance: 0.2 },
    levelDesc: [
      'Raios gigantes caem em toda a área ao seu redor, várias vezes.',
      '+7 dano, área maior.',
      '+1 onda de raios, +7 dano.',
      '+7 dano, área maior, recarga menor.',
      '+1 onda de raios, +7 dano.',
    ],
  },
  pantano: {
    id: 'pantano', name: 'Pântano', maxLevel: 5, color: 0x8a7a4a, element: 'terra', kind: 'magic', status: { id: 'lento', chance: 1 },
    levelDesc: [
      'Transforma o chão em pântano: os inimigos ficam lentos e se ferem aos poucos.',
      'Área maior, +2 dano, dura mais.',
      'Área maior, +2 dano, dura mais.',
      'Área maior, +2 dano, recarga menor.',
      'Dois pântanos por vez! +2 dano.',
    ],
  },

  // ---- Professor
  espinhos: {
    id: 'espinhos', name: 'Espinhos da Terra', maxLevel: 5, color: 0xc8a050, element: 'terra', kind: 'magic', status: { id: 'atordoado', chance: 0.15 }, sizeMod: { grande: 1.15 },
    levelDesc: [
      'Espinhos de pedra brotam do chão embaixo dos inimigos.',
      '+1 espinho, +8 dano.',
      '+8 dano, área maior.',
      '+1 espinho, +8 dano.',
      '+1 espinho, +8 dano, recarga menor.',
    ],
  },

  // ---- Cavaleiro (espada e capa)
  investida: {
    power: 2.8,
    id: 'investida', name: 'Investida Heroica', maxLevel: 5, color: 0xe8eef8, element: 'neutro', kind: 'melee', status: { id: 'sangrando', chance: 0.2 },
    levelDesc: [
      'Avança com a espada em linha reta, ferindo todos no caminho. Fica invulnerável durante o avanço.',
      '+18 dano, avança mais longe.',
      '+18 dano, recarga menor.',
      '+18 dano, avança mais longe.',
      'Volta com um segundo avanço! +18 dano.',
    ],
  },
  cortex: {
    power: 2.8,
    id: 'cortex', name: 'Corte em X', maxLevel: 5, color: 0xffffff, element: 'neutro', kind: 'melee', status: { id: 'sangrando', chance: 0.3 }, sizeMod: { grande: 1.15 },
    levelDesc: [
      'Dois cortes cruzados à frente: cada inimigo leva dois golpes.',
      '+10 dano por corte, alcance maior.',
      '+10 dano por corte, recarga menor.',
      '+10 dano por corte, alcance maior.',
      'Corta também para trás! +10 dano.',
    ],
  },
  turbilhao: {
    power: 2.8,
    id: 'turbilhao', name: 'Turbilhão de Lâminas', maxLevel: 5, color: 0xcfe0ff, element: 'vento', kind: 'melee', status: { id: 'atordoado', chance: 0.12 },
    levelDesc: [
      'Gira com a espada, golpeando todos em volta várias vezes.',
      '+5 dano por giro, área maior.',
      '+1 giro, +5 dano.',
      '+5 dano, recarga menor, área maior.',
      '+2 giros, +5 dano.',
    ],
  },

  // ---- Espadachim / Cavaleiro / Paladino: árvore
  explosao: {
    power: 2.8,
    id: 'explosao', name: 'Impacto Explosivo', maxLevel: 10, color: 0xff8a3a, element: 'fogo', kind: 'melee', status: { id: 'queimando', chance: 0.25 },
    levelDesc: [
      'Explosão de fogo em volta que empurra os inimigos e deixa seus golpes com fogo por 5 s (+10% de dano).',
      '+12 dano, área maior, +2% no bônus de fogo.',
      '+12 dano, área maior, +2% no bônus de fogo.',
      '+12 dano, recarga menor, +2% no bônus de fogo.',
      '+12 dano, área bem maior, +2% no bônus de fogo.',
      '+12 dano, área maior, +2% no bônus de fogo.',
      '+12 dano, recarga menor, +2% no bônus de fogo.',
      '+12 dano, área maior, +2% no bônus de fogo.',
      '+12 dano, recarga menor, +2% no bônus de fogo.',
      '+12 dano, área bem maior, bônus de fogo dura 8 s.',
    ],
  },
  brandir: {
    power: 2.8,
    id: 'brandir', name: 'Brandir Lança', maxLevel: 10, color: 0xffd04a, element: 'neutro', kind: 'melee', spear: true, status: { id: 'sangrando', chance: 0.15 }, sizeMod: { grande: 1.2 },
    levelDesc: [
      'Gira a lança num grande leque à frente, empurrando grupos de monstros.',
      '+12 dano, alcance maior.',
      '+12 dano, alcance maior, recarga menor.',
      '+12 dano, alcance maior.',
      '+12 dano, alcance maior, recarga menor.',
      'Leque bem mais aberto (200°)! +12 dano.',
      '+12 dano, alcance maior.',
      '+12 dano, alcance maior, recarga menor.',
      '+12 dano, alcance maior.',
      'Gira para trás também! +12 dano.',
    ],
  },
  fulminante: {
    power: 2.8,
    id: 'fulminante', name: 'Golpe Fulminante', maxLevel: 10, color: 0xfff0c0, element: 'neutro', kind: 'melee', twoHand: true, sizeMod: { grande: 1.1 },
    levelDesc: [
      'Golpe forte no inimigo mais próximo.',
      '+15 dano, recarga menor.',
      '+15 dano, recarga menor.',
      'Onda de choque em volta do alvo! +15 dano.',
      '+15 dano, recarga menor.',
      'Passa a atordoar (chance cresce a cada nível)! +15 dano.',
      'Onda de choque maior! +15 dano.',
      '+15 dano, recarga menor.',
      '+15 dano, recarga menor.',
      'Onda de choque bem maior! +15 dano.',
    ],
  },
  provocar: {
    id: 'provocar', name: 'Provocar', maxLevel: 10, color: 0xff4a4a, element: 'neutro', kind: 'melee',
    levelDesc: [
      'Provoca os monstros em volta: recebem +6% de dano, mas batem 10% mais forte. Não funciona em chefes nem mortos-vivos.',
      '+3% de dano recebido por eles, área maior, recarga menor.',
      '+3% de dano recebido por eles, área maior, recarga menor.',
      '+3% de dano recebido por eles, área maior, recarga menor.',
      '+3% de dano recebido por eles, área maior, recarga menor.',
      '+3% de dano recebido por eles, área maior, recarga menor.',
      '+3% de dano recebido por eles, área maior, recarga menor.',
      '+3% de dano recebido por eles, área maior, recarga menor.',
      '+3% de dano recebido por eles, área maior, recarga menor.',
      '+3% de dano recebido por eles, área bem maior (+33% no total).',
    ],
  },
  perfurar: {
    power: 2.8,
    id: 'perfurar', name: 'Perfurar', maxLevel: 10, color: 0xfff0b0, element: 'neutro', kind: 'melee', spear: true, status: { id: 'sangrando', chance: 0.12 },
    levelDesc: [
      'Estocadas rápidas no alvo mais próximo: 1 golpe em pequenos, 2 em médios, 3 em grandes.',
      '+9 dano por golpe, recarga menor.',
      '+9 dano por golpe, mais alcance.',
      'A lança atravessa e fere quem está atrás do alvo! +9 dano.',
      '+9 dano por golpe, recarga menor.',
      '+9 dano por golpe, mais alcance.',
      'Faixa de perfuração mais larga! +9 dano.',
      '+9 dano por golpe, recarga menor.',
      '+9 dano por golpe, mais alcance.',
      '+1 golpe em todos os alvos! +9 dano.',
    ],
  },
  estocada: {
    power: 2.8,
    id: 'estocada', name: 'Estocada', maxLevel: 10, color: 0xffd04a, element: 'neutro', kind: 'melee', spear: true, status: { id: 'atordoado', chance: 0.1 }, statusPerLv: 0.02,
    levelDesc: [
      'Estocada rápida em linha que joga os inimigos para longe e pode atordoar.',
      '+14 dano, linha mais longa e larga.',
      '+14 dano, recarga menor.',
      '+14 dano, linha mais longa e larga.',
      '+14 dano, recarga menor.',
      'Estoca em 3 direções! +14 dano.',
      '+14 dano, linha mais longa e larga.',
      '+14 dano, recarga menor.',
      '+14 dano, linha mais longa e larga.',
      'Estoca em 4 direções! +14 dano.',
    ],
  },
  lancabum: {
    power: 2.8,
    id: 'lancabum', name: 'Lança Bumerangue', maxLevel: 5, color: 0xffe08a, element: 'neutro', kind: 'melee', spear: true, sizeMod: { grande: 1.15 },
    levelDesc: [
      'Arremessa a lança no inimigo mais distante ao alcance, empurrando-o.',
      '+30 dano, mais alcance, recarga menor.',
      'A lança atravessa 2 inimigos! +30 dano.',
      '+30 dano, mais alcance, recarga menor.',
      'Arremessa 2 lanças, cada uma atravessa 3! +30 dano.',
    ],
  },
  titan: {
    power: 2.8,
    id: 'titan', name: 'Impacto do Titã', maxLevel: 10, color: 0xffd27a, element: 'neutro', kind: 'melee', twoHand: true, status: { id: 'atordoado', chance: 0.1 }, sizeMod: { grande: 1.2 },
    levelDesc: [
      'Golpe de espadão no alvo: acerta DUAS vezes todos os inimigos em volta dele.',
      '+16 dano, área maior.',
      '+16 dano, área maior, recarga menor.',
      '+16 dano, área maior.',
      '+16 dano, área maior, recarga menor.',
      '+16 dano, área maior.',
      '+16 dano, área maior, recarga menor.',
      '+16 dano, área maior.',
      '+16 dano, área maior, recarga menor.',
      '+16 dano, área bem maior.',
    ],
  },
  bumerangue: {
    power: 2.8,
    id: 'bumerangue', name: 'Escudo Bumerangue', maxLevel: 5, color: 0xffe9a0, element: 'sagrado', kind: 'melee', stat: 'vit', status: { id: 'atordoado', chance: 0.12 },
    levelDesc: [
      'Arremessa o escudo, que atravessa vários inimigos.',
      '+10 dano, atravessa +1.',
      '+1 escudo, +10 dano.',
      '+10 dano, atravessa +1.',
      '+1 escudo, +10 dano.',
    ],
  },
  cruz: {
    power: 2.8,
    id: 'cruz', name: 'Cruz Sagrada', maxLevel: 5, color: 0xfff0a0, element: 'sagrado', kind: 'melee', stat: 'vit', status: { id: 'atordoado', chance: 0.15 },
    levelDesc: [
      'Uma cruz de luz sagrada se abre ao seu redor. Muito forte contra mortos-vivos e demônios.',
      '+12 dano, cruz maior.',
      '+12 dano, cruz maior.',
      '+12 dano, recarga menor.',
      'Cruz dupla (em X também)! +12 dano.',
    ],
  },
  duplo: {
    power: 1.3,
    id: 'duplo', name: 'Disparo Duplo', maxLevel: 5, color: 0xe8c890, element: 'neutro', kind: 'ranged', sizeMod: { grande: 1.1 },
    levelDesc: [
      'Duas flechas fortes seguidas no inimigo mais próximo.',
      '+9 dano.',
      'Mira em +1 inimigo. +9 dano.',
      '+9 dano, recarga menor.',
      'Mira em +1 inimigo. +9 dano.',
    ],
  },
  rajada: {
    power: 1.3,
    id: 'rajada', name: 'Chuva de Flechas', maxLevel: 5, color: 0xd8b070, element: 'neutro', kind: 'ranged',
    levelDesc: [
      'Uma chuva de flechas cai sobre um grupo de inimigos e os empurra.',
      '+7 dano, área maior.',
      'Duas chuvas por vez! +7 dano.',
      '+7 dano, recarga menor.',
      'Três chuvas por vez! +7 dano.',
    ],
  },
  armadilha: {
    power: 1.3,
    id: 'armadilha', name: 'Armadilha Explosiva', maxLevel: 5, color: 0xff9a3a, element: 'fogo', kind: 'ranged', status: { id: 'queimando', chance: 0.3 },
    levelDesc: [
      'Deixa armadilhas no chão que explodem quando um inimigo pisa.',
      '+1 armadilha ao mesmo tempo, +14 dano.',
      '+1 armadilha, +14 dano, explosão maior.',
      '+1 armadilha, +14 dano, recarga menor.',
      '+1 armadilha, +14 dano, explosão maior.',
    ],
  },
  falcao: {
    power: 1.3,
    id: 'falcao', name: 'Ataque do Falcão', maxLevel: 5, color: 0xc89a6a, element: 'neutro', kind: 'ranged',
    levelDesc: [
      'Seu falcão mergulha sobre vários inimigos da tela.',
      '+1 mergulho, +8 dano.',
      '+8 dano, recarga menor.',
      '+1 mergulho, +8 dano.',
      '+1 mergulho, +8 dano.',
    ],
  },
  explosiva: {
    power: 1.3,
    id: 'explosiva', name: 'Flecha Explosiva', maxLevel: 5, color: 0xff7a3a, element: 'fogo', kind: 'ranged', status: { id: 'queimando', chance: 0.3 },
    levelDesc: [
      'Flecha com pólvora que explode em área ao acertar.',
      '+10 dano, explosão maior.',
      '+1 flecha, +10 dano.',
      '+10 dano, recarga menor.',
      '+1 flecha, +10 dano.',
    ],
  },

  // ---- Arqueiro
  flecha: {
    power: 1.3,
    id: 'flecha', name: 'Flecha', maxLevel: 5, color: 0xc9a46a, element: 'neutro', kind: 'ranged', status: { id: 'sangrando', chance: 0.08 }, sizeMod: { grande: 0.9 },
    levelDesc: [
      'Atira flechas no inimigo mais próximo.',
      '+1 flecha, +4 dano.',
      'As flechas atravessam +1 inimigo. +4 dano.',
      '+1 flecha, +4 dano.',
      '+1 flecha, atravessam +1 inimigo, +4 dano.',
    ],
  },
  chuva: {
    power: 1.3,
    id: 'chuva', name: 'Saraivada das Sombras', maxLevel: 5, color: 0x9a7ad0, element: 'sombrio', kind: 'ranged', status: { id: 'envenenado', chance: 0.25 },
    levelDesc: [
      'Flechas sombrias caem sobre um grupo de inimigos.',
      '+3 dano por flecha, área maior.',
      'Duas chuvas por vez! +3 dano.',
      '+3 dano, dura mais.',
      'Três chuvas por vez! +3 dano.',
    ],
  },
  tiro: {
    power: 1.3,
    id: 'tiro', name: 'Tiro Perfurante', maxLevel: 5, color: 0xffe36a, element: 'vento', kind: 'ranged', status: { id: 'sangrando', chance: 0.3 }, sizeMod: { grande: 1.2 },
    levelDesc: [
      'Flecha gigante que atravessa tudo em linha reta.',
      '+20 dano, recarga menor.',
      'Dispara dois tiros! +20 dano.',
      '+20 dano, recarga menor, mais largo.',
      'Dispara três tiros! +20 dano.',
    ],
  },
};

// ------------------------------------------------------------------ armas exigidas

const SWORDS: WeaponType[] = ['espada', 'espadao'];
const SKILL_WEAPON: Partial<Record<SkillId, WeaponType[]>> = {
  // espada (uma ou duas mãos)
  espada: SWORDS, investida: SWORDS, cortex: SWORDS, turbilhao: SWORDS, impacto: SWORDS, explosao: SWORDS,
  // só lança
  lanca: ['lanca'], perfurar: ['lanca'], estocada: ['lanca'], lancabum: ['lanca'], brandir: ['lanca'],
  // só espadão (duas mãos)
  fulminante: ['espadao'], titan: ['espadao'],
  // só arco
  flecha: ['arco'], duplo: ['arco'], rajada: ['arco'], chuva: ['arco'], tiro: ['arco'], explosiva: ['arco'],
  armadilha: ['arco'], falcao: ['arco'],
  // magias: só com cajado
  fogo: ['cajado'], gelo: ['cajado'], relampago: ['cajado'], alma: ['cajado'], parede: ['cajado'], congelar: ['cajado'],
  tempestade: ['cajado'], raio: ['cajado'], meteoro: ['cajado'], nevasca: ['cajado'], trovao: ['cajado'], pantano: ['cajado'],
  livro: ['cajado'], espinhos: ['cajado'],
  // Paladino (escudo e sagradas): espada ou maça
  escudo: ['espada', 'maca'], aura: ['espada', 'maca'], bumerangue: ['espada', 'maca'], cruz: ['espada', 'maca'],
  // Provocar: qualquer arma de corpo a corpo
  provocar: ['espada', 'espadao', 'lanca', 'maca'],
};
for (const [id, w] of Object.entries(SKILL_WEAPON)) SKILLS[id as SkillId].weapon = w;

/** A habilidade funciona com esta arma? */
export const weaponOk = (id: SkillId, w: WeaponType) => !SKILLS[id].weapon || SKILLS[id].weapon!.includes(w);
/** Texto da arma exigida ("Lança", "Espada ou Espadão (duas mãos)") */
export const weaponReq = (id: SkillId) => SKILLS[id].weapon?.map((w) => WEAPON_NAMES[w]).join(' ou ') ?? '';

// ------------------------------------------------------------------ atributo que escala o dano
// Cada arma tem a sua build: Espada FOR (+DES), Espadão FOR (+VIT), Lança AGI (+FOR),
// Maça/sagradas VIT (+FOR), Arco DES (+AGI), Armadilhas INT (+DES), Falcão SOR (+DES), Cajado INT.

const SCALE_GROUPS: [SkillId[], [Attr, Attr]][] = [
  [['espada', 'investida', 'cortex', 'turbilhao', 'impacto', 'explosao'], ['for', 'des']],
  [['fulminante', 'titan', 'provocar'], ['for', 'vit']],
  [['lanca', 'perfurar', 'estocada', 'lancabum', 'brandir'], ['agi', 'for']],
  [['escudo', 'aura', 'bumerangue', 'cruz'], ['vit', 'for']],
  [['flecha', 'duplo', 'rajada', 'chuva', 'tiro', 'explosiva'], ['des', 'agi']],
  [['armadilha'], ['int', 'des']],
  [['falcao'], ['sor', 'des']],
];
const SKILL_SCALE: Partial<Record<SkillId, [Attr, Attr]>> = {};
for (const [ids, sc] of SCALE_GROUPS) for (const id of ids) SKILL_SCALE[id] = sc;

/** [atributo principal, atributo secundário] do dano da habilidade (magias: INT) */
export function skillScale(id: SkillId): [Attr, Attr] {
  const sk = SKILLS[id];
  if (sk.kind === 'magic') return ['int', 'int'];
  return SKILL_SCALE[id] ?? (sk.kind === 'ranged' ? ['des', 'agi'] : ['for', 'des']);
}

/** Texto curto: "Escala: INT (+DES)" */
export function scaleLabel(id: SkillId) {
  const [a, b] = skillScale(id);
  return a === b ? `Escala: ${ATTRS[a].short}` : `Escala: ${ATTRS[a].short} (+${ATTRS[b].short})`;
}
