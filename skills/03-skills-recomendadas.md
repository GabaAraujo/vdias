# 3. Skills recomendadas

Pesquisa feita em 27/12/2026. Fontes: [documentação de Agent Skills](https://cursor.com/docs/skills), [especificação agentskills.io](https://agentskills.io/specification), [skills.sh](https://www.skills.sh), repositórios GitHub oficiais e skills já presentes nesta instalação.

**Instalação feita em 27/12/2026** no ambiente de testes deste repositório. As seis skills do pacote mínimo estão em `.cursor/skills/`. A pasta `skills/` continua sendo só a auditoria.

## 3.0 Instalação neste ambiente de testes

Cópia manual dos repositórios oficiais, porque Node/`npx` não estão neste ambiente. Nenhum pacote npm, Playwright, axe ou pa11y foi instalado. O frontend, o Hosting e o `/exec` não foram alterados.

| Skill | Destino | Fonte | Commit |
|---|---|---|---|
| `web-design-guidelines` | `.cursor/skills/web-design-guidelines/` | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) | `18e8440f8e9eebe072fe1617bf19af957e942a97` |
| `accessibility-engineering` | `.cursor/skills/accessibility-engineering/` | [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) | `702dac3bb2282d8c88c003acb15070e21331cd08` |
| `frontend-design` | `.cursor/skills/frontend-design/` | [anthropics/skills](https://github.com/anthropics/skills) | `719bc4d770751e89b8937629f83a2f87bcdef070` |
| `frontend-ui-engineering` | `.cursor/skills/frontend-ui-engineering/` | [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) | `702dac3bb2282d8c88c003acb15070e21331cd08` |
| `webapp-testing` | `.cursor/skills/webapp-testing/` | [anthropics/skills](https://github.com/anthropics/skills) | `719bc4d770751e89b8937629f83a2f87bcdef070` |
| `performance-optimization` | `.cursor/skills/performance-optimization/` | [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) | `702dac3bb2282d8c88c003acb15070e21331cd08` |

Cada pasta tem `SKILL.md` com `name` e `description`. Referências, licenças e scripts oficiais foram copiados junto. Scripts de auditoria só rodam com autorização extra, porque baixam ferramentas.

Skills React, Tailwind e `code-review-and-quality` ficaram de fora, conforme o pacote mínimo.

## 3.1 Recursos já disponíveis localmente

As skills de projeto agora estão em `.cursor/skills/`. Não há cópia duplicada em `.agents/skills/`.

Skills internas desta instalação, úteis depois da aprovação:

| Nome | Fonte | Objetivo | Compatível com Cursor | Benefício para V.DIAS | Instalação | Conflito | Prioridade |
|---|---|---|---|---|---|---|---|
| `review-bugbot` | Skill interna (`/review-bugbot`) | Revisão de bugs em diffs | Sim, já instalada | Pegar regressão ao mexer no runtime | Já disponível | Sobreõe revisão manual | P1, na implementação |
| `review-security` | Skill interna (`/review-security`) | Revisão de segurança | Sim, já instalada | Sessão, PIN, dados de saúde | Já disponível | Nenhuma com UI | P1, na implementação |
| `create-skill` | Skill interna | Criar `SKILL.md` | Sim | Futura skill própria V.DIAS (tokens, ginásio, LGPD) | Já disponível | Nenhuma | P2 |
| `canvas` | Skill interna | Artefato visual ao lado do chat | Sim | Revisar auditoria e QA | Já disponível | Nenhuma | P2 |

A documentação atual descreve diretórios `.agents/skills/`, `.cursor/skills/`, `~/.agents/skills/` e `~/.cursor/skills/`. Também há leitura de compatibilidade em `.claude/skills/` e `.codex/skills/`.

## 3.2 Como instalar (referência)

Três caminhos verificados:

1. **Cópia manual** para `.cursor/skills/<nome>/SKILL.md` ou `.agents/skills/<nome>/SKILL.md`, conforme a [documentação de skills](https://cursor.com/docs/skills).
2. **CLI `skills`**: `npx skills add <owner/repo> --skill <nome>`. A [referência da CLI](https://www.skills.sh/docs/cli) e o [repositório vercel-labs/skills](https://github.com/vercel-labs/skills) documentam `-a cursor`, `--list` e `-g`. Node.js >= 22.20. A CLI envia telemetria anônima; `DISABLE_TELEMETRY=1` desliga.
3. **Guia Cursor do repositório addyosmani**: clonar e `rsync` para `.cursor/skills/`, descrito em [docs/cursor-setup.md](https://github.com/addyosmani/agent-skills/blob/main/docs/cursor-setup.md).

A documentação de skills também diz que importar um repositório GitHub pelo Customize exige empacotar plugin/marketplace. Por isso a CLI ou a cópia manual são os caminhos mais diretos.

Antes de instalar: ler o `SKILL.md`, conferir scripts e licença.

## 3.3 Skills externas verificadas

### frontend-design

1. **Nome:** `frontend-design`
2. **Fonte:** [anthropics/skills](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md) · listada em [skills.sh/anthropics/skills](https://www.skills.sh/anthropics/skills)
3. **Objetivo:** direção visual deliberada, tipografia, paleta e crítica contra UI genérica
4. **Cursor:** formato `SKILL.md` padrão; instalável pela CLI
5. **V.DIAS:** ajuda a preservar preto/dourado sem cair em template de academia genérico
6. **Instalação verificada na listagem skills.sh:** `npx skills add anthropics/skills --skill frontend-design`
7. **Conflito:** pede risco estético e pode sugerir fonte display; a V.DIAS deve manter system-ui ou uma família sóbria. Sobreõe `frontend-ui-engineering` na parte visual
8. **Prioridade:** P1, depois da aprovação do redesign

### web-design-guidelines

1. **Nome:** `web-design-guidelines`
2. **Fonte:** [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines)
3. **Objetivo:** revisar UI contra diretrizes de acessibilidade, foco, formulário, motion, toque e performance
4. **Cursor:** sim
5. **V.DIAS:** checklist objetivo para o painel vanilla, independente de React
6. **Instalação:** `npx skills add vercel-labs/agent-skills --skill web-design-guidelines`
7. **Conflito:** sobreõe `accessibility-engineering` e `frontend-ui-engineering`. Usar uma como auditoria e outra como construção
8. **Prioridade:** P0/P1 na fase de implementação

### frontend-ui-engineering

1. **Nome:** `frontend-ui-engineering`
2. **Fonte:** [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills/blob/main/skills/frontend-ui-engineering/SKILL.md)
3. **Objetivo:** UI de produção, design system, responsivo, WCAG, estados vazios
4. **Cursor:** o README oficial descreve instalação em `.cursor/skills/`
5. **V.DIAS:** reforça tokens semânticos, hierarquia e mobile-first. Os exemplos são React; o agente precisa adaptar para HTML/CSS/JS vanilla
6. **Instalação (README):** `npx skills add addyosmani/agent-skills --skill frontend-ui-engineering`  
   Alternativa documentada: `rsync` do clone para `.cursor/skills/`
7. **Conflito:** exemplos `tsx` podem induzir reescrita em React. A skill manda verificar com as ferramentas que o projeto já tem
8. **Prioridade:** P1

### accessibility-engineering

1. **Nome:** `accessibility-engineering`
2. **Fonte:** [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills/blob/main/skills/accessibility-engineering/SKILL.md)
3. **Objetivo:** auditoria WCAG 2.2 AA com axe-core, pa11y, teclado e leitor de tela
4. **Cursor:** sim
5. **V.DIAS:** fecha zoom bloqueado, foco, alvos de toque e contraste
6. **Instalação:** `npx skills add addyosmani/agent-skills --skill accessibility-engineering`  
   Os comandos `npx @axe-core/cli` e `npx pa11y` só devem rodar com autorização, porque baixam pacotes
7. **Conflito:** sobreõe `web-design-guidelines`. Não usar para inventar componentes novos
8. **Prioridade:** P1

### performance-optimization

1. **Nome:** `performance-optimization`
2. **Fonte:** [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills/blob/main/skills/performance-optimization/SKILL.md)
3. **Objetivo:** medir antes de otimizar; metas LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1
4. **Cursor:** sim
5. **V.DIAS:** impede “otimizar” o monolito sem baseline. Os trechos React da skill não se aplicam
6. **Instalação:** `npx skills add addyosmani/agent-skills --skill performance-optimization`
7. **Conflito:** pode sugerir `web-vitals` ou Lighthouse CI, dependências novas. Só com aprovação
8. **Prioridade:** P1, depois de um baseline medido

### webapp-testing

1. **Nome:** `webapp-testing`
2. **Fonte:** [anthropics/skills](https://github.com/anthropics/skills/blob/main/skills/webapp-testing/SKILL.md)
3. **Objetivo:** testar app local com Playwright, screenshots e logs
4. **Cursor:** sim
5. **V.DIAS:** validar rotas visuais, botões e viewports 320–1440 no Hosting de teste
6. **Instalação:** `npx skills add anthropics/skills --skill webapp-testing`  
   Exige Python e Playwright no ambiente; isso é dependência de teste, não do app
7. **Conflito:** os exemplos assumem `npm run dev`. Aqui o servidor é `scripts/servir_teste.py` ou `python3 -m http.server`
8. **Prioridade:** P1 na validação

### code-review-and-quality

1. **Nome:** `code-review-and-quality`
2. **Fonte:** [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills/blob/main/skills/code-review-and-quality/SKILL.md)
3. **Objetivo:** revisão em eixos de qualidade antes de integrar
4. **Cursor:** sim
5. **V.DIAS:** segura mudanças no runtime de 11 mil linhas
6. **Instalação:** `npx skills add addyosmani/agent-skills --skill code-review-and-quality`
7. **Conflito:** sobreõe `/review-bugbot`. Usar Bugbot para bug e esta skill para qualidade geral, ou só uma
8. **Prioridade:** P2

### vercel-react-best-practices

1. **Nome:** `vercel-react-best-practices`
2. **Fonte:** [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/blob/main/skills/react-best-practices/SKILL.md)
3. **Objetivo:** performance React/Next.js
4. **Cursor:** sim
5. **V.DIAS:** **incompatível com a stack atual**. Não há React
6. **Instalação:** `npx skills add vercel-labs/agent-skills --skill vercel-react-best-practices`
7. **Conflito:** induziria migração de framework, contra a regra de trabalhar na stack existente
8. **Prioridade:** não adotar agora

### vercel-composition-patterns

1. **Nome:** `vercel-composition-patterns`
2. **Fonte:** [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/blob/main/skills/composition-patterns/SKILL.md)
3. **Objetivo:** composição de componentes React
4. **Cursor:** sim
5. **V.DIAS:** incompatível enquanto o frontend for vanilla
6. **Instalação:** `npx skills add vercel-labs/agent-skills --skill vercel-composition-patterns`
7. **Conflito:** mesmo risco de reescrita
8. **Prioridade:** não adotar agora

## 3.4 Tailwind CSS

Não há skill oficial da Tailwind Labs. Pedidos públicos: [discussão 19594](https://github.com/tailwindlabs/tailwindcss/discussions/19594) e [discussão 20537](https://github.com/tailwindlabs/tailwindcss/discussions/20537).

O projeto **não usa Tailwind**. Skills comunitárias como [Lombiq/Tailwind-Agent-Skills](https://github.com/Lombiq/Tailwind-Agent-Skills) só fariam sentido se a stack mudasse. **Não recomendar instalação.**

## 3.5 React e Next.js

Não se aplicam. Qualquer skill React fica fora até uma decisão explícita de troca de stack.

## 3.6 Skills comunitárias vistas em skills.sh

Apareceram `frontend-guidelines`, `a11y` e clones de `web-design-guidelines`. São de terceiros, com sobreposição alta. Preferir as fontes Anthropic, Vercel e Addy Osmani, cujo `SKILL.md` foi lido nesta pesquisa.

## 3.7 Pacote mínimo (instalado neste ambiente de testes)

Ordem de uso, uma de cada vez:

1. `web-design-guidelines` — auditoria contínua da UI vanilla
2. `accessibility-engineering` — WCAG 2.2 AA
3. `frontend-design` — identidade V.DIAS
4. `frontend-ui-engineering` — construção incremental, adaptada a HTML/CSS/JS
5. `webapp-testing` — QA visual e de fluxo no ambiente de teste
6. `performance-optimization` — só depois de medir CWV

Skill própria futura, **não criada nesta etapa**: `vdias-frontend`, com tokens, regras de academia, LGPD e proibição de dados fictícios em produção. Isso usaria a skill interna `create-skill`.

## 3.8 Conflitos gerais

- Muitas skills de UI repetem as mesmas regras de foco, contraste e motion. Instalar o pacote inteiro de um repositório infla o contexto.
- Skills React não devem entrar no repositório agora.
- Scripts de skill (Playwright, axe, sync de docs) não são o aplicativo. Instalá-los exige autorização separada da instalação da skill.
