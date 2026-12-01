# Prompt para as sprites do equipamento VESTIDO (chapéu, elmo, coroa, capa, armadura)

No jogo, o equipamento já aparece no herói: o chapéu/elmo fica na cabeça e a capa nas costas, virando
junto com o personagem (`src/gearVisual.ts`). Hoje ele usa o ícone do item como marcador. Com estas
sprites, o visual fica definitivo. Existem dois níveis; comece pelo **Nível 1** (simples e rápido).

Anexe como referência 1 folha de herói de `sprites/referencias/` (para o estilo e o tamanho da cabeça).

## Nível 1 — uma imagem por item, vestida (recomendado)

O jogo coloca a imagem no lugar certo (cabeça ou costas) em todos os quadros do herói.

```
Folha de EQUIPAMENTOS VESTÍVEIS para um RPG de ação 2D em pixel art de alta resolução, no MESMO estilo
das imagens de referência anexadas (personagens chibi: mesmo traço, contorno escuro #16101c de 2 a 3 px,
cores saturadas, sombreamento em 2 a 3 tons). Só os itens, SEM personagem.

Regras:
- Fundo BRANCO puro (#FFFFFF), liso, sem sombra, sem moldura, sem texto.
- Grade de células de 256 x 256 px, 4 colunas, sem linhas de grade desenhadas.
- Cada item desenhado COMO SE ESTIVESSE VESTIDO por um personagem chibi virado para a DIREITA
  (perfil 3/4), no tamanho da cabeça/corpo dos personagens da referência.
- CHAPÉUS, ELMOS, COROAS e TIARAS: a abertura onde entra a cabeça fica embaixo, centralizada,
  encostando na linha y = 190 da célula; largura de cerca de 150 px (a cabeça chibi tem ~140 px).
  Desenhe por dentro um vazio (sem cabeça), só o item.
- CAPAS e MANTOS: vistos de lado, presos no ombro: a gola fica em cima, centralizada, na linha
  y = 40 da célula; a capa cai até perto de y = 230, com leve movimento para trás (para a esquerda).
- Luz de cima à esquerda. Silhueta simples e legível em tamanho pequeno.
```

Itens (uma folha para a cabeça e outra para as capas):

**Cabeça (12):**
1. Gorro de Pano: gorro marrom-claro (#c8a070) de pano com dobra.
2. Elmo de Ferro: elmo fechado de ferro (#b8c4d4) com viseira em fenda.
3. Tiara Arcana: tiara fina prateada com gema roxa (#b07aff).
4. Chifres do Demônio: dois chifres curvos vermelho-escuros (#7a3a3a) presos numa faixa.
5. Coroa Real (lendária): coroa dourada (#ffd04a) com pedras.
6. Elmo Celestial (épico): elmo branco-azulado (#cfe8ff) com asas laterais.
7. Chapéu do Arquimago (épico): chapéu pontudo azul-violeta (#6a5ad8) com estrelas.
8. Elmo do Bastião (épico): elmo dourado (#ffe08a) robusto com crista.
9. Coroa do Abismo: coroa roxa escura (#8a3aff) com pontas irregulares.
10. Elmo Negro: elmo de aço escuro (#3a3a4a) com chifres curtos.
11. Chapéu de Cogumelo: chapéu de cogumelo vermelho (#d04a3a) com bolinhas brancas.
12. Coroa Ossária: coroa de ossos (#e8e0c8) com pequenos crânios.

**Capas (10):**
1. Capa de Viagem: marrom (#8a6a4a), simples, com capuz caído.
2. Capuz Sombrio: capa escura (#3a2a4a) com capuz.
3. Manto Rubi: vermelho (#b3262e) com borda dourada.
4. Capa da Valquíria (lendária): branca (#e8f0ff) com penas nas bordas.
5. Manto Estelar (épico): azul-noite (#6a7ad0) com estrelas brilhando.
6. Manto Infernal: vinho escuro (#5a1a2a) com pontas em chamas.
7. Capa de Seda Rubra: vermelha (#b02a1a) com teia desenhada.
8. Capa de Pele de Lobo: pele cinza (#8a96a8) com cabeça de lobo no ombro.
9. Véu Fantasma: véu translúcido azulado (#c8d0ff).
10. Manto das Almas: verde-escuro (#2a3a2a) com almas verdes fracas.

## Nível 2 — folhas completas por classe (visual perfeito, dá mais trabalho)

Uma camada animada que encaixa pixel a pixel no herói. Precisa de uma folha por item **para cada
herói** (as cabeças e poses variam), então use só nos itens mais importantes.

```
[anexe a folha do herói, ex.: hero-cavaleiro]
Usando a folha de sprites anexada como guia EXATO de posição, gere uma CAMADA DE SOBREPOSIÇÃO com o
mesmo tamanho total, a mesma grade (quadros de 320 x 256 px) e os mesmos quadros na mesma ordem
(parado 2, andando 4, ataque 1 a 3, ferido 1, morte 2). Em cada quadro desenhe SOMENTE o item
<NOME DO ITEM> (ex.: Elmo de Ferro) vestido no personagem, exatamente no lugar da cabeça/corpo dele
naquele quadro, acompanhando o balanço da caminhada e do ataque. NÃO desenhe o personagem.
Fundo BRANCO puro. Mesmo estilo e contorno (#16101c, 2 px) da referência.
```

## Depois de gerar

Mande as folhas para mim. Eu vou:
- recortar cada item;
- remover o fundo;
- conferir o contorno;
- registrar no jogo como `ov-<id do item>` (ex.: `ov-elmo`, `ov-manto-rubi`).

O código já usa automaticamente a imagem do item vestido (Nível 1) ou a folha completa (Nível 2) quando
ela existir, e o ícone como marcador enquanto isso.
