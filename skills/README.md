# V.DIAS — Auditoria de frontend e proposta de redesign

**Data:** 27 de dezembro de 2026  
**Escopo:** cópia de trabalho em `frontend/` e Hosting de teste `https://projeto-vdias.web.app`  
**Produção de referência:** Index `R4.8.45-RC2`  
**Status:** diagnóstico e proposta. Nenhum código do aplicativo foi alterado. As seis skills do pacote mínimo foram instaladas neste ambiente de testes.

Esta pasta guarda a entrega da primeira etapa. Ela **não** é o diretório de Agent Skills do Cursor. As Agent Skills ficam em `.cursor/skills/`. O registro da instalação está em [03-skills-recomendadas.md](03-skills-recomendadas.md).

## Como ler

| Arquivo | Conteúdo |
|---|---|
| [01-diagnostico-frontend.md](01-diagnostico-frontend.md) | Stack, estrutura, componentes, navegação, padrões visuais, performance |
| [02-problemas-ux.md](02-problemas-ux.md) | Problemas de usabilidade, responsividade e acessibilidade |
| [03-skills-recomendadas.md](03-skills-recomendadas.md) | Skills verificadas, instalação, conflitos e prioridade |
| [04-arquitetura-visual.md](04-arquitetura-visual.md) | Design system proposto, tokens, navegação, hierarquia |
| [05-melhorias-prioritarias.md](05-melhorias-prioritarias.md) | P0, P1 e P2 |
| [06-oportunidades.md](06-oportunidades.md) | Recursos ainda não pedidos, classificados |
| [07-plano-implementacao.md](07-plano-implementacao.md) | Etapas pequenas, testáveis e reversíveis |
| [08-proposta-redesign.md](08-proposta-redesign.md) | Dashboard, treino na academia, decisões de produto |

## Limites desta etapa

- A interface publicada no Hosting de teste respondeu HTTP 200. A inspeção visual interativa no navegador desta sessão não ocorreu: as ferramentas de browser não estavam disponíveis.
- Core Web Vitals **não foram medidos**. Os números de performance abaixo vêm de tamanho de arquivo, estrutura e padrões de código.
- O `/exec` de produção não foi aberto com dados reais de alunos.
- Login e fluxos autenticados foram analisados no código e no contrato da API de teste, sem usar cadastros reais.

## Decisão pedida

As skills do pacote mínimo já estão neste ambiente de testes. Aguarde aprovação antes de:

1. Alterar HTML, CSS ou JavaScript
2. Introduzir framework, bundler ou biblioteca
3. Publicar qualquer mudança no `/exec` de produção
