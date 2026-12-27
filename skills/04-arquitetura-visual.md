# 4. Proposta de arquitetura visual

A identidade preta e dourada permanece. O dourado marca ação e progresso. Superfícies, texto e navegação ficam neutros.

## 4.1 Princípios

1. Uma ação principal por tela.
2. Progressive disclosure: o essencial primeiro; guia, vídeo e histórico sob demanda.
3. Tokens semânticos no lugar de hex solto.
4. Mobile-first de verdade: reordenar blocos, não só encolher.
5. Movimento só para confirmar ação do usuário.
6. Mesmos componentes no aluno e no treinador, com densidade diferente.

## 4.2 Paleta

| Token | Valor proposto | Uso |
|---|---|---|
| `--bg` | `#070707` | Fundo |
| `--surface` | `#121212` | Cards e nav |
| `--surface-raised` | `#1A1A1A` | Card em foco / exercício atual |
| `--border` | `#2A2A2A` | Divisórias |
| `--text` | `#F5F5F5` | Texto principal |
| `--text-muted` | `#B0B0B0` | Secundário (sobe o muted atual se o contraste pedir) |
| `--accent` | `#E0B84A` | Ação e destaque, um único ouro |
| `--accent-strong` | `#FFC93C` | Foco, progresso, marca |
| `--accent-contrast` | `#070707` | Texto sobre ouro |
| `--success` | `#3DDC84` | Concluído, com texto ou ícone |
| `--warning` | `#FF9F1C` | Atenção |
| `--danger` | `#FF6B6B` | Erro e saída |
| `--focus` | `#FFC93C` | Anel de foco 2 px |

O amarelo `#FFC93C` continua na marca e no foco. Botões grandes usam o ouro um pouco mais fechado para reduzir ofuscamento na academia. Tiles deixam de ter oito cores.

Estados nunca dependem só de cor: “Feito” traz texto; meta traz “3 de 4”; erro traz mensagem.

## 4.3 Tipografia

Manter `system-ui` nesta fase. Troca de família só com aprovação, porque webfont piora LCP e muda a identidade.

| Token | Tamanho | Uso |
|---|---|---|
| `--text-xs` | 12 px | Metadado, nunca corpo principal |
| `--text-sm` | 14 px | Apoio |
| `--text-md` | 16 px | Corpo e inputs |
| `--text-lg` | 18 px | Nome do exercício |
| `--text-xl` | 22 px | Título de tela |
| `--text-2xl` | 28 px | Nome do treino no dashboard |

Peso 600–700 em títulos. Evitar caixa alta em todos os rótulos. Números de carga e timer com `font-variant-numeric: tabular-nums`.

## 4.4 Espaço, raio, sombra

Escala: 4, 8, 12, 16, 24, 32, 48.

| Token | Valor |
|---|---|
| `--radius-sm` | 8 px | chips, inputs |
| `--radius-md` | 12 px | botões |
| `--radius-lg` | 16 px | cards |
| `--shadow-none` | padrão | profundidade por borda e superfície |

Sombra só em overlay (toast, diálogo). Sem glow dourado permanente.

## 4.5 Componentes reutilizáveis

Construir poucos, em CSS + funções JS já existentes:

- `Button` primário, secundário, fantasma, perigo
- `IconButton` 44×44
- `Card` único, com variante `emphasis` para o treino do dia
- `Stat` para meta e evolução
- `Progress` com texto
- `EmptyState` / `ErrorState` / `Skeleton`
- `BottomNav` / `SideNav`
- `ExerciseLogger` (carga, série, descanso, feito)
- `RestTimer` persistente
- `Toast` com `aria-live="polite"`

Não criar um componente por missão.

## 4.6 Navegação

**Aluno, < 768 px:** barra inferior com 4 destinos — Hoje, Treino, Evolução, Mais. “Mais” abre dieta, calendário, pagamentos, perfil, orientações, WhatsApp.

**Aluno, ≥ 1024 px:** a mesma informação em coluna esquerda. O centro fica para o treino ou o dashboard.

**768–1023 px:** barra inferior ou rail compacto, conforme teste visual. Não antecipar o layout de 1440 px.

**Durante o treino:** a nav inferior some ou vira “Pausar / Encerrar”. O polegar fica com série, descanso e próximo.

**Treinador:** manter o menu atual, só alinhado aos tokens.

## 4.7 Hierarquia do dashboard

```
[saudação + data]                    [avisos]
TREINO DE HOJE
  Sessão B · Semana 3
  n exercícios · status
  [ Continuar treino ]

SEMANA
  2 / 4    barra    sequência

ORIENTAÇÃO
  recado ou “nenhuma orientação nova”

EVOLUÇÃO (resumo)
  1 indicador real + link “ver evolução”

MAIS
  dieta · calendário · pagamentos · perfil
```

## 4.8 Hierarquia do treino

```
Sessão B · 3/8
[ exercício atual, nome grande ]
prescrição em 4 números
última carga
[ −  42,5 kg  + ]
[ Registrar série ]
[ Descanso 01:00 ]
próximo: Remada
[ Pausar ]
```

Guia, vídeo e recado ficam em “Detalhes”.

## 4.9 Motion

- Transição de tela ≤ 150 ms, ou corte seco
- Timer atualiza o número; a barra pode crescer
- `prefers-reduced-motion: reduce` desliga spinner rotativo, pulso da marca e slide do toast

## 4.10 O que esta arquitetura recusa

- Nova paleta por tela
- Gradiente como decoração
- Grade de atalhos com a mesma ênfase
- Reescrita em React só para “ficar moderno”
- Dados de exemplo no lugar de estado vazio honesto
