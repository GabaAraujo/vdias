# 8. Proposta de redesign

Esta proposta reorganiza a experiência do aluno. O motor de prescrição, rascunho, sessão e API permanece.

## 8.1 Decisões principais

1. **O dashboard vira “Hoje”.** A primeira dobra responde o treino, a semana e o recado. Atalhos descem.
2. **Um CTA.** “Começar treino” ou “Continuar treino”, conforme rascunho/check-in. Dieta deixa de competir no hero.
3. **O treino ganha modo academia.** Um exercício em foco, controles grandes, descanso persistente, próximo exercício visível. A lista completa continua a um toque.
4. **Navegação de 4 destinos.** Hoje, Treino, Evolução, Mais. Pagamentos e perfil saem da barra principal.
5. **Dourado com parcimônia.** Um ouro de ação. Tiles sem arco-íris.
6. **Dado ausente aparece como ausente.** Sem duração inventada, sem evolução fictícia, sem recado placeholder.
7. **Stack atual.** HTML, CSS e JS vanilla. Sem biblioteca nova.

## 8.2 Cabeçalho contextual (A)

- Saudação curta pelo horário de `America/Sao_Paulo`: “Bom dia”, “Boa tarde”, “Boa noite”
- Nome do aluno vindo de `state.aluno.nome`
- Data do dia
- Código em texto secundário, não como título
- Sino ou ponto de aviso só quando houver notificação, recado ou pendência real (mensalidade, fotos, orientação)

Sem notificação, o cabeçalho fica quieto.

## 8.3 Treino principal (B)

Fonte: `calcularProximoTreino()`, prescrição da sessão, rascunhos `vd4`, status de registros do dia.

Mostrar:

- Semana e sessão (ex.: Semana 3 · Sessão B)
- Quantidade de exercícios da sessão
- Status: não iniciado / em andamento / concluído hoje
- Objetivo do aluno, se o perfil já tiver esse campo carregado
- Duração: somente se o backend passar a enviar; até lá, omitir

Botão:

- Sem início: **Começar treino**
- Com rascunho ou check-in do dia: **Continuar treino**
- Sessão já salva: **Ver registro de hoje** e, em seguida, o próximo treino

## 8.4 Progresso semanal (C)

Reusar `progressoMetaVD95` e `vd95HTML`, com hierarquia melhor:

- `realizados / meta`
- Barra + texto (não só cor)
- `faltam` e sequência de semanas
- Histórico semanal em `<details>` (já existe)

Sem meta: “Meta semanal ainda não definida pelo treinador.”

## 8.5 Evolução (D)

No dashboard, um único resumo verdadeiro, por exemplo a última carga registrada de um exercício recente, se `ultimasCargas` ou o histórico já tiverem o dado. Link **Ver evolução** abre a tela atual.

Sem histórico: “Seu primeiro treino salvo aparece aqui.”

Comparações, gráficos e progressão completa continuam em `screen-evolucao`.

## 8.6 Orientações (E)

Ordem:

1. Recado do próximo treino, se `vdTreinoLerRecado` devolver item não visto
2. Orientação recente de `orientacoesVD833`
3. Aviso de avaliação, calendário ou mensalidade, se a API do aluno já expuser

Nada disso bloqueia o CTA do treino. O check-in pode continuar mostrando o recado, em versão curta.

## 8.7 Acessos secundários (F)

Em **Mais**, lista simples:

- Dieta (`vd44Abrir`)
- Calendário e avisos
- Pagamentos
- Meu plano / contrato
- Perfil
- Histórico / frequência
- Avaliações
- WhatsApp do treinador

## 8.8 Experiência de treino na academia

### Entrada

1. CTA do dashboard
2. Check-in atual, com “Prefiro não responder” em destaque igual às outras opções
3. Abre o primeiro exercício não concluído

### Durante

- Nome do exercício em 22 px ou mais
- Prescrição em quatro números grandes
- Última carga ao lado
- Stepper − / valor / + e teclado numérico
- **Registrar série** com altura mínima 48 px
- Timer de descanso em faixa fixa, persistido com timestamp
- “Próximo: …”
- **Pausar** grava rascunho e volta a Hoje, com banner de retomada
- Lista da sessão em “Ver todos”

### Encerramento

- RPE continua obrigatório, como hoje, de preferência no próprio exercício ao marcar Feito, para não acumular pendência no fim
- **Salvar treino** permanece, com trava `salvando`
- Resumo real: exercícios salvos, pendentes, esforço
- Confirmação antes de descartar
- Falha de rede: fila local + texto “Salvo no aparelho. Envio quando houver conexão.” (o motor de fila já existe)

### Confiabilidade

- Não remontar o card ativo com `innerHTML` enquanto o aluno digita
- Impedir segundo toque no salvar
- Recarregar a página retoma rascunho e descanso
- Espelho do treinador continua somente leitura, como hoje

## 8.9 Wireframes

### Telefone — Hoje

```
┌─────────────────────────┐
│ Bom dia, Ana            │
│ Domingo, 27 dez         │
│                         │
│ SESSÃO B · SEMANA 3     │
│ 8 exercícios            │
│ Em andamento · 3 feitos │
│ [ Continuar treino    ] │
│                         │
│ Semana  2 / 4           │
│ ████████░░░░  sequência │
│                         │
│ Recado do treinador     │
│ “Mantenha o intervalo.” │
│                         │
│ Evolução                │
│ Último registro salvo   │
│ Ver evolução            │
│                         │
│ Hoje  Treino  Evol. Mais│
└─────────────────────────┘
```

Os números do wireframe são estrutura, não dados de um aluno real.

### Telefone — treino

```
┌─────────────────────────┐
│ Sessão B · 3/8    Pausar│
│                         │
│ Agachamento livre       │
│ 3 × 10 · 60 s · RPE 7   │
│ Última: 40 kg           │
│                         │
│    −    42,5 kg    +    │
│ [ Registrar série     ] │
│                         │
│ Descanso        00:41   │
│ Próximo: Leg press      │
│ Ver todos os exercícios │
└─────────────────────────┘
```

### Desktop ≥ 1024 px

```
┌────────┬──────────────────────────┐
│ V.DIAS │ Hoje                     │
│ Hoje   │ [treino principal]       │
│ Treino │ [semana] [orientação]    │
│ Evol.  │ [evolução]               │
│ Mais   │                          │
└────────┴──────────────────────────┘
```

## 8.10 Estados

| Estado | Tratamento |
|---|---|
| Carregando dashboard | Skeleton dos três blocos principais, sem spinner eterno no centro |
| Sem prescrição | “Seu treinador ainda não publicou treinos.” |
| Sem meta | Texto explícito, sem barra falsa |
| Sem recado | Bloco omitido |
| Offline | Usar rascunho local; avisar envio pendente |
| Erro de API | Mensagem + tentar de novo; não apagar rascunho |
| Treino concluído | Status + próximo treino |

## 8.11 O que o redesign não faz

- Não muda cálculo de próximo treino, meta, registro ou PIN
- Não remove evolução, avaliação, dieta, calendário, pagamento ou WhatsApp
- Não publica no `/exec`
- Não usa aluno real em teste
- Não declara WCAG ou CWV aprovados antes da medição

## 8.12 Pedido de aprovação

Para seguir, preciso de aceite ou ajuste sobre:

1. Dashboard “Hoje” com CTA único
2. Nav de 4 destinos
3. Modo academia com exercício em foco
4. Tokens e ouro único
5. Pacote de skills (instalar ou adiar)
6. Começar pela Etapa 1 (acessibilidade de base) no ambiente de teste
