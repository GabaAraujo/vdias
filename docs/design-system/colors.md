# Cores

Valores implementados em `frontend/css/vdias-ds.css`.

| Token | Valor | Uso |
|---|---|---|
| `--bg` | `#070707` | Fundo da página |
| `--surface` | `#121212` | Blocos, navegação |
| `--surface-raised` | `#1A1A1A` | Faixa de descanso, ícones |
| `--border` | `#2A2A2A` | Divisória estrutural |
| `--text` | `#F5F5F5` | Texto principal |
| `--text-muted` | `#B0B0B0` | Apoio. Substitui `#9A9A9A` e `#666` em texto novo |
| `--accent` | `#FFC93C` | Ação, progresso, marca |
| `--accent-contrast` | `#070707` | Texto sobre ouro |
| `--success` | `#3DDC84` | Concluído, sempre com texto |
| `--warning` | `#FF9F1C` | Atenção |
| `--danger` | `#FF6B6B` | Erro e saída |
| `--focus` | `#FFC93C` | Anel de foco |

## Estados

- Hover e active aumentam contraste; o botão primário reduz opacidade no toque.
- Disabled usa opacidade, nunca só a cor.
- Meta semanal mostra `realizados / meta` e o percentual em texto.
- Exercício feito usa fundo, borda e a palavra Feito.

## O que não fazer

- Não criar um ouro paralelo (`#e2bd70`, `#d2a451`) em componente novo.
- Não pintar cada atalho com `--idcor` diferente.
- Não usar cor como único indicador de estado.

## Contraste de referência

Usar `--line-control` (#727272) nas bordas necessárias para identificar um campo. Reservar `--border` para divisórias decorativas. Usar `--accent-soft` para reforçar seleção com fundo, em conjunto com texto ou indicador de estado.

| Par medido | Razão |
|---|---|
| Texto principal sobre superfície | 17,18:1 |
| Texto de apoio sobre superfície elevada | 8,03:1 |
| Texto escuro sobre ação dourada | 13,11:1 |
| Erro sobre superfície | 6,75:1 |
| Borda de controle sobre superfície elevada | 3,62:1 |

Os valores são cálculos de luminância dos tokens opacos. Validar separadamente opacidade, imagens e estilos históricos.
