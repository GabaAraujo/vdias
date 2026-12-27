# Acessibilidade

Referência: WCAG 2.2 AA.

## Implementado nesta fase

- Viewport sem `maximum-scale` e sem `user-scalable=no`
- Skip link para o conteúdo principal
- `:focus-visible` global
- Toast com `aria-live="polite"`
- Spinner com `role="status"`
- Nav do aluno com `aria-current`
- Controles de treino com altura mínima de 44 px nos inputs de carga e RPE
- `prefers-reduced-motion` desliga fade de tela, toast, estrela e pulso da marca
- Texto de apoio em `#B0B0B0` sobre `#070707`

## Labels e contraste

- Labels históricos de cadastro, pagamentos, catálogo, agenda e contratos receberam `for` ou passaram a envolver o controle.
- Buscas e arquivos sem rótulo visível ganharam `label` associado.
- Texto de apoio que usava `#666`, `#777` ou `#888` passou a `--text-muted` (`#B0B0B0`).

## Ainda pendente de auditoria completa

- axe-core e pa11y
- Leitor de tela

Não declarar conformidade WCAG até esses testes rodarem.

## Revisão do redesign

Anunciar rótulos de carga por série, manter o intervalo com `aria-live="off"` e usar um aviso de conexão separado. O erro de esforço deve revelar o exercício antes de mover o foco. Os painéis de ações e notificações usam `showModal()` e Escape. O calendário contém texto em HTML e a versão em imagem continua acessível.

Consultar a [matriz de validação](validacao.md). A inspeção da árvore de acessibilidade do Chrome não substitui a avaliação com leitor de tela.
