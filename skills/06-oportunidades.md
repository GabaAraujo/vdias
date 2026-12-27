# 6. Oportunidades não identificadas no pedido inicial

Classificação: impacto para o aluno, complexidade, dependência de backend, risco de usabilidade, prioridade.

Nada disto deve ser implementado automaticamente.

| Oportunidade | Impacto | Complexidade | Backend | Risco de UX | Prioridade |
|---|---|---|---|---|---|
| Banner “treino em andamento / retomar” | Alto | Baixa | Não, rascunho já existe | Baixo | P0/P1 |
| Modo um exercício por vez | Alto | Média | Não | Médio se esconder a lista sem volta | P1 |
| Timer de descanso persistente e visível fora do card | Alto | Baixa | Não | Baixo | P0 |
| Histórico de cargas no exercício atual | Alto | Média | Parcial, `ultimasCargas` já existe | Baixo | P1 |
| Recorde pessoal (maior carga / melhor volume) | Médio | Média | Provável leitura de histórico | Médio se virar cobrança | P2 |
| Feedback pós-treino em uma tela só | Médio | Baixa | Já há conclusão e mensagem | Baixo | P1 |
| RPE por série, não só no fim | Médio | Média | Contrato atual grava RPE do exercício | Médio, mais toques | P2 |
| Consistência (sequência de semanas) já existe na meta | Médio | Baixa | Já existe | Baixo | P1, só exibir melhor |
| Personalizar dashboard | Baixo | Média | Preferência local possível | Médio, esconde função | P2 |
| Onboarding de 1 passo | Médio | Baixa | Não | Baixo | P1 |
| Recomendação contextual (“faltam 2 sessões”) | Médio | Baixa | Meta já calcula `faltam` | Baixo | P1 |
| Próxima avaliação no dashboard | Médio | Média | Confirmar ação de listagem do aluno | Baixo | P2 |
| Comunicação in-app além do WhatsApp | Médio | Alta | Parcial, recado e feedback já existem | Médio | P2 |
| Lembrete local de treino | Médio | Média | Não para notificação local; push exigiria infra | Alto se pedir permissão cedo | P2 |
| Modo alto contraste / texto maior além do zoom | Médio | Baixa | Não | Baixo | P1 |
| Atalho de carga +/− com passo 0,5 / 1 / 2,5 | Alto | Baixa | Não | Baixo | P1 |
| Evitar registro duplicado com chave de idempotência visível | Alto | Média | Já há fila e trava `salvando` | Baixo | P1, reforçar UI |
| Check-in emocional opcional e mais rápido | Médio | Baixa | Ação atual já aceita “prefiro não responder” | Baixo | P1 |
| Foto de evolução no app do aluno | Baixo | Alta | Existe no fluxo do treinador, com consentimento | Alto, dado sensível | P2, só com LGPD explícita |
| Apple Health / wearables | Baixo agora | Alta | Sim, inexistente | Alto | Não priorizar |

## Dependências que precisam ser ditas antes de implementar

- **Duração estimada:** a prescrição de teste e o card atual mostram séries, reps, RPE, descanso e carga. Não há campo de duração total da sessão. Sem backend, a UI omite duração.
- **Objetivo do treino:** o cadastro do aluno tem `objetivo`; a sessão em si não tem um título além de semana/letra. Usar o objetivo do aluno ou o nome da sessão, sem inventar “Hipertrofia — peito”.
- **Notificações push:** o sino atual é do treinador. Aluno vê calendário e avisos. Push novo exige backend.
- **Recordes:** só com histórico real. Sem histórico, estado vazio.

## Product design — ciclo diário sugerido

1. Abrir o app e ver o treino de hoje em um toque.
2. Check-in curto, pulável.
3. Executar série → descanso → próxima.
4. Encerrar com resumo real (exercícios feitos, esforço, o que faltou).
5. Voltar ao dashboard com a meta atualizada.

Qualquer recurso novo entra nesse ciclo ou fica em “Mais”.
