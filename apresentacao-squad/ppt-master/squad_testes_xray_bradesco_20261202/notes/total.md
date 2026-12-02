# 01_capa

A nossa squad entrega dois produtos com um mesmo objetivo: testar mais rápido e com governança. O primeiro é o framework de automação de testes, que já usa agentes de inteligência artificial e hoje atende trezentas e vinte pessoas em vinte e oito squads. O segundo é a governança do Xray, que mantém a gestão de testes padronizada e rastreável dentro do Jira. Para dar uma ideia de escala, estimamos cerca de quarenta e cinco mil testes automatizados executados por mês. Vou mostrar primeiro o framework e depois o Xray.

---

# 02_por_que_framework

O framework existe porque testes manuais e scripts isolados atrasavam cada release. A regressão manual levava dias a cada entrega, e agora a suíte automatizada roda no pipeline em horas. Cada squad criava e mantinha a própria automação, e hoje existe um framework único, reutilizável por todas. Os testes quebravam a cada mudança de tela; agora um agente de IA corrige os seletores automaticamente. Descobrir por que um teste falhou levava horas, e outro agente classifica a falha e sugere a causa. Por fim, as evidências ficavam espalhadas em planilhas e prints, e passaram a ser publicadas direto no Xray.

---

# 03_beneficios

O principal ganho é este: a regressão completa caiu de três dias para cerca de quatro horas. A cobertura automatizada subiu de vinte e cinco para sessenta e oito por cento dos casos de regressão, os defeitos em produção caíram em torno de quarenta por cento em relação ao ano anterior à adoção, e liberamos perto de duas mil e quatrocentas horas de teste manual por mês. Esses números são estimativas de referência. Além deles, o framework traz um padrão único entre as squads, com componentes reaproveitados; roda integrado ao CI/CD, a cada commit, barrando versões com falha; e publica resultado e evidência de cada execução direto no Xray.

---

# 04_agentes_ia

Quatro agentes de IA acompanham o ciclo de vida do teste. Na especificação, o gerador de casos lê a história no Jira e propõe os casos de teste, que vão para o Xray. Na automação, o gerador de scripts transforma cada caso em código no padrão do framework. Na análise, o analisador de falhas classifica cada falha como defeito, ambiente ou script e sugere a causa. E na manutenção, a auto-correção atualiza seletores quebrados e abre um pull request. Um ponto importante: toda entrega dos agentes passa pela revisão de um QA antes de ser usada.

---

# 05_custo_tokens

E quanto isso custa? Os quatro agentes custam cerca de vinte e oito centavos por execução. Somando tudo, são vinte e duas mil e quinhentas execuções e sessenta e três milhões de tokens por mês, o que dá seis mil e trezentos reais por mês. O gerador de scripts é o agente mais caro, porque gera mais código, e o analisador de falhas é o que mais roda. Em média, cada execução consome dois mil e oitocentos tokens. Comparando com o ganho, são seis mil e trezentos reais por mês para poupar duas mil e quatrocentas horas de teste manual, ou cerca de dois reais e sessenta e três centavos por hora poupada. Os valores são estimativas, considerando cem reais por milhão de tokens como preço médio entre os modelos usados.

---

# 06_adocao

A adoção acompanha esse resultado: hoje são trezentas e vinte pessoas em vinte e oito squads usando o framework. O crescimento foi contínuo, de vinte e cinco usuários no primeiro trimestre de dois mil e vinte e cinco para trezentos e vinte agora no último trimestre de dois mil e vinte e seis. Juntos, eles executam cerca de quarenta e cinco mil testes automatizados por mês. O perfil é majoritariamente de QAs, duzentos e dez, além de noventa e cinco desenvolvedores e quinze líderes técnicos. Também aqui os números são estimativas.

---

# 07_xray

Passando para o segundo produto: o Xray coloca a gestão de testes dentro do Jira. Ele planeja, executa e rastreia testes manuais e automatizados no mesmo lugar onde estão as histórias. A lógica é uma cadeia: o requisito, que é a história no Jira, gera casos de teste; os casos são executados, manualmente ou pelo framework; e as falhas viram defeitos. Com isso temos rastreabilidade de ponta a ponta, do requisito ao defeito e de volta. Na prática, os resultados do framework entram pela integração com o pipeline, a cobertura de cada requisito é atualizada a cada execução, e a qualidade de cada release fica visível em um só lugar.

---

# 08_governanca_xray

Para o Xray funcionar em escala, a nossa squad faz a governança, e ela mantém noventa e quatro por cento dos casos dentro do padrão. Definimos padrões de cadastro, com campos, nomenclatura e status iguais para todos; oferecemos templates de casos manuais e automatizados; cuidamos da criação de projetos e das permissões; fazemos uma auditoria mensal da qualidade dos casos e das evidências; mantemos painéis de cobertura e resultados por squad e por release; e capacitamos as squads, do onboarding ao suporte do dia a dia. Hoje são cerca de doze mil e quatrocentos casos governados em vinte e oito squads, oitenta e seis por cento dos requisitos com cobertura de teste e cento e cinquenta pessoas treinadas em dois mil e vinte e seis, tudo em valores estimados. A mensagem final é esta: framework mais governança significam testes rápidos, rastreáveis e confiáveis.
