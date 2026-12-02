<!-- ppt-master-schema: design-spec/v1 -->
# Squad Automação & Eficiência — Portfólio - Design Spec

## I. Project Information

| Item | Value |
| --- | --- |
| Project Name | squad_portfolio_bradesco |
| Canvas Format | ppt169 — PPT 16:9, 1280 × 720 |
| Page Count | 5 |
| Primary Language | pt-BR |
| Target Audience | O gestor direto da squad |
| Communication Intent | Apresentar a squad e o portfólio, mostrar que ela resolve dores reais da operação e justificar o custo como investimento com retorno. |
| Desired Audience Outcome | Entender o que cada produto entrega, reconhecer as próprias dores no portfólio e enxergar o custo como investimento com payback curto, para apoiar ou contratar a squad. |
| Core Message / Ask / Action | Nossa esteira de automação reduz custo, risco e tempo de atendimento, e se paga em cerca de 4 meses. |
| Delivery Context | Principal: apresentação ao vivo, com apresentador, em uma reunião de 15 a 20 minutos. Secundário: arquivo enviado depois para leitura. |
| Artifact Afterlife | Material de referência da squad, reaproveitado em outras reuniões e em pedidos de orçamento. |
| Reading Mode | balanced |
| Content Strategy | Balanced default (campo em branco): reorganizar a narrativa em ordem conclusão-primeiro mantendo todo o conteúdo da fonte. |
| Design Style | Direção A — Resposta primeiro: custom pyramid + custom swiss-minimal sobre a identidade Bradesco |
| AI Image Acquisition Path | not applicable (image usage: none) |
| Generation Mode | continuous |
| Spec Refinement | disabled |
| Speaker Notes | enabled — final Stage-2 proactive policy (confirmado sem alteração) |
| Custom Animations | disabled — final Stage-2 proactive policy (confirmado sem alteração) |
| Narration Audio | disabled — final Stage-2 proactive policy (confirmado sem alteração) |
| Created Date | 2026-12-02 |

## II. Canvas Specification

| Property | Value |
| --- | --- |
| Format | PPT 16:9 |
| Dimensions | 1280 × 720 |
| viewBox | `0 0 1280 720` |
| Margins | 64 px left/right, 56 px top, 48 px bottom |
| Content Area | x 64–1216, y 56–672 |

## III. Visual Theme

### Theme Style

- **Mode**: custom
- **Mode References**: pyramid
- **Mode Behavior**: Conclusão primeiro: a capa já entrega a resposta (a esteira se paga em ~4 meses) e cada título de página é uma afirmação, não um rótulo; a sequência segue situação → complicação (dores) → resposta (portfólio) → evidência (benefícios) → decisão (custo e retorno), com cada número contextualizado pela sua premissa e sem comparações inventadas.
- **Visual style**: custom
- **Visual Style References**: swiss-minimal
- **Visual Style Behavior**: Grade suíça sobre campo branco: um plano vermelho Bradesco de altura total zoneia cada página (largo na capa, estreito nas páginas internas), números heroicos em escala arquitetônica, cantos retos, réguas finas de peso único e muito espaço em branco; sem sombras, sem gradientes e sem ornamentos — o vermelho aparece como zona ou pontuação, nunca como decoração, e o vinho só marca o número de maior peso da página.
- **Theme**: Identidade Bradesco (vermelho institucional) aplicada com rigor suíço; motivo recorrente: a coluna vermelha de altura total que carrega o número da página e o rótulo da seção, estreitando-se da capa para as páginas internas.
- **Tone**: Executivo, direto, confiante, sóbrio.

### Color Scheme

| Role | HEX | Purpose |
| --- | --- | --- |
| Background | #FFFFFF | Campo principal de todas as páginas |
| Secondary background | #F6F6F8 | Painéis de apoio e faixas de evidência |
| Primary | #CC092F | Vermelho Bradesco: coluna-zona, réguas de destaque, números heroicos |
| Accent | #6E0F3D | Vinho: número de maior peso da página e linha de total |
| Secondary accent | #B8124F | Magenta: marcadores pequenos e kickers secundários |
| Body text | #1D1D1F | Títulos e texto |
| Secondary text | #5C5C63 | Legendas, descrições, notas de rodapé |
| Divider | #E4E4E8 | Réguas finas e divisores |
| Positive | #0E7A4B | Marca de "resolvido" nas dores e status positivos |

## IV. Typography System

### Font Plan

| Role | Character (Reference) | Primary | English if non-English | Fallback tail |
| --- | --- | --- | --- | --- |
| Title | Neo-grotesca humanista, peso semibold/bold (substituta da Bradesco Sans) | Segoe UI | Segoe UI | sans-serif |
| Body | Neo-grotesca humanista, peso regular | Segoe UI | Segoe UI | sans-serif |
| Display | Mesma família em bold para números heroicos | Segoe UI | Segoe UI | sans-serif |

- **Typography upgrade (Reference)**: Bradesco Sans em todos os papéis quando a fonte estiver instalada no PowerPoint de destino.
- **Title stack**: "Segoe UI", sans-serif
- **Body stack**: "Segoe UI", sans-serif
- **Display stack**: "Segoe UI", sans-serif
- **Role rationale**: Display declara a família dos números heroicos (KPIs, payback) para que fiquem na mesma família do título.

### Font Size Hierarchy

| Purpose | Anchor Size (px) |
| --- | ---: |
| Body | 24 |
| Title | 42 |
| Subtitle | 30 |
| Subheading | 26 |
| Annotation | 18 |
| Footnote | 14 |
| Display | 80 |
| Cover title | 60 |

## V. Layout Principles

### Deck-wide Direction

- **Hierarchy direction**: Título-afirmação no topo à esquerda → número ou bloco de evidência dominante → apoio em grade; leitura em Z sobre colunas alinhadas.
- **Composition tendency**: Divisão assimétrica com conteúdo alinhado a um eixo; um plano vermelho de altura total zoneando a página; números heroicos em escala de pôster; grades de 2–4 colunas para unidades paralelas.
- **Cross-page continuity**: A coluna vermelha de altura total recorre em todas as páginas (larga na capa, estreita nas internas) carregando número da página e seção; réguas finas e alinhamento à esquerda constantes.
- **Spacing posture**: Aberto na capa; denso porém respirado nas páginas de evidência.
- **Spacing anchors**: page margin 64 px · block gap 32 px · column gutter 24 px · corner radius 0 px · body leading 34 px

## VI. Icon Usage Specification

- **Primary bundled library**: tabler-outline
- **Stroke Width**: 2

| Icon Path | Suitable Scenarios |
| --- | --- |
| icons/tabler-outline/robot.svg | |
| icons/tabler-outline/file-search.svg | |
| icons/tabler-outline/route.svg | |
| icons/tabler-outline/chart-line.svg | |
| icons/tabler-outline/repeat.svg | |
| icons/tabler-outline/alert-triangle.svg | |
| icons/tabler-outline/clock.svg | |
| icons/tabler-outline/eye-off.svg | |
| icons/tabler-outline/coins.svg | |
| icons/tabler-outline/user.svg | |
| icons/tabler-outline/circle-check.svg | |
| icons/tabler-outline/shield-check.svg | |
| icons/tabler-outline/bolt.svg | |
| icons/tabler-outline/mood-smile.svg | |
| icons/tabler-outline/target.svg | |
| icons/tabler-outline/trending-up.svg | |
| icons/tabler-outline/arrow-right.svg | |

## VII. Visualization Reference List

| Page | Family | Template | Usage |
| --- | --- | --- | --- |
| P05 | table | metric_table | Custo de cada produto (implantação, mensal, total do ano 1) com linha de total |

## VIII. Image Resource List

| Filename | Dimensions | Ratio | Purpose | Type | Image pattern | Crop Policy | Acquire Via | Status | Reference | text_policy | page_role |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |

## IX. Content Outline

### Part 1: Resposta

#### Slide 01 - Capa e objetivo

- **Audience move**: Gestor sem contexto da squad → sabe o objetivo da squad e já ouviu a resposta (se paga em ~4 meses).
- **Relationships**: objetivo da squad (parent) → três metas (membership, parallel); afirmação de payback como resposta ao objetivo (link)
- **Composition**: Plano vermelho largo à esquerda carregando o número heroico "4 meses" (payback); à direita, título-afirmação, objetivo e as três metas numeradas em lista alinhada.
- **Title**: Automação que se paga em 4 meses
- **Core message**: A squad automatiza a operação ponta a ponta e o investimento se paga em cerca de 4 meses.
- **Content**:
  - Kicker: Squad Automação & Eficiência · Portfólio de produtos
  - Objetivo: automatizar processos operacionais de ponta a ponta, reduzindo custo, risco e tempo de atendimento, com segurança e governança
  - Metas: 1 Escalar a operação sem escalar o custo / 2 Reduzir o risco operacional / 3 Dar visibilidade em tempo real
  - Hero: 4 meses — payback do investimento
- **Cover impact**: Hook binding = o número "4 meses" de payback como resposta antes de qualquer explicação; composição é Reference.
- **Data class**: scenario — payback de 4 meses (premissas de exemplo aceitas pelo usuário)

### Part 2: Complicação

#### Slide 02 - Dores que resolvemos

- **Audience move**: Gestor conhece a operação → reconhece seis dores concretas e vê que cada uma tem resposta.
- **Relationships**: seis dores (membership, parallel); cada dor → solução correspondente (contrast antes/depois, link 1:1)
- **Composition**: Grade 3 × 2 de pares dor → solução; ícone de dor e marca de resolvido em cada unidade; a coluna vermelha estreita à esquerda.
- **Title**: Seis dores manuais travam a operação — todas têm solução
- **Core message**: O trabalho manual gera retrabalho, risco, filas, cegueira, custo e dependência; a esteira resolve cada uma.
- **Content**:
  - Retrabalho manual: equipes redigitando dados entre sistemas → robôs integram os sistemas e eliminam a redigitação
  - Erros e risco operacional: falhas de digitação e conferência geram perdas e apontamentos → validação automática com trilha de auditoria
  - Filas e SLA estourado: picos criam backlog e atraso → execução 24×7 e filas priorizadas por criticidade
  - Falta de visibilidade: problema descoberto só quando o cliente reclama → painel em tempo real com alerta antes do SLA vencer
  - Custo alto por transação: cada novo volume exige mais pessoas e horas extras → custo marginal próximo de zero por transação
  - Dependência de pessoas-chave: conhecimento concentrado em poucos → processo documentado e versionado no orquestrador

### Part 3: Resposta detalhada

#### Slide 03 - Portfólio de produtos

- **Audience move**: Gestor viu as dores → entende os quatro produtos e como formam uma esteira única.
- **Relationships**: quatro produtos (membership em uma esteira; order: RPA executa, Documentos lê e valida, Orquestrador encadeia, Painel monitora os três); cada produto → três capacidades (parent)
- **Composition**: Quatro colunas iguais em sequência com uma régua contínua conectando-as como esteira; nome do produto, descrição curta e três capacidades por coluna.
- **Title**: Quatro produtos formam uma esteira única de automação
- **Core message**: RPA, Documentos Inteligentes, Orquestrador e Painel se combinam para automatizar o processo do início ao fim.
- **Content**:
  - Robôs de Processo (RPA): tarefas repetitivas de back-office 24×7, sem intervenção humana · Cadastro e atualização / Conciliações / Integração com legados
  - Documentos Inteligentes: lê, classifica e valida documentos com OCR e IA · Extração de dados / Validação de regras / Detecção de fraude
  - Orquestrador de Fluxos: jornadas de aprovação ponta a ponta entre áreas e sistemas · Alçadas e aprovações / Filas priorizadas / Trilha de auditoria
  - Painel de Monitoramento: volumes, SLAs e exceções em tempo real · Alertas proativos / Indicadores de SLA / Gestão de exceções
- **Motion suggestion**: A coluna vermelha continua da página anterior (Morph candidate) — reforça a esteira como sequência.

### Part 4: Evidência

#### Slide 04 - Benefícios

- **Audience move**: Gestor entende a solução → vê os resultados medidos em quatro números e três ganhos qualitativos.
- **Relationships**: quatro KPIs (membership, parallel); três benefícios qualitativos (membership); KPIs como evidência dos benefícios (link)
- **Composition**: Faixa de quatro números heroicos separados por réguas verticais finas; abaixo, três benefícios em colunas com ícone.
- **Title**: Resultados mensuráveis desde o primeiro trimestre
- **Core message**: A automação corta 70% do tempo, libera 4 mil horas por mês, acerta 99,5% e entrega no mesmo dia.
- **Content**:
  - KPIs: −70% tempo de processamento (do recebimento à conclusão) · 4 mil h horas liberadas por mês (capacidade redirecionada) · 99,5% precisão (validações automáticas) · D+0 SLA de atendimento (concluído no mesmo dia)
  - Agilidade: novos fluxos publicados em semanas, com componentes reaproveitáveis entre áreas
  - Segurança e conformidade: trilha de auditoria completa, controle de acesso e aderência às políticas internas
  - Experiência do cliente: respostas mais rápidas e consistentes, com menos idas e vindas
- **Data class**: scenario — −70%, 4 mil h/mês, 99,5%, D+0 (valores de exemplo aceitos pelo usuário)

### Part 5: Decisão

#### Slide 05 - Custo e retorno

- **Audience move**: Gestor vê os resultados → enxerga o custo como investimento: R$ 1,63 mi no ano 1 contra R$ 2,88 mi de economia, payback em 4 meses.
- **Relationships**: quatro produtos × custos (membership; total = soma); economia anual vs custo do ano 1 (contrast); payback e ROI derivados (link)
- **Composition**: Tabela de custos à esquerda com linha de total em destaque; à direita, o número de economia anual dominante e três indicadores derivados (payback, ROI, ganho líquido); premissa em nota de rodapé.
- **Title**: R$ 1,63 mi no ano 1 que retornam R$ 2,88 mi por ano
- **Core message**: O investimento se paga em 4 meses e rende 77% de ROI no primeiro ano.
- **Content**:
  - Tabela: Robôs de Processo R$ 180 mil / R$ 25 mil / R$ 480 mil · Documentos Inteligentes R$ 240 mil / R$ 32 mil / R$ 624 mil · Orquestrador de Fluxos R$ 150 mil / R$ 18 mil / R$ 366 mil · Painel de Monitoramento R$ 60 mil / R$ 8 mil / R$ 156 mil · Total R$ 630 mil / R$ 83 mil / R$ 1,63 mi (colunas: Implantação / Mensal / Total ano 1)
  - Economia anual estimada: R$ 2,88 mi (R$ 240 mil por mês em capacidade liberada)
  - Payback: 4 meses · ROI ano 1: 77% · Ganho líquido: R$ 157 mil por mês
  - Premissa: 4 mil h/mês × R$ 60/h (custo hora carregado)
- **Visualization**: cost-table = table/metric_table (produtos × implantação, mensal, total ano 1, com linha de total)
- **Native-ready**: cost-table=yes
- **Closing impact**: Takeaway binding = "se paga em 4 meses, 77% de ROI no ano 1"; composição é Reference.
- **Data class**: scenario — todos os valores em R$, payback, ROI e ganho líquido (premissas de exemplo aceitas pelo usuário)

## X. Speaker Notes Requirements

- **Generation**: enabled
- **Filename**: match each SVG filename under `notes/`
- **Content**: Roteiro falado por página, conclusão primeiro e depois os fatos de apoio; usa apenas o conteúdo da fonte e as premissas declaradas.
- **Total duration**: 15 minutos (cerca de 3 minutos por página)
- **Notes style**: formal-conversacional, conclusão primeiro (registro pyramid)
- **Presentation purpose**: Apresentar a squad e o portfólio, mostrar que resolve dores reais e justificar o custo como investimento com retorno.
