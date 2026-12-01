# Prompt para gerar as sprites das armas

Tipos no jogo: Espada, Espadão (duas mãos), Lança, Arco, Cajado e Maça. Cada habilidade só funciona com o
tipo certo (ex.: Perfurar só com lança, magias só com cajado), então o desenho precisa deixar o tipo óbvio.

Use com uma IA de imagem (Gemini, por exemplo), anexando como **referência de estilo** 1 ou 2 folhas
dos heróis (`sprites/referencias/`). Gere **uma folha por grupo** (5 folhas): com poucas armas por imagem
a IA erra menos. Depois o script recorta cada célula, remove o fundo e reduz para o ícone do jogo.

## Bloco de estilo (cole no começo de TODAS as folhas)

```
Folha de ícones de ARMAS para um RPG de ação 2D em pixel art de alta resolução, no MESMO estilo
das imagens de referência anexadas (mesmo traço, mesmo contorno escuro, mesmas cores saturadas e
sombreamento em 2 a 3 tons por material). Personagens chibi NÃO aparecem: só as armas.

Regras da folha:
- Fundo BRANCO puro (#FFFFFF), liso, sem sombra no chão, sem textura, sem moldura.
- Grade de células quadradas de 512 x 512 px, sem linhas de grade desenhadas, com 4 colunas.
- UMA arma por célula, centralizada, ocupando cerca de 80% da célula, sem tocar as bordas.
- Todas as armas na MESMA diagonal: cabo embaixo à esquerda, ponta em cima à direita (45 graus).
  Exceção: arcos ficam em pé, com a corda à esquerda e a curva à direita.
- Contorno de 2 a 3 px na cor #16101c em volta de toda a arma.
- Luz vindo de cima à esquerda; brilho branco pequeno no fio da lâmina ou na pedra.
- Silhueta forte e simples: a arma precisa ser reconhecível reduzida para 24 x 24 px.
  Poucos detalhes finos, formas grandes e contraste alto.
- Sem texto, sem números, sem letras, sem marca d'água, sem mãos segurando.
- Mesma escala entre as armas do mesmo tipo (todas as espadas do mesmo tamanho, etc.).
- Raridade pelo acabamento: comuns em ferro e madeira simples; raras/lendárias com ouro, gemas e
  runas; épicas e míticas com brilho mágico SUAVE (aura fina da cor indicada, sem fumaça grande).
```

## Folha 1 — Espadas e espadões (8 armas, 4 colunas x 2 linhas)

(O Espadão de Ferro entra na Folha 5, que tem espaço.)

```
[BLOCO DE ESTILO]
Linha 1:
1. Espada Longa — espada de uma mão de ferro, lâmina reta prateada, guarda simples, cabo de couro marrom.
2. Lâmina do Dragão (lendária) — espada de uma mão com lâmina vermelho-alaranjada (#ff6a3a), guarda em forma de asas de dragão douradas, gema vermelha no pomo.
3. Espada Celestial (épica) — espada de uma mão de lâmina azul-gelo cristalina (#9ae0ff), guarda dourada com estrela, aura azul clara fina.
4. Lâmina Negra (rara) — espada de uma mão de aço escuro azulado (#4a4a6a), lâmina serrilhada perto da guarda, detalhes roxos.
Linha 2:
5. Espadão de Ferro — espada de duas mãos larga e simples de ferro (#c8ccd4), cabo longo, guarda reta grossa.
6. Montante Rúnico — espadão de duas mãos com runas douradas brilhando na lâmina (#ffd04a), guarda larga dourada.
7. Ceifadora Abissal (mítica) — foice grande de duas mãos, lâmina curva rosa-magenta (#ff3a8a) com brilho, cabo preto com detalhes rosa.
8. Foice das Almas (mítica) — foice de duas mãos, lâmina verde-fantasma (#6aff9a) translúcida, cabo de osso, pequenas almas em espiral.
```

## Folha 2 — Lanças (4 armas, 4 colunas x 1 linha)

```
[BLOCO DE ESTILO]
Lanças longas e finas, na diagonal de 45 graus, ocupando a célula de canto a canto (são mais
compridas que as espadas). Haste de madeira ou metal, ponta de lança larga e bem visível.
1. Lança de Ferro — haste de madeira clara, ponta de ferro prateada em folha (#d8dde5), amarração de couro.
2. Pique Longo — haste mais longa, ponta dourada (#ffd04a) com duas pequenas asas laterais, fita vermelha.
3. Lança do Destino (lendária) — ponta vermelho-carmesim (#ff5a5a) em forma de chama, haste escura com anéis dourados, gema vermelha na base da ponta.
4. Lança Celestial (épica) — ponta de cristal azul-gelo (#9ae0ff) com estrela, haste branca e dourada, aura azul fina.
```

## Folha 3 — Arcos (4 armas, 4 colunas x 1 linha)

```
[BLOCO DE ESTILO]
Arcos EM PÉ (vertical), corda reta à esquerda, curva à direita, com uma flecha encaixada opcional.
1. Arco Composto — madeira marrom (#c89a5a), pontas reforçadas de chifre, empunhadura de couro.
2. Arco Élfico (lendário) — madeira verde-clara (#9aff8a) com folhas entalhadas nas pontas, corda prateada.
3. Arco Celestial (épico) — arco branco e azul-claro (#a0e8ff) com asas nas pontas, gema azul na empunhadura, aura azul.
4. Arco da Tempestade (mítico) — arco azul-elétrico (#7ae0ff) com pequenos raios saindo das pontas, nuvem estilizada na empunhadura.
```

## Folha 4 — Cajados e cetros (6 armas, 4 colunas x 2 linhas)

```
[BLOCO DE ESTILO]
Cajados na diagonal de 45 graus, pedra/gema no topo (em cima à direita) bem grande e brilhante.
Linha 1:
1. Cajado de Carvalho — madeira natural com nó, cristal azul claro (#9fd0ff) preso por raízes.
2. Cetro das Estrelas — cetro curto dourado com estrela roxa (#d070ff) no topo.
3. Cajado Arcanista (lendário) — madeira escura com anéis de prata, orbe azul (#7ad8ff) flutuando entre duas garras.
4. Cajado Astral (épico) — haste branca e dourada em espiral, lua crescente lilás (#c8a0ff) com estrelas pequenas.
Linha 2:
5. Cajado de Ossos (raro) — haste de ossos (#e8e0c8) amarrados, crânio pequeno no topo com olhos verdes.
6. Cetro do Eclipse (mítico) — cetro escuro com disco de eclipse roxo (#b070ff), anel de luz em volta.
```

## Folha 5 — Maças, martelos, machados e espadão comum (6 armas, 4 colunas x 2 linhas)

```
[BLOCO DE ESTILO]
1. Martelo da Aurora (épico, uma mão) — martelo de guerra dourado-claro (#ffe9a0), cabeça com sol entalhado, brilho suave.
2. Martelo dos Titãs (mítico, duas mãos) — marreta enorme de pedra e bronze laranja (#ffa030), runas brilhando.
3. Machado do Minotauro (raro, duas mãos) — machado de duas lâminas, ferro bruto marrom (#a87a4a), cabo grosso com couro.
4. Foice do Bafome (rara, duas mãos) — foice curta vermelho-escura (#9a3a4a), lâmina com chifres, cabo preto.
Linha 2:
5. Maça de Ferro (comum, uma mão) — cabo de madeira curto, cabeça redonda de ferro (#c8ccd4) com 4 cravos.
6. Espadão de Ferro (comum, duas mãos) — espada larga e simples de ferro (#c8ccd4), cabo longo enrolado em couro, guarda reta grossa.
```

## Depois de gerar

- Salve cada folha em `sprites/armas/` (ex.: `armas-lancas.png`).
- Peça para recortar: cada célula vira um PNG com fundo transparente, contorno #16101c conferido,
  e uma versão de 48 x 48 px (o jogo mostra os ícones em 24 x 24, na resolução 2x).
- As armas comuns vêm em cores neutras; no jogo cada item ainda pode receber a cor (tint) dele.
