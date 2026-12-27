# 5. Melhorias prioritárias

Nenhuma destas melhorias foi implementada. A ordem abaixo é a proposta para depois da aprovação.

## P0 — problemas críticos

| ID | Melhoria | Por quê | Backend |
|---|---|---|---|
| P0.1 | Liberar zoom (`user-scalable` / `maximum-scale`) | WCAG 1.4.4; uso real no celular | Não |
| P0.2 | Dashboard responde as 5 perguntas com dados já existentes | Hoje o aluno caça informação em tiles | Não, salvo duração |
| P0.3 | CTA único: iniciar ou continuar o treino do dia | Ação principal diluída | Não |
| P0.4 | Não resetar o treino ao voltar de evolução/pagamento | `navigateTo` esconde `#vd83-workout` | Não |
| P0.5 | Persistir cronômetro de descanso | Reload perde o timer em memória | Não |
| P0.6 | Foco visível global e alvos ≥ 44 px nos controles de treino | Academia + teclado | Não |
| P0.7 | Toast e spinner anunciáveis | Feedback some para leitor de tela | Não |
| P0.8 | Estado vazio/erro honesto quando não há prescrição, meta ou recado | Evitar tela muda ou hero oculto | Não |
| P0.9 | Confirmar saída do modo treino sem perder rascunho | Rascunho existe; a UI não deixa isso claro | Não |

## P1 — alto impacto

| ID | Melhoria | Por quê | Backend |
|---|---|---|---|
| P1.1 | Tokens únicos e fim dos ouros paralelos | Consistência e manutenção | Não |
| P1.2 | Modo academia: exercício atual, série, descanso, próximo | Menos rolagem e menos toques | Não |
| P1.3 | Nav: Hoje / Treino / Evolução / Mais | Dieta e pagamento saem da disputa com o treino | Não |
| P1.4 | Mostrar “treino em andamento” no dashboard | Retomada hoje é invisível | Não |
| P1.5 | Recado e orientação no dashboard, com progressive disclosure | Pergunta 5 sem abrir tile | Já existe `vdTreinoLerRecado` e `orientacoesVD833` |
| P1.6 | Resumo de evolução com último indicador real | Sem inventar métrica | `historico` / evolução já existentes |
| P1.7 | Unificar cards, botões e empty states | Menos CSS de missão | Não |
| P1.8 | Contraste de `#666` e rodapé | WCAG AA | Não |
| P1.9 | `prefers-reduced-motion` completo | Spinner e pulso atuais | Não |
| P1.10 | Labels com `for` e `aria-current` na nav | Teclado e leitor de tela | Não |
| P1.11 | Tirar base64 do HTML crítico | Peso e cache | Não |
| P1.12 | Medir LCP/INP/CLS no Hosting de teste | Baseline antes de otimizar | Não |
| P1.13 | Skip link e ordem de foco por tela ativa | 25 telas no mesmo DOM | Não |

## P2 — refinamentos e futuro

| ID | Melhoria | Nota |
|---|---|---|
| P2.1 | Remover funções duplicadas do runtime | Só com testes de regressão |
| P2.2 | Separar CSS do aluno e do treinador sem mudar visual de uma vez | Depois dos tokens |
| P2.3 | Histórico de cargas e recordes pessoais na ficha do exercício | Dados de `ultimasCargas` / histórico |
| P2.4 | Feedback pós-treino mais claro | Já há card de conclusão |
| P2.5 | Onboarding em 1 tela, pulável | Reduz atrito |
| P2.6 | Personalizar ordem dos atalhos | Exige preferência local ou backend |
| P2.7 | Duração estimada da sessão | **Depende de dado que a prescrição atual não expõe** |
| P2.8 | Deep link por tela | Apps Script e Hosting tratam URL de jeitos diferentes |
| P2.9 | Skill interna `vdias-frontend` | Depois do design system estável |
| P2.10 | Alinhar Central de Contratos aos tokens | Fora do fluxo diário de treino |

## Fora de escopo até nova decisão

- Trocar para React, Next.js ou Tailwind
- Reescrever `01-runtime.js`
- Alterar PIN, sessão, contratos de API ou regras de registro
- Publicar no `/exec`
- Instalar skills ou bibliotecas
