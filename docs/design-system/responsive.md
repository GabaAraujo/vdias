# Responsividade

Mobile first. Os cortes oficiais desta fase:

| Largura | Comportamento |
|---|---|
| 320–767 px | Barra inferior, CTA de largura total, um exercício em foco |
| 768–1023 px | Rail compacto de 88 px, conteúdo ao lado |
| ≥ 1024 px | Coluna de 200 px; Hoje em duas colunas quando houver espaço |

A navegação lateral antiga começava em 701 px. O tablet em pé agora permanece com barra inferior até 767 px.

Validar: 320, 375, 390, 768, 1024, 1440.

Regras:

- Sem overflow horizontal
- Safe area no rodapé e na barra
- Inputs com 16 px para evitar zoom involuntário no iOS
- Zoom do navegador liberado (`user-scalable` não bloqueado)
