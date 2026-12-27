# Validação da interface

## Repetir o teste de regressão

Usar Linux com Python 3 e Chrome ou Chromium. A partir da raiz do repositório, montar o Hosting e iniciar o servidor em loopback.

```bash
python3 scripts/montar_hosting.py
python3 scripts/servir_teste.py
```

Em outro terminal, executar o teste com perfil temporário do navegador.

```bash
python3 scripts/testar_interface.py
```

O teste abre apenas o Hosting local, usa o cadastro fictício e não envia registros reais. Ele falha em caso de erro JavaScript, controles que ultrapassem a largura útil ou divergência nas verificações do fluxo. A aprovação depende da saída final e do código zero. O script requer acesso local ao navegador e à porta 8766. Encerrar o servidor com Ctrl+C depois dos testes.

## Verificações realizadas no Chrome 159

| Cenário | Verificação |
|---|---|
| Hoje, Mais e Treino | Sem transbordamento horizontal nos controles testados em 320, 375, 390, 768, 1024 e 1440 px |
| Primeiro acesso | Entrada com conta fictícia, instruções e transição para Hoje |
| Rascunho de outra conta | O botão continuou em Começar treino |
| Série e recarga | Carga alterada de 20 para 20,5 kg, contagem preservada em uma série, cronômetro retomado com o tempo restante e sessão recuperada na mesma aba |
| Conexão | Aviso global ao desconectar e remoção ao voltar à rede emulada |
| Teclado e movimento | Tab com contorno dourado de 3 px e animação de tela desativada com redução de movimento |
| Conclusão simulada | Confirmação do lote e abertura da sessão correspondente no histórico do dia |
| Validação | Exercício marcado sem esforço levou o foco ao campo obrigatório |
| Várias posições | Com uma segunda posição temporária, Próximo exercício e Ver todos exibiram os exercícios esperados |
| Sem prescrição | Ação Ver orientações |
| Navegação secundária | Perfil, orientações, frequência, evolução, pagamentos e consulta de avaliações em larguras de telefone, tablet e desktop |
| Treinador | Lista de 120 cadastros fictícios, formulário de cadastro, notificações, abertura de ações e fechamento com Escape |
| Outras telas | Inspeção estrutural das 25 telas em 320, 768 e 1440 px. A ativação isolada das seções não executa todas as operações de cada formulário |
| Central de contratos | Tela de indisponibilidade com 320 px. O simulador não oferece acesso ao servidor de contratos |
| Árvore de acessibilidade | Nomes dos controles de série, navegação do aluno, títulos, meta e progresso do treino inspecionados pelo protocolo do Chrome |

As respostas de sucesso de salvamento em lote e da agenda com dados foram simuladas apenas na memória de um perfil temporário. O simulador não implementa todos os endpoints. O teste de calendário apresentou datas em texto além da imagem. O relógio local de desempenho do app registrou abertura em 51 ms e entrada até o plano em 24 ms em uma execução com resposta simulada. São medidas locais, sem comparação com produção ou classificação de Core Web Vitals.

## Antes de publicar

- Validar o percurso em Android e iOS reais, zoom de 200%, teclado virtual, navegação com leitor de tela, modo de alto contraste e testes com axe-core e pa11y.
- Conferir a fila ao recuperar a conexão, confirmação real do lote e ausência de duplicação no servidor de homologação. Testar também pirâmide, bi-set, troca por alternativa e prescrição longa.
- Validar as integrações de contrato, dieta, agenda, avaliações e pagamentos em ambiente conectado com dados autorizados. Confirmar a apresentação de datas, impressão e histórico.
- Medir LCP, INP e CLS com rede e aparelho representativos. Não publicar a ponte fictícia como API de produção.
