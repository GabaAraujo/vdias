# Navegação

## Aluno

Quatro destinos, nesta ordem:

1. **Hoje** — dashboard
2. **Treino** — execução da sessão
3. **Evolução** — histórico e resultados
4. **Mais** — lista com dieta, calendário, pagamentos, plano, perfil, orientações, avaliações, frequência, WhatsApp e o planejamento completo

Pagamentos deixa de ocupar um destino diário e permanece acessível em Mais e em Meu plano.

Durante o treino no celular, a barra inferior some para liberar o polegar. Pausar e voltar continua no cabeçalho da sessão e no botão Hoje quando a barra reaparece em telas maiores.

`navigateTo('screen-aluno-plano')` restaura o painel em que o aluno estava (Hoje, Treino ou Mais), em vez de forçar sempre o Início.

## Treinador

O menu administrativo atual permanece. O painel usa os mesmos tokens de fundo, superfície, texto e ouro de ação (`#FFC93C`). A densidade continua maior que a do aluno.

## Home institucional

Continua sendo a porta de entrada, com área do aluno e área do treinador. Não é o dashboard diário.

## Agrupamento em Mais

| Grupo | Destinos |
|---|---|
| Minha rotina | Alimentação, Calendário e avisos, Orientações |
| Meu acompanhamento | Meus treinos, Minha evolução, Avaliações físicas, Frequência |
| Minha conta | Perfil, Meu plano, Pagamentos |
| Atendimento | Falar com meu treinador |

A navegação principal tem uma única marcação em `.vd83-nav`. As telas de evolução, frequência, avaliações, perfil, orientações e pagamentos reutilizam sua estrutura em contexto de aluno. Apenas uma opção recebe `aria-current="page"`. Os diálogos preservam a tela de origem. Nunca propagar essa navegação para o espelho ou a gestão do treinador.

A troca de aba passa por `vd83Ir()`. A troca de tela passa por `navigateTo()`. Os eventos `vd:aba` e `vd:tela` coordenam o foco e a apresentação. O painel de ações do treinador e as notificações usam diálogos nativos com fechamento por Escape.
