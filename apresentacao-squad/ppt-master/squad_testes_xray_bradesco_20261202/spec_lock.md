<!-- ppt-master-schema: spec-lock/v1 -->
# Execution Lock

## canvas
- viewBox: 0 0 1280 720
- format: ppt169

## communication
- primary_language: pt-BR
- audience: Liderança de tecnologia e líderes das squads de desenvolvimento e qualidade
- objective: Apresentar o framework de automação de testes (porquê, benefícios, agentes de IA com custo e tokens, adoção) e a governança do Xray, para que a liderança veja valor e custo controlado e apoie ou adira aos dois.
- core_message: O framework acelera os testes com agentes de IA a custo controlado, e a governança do Xray garante testes rastreáveis e confiáveis em todas as squads.
- consumption_mode: balanced

## mode
- mode: custom
- mode_references: pyramid
- mode_behavior: Conclusão primeiro: cada título é uma afirmação com o resultado; sequência porquê → benefícios → agentes → custo → adoção do framework, depois Xray → governança, com números contextualizados pela premissa e marcados como estimados.

## visual_style
- visual_style: custom
- visual_style_references: swiss-minimal
- visual_style_behavior: Grade suíça sobre campo branco: um plano de cor de altura total zoneia cada página (largo na capa, faixa estreita nas internas, vermelho no framework e vinho no Xray), números heroicos em escala arquitetônica, cantos retos, réguas finas de peso único e muito espaço em branco; sem sombras, sem gradientes e sem ornamentos.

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
- inventory: tabler-outline/file-text, tabler-outline/code, tabler-outline/bug, tabler-outline/wand, tabler-outline/clock, tabler-outline/copy, tabler-outline/tool, tabler-outline/file-search, tabler-outline/circle-check, tabler-outline/checklist, tabler-outline/rocket, tabler-outline/link, tabler-outline/shield-check, tabler-outline/users-group, tabler-outline/list-check, tabler-outline/template, tabler-outline/lock, tabler-outline/clipboard-check, tabler-outline/chart-bar, tabler-outline/school, tabler-outline/coins, tabler-outline/target

## page_rhythm
- P01: anchor
- P02: dense
- P03: dense
- P04: dense
- P05: dense
- P06: dense
- P07: dense
- P08: dense

## page_visualizations
- P05: table/metric_table
- P06: chart/line_chart

## pptx_structure
- mode: flat

## forbidden
- `mask`, `<style>`, `class`, external CSS, `<foreignObject>`, `textPath`, `@font-face`, `<animate*>`, `<set>`, `<script>` / event attributes, `<iframe>`
- HTML named entities in text; write typography as raw Unicode and escape XML reserved characters
