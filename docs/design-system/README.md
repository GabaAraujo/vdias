# Design System V.DIAS

Fonte oficial de verdade para a interface. Toda tela nova consulta estes documentos, reutiliza os componentes existentes e consome os tokens em `frontend/css/vdias-ds.css`.

## Como ler

| Arquivo | Conteúdo |
|---|---|
| [foundations.md](foundations.md) | Filosofia, personalidade e princípios |
| [colors.md](colors.md) | Paleta e estados |
| [typography.md](typography.md) | Família, escala e hierarquia |
| [spacing.md](spacing.md) | Espaço, raio e toque |
| [components.md](components.md) | Componentes e estados |
| [navigation.md](navigation.md) | Navegação do aluno e do treinador |
| [responsive.md](responsive.md) | Breakpoints e comportamento |
| [accessibility.md](accessibility.md) | WCAG 2.2 AA no produto |
| [patterns.md](patterns.md) | Dashboard, treino, vazios e erros |

## Onde está o código

- Tokens e camada visual do aluno e do painel do treinador: `frontend/css/vdias-ds.css`
- Estilos históricos ainda ativos: `frontend/css/painel.css`
- Comportamento de apresentação do aluno: `frontend/js/15-aluno-ui.js`
- Motor de negócio: `frontend/js/01-runtime.js`

A pasta `hosting/public/` é gerada por `scripts/montar_hosting.py`. Edite `frontend/`, depois remonte.

## Regras de consistência

1. Preto e dourado permanecem a identidade.
2. Um único ouro de ação: `#FFC93C`.
3. O dourado marca ação e progresso. Superfícies e texto ficam neutros.
4. Uma ação principal por tela do aluno.
5. Dado ausente aparece como ausente. Duração da sessão só entra quando o backend enviar o valor.
6. Não introduzir framework, bundler ou biblioteca sem decisão explícita.

## Redesign do aluno e do treinador

Comece pelo [roteiro de validação](validacao.md). Os exemplos de interface usam a conta fictícia de teste. As telas de produção continuam no pacote do Apps Script até publicação autorizada.

| Camada | Responsabilidade |
|---|---|
| `frontend/html/index.html` | Estrutura das 25 telas, primeira visita, menus e diálogos |
| `frontend/js/15-aluno-ui.js` | Estado visual, navegação contextual, retomada e faixa de descanso |
| `frontend/js/01-runtime.js` | Prescrição, registros, cronômetro, cálculo da próxima sessão e eventos de interface |
| `frontend/js/12-calendario-aluno.js` | Agenda em texto e versão em imagem |
| `frontend/html/contrato.html` e `frontend/css/contrato.css` | Central de contratos, estilos de tela e impressão |

As regras persistentes ficam em `.cursor/rules/vdias-design-system.mdc` e `.cursor/rules/vdias-frontend.mdc`. A proposta anterior em `skills/` serve como registro de planejamento. Para manutenção, use os padrões desta pasta.
