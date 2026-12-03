# Prompt: personagem único que muda com as escolhas do jogador (paper doll)

A ideia: um só herói. O que ele veste e segura aparece nele (espada, escudo, lança, arco, cajado,
elmo, armadura, capa...). Para isso o herói é montado em CAMADAS, todas com a mesma grade de quadros:
corpo base + roupa + cabeça + capa + arma + escudo. O jogo empilha as camadas e troca cada uma
conforme o equipamento (o código de camadas já existe em `src/gearVisual.ts`).

## Padrão técnico (igual para TODAS as folhas)

| Item | Valor |
|---|---|
| Quadro | 320 x 256 px, personagem virado para a DIREITA |
| Altura | 196 px da cabeça aos pés (corpo base sem chapéu) |
| Pés | linha y = 244 em todos os quadros |
| Contorno | 2 px, cor #16101c |
| Fundo | BRANCO puro (#FFFFFF), sem sombra no chão |
| Quadros, nesta ordem (21) | parado 2 • andando 4 • ferido 1 • morte 2 • **corte** 3 (espada, espadão, maça) • **estocada** 3 (lança) • **arco** 3 (puxar e soltar) • **magia** 3 (cajado erguido e conjurando) |
| Grade | 7 colunas x 3 linhas, na ordem acima, sem linhas desenhadas |

As 4 famílias de ataque existem porque cada arma se move diferente; o jogo escolhe a família pela arma equipada.

## Passo 1 — o corpo base (gere primeiro e guarde como referência de tudo)

```
Folha de sprites de UM personagem chibi para RPG de ação 2D vista de cima, pixel art em alta resolução,
contorno escuro #16101c de 2 px, cores saturadas e sombreamento em 2 a 3 tons.
O personagem é o CORPO BASE para um sistema de equipamentos em camadas (paper doll):
jovem aventureiro de gênero neutro, pele média, cabelo curto castanho bem rente à cabeça (para caber elmo
e chapéu), camiseta simples cinza-clara sem mangas e calça curta cinza, pés descalços, MÃOS VAZIAS
(sem arma, sem escudo, sem capa, sem acessórios).
Fundo BRANCO puro. Personagem virado para a DIREITA. Mesmo tamanho em todos os quadros: 196 px de altura,
pés sempre na mesma linha. Grade de 7 colunas x 3 linhas, quadros de 320 x 256 px, nesta ordem:
parado 2, andando 4 (de lado), ferido 1, morte 2 (de joelhos, deitado),
ataque de CORTE 3 (braço da frente golpeando de cima para baixo, mão fechada como se segurasse um cabo),
ataque de ESTOCADA 3 (os dois braços empurrando para a frente, como se segurasse uma lança),
ataque de ARCO 3 (braço de trás puxando a corda, braço da frente esticado, depois soltando),
ataque de MAGIA 3 (braço da frente erguido como se segurasse um cajado, depois apontando).
A mão da frente sempre fechada em punho na posição do cabo da arma, para as armas encaixarem depois.
Nada cortado nas bordas. Sem texto.
```

## Passo 2 — cada camada, editando a folha base (o jeito que mais acerta o encaixe)

Use uma IA que **edita imagens** (Gemini, por exemplo): anexe a folha base do Passo 1 e peça só a mudança,
mantendo todo o resto igual. Depois eu comparo com a base, recorto a diferença e salvo como camada.

```
Edite a folha de sprites anexada. Mantenha EXATAMENTE as mesmas poses, posições, tamanho, grade,
contorno e fundo branco em todos os 21 quadros. A ÚNICA mudança: o personagem agora usa
<ITEM> (<descrição curta e cor>), acompanhando cada pose (andar, ferido, morte e os 4 ataques).
Não mude o rosto, o corpo nem nenhum outro detalhe.
```

Troque `<ITEM>` por cada peça abaixo (uma geração por peça):

**Armas (mão da frente)** — uma folha por tipo; as cores de cada arma do jogo saem com tint:
- espada de uma mão de ferro simples
- espadão de duas mãos de ferro (segurado com as duas mãos)
- lança longa de madeira com ponta de ferro
- arco de madeira marrom (com flecha nos quadros de arco)
- cajado de madeira com cristal azul no topo
- maça curta de ferro com cravos

**Escudo (mão de trás):** escudo redondo de madeira com borda de ferro, no braço de trás.

**Roupa / armadura (corpo)**: uma folha por estilo:
- túnica acolchoada marrom (tecido)
- gibão de couro de caçador verde-escuro
- cota de malha de ferro
- armadura de placas prateada
- manto longo de mago azul com capuz abaixado

**Cabeça:** gorro de pano • elmo de ferro com viseira • chapéu pontudo de mago • tiara prateada • coroa dourada.

**Capa (atrás do corpo):** capa vermelha presa nos ombros, balançando para trás.

**Botas:** botas de couro marrom.

## Passo 3 — evolução visual (o herói "cresce" com o jogador)

Para o herói parecer mais forte com o tempo, gere 3 níveis de acabamento da mesma peça
(ex.: armadura) e o jogo troca conforme a raridade:
- **comum:** ferro e tecido simples, poucas peças;
- **raro / lendário:** detalhes dourados, gemas e runas;
- **épico / mítico:** brilho mágico suave na cor do item (aura fina, sem fumaça grande).

Prompt de edição: "Mesma peça, versão LENDÁRIA: mesmas formas e encaixe, mas com detalhes dourados,
gemas e runas gravadas." (e o mesmo para ÉPICA, com brilho suave).

## Ordem das camadas no jogo (de trás para a frente)

capa → escudo (quando o braço de trás está atrás do corpo) → corpo base → botas → roupa → cabeça →
arma → efeitos. O arco e o escudo podem trocar de lado em alguns quadros; anote quais, se acontecer.

## Depois de gerar

Mande as folhas (corpo base primeiro). Eu:
- confiro o padrão (tamanho, linha dos pés, contorno);
- extraio cada camada pela diferença com a base;
- removo o fundo;
- registro no jogo, com as camadas trocando conforme o equipamento e a arma escolhendo a família de ataque.
