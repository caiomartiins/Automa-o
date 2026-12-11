# Ascensão do Cavaleiro (protótipo)

Jogo de sobrevivência com hordas para o navegador, no estilo "survivors". O herói ataca sozinho e você só controla o movimento. Feito com **Phaser 3 + TypeScript + Vite**.

## Como rodar

```bash
cd jogo-cavaleiro
npm install
npm run dev      # abre em http://localhost:5173
npm run build    # gera a pasta dist/ pronta para publicar (itch.io, GitHub Pages...)
```

## Controles
- **WASD / setas**: andar (no celular, toque e arraste)
- **1 / 2 / 3 ou clique**: escolher a melhoria ao subir de nível
- **P / ESC**: pausar
- **L**: sobe um nível na hora (só no `npm run dev`, para testes)

## Classes

Todos começam como **Aprendiz**. No **nível 5** escolhem a 1ª classe e no **nível 15** escolhem entre dois caminhos de 2ª classe.

| 1ª classe (Nv 5) | 2ª classe (Nv 15): opção A | 2ª classe (Nv 15): opção B |
|---|---|---|
| Espadachim: Escudo Giratório | Cavaleiro: Golpe Devastador | Paladino: Aura Sagrada |
| Mago: Bola de Fogo | Bruxo: Corrente de Raios | Professor: Livros Voadores |
| Arqueiro: Flecha | Atirador de Elite: Tiro Perfurante | Caçador de Sombras: Saraivada das Sombras |

O Golpe de Espada do Aprendiz continua com todos. Cada habilidade vai até o nível 5. Também existem 8 melhorias passivas (Força, Agilidade, Alcance, Vitalidade, Regeneração, Botas, Ímã, Armadura).

## Sprites desenhados à mão
Todos os heróis usam sprites recortados das imagens enviadas. A fonte em PNG fica em `sprites/` e o jogo usa as versões WebP de `src/assets/`, registradas em `src/sprites.ts`. Os monstros ainda usam a arte gerada em `src/art.ts`.


**Magos (rework):** Mago, Bruxo e Professor em alta resolução (quadros 320x256), com animação de conjurar. As magias usam efeitos desenhados: Bola de Fogo, Lança de Gelo, Relâmpago (raio do céu), explosão (Bola de Fogo e Meteoro), Meteoro, Nevasca (círculo de gelo no chão) e Espinhos de Terra.

## Evolução do personagem (regras no estilo do RPG clássico)

**Velocidade:** AGI acelera os ataques físicos (+1,2% por ponto; DES +0,2%) e DES acelera a conjuração das magias (+1% por ponto; AGI +0,2%). A janela de Status mostra "Vel. ataque" e "Conjuração". Habilidades no nível máximo não aparecem mais nas cartas.

**Nível base × nível de classe:** subir o **nível base** abre 4 cartas de **atributo**; subir o **nível de classe** (job, que sobe com os abates e com o nível base) abre 4 cartas de **habilidade**, sempre com até 2 opções de **SUBIR** habilidades que você já escolheu e o resto habilidades novas (se ainda houver vaga). Com tudo no máximo, a carta de classe vira atributo.

**Herói 3D em camadas (Blender).** O herói agora é um modelo chibi 3D feito no Blender (`sprites/heroi3d/heroi3d.py`, seguindo as skills de Blender em `.claude/skills/blender-*`), renderizado em **camadas** na mesma câmera e nas mesmas poses: corpo base, cabelo, 6 armas (espada, espadão, lança, maça, arco, cajado), escudo, 5 roupas (túnica, couro, malha, placas, manto), 4 peças de cabeça (gorro, elmo, chapéu de mago, coroa) e capa. Cada camada é uma folha de 21 quadros (320 x 256, pés em y = 244): parado 2, andando 4, ferido 1, morte 2 e quatro ataques de 3 quadros (**corte**, **estocada**, **arco**, **magia**), escolhidos pela arma equipada. O jogo empilha as peças do equipamento sobre o corpo (`src/gearVisual.ts`), pinta cada uma com a cor do item e esconde o cabelo quando há algo na cabeça. Para refazer: `blender -b -P sprites/heroi3d/heroi3d.py -- <pasta>` e `python3 sprites/heroi3d/sheets.py <pasta> src/assets/heroi3d`.

**Direção de arte (skill `2d-game-art-direction`, do Game Asset Studio, MIT).** Primeira passada pelas 6 regras: interface com molduras chanfradas em relevo, rebites nos cantos, painéis afundados, botões em degraus e barras com 3 tons e marcas a cada 10% (regra 5, em `src/ui.ts`); sombra de contato sob todos os monstros, menor e mais fraca para os que voam (regra 3, `src/objects/Enemy.ts`); chão com manchas suaves e vegetação em moitas agrupadas em vez de peças soltas espalhadas (regra 4, `updateDecor`); textos do "Como jogar" encolhem para caber na caixa.

**Cada arma tem a sua build de atributo** (`skillScale` em `src/data/skills.ts`). O Atq de cada habilidade usa o atributo principal da arma (FOR + (FOR/7)² etc.) mais um pouco do secundário e da SOR:
- **Espada**: FOR (+DES) • **Espadão** e Provocar: FOR (+VIT) • **Lança**: AGI (+FOR) • **Maça**/sagradas (Escudo Giratório, Aura, Escudo Bumerangue, Cruz): VIT (+FOR)
- **Arco**: DES (+AGI); **Armadilha Explosiva (minas): INT (+DES)**; **Ataque do Falcão: SOR (+DES)** • **Cajado** (magias): INT (Matq)
- Cada gema de ataque mostra a etiqueta **"Escala: ATRIBUTO"** embaixo do nome (tela de Gemas, bolsa/loja, HUD, área do personagem, escolha de estilo e da gema de Ascensão). A ficha mostra o Atq da arma equipada ("Atq Arco (DES)").

**Herói único (sem classes).** Só existe um personagem; a build vem da **arma**, da **árvore** e das **gemas**.
- **Nível 5 — Estilo de arma** (`src/data/styles.ts`): Espada e Escudo (Escudo Giratório), Lança (Perfurar), Espadão (Golpe Fulminante), Maça Sagrada (Aura Sagrada), Arco (Flecha) ou Cajado (Bola de Fogo). Ganha a arma, a 1ª gema e o bônus de status antigo da profissão; gemas de ataque que não funcionam com a arma nova vão para a bolsa.
- **Nível 15 — Ascensão**: Cavaleiro, Paladino, Bruxo, Professor, Atirador de Elite ou Caçador de Sombras viram **especializações** (notáveis próprios, bônus de status e uma gema de presente). O herói continua o mesmo; dá para trocar pela Ascensão "irmã" pagando zeny.
- **Todas as gemas servem para todos**: o que limita é a arma equipada. As gemas que caem favorecem as que funcionam com a sua arma e as da sua Ascensão.
- A home tem **Como jogar** no lugar de Classes. Personagens antigos são convertidos (profissão → estilo, 2ª classe → Ascensão).
- O visual definitivo do herói em camadas está em `sprites/PROMPT-PERSONAGEM-UNICO.md`.

**Arma da profissão e loja na partida.** Ao virar Espadachim o personagem ganha uma **Espada Curta**, o Mago uma **Varinha Simples** (conta como cajado) e o Arqueiro um **Arco Curto** (armas fracas, equipadas se ele estiver sem arma ou com uma que a classe não usa). A **Loja** agora abre a qualquer momento pela pausa (além da visita a cada 10 níveis); o zeny da partida vai para a conta ao abrir.

**Toda habilidade exige uma arma.** Magias (Mago, Bruxo, Professor) só com **cajado**; habilidades do Paladino (Escudo Giratório, Aura, Escudo Bumerangue, Cruz) com **espada ou maça**; Provocar com qualquer arma de corpo a corpo; Armadilha e Falcão com **arco** (além das regras de lança, espadão, espada e arco). Nova arma: **Maça de Ferro** (140 z); o Martelo da Aurora é maça.

**Resistências pelos equipamentos.** Elmos, armaduras, botas, escudos e capas da loja têm 6% a 15% de resistência num elemento; lendários e épicos têm 10% a 15% em todas. Novo afixo raro **Todas as resistências** (3% a 13%, em anéis, amuletos e escudos). **Itens com afixos também caem na campanha** (Atos III e IV: monstros, elites, 50% nos mini-chefes e garantido nos chefes) e vão para a **Bancada**, que agora abre pela home. Referência: equipamento épico + recompensas dos atos deixa ~70% a 75% no Ato IV (−25%); para as Fendas (−60%) é preciso trocar por itens com afixos e/ou nós de resistência da árvore.

**Equipamento visível no personagem.** Chapéu/elmo/coroa aparece na cabeça e a capa nas costas, virando com o herói (`src/gearVisual.ts`). Hoje usa o ícone do item; com as sprites do prompt `sprites/PROMPT-EQUIPAMENTO-VISUAL.md` (imagem do item vestido `ov-<id>` ou folha completa com os quadros do herói) o visual fica definitivo.

**Endgame no estilo PoE 2.**
- **Penalidade de resistência por etapa:** Ato I 0%, Ato II −8%, Ato III −15%, Ato IV −25% e **Fendas −60%** em Fogo, Água, Vento e Terra (o teto continua 75%). Cada ato concluído dá **+5% em todas as resistências** (até +20%), como as recompensas da campanha.
- **As Fendas abrem ao concluir o Ato IV** (antes: vencer o Lorde Ossário) e dão 3 fragmentos de tier 1.
- **Nível da área pelo tier:** T1 = 65 ... T16 = 80. A vida e o dano dos monstros das Fendas seguem o nível da área (não o do personagem), mais a força do tier e dos modificadores.
- **Dano elemental nas Fendas:** monstros sem elemento resistível batem com o elemento do mapa (Campos = Terra, Deserto = Fogo, Caverna = Água, Ruínas = Vento). Novos modificadores de fragmento: **Penetração Elemental** (penetra 15% das suas resistências) e **Fúria Elemental** (+30% de dano elemental).
- **"Pronto para as Fendas?"**: ao abrir uma fenda, um checklist confere campanha concluída, nível 60+, Ascensão, resistências em 75% já com −60%, vida estimada 900+ e gemas 4+4. Tudo ✓ entra direto; senão avisa e dá para entrar mesmo assim.
- A home mostra as resistências na campanha e nas Fendas, e a vida estimada.

**Árvore com 433 nós** (336 pequenos, 80 notáveis, 16 chaves): com 98 pontos dá para pegar cerca de 23% dela. Cada região ganhou 6 **aglomerados em anel** (entrada, 6 pequenos em volta e um notável no centro: ex. Kina Golpe Esmagador, Sangue de Titã, Mestre da Lança; Mago Inferno Interior, Onda Arcana; Arqueiro Golpe Mortal, Predador; Híbrido Escudo Prismático, Expansão), **2 chaves novas** por região (Sede de Batalha, Pele de Pedra, Conjurador Imóvel, Prisma Elemental, Mãos Firmes, Vento Veloz, Avatar Elemental, Glória Efêmera) e **pontes distantes** (Confluência) entre as regiões.

**Armas e habilidades.** Cada arma tem um tipo: **Espada**, **Espadão (duas mãos)**, **Lança**, **Arco**, **Cajado** ou **Maça**. Algumas habilidades só funcionam com certa arma: Investida de Lança, Perfurar, Estocada, Lança Bumerangue e Brandir Lança só com **lança**; Golpe Fulminante e Impacto do Titã só com **espadão**; Golpe de Espada, Investida Heroica, Corte em X, Turbilhão, Golpe Devastador e Impacto Explosivo com **espada ou espadão**; as flechas (Flecha, Disparo Duplo, Chuva de Flechas, Saraivada, Tiro Perfurante, Flecha Explosiva) só com **arco**. Sem arma equipada vale a arma básica da linhagem (Espadachim: espada, Mago: cajado, Arqueiro: arco). Habilidade sem a arma certa não dispara: o HUD e a tela de Gemas mostram "✖ precisa de Lança". Armas novas: Lança de Ferro, Espadão de Ferro, Pique Longo, **Lança do Destino** (lendária) e Lança Celestial (épica).

**Home = área do personagem.** A tela inicial mostra o personagem escolhido: retrato, nível e barra de XP, classes, atributos, resistências, área e gemas, com atalhos para **Árvore**, **Gemas**, **Ascensão**, **Tabela de XP**, **Personagens** (até 3: criar, escolher, apagar) e **Classes** (informação). Árvore, Gemas e Ascensão também funcionam fora da partida e gravam direto no personagem.

**Campanha.** O modo normal é a campanha: cada mapa é um **ato** (I Campos Verdes, II Deserto Escaldante, III Caverna Sombria, IV Ruínas Esquecidas). Vencer um chefe no ato libera o próximo. Atos avançados têm monstros comuns um pouco mais fortes (+30% vida e +12% dano por ato, além do crescimento pelo nível do personagem) que dão mais XP (+35% por ato).

**Tabela de XP** (`src/data/progression.ts`): cada nível pede mais XP que o anterior (nível 1→2: 4 XP; 20→21: 143; 50→51: 1.252; 98→99: 6.893; total até o 99: ~197 mil). Nível máximo 99.

**Gemas sobem com o jogador.** As gemas encaixadas ganham o mesmo XP que o personagem (barra azul na tela de Gemas) e chegam ao nível máximo com o XP equivalente a 40 níveis do personagem; gema repetida dá XP para o próximo nível.

**Gemas de suporte** (`src/data/supports.ts`): ligam numa gema de ATAQUE (até 2 por gema) e mudam a magia: Área Ampliada, Projéteis Múltiplos (+2 projéteis em leque), Perfuração, Conjuração Veloz, Dano Concentrado, Golpe Certeiro, Fúria Elemental, Toque Gélido (congela) e Eco Arcano (repete a habilidade). Também ganham XP (cada nível +8% nos bônus). Caem junto com as gemas (25% das quedas) ou são compradas.

**Resistência elemental (até 75%).** Fogo, Água, Vento e Terra reduzem o dano dos monstros desse elemento (contato) e dos golpes dos chefes (Bafome = Fogo, Minotauro/Aranha/Carniçal = Terra, Lorde Ossário = Água). Vem de equipamentos (amuletos elementais, Anel Elemental, mantos e escudos, afixos das Fendas) e de nós da árvore. Mostrada na janela de Status e na home.

**Árvore (aglomerados externos):** cada região ganhou aglomerados externos de **resistência** (Pele de Brasa, Couraça Rúnica, Manto Gélido...) e de **área das habilidades** (Golpe Sísmico, Magia Expansiva, Chuva Ampla, Alcance Místico), e pontes externas de resistências entre as regiões (Equilíbrio Elemental).

**Personagens salvos (estilo ARPG):** JOGAR abre a tela **Personagens** (até 3 vagas). Cada personagem guarda **nível, XP, nível de classe, profissão e Ascensão, árvore de progressão, pontos de Ascensão e gemas** (encaixadas, bolsa e níveis extras), e também partidas, abates, chefes e melhor tempo. Cada partida **continua a evolução** de onde parou (salva a cada 5 s, ao upar e no fim; morrer não tira nada). Os monstros acompanham o nível do personagem, e o XP deles cresce 4% por nível acima do 15 para a evolução continuar. Mini-chefes, chefes e a loja contam a partir do nível em que a partida começou (personagem novo: 1º chefe no nível 20); um personagem que já começa alto também recebe mini-chefe aos 3:30 e chefe aos 7:00 (depois a cada 7 min). As Fendas também usam o personagem escolhido.

**Progressão (sistema atual): árvore + gemas.** Não há mais cartas ao upar. **Atributos e passivas vêm só da árvore de progressão** (1 ponto por nível base; todo nó de região também dá atributos da região: Kina +2 FOR/+2 VIT, Mago +3 INT/+1 DES, Arqueiro +2 DES/+2 AGI, Híbrido +2 AGI/+2 SOR). **Habilidades vêm de GEMAS**: 4 slots de **ATAQUE** (habilidades ativas) e 4 de **DEFESA** (passivas de classe). As gemas caem dos monstros (um medidor de abates: a 1ª gema com 45 abates, +20% a cada gema; elites contam 12 e têm 20% de soltar uma), 1 de cada mini-chefe e 2 de cada chefe, ou são compradas na tela **Gemas** (450 z nova / 700 z repetida, +30% a cada compra). Gema nova entra sozinha se houver slot; senão vai para a **bolsa** (aviso ◆ no HUD) e você troca na tela de Gemas. As gemas **sobem de nível sozinhas com o nível de classe** (somando as classes; nível máximo no nível de classe 40) e cada gema **repetida dá +1 nível**. Ao virar Espadachim e em toda Ascensão você escolhe 1 gema de ATAQUE de presente. Os atributos começam em 5. (As regras abaixo de cartas, pontos e árvore de habilidades ficam só como referência.)

- **Começo da partida:** todos os atributos em 1 e **48 pontos** para distribuir (abre a janela de Status).
- **Pontos por nível:** ⌊(nível − 1) / 5⌋ + 3. Subir um atributo custa ⌊(valor − 1) / 10⌋ + 2 pontos (máximo 99).
- **Ao subir de nível** abre a janela **Equipamento + Status**, com os botões **+1** e **+5** em cada atributo. A pausa abre a mesma janela.
- **Atq de status** (dano físico): FOR + ⌊FOR/10⌋² + ⌊DES/5⌋ + ⌊SOR/5⌋ (para arqueiros a DES ocupa o lugar da FOR). **Matq:** de INT + ⌊INT/7⌋² até INT + ⌊INT/5⌋². No dano, Atq ou Matq ÷ 40 vira bônus (Atq 40 = +100%).
- **HIT** = nível + DES + SOR/3 e **Flee** = nível + AGI + SOR/5. Golpes físicos acertam com 85% + HIT − Flee do monstro (entre 5% e 95%); se errar, aparece "Miss". Magia e crítico nunca erram. Cada monstro tem nível, que sobe com o tempo e com o seu nível.
- **Esquiva:** contra golpes comuns, usa o seu Flee contra o HIT do monstro. Os ataques avisados dos chefes só podem ser evitados pela **esquiva perfeita** (0,1% por SOR), ou seja, desviando de verdade.
- **HP** = (HP base + 7 por nível) × (1 + VIT/100). **DEF dura** (equipamento e classe) reduz em %; **DEF macia** (VIT/2) subtrai.
- **Crítico** = 1% + SOR × 0,3%: nunca erra e causa ×1,5.
- **Confirmação:** os pontos de status ficam pendentes (valor em azul, botão **−** para tirar) até tocar em **Confirmar**; **Desfazer** devolve tudo. Não dá para voltar ao jogo com pontos pendentes. A escolha de classe também precisa ser marcada e depois confirmada.
- **Aprendiz:** o Golpe de Espada sobe sozinho a cada 2 níveis de classe.

## Árvores de habilidades (`src/data/skilltree.ts`)

**Espadachim (rebalanceado):** não ganha mais o Escudo Giratório de graça; ao virar Espadachim você **escolhe a 1ª técnica** (Golpe Fulminante, Escudo Giratório, Impacto Explosivo ou Provocar). Golpe de Espada e Escudo Giratório agora vão até o nível 10 (Golpe de Espada: arco mais largo no nv 8 e golpe duplo no nv 10; Escudo: até 6 escudos e dano pelo maior entre FOR e VIT). Impacto Explosivo ficou mais forte no começo (42 de dano, recarga 2,4 s).

**Espadachim (até 10 níveis):** Golpe de Espada e Escudo Giratório (de graça), Aumentar Recuperação de HP (regen dobrada parado, poções curam +10%/nv), Perícia com Espada (+dano corpo a corpo e +4%/nv no Golpe de Espada), Perícia com Espada de Duas Mãos (+5%/nv no Golpe Fulminante e no Impacto do Titã), Golpe Fulminante (golpe forte; onda de choque no nv 4/7/10, atordoa a partir do nv 6), Impacto Explosivo (explosão de fogo que deixa os golpes com fogo por 5 s), Provocar (monstros em volta recebem +6% a +33% de dano e batem 10% mais forte; não pega chefes nem mortos-vivos) e Vigor (-2%/nv de dano recebido e +4%/nv de resistência a estados).

**Cavaleiro (lança e espadão, até 10 níveis):** Perícia com Lança (passiva, +4%/nv no dano de lança, +25% a mais montado), Perfurar (1/2/3 golpes conforme o tamanho; nv 4 atravessa, nv 10 +1 golpe), Estocada (linha que empurra e atordoa; 3 direções no nv 6, 4 no nv 10), Lança Bumerangue (5 nv, arremesso de longe; atravessa no nv 3, 2 lanças no nv 5), Montaria (+25% movimento, -12% vel. de ataque), Perícia em Montaria (recupera a vel. de ataque, +dano em médios), Brandir Lança (leque que empurra; 200° no nv 6, gira para trás no nv 10), Contra-Ataque (bloqueia o golpe e revida com crítico), Rapidez com Duas Mãos (vel. de ataque, HIT e crítico) e Impacto do Titã (dois golpes em área no alvo; área cresce a cada nível).

Todas as classes (menos o Aprendiz) usam árvore. Regras de build:

- **1 ponto por nível de classe** (cada nível de base também vale meio nível de classe).
- **Teto de pontos:** 12 na 1ª classe e 18 na 2ª (30 no total). Maximizar 8 habilidades custaria 40, então não dá para pegar tudo.
- **Limite:** no máximo **4 habilidades ativas** e **4 passivas** aprendidas.
- Os pontos ficam pendentes até **Confirmar**; **Desfazer** cancela. **Esquecer** (com segundo toque para confirmar) remove uma habilidade, libera a vaga e devolve os pontos gastos nela, se nenhuma outra depender dela.
- A 1ª classe dá a habilidade inicial de graça (Escudo Giratório, Bola de Fogo ou Flecha) e o Golpe de Espada do Aprendiz só continua para o Espadachim. A 2ª classe libera a árvore nova e dá 1 ponto na hora.

| Linha | 1ª classe | 2ª classe A | 2ª classe B |
|---|---|---|---|
| Espadachim | Golpe de Espada, Escudo Giratório, Impacto Explosivo · passivas: Perícia com Espada, Vigor Inabalável, Recuperar HP, Fúria | **Cavaleiro** (espada e capa): Investida Heroica, Golpe Devastador, Corte em X, Turbilhão de Lâminas · Contra-Ataque, Esgrima Veloz, Determinação, Perícia de Cavaleiro | **Paladino** (build de VIT: Aura Sagrada, Escudo Bumerangue, Cruz Sagrada e Escudo Giratório causam dano pela VIT e nunca erram): Aura Sagrada, Escudo Bumerangue, Cruz Sagrada · Fé, Cura Divina, Defensor, Baluarte Sagrado (+VIT) |
| Mago | Bola de Fogo, Lança de Gelo, Relâmpago, Parede de Fogo, Rajada Congelante, Tempestade de Raios, Ataque Espiritual · Foco Arcano, Barreira Arcana | **Bruxo:** Corrente de Raios, Nevasca, Fúria dos Céus, Chuva de Meteoros, Pântano · Domínio Elemental | **Professor:** Livros Voadores, Espinhos da Terra · Dracologia, Lembrança Arcana, Vulcão, Dilúvio, Conjuração Livre, Vendaval |
| Arqueiro | Flecha, Disparo Duplo, Chuva de Flechas · Olhos de Coruja, Olhos de Águia, Concentração | **Caçador de Sombras:** Saraivada das Sombras, Armadilha Explosiva, Ataque do Falcão · Flechas Envenenadas, Caça às Feras, Passo Sombrio | **Atirador de Elite:** Tiro Perfurante, Flecha Explosiva · Mira Certeira, Tiro Fatal, Respiração Calma, Pés Ligeiros |

Todas as habilidades vão até o nível 5. Ativas corpo a corpo usam FOR, à distância usam DES e magias usam INT.

## Itens, conjuntos e coleção (`src/data/equipment.ts`)

- **80 equipamentos** em 5 tiers: comuns da loja, **lendários** (2.200–3.200 z), **épicos** (4.500–8.000 z, o tier mais alto da loja), **raros** (só caem de monstros; a SOR aumenta a chance; repetido vira 250 zeny) e **armas míticas** (3% dos chefes, a chance multiplica a cada volta; equipada, o herói brilha; repetida vira 1.500 zeny).
- Cada chefe e mini-chefe solta 3 raros próprios; o Cavaleiro Negro solta o Elmo Negro e a Lâmina Negra; cada monstro comum tem um raro.
- **Conjuntos** (9): Andarilho, Caçador, Sábio, Guardião de Ferro, Pacto Demoníaco, Realeza, Celestial (épicos), Seda Rubra (Rainha Magmática) e Guardião do Labirinto (Minotauro).
- **Coleção** (aba na loja): bônus permanentes ao juntar 10, 20, 30, 40, 55, 70 e todos os itens, mesmo sem equipar.

**Conjuntos mágicos:**
- **Arquimago** (loja, épico): Chapéu, Vestes e Tomo do Arquimago + Cajado Astral → Matq +25%, Vel. ataque +10%, INT +5.
- **Soberano do Abismo** (só drop de chefes, o mais forte): Coroa (Bafome), Orbe (Minotauro), Vestes (Lorde Ossário), Sapatilhas (Rainha Magmática) e Selo (Carniçal) do Abismo → Matq +40%, Vel. ataque +15%, Crít +5%, Vida +60, INT +8.

- **Bastião Sagrado** (loja, épico, para builds de VIT): Elmo, Couraça, Escudo e Grevas do Bastião → Atq +25%, Def +6, Vida +100, Regen +1/s, VIT +8 (com as peças, VIT +16 no total). O Atq vale para as habilidades pela VIT do Paladino.

O **Meteoro** (Bruxo) pede só Bola de Fogo nv 3, para caber no limite de 4 ativas.

## Sistemas de RPG (`src/data/rpg.ts`)

  - FOR, DES e INT aumentam o dano corpo a corpo, à distância e mágico.
  - AGI aumenta a velocidade de ataque e a esquiva.
  - VIT aumenta a vida, a regeneração e a resistência a estados.
  - SOR aumenta o crítico e a chance de itens.
- **Elementos:** Neutro, Fogo, Água, Terra, Vento, Sagrado, Sombrio, Fantasma e Morto-vivo, com tabela de fraquezas. Os números de dano ficam laranja na fraqueza, cinza na resistência e dourados no crítico.
- **Raças e tamanhos:** cada monstro tem os seus. Algumas habilidades e cartas dão bônus por raça ou tamanho.
- **Estados alterados:**
  - Nos monstros: queimando, envenenado (mais lento), sangrando, atordoado e congelado.
  - No jogador: maldição do Bafome (mais lento) e veneno do cogumelo.
- **Cartas de monstro:** cada monstro tem uma carta rara, e os chefes sempre soltam a deles. A Carta Bafome deixa o Golpe de Espada em 360°.
- **Itens:** poções (vermelha, laranja e branca), Asa de Teletransporte (tecla Q ou botão), Pena da Ressurreição e zeny.
- **Nível de classe:** sobe derrotando monstros, recomeça a cada promoção e dá +2% de dano por nível.
- **Mascotes:** ovos caem dos monstros ou são comprados na loja. Gosminha, Morceguinho (ataca), Fantasminha e Cogumelinho.
- **Mapas:** Campos Verdes, Deserto Escaldante, Caverna Sombria e Ruínas Esquecidas, escolhidos no menu. Cada um tem seu chão, decoração e monstros mais comuns.
- **Loja de Equipamentos e Ferreiro** (entre partidas, com o zeny guardado no navegador): refino da arma de +1 a +10. A partir do +5 o refino pode falhar e a arma volta a +0.
- **Janela de status:** aparece ao pausar e mostra atributos, cartas, habilidades, equipamento e mascote.

## Monstros comuns

Gosma, Esqueleto, **Lobo Cinzento** (a partir de 1:30, rápido e ágil; as hordas viram matilhas até os orcs chegarem) e **Ent Ancião** (a partir de 3:20, lento e resistente) usam arte desenhada (`sprites/en-*.png`, 8 quadros). Morcego, Cogumelo, Fantasma e Orc ainda usam a arte feita por código. Lobos e Ents aparecem mais nos Campos Verdes; cada um tem carta e um item raro (Capa de Pele de Lobo, Coroa de Folhas).

## Árvore de passivas e Ascensão (`src/data/passivetree.ts`, `src/scenes/TreeScenes.ts`)

- **Árvore de progressão** (passiva pura, ~140 nós): todo personagem começa no **Aprendiz** (anel rúnico no centro) e pode seguir qualquer rota, sem trava de classe: **Kina** (vermelho, no alto à direita: FOR, VIT, vida, corpo a corpo; Força Bruta, Vigor de Ferro, Encorajar, Sopro do Dragão, Vontade Inabalável, Mestre de Combate, Coração de Guerreiro; chaves Colosso Indomável e Fúria Indomável), **Mago** (azul, embaixo: INT, elementos, conjuração; Sintonia Elemental, Maestria Arcana, Escalonamento Arcano, Arquimago; chaves Mente Ardente e Eco Arcano), **Arqueiro** (verde, à esquerda: AGI, DES, crítico, Flee; Precisão Crítica, Flecha Silenciosa, Maestria do Arco; chaves Olho do Falcão e Tempestade de Flechas) e o ramo **Híbrido** (dourado, no alto: evasão, sorte, todos os atributos; chaves Equilíbrio Perfeito e Passo Fantasma). **Pontes roxas** ligam regiões vizinhas: Lâmina Arcana (Kina–Mago), Flecha Arcana (Mago–Arqueiro), Batedor Evasivo (Arqueiro–Híbrido) e Investida Veloz (Híbrido–Kina). Pontos: **1 por nível base** (Lv 99 = 98 pontos). Só dá para escolher nós ligados aos que você já tem (anel ciano). Na tela: arrastar navega, pinça/roda/botões mudam o zoom, ◎ volta ao centro.
- **Ascensão** (a 2ª classe do nível 15): árvore pequena com 6 notáveis poderosos por Ascensão (Cavaleiro, Paladino, Bruxo, Professor, Atirador de Elite e Caçador de Sombras). 2 pontos nos níveis 15, 30, 45 e 60; cada notável custa 2 (escolhe 4 de 6).
- **Trocar de Ascensão**: na tela da Ascensão dá para virar a outra Ascensão da sua linhagem pagando zeny guardado (1.500, dobrando a cada troca na partida); os pontos de Ascensão voltam.
- O botão de pontos no HUD e os botões **Árvore** e **Ascensão** na pausa abrem as telas. As habilidades ativas continuam nas cartas de nível de classe.

## Endgame: Fendas (`src/data/endgame.ts`, `src/scenes/EndgameScenes.ts`)

Liberado ao derrotar o **Lorde Ossário** pela 1ª vez (botão **◆ FENDAS** no menu; na versão de teste já vem liberado). Inspirado nos "mapas" dos ARPGs, com nomes e regras próprios.

1. **Fendas**: partidas curtas abertas com um **Fragmento de Fenda** (tier 1 a 16). Os monstros ficam mais fortes pelo tier, a experiência vem 3x mais rápida e não há loja nem chefes por nível. Cada abate enche a barra da fenda; cheia, surge o **guardião** (chefe do tier). Vencê-lo fecha a fenda e dá as recompensas; morrer perde o fragmento.
2. **Modificadores** (0 a 4 por fragmento): Monstros Velozes, Robustos ou Brutais, Horda Dupla, Terra Seca (menos regeneração), Guardião Furioso, Maldição Fraca (-20% de dano), Escolta de Elite, Corpo Frágil, Tempestade do Vazio (raios com aviso). Cada um aumenta as recompensas.
3. **Itens com afixos**: as fendas soltam itens **mágicos** (1-2 afixos) e **raros** (3-6 afixos) sobre as bases comuns da loja. Afixos têm níveis 1 a 5 (limitados pelo tier onde o item caiu): Atq, Matq, Def, Vida, Crítico, Vel. ataque, Esquiva, Movimento, Regen e os 6 atributos.
4. **Orbes** (na **Bancada**): Alquimia (mágico → raro), Caos (sorteia tudo de novo), Ascensão (+1 afixo), Divina (sorteia só os valores) e Vazio (remove um afixo). Itens com afixo raros contam como equipamento completo para a Barreira Ossária.
5. **Mapa das Fendas**: 16 fendas em 4 domínios (Verdejante, Areias, Rubro, Abissal); vencer uma libera a seguinte. Cada 1ª vitória dá 1 ponto de **Domínio** (Fartura, Alquimista, Ascensão, Caçador de Relíquias, Sabedoria).
6. **Chefes do fim**: os guardiões de domínio (T4, T8, T12, T16) soltam um **Sigilo**; com 4 Sigilos abre o **Núcleo do Vazio** e o chefe supremo, o **Arauto do Vazio**.

## Calendário de chefes

**Chefes mais fortes:** Bafome 9.000 de vida base, Minotauro 28.000, Lorde Ossário 330.000; mini-chefes Carniçal 2.000 e Rainha 3.000 (todos crescem com o tempo de partida). Os ataques especiais batem mais forte (Bafome ×1,4, Minotauro ×1,5, Lorde Ossário ×2,4).

**Barreira Ossária (Lorde Ossário):** só passa o dano completo de quem está com **equipamento completo**. A nota do equipamento soma as 8 vagas (comum 0,4 • lendário 0,8 • épico ou raro de chefe 1 • mítico 1,2); com nota 0,9 ou mais passa 100% do dano, sem itens só 3%. Ele também resiste a magia (-50%). Medido no nível 60: sem itens levaria de 13 a 48 minutos (impossível); com equipamento completo, cerca de 1 a 2 minutos.

**Equilíbrio entre classes:** os monstros não sobem mais tanto de nível com o tempo (antes, no fim da partida, Cavaleiro e Arqueiro erravam 95% dos golpes por causa da esquiva); FOR/DES crescem no mesmo ritmo da INT; e as habilidades têm um multiplicador de poder (Cavaleiro/Paladino ×2,8, Arqueiro ×1,3). Medido no nível 60 sem itens: Mago 10-13 mil de dano/s, Atirador 9-12 mil, Caçador ~8 mil, Cavaleiro ~9 mil.

Mini-chefe e chefe se alternam a cada 10 níveis. **Mini-chefes** nos níveis **10, 30, 50...** (Carniçal, Rainha Magmática, Carniçal...); **chefes** a cada **20 níveis**, o primeiro só no **nível 20**: **20** Bafome, **40** Minotauro, **60** Lorde Ossário, e o rodízio recomeça (cada volta do mesmo chefe vem bem mais forte).

**Rainha Magmática** (`src/aranha.ts`): aranha de lava com Cuspe de Fogo, Pisada de Magma (deixa poça que queima), Teia (prende e deixa lento), Jato Ácido (envenena), Salto (marca o chão e cai em cima) e **Chuva de Magma** (bolas de magma caem nas marcas e deixam chamas no chão); fúria com metade da vida, quando chama a **Ninhada** (4 filhotes rápidos). Solta Presa de Magma, Capa de Seda Rubra e a carta dela.

**Avisos dos ataques:** todo golpe de chefe marca o chão antes de cair. O contorno mostra a área (círculo, faixa ou leque) e o preenchimento cresce até a borda: **quando enche, o golpe cai** (pisca mais rápido perto do impacto). A barra de vida do chefe tem uma marca nos 50%: abaixo dela ele entra em **FÚRIA**. Ao derrotar um chefe ou mini-chefe, todas as gemas do mapa vêm até o jogador.

**Durante a luta contra um chefe**: ao surgir, ele espanta 70% dos monstros comuns (menos os colados no jogador); enquanto estiver vivo vêm cerca de um terço dos monstros (no máximo 35% do limite na tela) e nenhuma horda, mas cada monstro tem vida ×2 e dano ×1,5.

**Lorde Ossário** (`src/lich.ts`), o chefe mais forte (15.000 de vida, só a partir do nível 60): Esfera da Alma (esferas verdes que perseguem), Ceifa Sombria (golpe giratório de perto), Explosão Profana (ondas de choque que se espalham), Passo Fantasma + Raio Necrótico (some, reaparece perto e dispara um raio em linha) e **Prisão de Ossos** (um círculo de ossos sobe em volta do jogador com uma brecha e o centro explode: saia pela brecha antes do centro encher). Com metade da vida: fúria, invoca fantasmas e esqueletos e faz cair uma Chuva de Caveiras. Solta a Coroa Ossária, o Manto das Almas, a carta dele e a arma mítica Foice das Almas (brilho verde).

## Inimigos e chefes
Gosma, Morcego, Cogumelo Andante, Esqueleto, Fantasma, Orc e Cavaleiro Negro (elite) aparecem conforme o tempo passa. A cada minuto vem uma horda.

**Progressão de força:** a cada minuto ("Ameaça" no HUD), os monstros ganham +45% de vida, +20% de dano e +5% de velocidade. **A partir do nível 8 do jogador, os monstros comuns ficam bem mais fortes a cada nível:** +30% de vida, +12% de dano e +2% de velocidade por nível. Depois dos 4:00 eles também vêm em maior número. Chefes e mini-chefes crescem na metade do ritmo do tempo. Itens de cura são raros.

**Chefes por nível:** a cada 4 níveis, alternando mini-chefe e chefe: nível 4 Carniçal, 8 Bafome, 12 Carniçal, 16 Minotauro, 20 Carniçal, 24 Bafome... **Cada vez que o mesmo chefe (ou mini-chefe) nasce de novo, ele dobra vida, dano e velocidade:** 2ª vez x2, 3ª x4, 4ª x8... (a velocidade para em x4 para ainda dar para fugir). Os chefes também voltam já em fúria e com ataques mais seguidos. Se um chefe ainda estiver vivo, o próximo espera.

**Loja na partida:** a cada 10 níveis a loja abre depois da janela de Status. O zeny da partida vai para a conta e o que você comprar vale na hora.

**Bafome** (sprite próprio, IA em `src/boss.ts`). Ataques, sempre com aviso antes:
- **Golpe Crescente:** de perto, um círculo roxo avisa e logo depois vem o golpe de foice em volta dele.
- **Rugido Demoníaco:** 3 esferas sombrias voam na direção do jogador.
- **Gêiser das Trevas:** marcas no chão (uma embaixo do jogador) e, logo depois, sobem espinhos que amaldiçoam (deixam mais lento).
- **Investida das Sombras:** uma faixa no chão avisa, e ele atravessa a tela em alta velocidade.
- **Espiral Infernal:** gira no lugar soltando braços de esferas em espiral (2 braços; 3 na fúria): passe entre eles.
- **Fúria (com metade da vida):** fica vermelho e mais rápido, ataca com mais frequência, as esferas passam a perseguir o jogador e ele invoca servos (5 esqueletos e um Cavaleiro Negro) a cada 14 segundos.

**Carniçal** (mini-chefe zumbi, sprite próprio, IA em `src/miniboss.ts`):
- **Garras Pútridas:** de perto, ele para, ataca com as garras e envenena.
- **Investida Faminta:** de média distância, dispara na direção do jogador.
- **Vômito Pútrido:** leque de vômito à frente que envenena e deixa uma poça tóxica no chão por 4 s.

Ao ser derrotado, solta gemas, zeny e tem 35% de chance de soltar a Carta Carniçal.

**Minotauro Brutal** (sprite próprio, IA em `src/minotaur.ts`):
- **Golpe Horizontal:** de perto, gira a maça em volta dele.
- **Golpe Vertical:** marca o chão, salta até lá e esmaga (onda de choque e lentidão).
- **Investida de Touro:** uma faixa no chão avisa e ele corre em linha reta.
- **Fenda Sísmica:** soca o chão e abre rachaduras em leque na direção do jogador (3 faixas; 5 na fúria).
- **Fúria (com metade da vida):** fica mais rápido, emenda **três investidas seguidas** (mirando de novo a cada uma) e passa a **bloquear com o escudo**, recebendo 80% menos dano por 2,5 s.

**Números de dano** (fonte própria em `src/assets/dmgfont.webp`): brancos nos golpes normais, laranja na fraqueza, cinza na resistência, vermelhos no dano recebido e verdes na cura. O crítico aparece amarelo, maior, com estrela de impacto e o selo "Crit". A esquiva mostra "Miss".

## Padrão dos personagens

Todos os heróis seguem o mesmo padrão (ver `sprites/LEIAME.md`): quadro 320x256, mesma altura na tela, pés na mesma linha, contorno escuro de 2 px e o mesmo conjunto de animações. Guiado pelos skills `aas-game-art`, `aas-2d-games` e `aas-game-design` (sickn33/agentic-awesome-skills) em `.claude/skills`.

## Visual e sensação de jogo

Guiado pela seleção de skills de game dev em `.claude/skills` (thedivergentai/gd-agentic-skills: tema de interface, tweening/juice, ondas, ARPG, mobile, desempenho):

- **Tema "Arcano Noturno"** (`src/ui.ts`): uma paleta única (azul-noite com bordas e botões dourados) usada por todas as telas; nenhuma tela tem cor própria fixa. Botões afundam ao toque e brilham no hover.
- **Menu e fim de jogo** com fundo vivo: piso andando devagar, vinheta e brasas douradas subindo; título com brilho pulsando.
- **Aviso de horda**: contagem "HORDA EM 3, 2, 1" com bordas vermelhas piscando (o jogador nunca é pego de surpresa).
- **Vida baixa** (abaixo de 30%): as bordas da tela pulsam em vermelho como batimento.
- **Hit-stop**: o mundo quase para por um instante ao levar golpe pesado de chefe e ao derrotar chefes, dando peso ao impacto. No celular, vibração curta nesses momentos e no aviso de horda.
- **Itens raros no chão** ganham uma coluna de luz na cor da raridade (roxo raro, azul épico, dourado lendário, cor da arma mítica).

## Desempenho no celular

- **Atlas de texturas** (`src/atlas.ts`): no carregamento, monstros, cenário, itens e efeitos são copiados para uma folha grande. No celular o Phaser desenha uma textura por vez, então isso derrubou as chamadas de desenho de ~290 para ~36 por quadro.
- **Limite de 60 quadros** em telas de 120 Hz (mesma imagem, metade do trabalho, menos calor e bateria).
- HUD atualizado 5 vezes por segundo (na hora quando o jogador leva dano) e o relógio uma vez por segundo: textos são caros de redesenhar.
- Monstros, hordas e levas entram aos poucos (até 8 por quadro); efeitos e objetos de controle são reaproveitados (sem lixo de memória a cada golpe).

## Jogabilidade

- **Pausa automática** ao sair do app ou trocar de aba: o jogo volta pausado, sem morrer cercado.
- **Joystick flutuante**: passando do limite, a base acompanha o dedo (virar é instantâneo); só o primeiro dedo controla, então um toque em botão não mexe no movimento.
- Metade dos monstros nasce à frente de quem está andando (o caminho não fica vazio).
- Menus em pé (escolha de classe, árvore de habilidades, fim de jogo) ocupam a tela toda, com letras e botões maiores.

## Estrutura

```
src/
  data/        ← balanceamento: classes, habilidades, inimigos, melhorias, atributos
  skills/      ← lógica de cada habilidade (Espada, Escudo, Lança)
  objects/     ← Enemy e Pickup (reutilizados com object pooling)
  scenes/      ← Game (jogo), UI (HUD), LevelUp, Menu/GameOver
  art.ts       ← arte dos personagens, itens e cenário (desenhada por código)
  projectiles.ts ← flechas e bolas de fogo
  fx.ts        ← efeitos visuais reaproveitados e avisos dos ataques dos chefes
  hazards.ts   ← áreas perigosas no chão (poças, chamas, ossos)
  atlas.ts     ← atlas de texturas montado no carregamento
```

- **Nova classe ou linhagem**: adicione em `src/data/classes.ts`. Se ela tiver uma habilidade nova, crie a habilidade em `src/skills/` e registre em `src/skills/index.ts` e `src/data/skills.ts`.
- **Arte de verdade**: carregue as imagens no `BootScene` com as mesmas chaves (`hero-aprendiz`, `en-gosma`, `escudo`...) e remova o desenho correspondente em `textures.ts`.
