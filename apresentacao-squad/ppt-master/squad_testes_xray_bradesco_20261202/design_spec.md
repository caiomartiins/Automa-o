<!-- ppt-master-schema: design-spec/v1 -->
# Squad de Automação de Testes — Framework e Xray - Design Spec

## I. Project Information

| Item | Value |
| --- | --- |
| Project Name | squad_testes_xray_bradesco |
| Canvas Format | ppt169 — PPT 16:9, 1280 × 720 |
| Page Count | 8 |
| Primary Language | pt-BR |
| Target Audience | Liderança de tecnologia e líderes das squads de desenvolvimento e qualidade: quem pode patrocinar o framework, adotar o framework e seguir a governança do Xray. |
| Communication Intent | Apresentar os dois produtos da squad. Primeiro o framework de automação de testes: por que existe, benefícios, agentes de IA com custo e consumo de tokens, e quantas pessoas usam. Depois o Xray: o que é e a governança que o time faz em cima dele. |
| Desired Audience Outcome | Entender o valor do framework e ver que os agentes de IA têm custo baixo e controlado, reconhecer a adoção atual, entender por que a governança do Xray importa e apoiar ou aderir aos dois. |
| Core Message / Ask / Action | O framework acelera os testes com agentes de IA a custo controlado, e a governança do Xray garante testes rastreáveis e confiáveis em todas as squads. |
| Delivery Context | Principal: apresentação ao vivo de 15 a 20 minutos. Secundário: arquivo enviado depois para leitura. |
| Artifact Afterlife | Material de referência da squad e apoio no onboarding de novas squads ao framework e ao Xray. |
| Reading Mode | balanced |
| Content Strategy | Balanced default (campo em branco): narrativa organizada livremente mantendo tudo o que o usuário pediu; números inventados autorizados pelo usuário. |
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
| Margins | 64 px right, content starts at x 104 after the 48 px rail; 56 px top, 48 px bottom |
| Content Area | x 104–1216, y 56–672 |

## III. Visual Theme

### Theme Style

- **Mode**: custom
- **Mode References**: pyramid
- **Mode Behavior**: Conclusão primeiro: a capa resume os dois produtos e cada título de página é uma afirmação com o resultado; a sequência vai do porquê do framework → benefícios → agentes de IA → custo dos agentes → adoção, e depois Xray (o que é) → governança, sempre com números contextualizados pela premissa e marcados como estimados.
- **Visual style**: custom
- **Visual Style References**: swiss-minimal
- **Visual Style Behavior**: Grade suíça sobre campo branco: um plano de cor de altura total zoneia cada página (largo na capa, faixa estreita nas internas), números heroicos em escala arquitetônica, cantos retos, réguas finas de peso único e muito espaço em branco; sem sombras, sem gradientes e sem ornamentos — o vermelho é zona ou pontuação e o vinho marca o número de maior peso.
- **Theme**: Identidade Bradesco aplicada com rigor suíço. Motivo recorrente: a faixa lateral de altura total carrega o número da página e identifica o produto — vermelho nas páginas do framework (P02–P06) e vinho nas páginas do Xray (P07–P08), marcando a virada de capítulo.
- **Tone**: Executivo, direto, confiante, sóbrio.

### Color Scheme

| Role | HEX | Purpose |
| --- | --- | --- |
| Background | #FFFFFF | Campo principal |
| Secondary background | #F6F6F8 | Coluna "com o framework", nós e faixas de apoio |
| Primary | #CC092F | Vermelho Bradesco: faixa do framework, planos, números heroicos, setas |
| Accent | #6E0F3D | Vinho: faixa do Xray e número de maior peso da página |
| Secondary accent | #B8124F | Magenta: marcadores pequenos |
| Body text | #1D1D1F | Títulos e texto |
| Secondary text | #5C5C63 | Legendas, descrições, notas |
| Divider | #E4E4E8 | Réguas finas |
| Positive | #0E7A4B | Marca de "resolvido" |

## IV. Typography System

### Font Plan

| Role | Character (Reference) | Primary | English if non-English | Fallback tail |
| --- | --- | --- | --- | --- |
| Title | Neo-grotesca humanista em negrito (substituta da Bradesco Sans) | Segoe UI | Segoe UI | sans-serif |
| Body | Neo-grotesca humanista regular | Segoe UI | Segoe UI | sans-serif |
| Display | Mesma família em negrito para números heroicos | Segoe UI | Segoe UI | sans-serif |

- **Typography upgrade (Reference)**: Bradesco Sans em todos os papéis quando instalada no PowerPoint de destino.
- **Title stack**: "Segoe UI", sans-serif
- **Body stack**: "Segoe UI", sans-serif
- **Display stack**: "Segoe UI", sans-serif
- **Role rationale**: Display declara a família dos números heroicos para ficarem na família do título.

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

- **Hierarchy direction**: Kicker do produto → título-afirmação → bloco de evidência dominante → apoio em grade; leitura em Z sobre colunas alinhadas.
- **Composition tendency**: Divisão assimétrica com conteúdo alinhado à esquerda; plano de cor de altura total; números heroicos em escala de pôster; grades de 3–4 colunas para unidades paralelas.
- **Cross-page continuity**: Faixa lateral de altura total com o número da página (vermelho no framework, vinho no Xray); kicker indicando o produto; réguas finas e alinhamento à esquerda constantes.
- **Spacing posture**: Aberto na capa; denso porém respirado nas páginas de evidência.
- **Spacing anchors**: page margin 64 px · block gap 32 px · column gutter 24 px · corner radius 0 px · body leading 34 px

## VI. Icon Usage Specification

- **Primary bundled library**: tabler-outline
- **Stroke Width**: 2

| Icon Path | Suitable Scenarios |
| --- | --- |
| icons/tabler-outline/file-text.svg | |
| icons/tabler-outline/code.svg | |
| icons/tabler-outline/bug.svg | |
| icons/tabler-outline/wand.svg | |
| icons/tabler-outline/clock.svg | |
| icons/tabler-outline/copy.svg | |
| icons/tabler-outline/tool.svg | |
| icons/tabler-outline/file-search.svg | |
| icons/tabler-outline/circle-check.svg | |
| icons/tabler-outline/checklist.svg | |
| icons/tabler-outline/rocket.svg | |
| icons/tabler-outline/link.svg | |
| icons/tabler-outline/shield-check.svg | |
| icons/tabler-outline/users-group.svg | |
| icons/tabler-outline/list-check.svg | |
| icons/tabler-outline/template.svg | |
| icons/tabler-outline/lock.svg | |
| icons/tabler-outline/clipboard-check.svg | |
| icons/tabler-outline/chart-bar.svg | |
| icons/tabler-outline/school.svg | |
| icons/tabler-outline/coins.svg | |
| icons/tabler-outline/target.svg | |

## VII. Visualization Reference List

| Page | Family | Template | Usage |
| --- | --- | --- | --- |
| P05 | table | metric_table | Execuções, tokens e custo mensal por agente de IA, com linha de total |
| P06 | chart | line_chart | Crescimento de usuários ativos do framework por trimestre |

## VIII. Image Resource List

| Filename | Dimensions | Ratio | Purpose | Type | Image pattern | Crop Policy | Acquire Via | Status | Reference | text_policy | page_role |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |

## IX. Content Outline

### Part 1: Resposta

#### Slide 01 - Capa

- **Audience move**: Liderança sem contexto → sabe que a squad entrega dois produtos (framework de testes e governança do Xray) e vê o volume já automatizado.
- **Relationships**: squad (parent) → dois produtos (membership, order 01 → 02)
- **Composition**: Plano vermelho largo à esquerda com o número heroico "45 mil" testes por mês; à direita título-afirmação e os dois produtos numerados.
- **Title**: Testar mais rápido, com governança
- **Core message**: A squad entrega um framework de automação com IA e a governança do Xray.
- **Content**:
  - Kicker: Squad de Automação de Testes
  - Hero: 45 mil testes automatizados executados por mês (estimado)
  - 01 Framework de Automação de Testes: automação com agentes de IA, usada por 320 pessoas em 28 squads
  - 02 Governança do Xray: gestão de testes padronizada e rastreável dentro do Jira
- **Cover impact**: Hook binding = "45 mil testes automatizados por mês"; composição é Reference.
- **Data class**: scenario — 45 mil testes/mês, 320 pessoas, 28 squads

### Part 2: Framework de Automação de Testes

#### Slide 02 - Por que o framework existe

- **Audience move**: Liderança conhece o problema de forma vaga → reconhece cinco dores concretas e a resposta do framework para cada uma.
- **Relationships**: cinco dores (membership, parallel); cada dor → resposta do framework (contrast antes/depois, link 1:1)
- **Composition**: Matriz de linhas "dor | hoje → com o framework" com a coluna da resposta em campo cinza.
- **Title**: Testes manuais e scripts isolados atrasam cada release
- **Core message**: Sem o framework, cada release depende de execução manual, automação duplicada e diagnóstico lento.
- **Content**:
  - Regressão manual lenta: dias de execução manual a cada release → suíte automatizada roda no pipeline em horas
  - Scripts duplicados: cada squad cria e mantém a própria automação → um framework único, reutilizável por todas as squads
  - Manutenção cara: testes quebram a cada mudança de tela → agente de IA corrige seletores automaticamente
  - Falhas difíceis de diagnosticar: horas para descobrir por que o teste falhou → agente classifica a falha e sugere a causa
  - Evidências espalhadas: resultados em planilhas e prints soltos → execuções publicadas direto no Xray

#### Slide 03 - Benefícios do framework

- **Audience move**: Liderança viu as dores → vê os ganhos medidos em quatro números e três benefícios.
- **Relationships**: quatro KPIs (membership); cada KPI com seu antes (contrast); três benefícios qualitativos (membership)
- **Composition**: Faixa de quatro números heroicos separados por réguas verticais; abaixo três benefícios em colunas com ícone.
- **Title**: Regressão completa cai de 3 dias para 4 horas
- **Core message**: O framework reduz a regressão de 3 dias para 4 horas, eleva a cobertura e reduz defeitos em produção.
- **Content**:
  - KPIs: 4 h regressão completa (antes 3 dias manuais) · 68% cobertura automatizada (antes 25% dos casos de regressão) · −40% defeitos em produção (vs. ano anterior à adoção) · 2.400 h horas de teste manual poupadas por mês
  - Padrão único: mesma estrutura e boas práticas, com componentes reaproveitados entre squads
  - Integração com CI/CD: testes rodam a cada commit e barram versões com falha
  - Evidências no Xray: cada execução publica resultado e evidência direto no Xray
- **Data class**: scenario — 4 h, 3 dias, 68%, 25%, −40%, 2.400 h

#### Slide 04 - Agentes de IA

- **Audience move**: Liderança sabe que há IA → entende o que cada um dos quatro agentes faz em cada etapa do ciclo do teste e que um QA revisa tudo.
- **Relationships**: quatro etapas em sequência (order: especificar → automatizar → analisar → manter); cada etapa → um agente (parent) com sua entrega; revisão humana sobre todas as entregas (membership)
- **Composition**: Esteira de quatro etapas como setas encaixadas; uma coluna por agente abaixo; faixa final com a revisão do QA.
- **Title**: Quatro agentes de IA cobrem o ciclo de vida do teste
- **Core message**: Os agentes geram casos e scripts, analisam falhas e corrigem seletores, sempre com revisão de um QA.
- **Content**:
  - 01 Especificar — Gerador de casos: lê a história no Jira e propõe os casos de teste · Entrega: casos no Xray
  - 02 Automatizar — Gerador de scripts: transforma o caso em código no padrão do framework · Entrega: script para revisão
  - 03 Analisar — Analisador de falhas: classifica cada falha em defeito, ambiente ou script e sugere a causa · Entrega: diagnóstico no Xray
  - 04 Manter — Auto-correção de seletores: atualiza seletores quebrados e abre um pull request · Entrega: pull request
  - Toda entrega dos agentes passa pela revisão de um QA antes de ser usada
- **Motion suggestion**: A esteira de etapas é um candidato a Morph com nenhuma página anterior; sem continuidade.

#### Slide 05 - Custo e tokens dos agentes

- **Audience move**: Liderança teme custo de IA → vê que os quatro agentes custam R$ 6.300 por mês, R$ 0,28 por execução.
- **Relationships**: quatro agentes × execuções, tokens e custo (membership; total = soma); custo vs horas poupadas (contrast); indicadores derivados (link)
- **Composition**: Tabela à esquerda com linha de total; à direita plano vermelho com o custo mensal e três indicadores; mensagem final e premissa no rodapé.
- **Title**: Agentes de IA custam R$ 0,28 por execução
- **Core message**: Os quatro agentes consomem 63 milhões de tokens e custam R$ 6.300 por mês — R$ 2,63 por hora de teste poupada.
- **Content**:
  - Tabela (Agente / Execuções por mês / Tokens por mês / Custo por mês): Gerador de casos 6.000 / 18 mi / R$ 1.800 · Gerador de scripts 4.500 / 27 mi / R$ 2.700 · Analisador de falhas 9.000 / 13,5 mi / R$ 1.350 · Auto-correção 3.000 / 4,5 mi / R$ 450 · Total 22.500 / 63 mi / R$ 6.300
  - Custo total: R$ 6.300 por mês somando os quatro agentes
  - Indicadores: custo por execução R$ 0,28 · tokens por execução 2.800 · custo por hora poupada R$ 2,63
  - Mensagem: R$ 6.300 por mês para poupar 2.400 horas de teste manual
  - Premissa: R$ 100 por milhão de tokens (preço médio entre os modelos usados)
- **Visualization**: agents-cost-table = table/metric_table (agentes × execuções, tokens, custo, com linha de total)
- **Native-ready**: agents-cost-table=yes
- **Data class**: scenario — todas as execuções, tokens, custos e indicadores

#### Slide 06 - Quem usa o framework

- **Audience move**: Liderança vê o custo → vê a adoção: 320 pessoas em 28 squads, crescendo trimestre a trimestre.
- **Relationships**: usuários ativos ao longo de oito trimestres (order, value-driven); perfis que compõem os 320 (membership)
- **Composition**: Gráfico de linha dominante à esquerda; à direita números de apoio empilhados.
- **Title**: 320 pessoas em 28 squads já usam o framework
- **Core message**: A adoção cresceu de 25 para 320 usuários em dois anos e cobre 28 squads.
- **Content**:
  - Gráfico: usuários ativos por trimestre — T1/25 25 · T2/25 60 · T3/25 110 · T4/25 170 · T1/26 220 · T2/26 265 · T3/26 300 · T4/26 320
  - 28 squads usam o framework
  - 45 mil testes automatizados executados por mês
  - Perfis: 210 QAs · 95 desenvolvedores · 15 líderes técnicos
- **Visualization**: adoption-chart = chart/line_chart (usuários ativos por trimestre, oito pontos, rótulos de valor)
- **Native-ready**: adoption-chart=yes
- **Data class**: scenario — série de usuários, 28 squads, 45 mil testes, perfis

### Part 3: Xray

#### Slide 07 - Xray: o que é

- **Audience move**: Liderança conhece o Jira → entende o Xray como a gestão de testes dentro do Jira e a cadeia de rastreabilidade que ele cria.
- **Relationships**: requisito → caso de teste → execução → defeito (order, link); rastreabilidade nos dois sentidos ao longo da cadeia (link, exchange); três capacidades do Xray (membership)
- **Composition**: Parágrafo de definição; cadeia de quatro nós ligados por setas; seta dupla de rastreabilidade sob a cadeia; três capacidades em colunas.
- **Title**: O Xray coloca a gestão de testes dentro do Jira
- **Core message**: O Xray planeja, executa e rastreia testes manuais e automatizados no mesmo lugar das histórias.
- **Content**:
  - Definição: aplicativo de gestão de testes do Jira que planeja, executa e rastreia testes manuais e automatizados no mesmo lugar onde estão as histórias
  - Cadeia: Requisito (história no Jira que define o que entregar) → Caso de teste (o que e como validar cada requisito) → Execução (resultado manual ou vindo do framework) → Defeito (bug aberto a partir da falha)
  - Rastreabilidade ponta a ponta: do requisito ao defeito, nos dois sentidos
  - Capacidades: testes manuais e automatizados (resultados do framework entram pela integração com o pipeline) · cobertura de requisitos em tempo real · relatórios de qualidade por release

#### Slide 08 - Governança do Xray

- **Audience move**: Liderança entende o Xray → vê o trabalho de governança do time e seus resultados, e sai com a mensagem de que framework e governança juntos garantem testes confiáveis.
- **Relationships**: seis atividades de governança (membership); resultados da governança (link); framework + governança como conclusão (link)
- **Composition**: Grade 2 × 3 de atividades à esquerda; à direita plano vinho com casos governados e três indicadores; mensagem final na base.
- **Title**: Nossa governança mantém 94% dos casos no padrão
- **Core message**: O time padroniza, audita e apoia as squads no Xray, mantendo 94% dos casos no padrão e 86% dos requisitos cobertos.
- **Content**:
  - Padrões de cadastro: campos, nomenclatura e status iguais em todas as squads
  - Templates de casos: modelos prontos para casos manuais e automatizados
  - Projetos e permissões: criação de projetos e acessos com controle
  - Auditoria mensal: revisão da qualidade dos casos e das evidências
  - Dashboards de qualidade: cobertura e resultados por squad e por release
  - Treinamento e suporte: onboarding de novas squads e dúvidas do dia a dia
  - Números: 12.400 casos de teste governados em 28 squads · 86% dos requisitos com cobertura de teste · 94% dos casos dentro do padrão · 150 pessoas treinadas em 2026
  - Mensagem final: framework + governança, testes rápidos, rastreáveis e confiáveis
- **Closing impact**: Takeaway binding = "Framework + governança: testes rápidos, rastreáveis e confiáveis"; composição é Reference.
- **Data class**: scenario — 12.400, 28, 86%, 94%, 150

## X. Speaker Notes Requirements

- **Generation**: enabled
- **Filename**: match each SVG filename under `notes/`
- **Content**: Roteiro falado por página, conclusão primeiro e depois os fatos; usa só o conteúdo planejado e diz que os números são estimativas.
- **Total duration**: 18 minutos (cerca de 2 minutos por página)
- **Notes style**: formal-conversacional, conclusão primeiro (registro pyramid)
- **Presentation purpose**: Apresentar o framework de automação de testes e a governança do Xray para gerar apoio e adesão.
