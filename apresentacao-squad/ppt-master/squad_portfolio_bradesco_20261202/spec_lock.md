<!-- ppt-master-schema: spec-lock/v1 -->
# Execution Lock

## canvas
- viewBox: 0 0 1280 720
- format: ppt169

## communication
- primary_language: pt-BR
- audience: O gestor direto da squad
- objective: Apresentar a squad, o portfólio e as dores que resolve e justificar o custo como investimento, para que o gestor entenda cada produto e veja o custo com payback curto, apoiando ou contratando a squad.
- core_message: Nossa esteira de automação reduz custo, risco e tempo de atendimento, e se paga em cerca de 4 meses.
- consumption_mode: balanced

## mode
- mode: custom
- mode_references: pyramid
- mode_behavior: Conclusão primeiro: a capa entrega a resposta (se paga em ~4 meses) e cada título é uma afirmação; sequência situação → dores → portfólio → benefícios → custo e retorno, com cada número contextualizado pela sua premissa e sem comparações inventadas.

## visual_style
- visual_style: custom
- visual_style_references: swiss-minimal
- visual_style_behavior: Grade suíça sobre campo branco: um plano vermelho Bradesco de altura total zoneia cada página (largo na capa, estreito nas internas), números heroicos em escala arquitetônica, cantos retos, réguas finas de peso único e muito espaço em branco; sem sombras, sem gradientes e sem ornamentos — o vermelho é zona ou pontuação e o vinho marca só o número de maior peso da página.

## colors
- background: #FFFFFF
- secondary_bg: #F6F6F8
- primary: #CC092F
- accent: #6E0F3D
- secondary_accent: #B8124F
- body_text: #1D1D1F
- secondary_text: #5C5C63
- divider: #E4E4E8
- positive: #0E7A4B

## typography
- font_family: "Segoe UI", sans-serif
- title_family: "Segoe UI", sans-serif
- body_family: "Segoe UI", sans-serif
- display_family: "Segoe UI", sans-serif
- body: 24
- title: 42
- subtitle: 30
- subheading: 26
- annotation: 18
- footnote: 14
- display: 80
- cover_title: 60

## icons
- library: tabler-outline
- stroke_width: 2
- inventory: tabler-outline/robot, tabler-outline/file-search, tabler-outline/route, tabler-outline/chart-line, tabler-outline/repeat, tabler-outline/alert-triangle, tabler-outline/clock, tabler-outline/eye-off, tabler-outline/coins, tabler-outline/user, tabler-outline/circle-check, tabler-outline/shield-check, tabler-outline/bolt, tabler-outline/mood-smile, tabler-outline/target, tabler-outline/trending-up, tabler-outline/arrow-right

## page_rhythm
- P01: anchor
- P02: dense
- P03: dense
- P04: dense
- P05: dense

## page_visualizations
- P05: table/metric_table

## pptx_structure
- mode: flat

## forbidden
- `mask`, `<style>`, `class`, external CSS, `<foreignObject>`, `textPath`, `@font-face`, `<animate*>`, `<set>`, `<script>` / event attributes, `<iframe>`
- HTML named entities in text; write typography as raw Unicode and escape XML reserved characters
