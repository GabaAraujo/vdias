# Tipografia

Família única: `system-ui` e a pilha nativa do aparelho. Sem webfont nesta fase, para preservar LCP e a identidade atual.

| Token | Tamanho | Uso |
|---|---|---|
| `--text-xs` | 12 px | Metadado |
| `--text-sm` | 14 px | Apoio |
| `--text-md` | 16 px | Corpo e inputs |
| `--text-lg` | 18 px | Nome do exercício |
| `--text-xl` | 22 px | Saudação |
| `--text-2xl` | 28 px | Nome da sessão em Hoje |

Pesos: 400 no corpo, 700 em títulos e CTA.

Hierarquia:

- Um `h1` de marca por contexto
- `h2` para blocos de Hoje e títulos de tela
- Não usar heading só para estilo

Números de carga, meta e descanso usam `font-variant-numeric: tabular-nums` quando o componente novo os exibe.

Evitar caixa alta em rótulos novos. A marca V.DIAS pode permanecer em caixa alta.

A sessão em destaque usa escala responsiva de 2 a 3 rem. Exercícios usam título de 22 px. Dados de registro e cronômetro usam algarismos tabulares. Permitir quebra de nomes longos sem cortar a informação.
