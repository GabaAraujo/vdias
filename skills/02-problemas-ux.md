# 2. Principais problemas de UX

Os itens abaixo vêm do código em `frontend/`. A sessão autenticada não foi percorrida no navegador nesta etapa.

## 2.1 Dashboard do aluno

O dashboard atual funciona como um menu de atalhos. Ele responde em parte “qual é o próximo treino?” e “qual é a meta semanal?”, e deixa as outras perguntas para telas secundárias.

| Pergunta do aluno | Situação atual |
|---|---|
| Qual é meu próximo treino? | Sim, rótulo de semana/sessão. Faltam objetivo, quantidade de exercícios, duração e status (não iniciado / em andamento / concluído). |
| O que preciso fazer hoje? | Parcial. “Acessar treino” existe, mas compete com dieta e oito tiles. |
| Qual é meu progresso semanal? | Sim, no card `#vd95-aluno`, abaixo do hero. |
| Como estou evoluindo? | Só depois de abrir “Minha evolução”. |
| Tenho orientação do treinador? | Recado aparece no check-in. Orientações ficam atrás de um tile. |

Problemas concretos:

- Oito tiles com o mesmo tamanho, cada um com uma cor. A ação principal perde hierarquia.
- “Acessar treino” e “Meus treinos” levam ao mesmo lugar.
- “Pagamentos” aparece na nav e de novo em “Meu plano”.
- Nome e código do aluno ocupam o topo; a saudação e o contexto do dia (data, sessão em andamento) não existem.
- Duração estimada da sessão **não está** no contrato atual da prescrição. Qualquer duração na UI nova precisa nascer de dado real ou ficar oculta.

## 2.2 Uso na academia

O fluxo de execução é completo, porém longo para uma mão e para pouco tempo entre séries.

- Todos os exercícios da sessão aparecem numa lista única. Cada card traz prescrição, carga, última carga, guia, vídeo, descanso, RPE, recado e “Feito”.
- O registro pede vários campos por exercício antes do salvamento final.
- RPE é obrigatório para salvar (`btn-salvar-treino`, `01-runtime.js` 3557–3576). Isso é regra de negócio útil, mas hoje interrompe no fim, depois de percorrer a lista.
- `.rpe-ajuda` tem 20×20 px. `.btn-icon-circle` tem 34×34 px. `.btn-ghost-sm` usa padding 6×10.
- O cronômetro de descanso vive em memória (`descansoTimers`, `vd461Relogios`). Recarregar a página no meio do descanso perde o relógio. O rascunho de séries/carga é mais persistente que o timer.
- Não há modo “exercício atual + próximo”. O aluno rola a lista inteira.
- `navigateTo('screen-aluno-plano')` devolve ao Início. Abrir evolução ou pagamento no meio do treino esconde a sessão.
- A nav inferior e o botão salvar disputam a zona do polegar, junto com o rodapé fixo de CREF.
- `user-scalable=no` impede ampliar o texto com o celular suado ou com baixa visão.

Pontos positivos a preservar: inputs de carga com `min-height: 44px` e `font-size: 16px`; botão de descanso com 44 px; rascunho local; aviso ao sair com dados pendentes; trava contra salvamento duplo.

## 2.3 Carga cognitiva e hierarquia

- Onboarding apresenta quatro cards coloridos com emoji antes do primeiro treino.
- Home institucional compete com a tarefa: o aluno que já treina ainda passa por marketing, instalação e versículo.
- Check-in emocional é obrigatório para começar, com opção “Prefiro não responder”. O custo é um toque extra todo dia de treino novo.
- Conclusão, mensagem do dia e próximo passo existem, mas o caminho de volta ao dashboard não está desenhado como ciclo claro.

## 2.4 Feedback

- Toast some em 3 s e o container não tem `aria-live`.
- Spinner global não expõe `role="status"` nem `aria-busy`.
- `#vd4-sync-status` existe na área de treino, o que é bom.
- Meta semanal mostra “Atualizando…” e depois o resultado ou “Meta indisponível”.
- Falha de `carregarProximoTreino` só vai para `console.warn`; o hero pode ficar oculto sem explicação.

## 2.5 Responsividade

Há responsividade real em várias telas, construída por patches:

- 24 media queries distintas em `painel.css`
- Cortes em 360, 380, 480, 600, 650, 700/701, 760, 800, 840, 850, 900, 1020, 1050, 1200
- Viewport base do app: `max-width: 480px`, depois cada tela redefine

Isso não é mobile-first unificado. Os pontos 320, 375, 390, 768, 1024 e 1440 **não foram verificados visualmente** nesta etapa. Pelo CSS:

- 320–360 px: prescrição do exercício cai para 2 colunas; alguns grids ainda apertam.
- 375–390 px: layout de telefone atual deve caber, com risco de nav + rodapé + CTA empilhados.
- 768 px: aluno já está no layout “desktop” de 701 px (nav lateral), o que pode ser cedo demais para tablet em pé.
- 1024 e 1440 px: o aluno ganha coluna lateral; o conteúdo ainda é a mesma pilha de cards.

A nav inferior no celular e lateral no desktop **já existe** para o aluno. O problema é o conteúdo: o dashboard mobile é a mesma grade de atalhos, só com 2 colunas.

`contrato.html` não declara viewport.

## 2.6 Acessibilidade (WCAG 2.2 AA como referência)

Falhas confirmadas no código:

| Critério | Achado |
|---|---|
| 1.4.4 Resize text | `maximum-scale=1.0, user-scalable=no` |
| 1.4.3 Contraste | `#666` sobre `#070707` ≈ 3,51:1; rodapé `#777` no limite |
| 2.4.7 Foco visível | Inputs usam `outline: none`; botões globais sem `:focus-visible` |
| 2.4.1 Bypass blocks | Sem skip link; 25 telas no mesmo documento |
| 2.5.8 Target size | Vários alvos abaixo de 24 px ou 44 px |
| 4.1.3 Status messages | Toast sem live region |
| 2.3.3 / reduced motion | Só a animação de `.screen` é desligada |
| Labels | 42 `<label>` sem `for` |
| Nome acessível | Nav do aluno sem `aria-current` |
| Cor sozinha | Percentual da meta muda só a cor da barra e do número |

Pontos já bons: `lang="pt-BR"`, vários `aria-label`, `role="progressbar"` no progresso da sessão, diálogos com título, SVG da nav com `aria-hidden`.

Leitor de tela e teclado **não foram testados** nesta etapa.

## 2.7 Consistência

Cada missão acrescentou CSS e HTML próprios. O aluno vê raios 9, 12, 14, 16 e 18 px, três dourados e cards diferentes na mesma jornada. A Central de Contratos usa Arial e outra paleta.

## 2.8 Onboarding e retorno

- Onboarding grava `localStorage` e não volta a aparecer.
- Instalação do PWA está na home, antes do login.
- Retomada de sessão existe no motor (`vd4Retomar`, rascunhos), mas o dashboard não diz “você tem um treino em andamento”.

## 2.9 Área do treinador (impacto indireto no aluno)

O painel do treinador já tem menu, busca e indicadores. Esta auditoria prioriza o aluno, mas o treinador sofre os mesmos problemas de tokens, foco e CSS em camadas. Qualquer design system novo precisa servir as duas áreas para não nascer uma terceira paleta.
