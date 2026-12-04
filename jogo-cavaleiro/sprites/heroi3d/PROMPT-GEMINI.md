# Pedido para o Gemini: herói 3D detalhado no Blender (em camadas)

Cole no Gemini a **SKILL** (parte 1) e depois o **PROMPT** (parte 2). Ele deve responder com um script
Python para o Blender. O script de referência que já funciona está em `sprites/heroi3d/heroi3d.py`
(anexe também, se o Gemini aceitar arquivos: ele mostra a estrutura esperada).

---

## PARTE 1 — SKILL (cole primeiro)

```
Você é um artista técnico sênior de Blender (Python bpy, Blender 4.x, modo sem tela: blender -b -P script.py).
Siga estas regras de produção (resumo das skills chibi-style, character-artist, pixel-art-style,
rendering, rigging e animation do pacote blender-skills, licença MIT):

ESTILO CHIBI
- Cabeça de 1/2 a 1/3 da altura total; corpo curto; mãos simplificadas (punho); olhos grandes.
- Silhueta legível em tamanho pequeno: formas grandes, poucos detalhes finos.

PERSONAGEM (character-artist)
- Bloquear proporções antes dos detalhes; peças separadas para tudo que é trocável
  (cabelo, roupas, armaduras, cabeça, armas, escudo, capa) — NUNCA juntar armadura com o corpo.
- Nomes: corpo e cada peça em coleções/camadas próprias.

PIXEL ART / LEITURA (pixel-art-style)
- Câmera ortográfica e ângulo fixo; paleta limitada; evitar triângulos finos que tremem;
  cel shading de 3 tons (escuro, médio, claro) e contorno escuro.

RENDER (rendering)
- Eevee para visual estilizado; fundo transparente (film_transparent); color management "Standard".
- Contorno: Freestyle (silhueta, bordas e vincos) cor #16101c.
- Materiais: Diffuse -> Shader to RGB -> ColorRamp CONSTANTE (3 tons) -> Multiply pela cor -> Emission.

RIG E ANIMAÇÃO (rigging, animation)
- Esqueleto simples de juntas (empties ou armature): raiz/quadril, tronco, cabeça, ombro/cotovelo/mão
  (dois lados), quadril/joelho (dois lados). Peças presas às juntas (parent).
- Poses com antecipação, arcos naturais e exagero do estilo; ciclos de andar legíveis.
```

---

## PARTE 2 — PROMPT DO PERSONAGEM (cole depois)

```
Escreva UM script Python para o Blender 4.x (sem tela) que crie um HERÓI CHIBI de RPG de ação 2D e
renderize suas CAMADAS como sprites, seguindo exatamente as especificações abaixo.

== PERSONAGEM (corpo base) ==
Jovem aventureiro(a) de fantasia, gênero neutro, uns 16 anos, estilo chibi fofo porém heroico
(como heróis de RPG de pixel art em alta resolução).
- Proporção: altura total 1,85 unidade; cabeça grande (~0,9 de altura, um pouco mais larga que alta).
- Rosto voltado para +X: olhos grandes ovais escuros com 2 brilhos brancos cada, sobrancelhas curtas
  e expressivas, bochechas rosadas, nariz mínimo, boca pequena com leve sorriso, orelhas pequenas.
- Pele: (1.0, 0.78, 0.62). Pescoço curto.
- Roupa base simples (fica por baixo das armaduras): camiseta sem mangas cinza-areia (0.82,0.8,0.72),
  bermuda azul-acinzentada (0.42,0.44,0.55), cinto fino de couro, botas de couro marrom (0.45,0.3,0.18)
  com cano dobrado e sola mais escura.
- Mãos em punho fechado (para segurar armas), braços curtos e roliços, pernas curtas.
- CABELO em camada SEPARADA "cabelo": castanho (0.5,0.28,0.12), volumoso, franja com 5 a 6 mechas
  pontudas caindo na testa, mechas maiores atrás e dos lados, uma mecha rebelde no topo (cowlick).

== PEÇAS (cada uma em sua camada, presas à junta certa) ==
Cores das peças CLARAS (quase brancas/cinza) — o jogo pinta cada item com a cor dele por cima.
Armas (presas à mão direita, a da frente; o arco à mão esquerda):
- "espada": lâmina reta com sulco central, guarda em cruz curvada, cabo com faixas, pomo redondo.
- "espadao": lâmina larga e longa de duas mãos, guarda grande, cabo longo, pomo pesado.
- "lanca": haste longa de madeira com anéis de metal, ponta em folha com aletas, fita perto da ponta.
- "maca": cabo curto com faixas, cabeça esférica com 8 cravos, ponta superior.
- "arco": arco recurvo de madeira com reforços nas pontas e corda fina (na mão esquerda, em pé).
- "cajado": haste de madeira torcida, garras no topo segurando um cristal facetado (icosfera),
  pequenas pedras orbitando.
Escudo "escudo" (antebraço esquerdo): redondo, madeira com aro e umbo de metal e 4 rebites.
Roupas/armaduras (casca um pouco maior que o corpo):
- "tunica": túnica acolchoada com costuras, gola em V e cinto largo.
- "couro": gibão de couro com tiras cruzadas no peito, ombreira simples de um lado, bolsinha no cinto.
- "malha": cota de malha até a coxa (textura de anéis sugerida por relevo), ombros cobertos.
- "placas": peitoral de placas com borda, ombreiras grandes arredondadas, faixas na cintura, coxais.
- "manto": manto de mago longo até os pés, mangas largas, capuz abaixado nas costas, faixa na cintura.
Cabeça (esconde o "cabelo" quando usada):
- "gorro": gorro de pano com dobra e pena pequena.
- "elmo": elmo aberto com domo, aro, protetor de nariz, proteção da nuca e crista curta.
- "chapeu": chapéu de mago pontudo com aba larga, ponta caída para trás e faixa.
- "coroa": coroa com 8 pontas e gemas na frente.
Capa "capa" (presa nos ombros, atrás): capa longa com gola, dobras verticais e barra ondulada,
balançando um pouco para trás ao andar.

== ESQUELETO E POSES (21 quadros) ==
Herói virado para +X. Juntas: root (quadril, z=0,62), torso, head, shR/elR/haR, shL/elL/haL,
hiR/knR, hiL/knL, cape. Gerar uma função de pose para cada quadro, nesta ordem e com estes nomes:
idle0, idle1 (respirar, leve balanço da cabeça),
walk0..walk3 (ciclo de andar: contato, passagem, contato oposto, passagem; braços opostos às pernas;
  leve sobe-e-desce; capa balançando),
hurt (tronco e cabeça para trás, braços erguidos de surpresa),
die0 (de joelhos, cabeça baixa), die1 (deitado de lado no chão),
corte0..corte2 (espada/espadão/maça: arma erguida atrás da cabeça -> golpe diagonal -> fim do golpe
  embaixo à frente; torso gira; antecipação clara),
estocada0..estocada2 (lança: recua com as duas mãos -> avança -> braços totalmente esticados à frente,
  corpo inclinado),
arco0..arco2 (braço esquerdo esticado à frente segurando o arco; braço direito puxa a corda até o
  rosto -> segura -> solta),
magia0..magia2 (cajado erguido acima da cabeça -> descendo -> apontado à frente; mão livre aberta).

== CÂMERA, LUZ E RENDER ==
- Câmera ORTOGRÁFICA, olhando para o ponto (0.05, 0, 0.95) a partir da direção (0.95, -0.8, 0.5)
  (vista 3/4 de cima, herói virado para a direita da tela); ortho_scale ~3,4.
- Luz: um sol vindo de cima e da frente-esquerda da tela (direção da luz (0.5, -0.9, 1.0)).
- Eevee, 480 x 384, film_transparent, color management Standard, Freestyle cor #16101c espessura 1,6.
- Materiais em cel shading de 3 tons (ver skill).

== CAMADAS E SAÍDA ==
Camadas: base, cabelo, espada, espadao, lanca, maca, arco, cajado, escudo, tunica, couro, malha,
placas, manto, gorro, elmo, chapeu, coroa, capa.
Para cada camada e cada quadro: mostrar SÓ a camada + o corpo base; quando a camada não for "base",
marcar os objetos do corpo base como holdout (obj.is_holdout = True) para recortar o que fica atrás.
Salvar em <pasta>/<camada>/<quadro>.png (a pasta vem de sys.argv depois de "--").
O script deve aceitar opcionalmente, depois de "--": pasta, lista de camadas e lista de quadros.

== QUALIDADE ==
- Modelar com subdivisão/bevel onde fizer sentido (cantos arredondados), sombreamento suave.
- Garantir que nenhuma peça atravesse o corpo de forma estranha nas 21 poses.
- Nada cortado fora do quadro em nenhuma pose (inclusive die1 e os ataques).
- Código organizado: helpers para material, peça, junta e pose; comentários curtos em português.
```

---

## Depois que o Gemini responder

Salve o script como `sprites/heroi3d/heroi3d.py` (ou me mande o texto). Eu rodo aqui:
`blender -b -P heroi3d.py -- <pasta>` e `python3 sprites/heroi3d/sheets.py <pasta> src/assets/heroi3d`,
confiro as folhas e publico o jogo com o herói novo.
