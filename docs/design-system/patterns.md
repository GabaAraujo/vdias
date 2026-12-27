# Padrões de tela

## Entrada

A tela institucional mantém o retrato, o propósito e o versículo. A ação do aluno se chama **Acessar meu treino**. O primeiro acesso apresenta quatro passos sobre escolha da sessão, descanso, esforço e salvamento. A autenticação continua a cargo do motor.

## Hoje

O cabeçalho reúne marca, código, atualização e saída. A saudação usa o primeiro nome e a data de São Paulo. A sessão tem o maior título. Uma anilha vetorial decorativa identifica a área de treino. O dourado preenchido identifica a ação principal. Em seguida aparecem meta semanal, orientação disponível, última carga de um exercício da sessão e atalhos. Os detalhes do histórico ficam recolhidos.

| Situação | Ação |
|---|---|
| Prescrição disponível | Começar treino |
| Rascunho compatível com aluno e sessão ou progresso parcial confirmado | Continuar treino |
| Registro na fila de envio da sessão | Conferir envio |
| Todos os exercícios da sessão confirmados hoje | Ver registro de hoje |
| Nenhuma sessão disponível | Ver orientações |

O cálculo de próxima sessão pertence a `calcularProximoTreino()`. Para retomada, consultar `vd4DeveRetomarTreino()`. A sessão pausada só tem prioridade quando o motor reconhece dados pendentes. Um check-in diário sozinho não identifica uma sessão específica. A interface mantém a ação de início quando faltam registros que identifiquem o treino.

Nunca inferir duração, evolução ou recorde. Sem carga anterior da sessão, oferecer acesso ao histórico. Sem meta, explicar a ausência. Omitir orientações vazias e ocultar dados na troca de conta. Só apresentar o estado concluído após confirmação.

## Treino

- Manter o check-in, inclusive a opção de não responder.
- Mostrar o primeiro exercício pendente e o próximo, quando existir. Conservar todos os exercícios no DOM. O seletor de semana e sessão fica em um controle expansível.
- Os botões de carga ajustam 0,5 kg. O campo aceita edição direta com a precisão prevista pelo exercício. Exercícios com etapas, alternativas e pirâmides mantêm os controles próprios.
- **Registrar série e descansar** usa a contagem do motor. O fim do intervalo fica associado ao aluno, à semana, à sessão e ao exercício na aba do navegador. Restaurar o tempo restante apenas se a série coincidir, sem incrementá-la.
- O estado **Feito** indica marcação local. Mostrar quantos estão salvos e quantos aguardam envio. O esforço é obrigatório. Revelar o exercício com erro antes de focar o campo.
- Não substituir os campos enquanto o aluno digita. Manter a trava de envio, o aviso de salvamento parcial, a fila e o espelho do treinador.
- Ao pausar, voltar para Hoje. Manter acesso à lista completa e à troca de sessão.

## Outras telas

Em Evolução, separar resumo, variação de carga e histórico filtrável. Ocultar seletores sem opções. Na frequência, marcar treinos também por sublinhado no mês. Em Perfil, alinhar termos e valores e separar os dados editáveis. Em Pagamentos, manter os totais próximos e preservar o vencimento e a ação de cada cobrança.

Disponibilizar o calendário como texto selecionável com datas e como imagem expansível. Manter dieta e plano em diálogos. Mostrar erros com nova tentativa quando a operação puder ser repetida. Manter a impressão de contratos independente dos estilos de tela.
