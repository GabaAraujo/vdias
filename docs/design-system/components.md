# Componentes

Componentes reais desta fase. Código novo reutiliza estas classes.

## Botões

- `.btn-gold` — ação principal, fundo `--accent`, texto `--accent-contrast`
- `.btn-outline-gold` — ação secundária
- `.btn-ghost-sm` — ação terciária, altura mínima 44 px
- `.btn-icon-circle` — ícone, 44×44
- `#btn-proximo-treino` — CTA de Hoje: estados definidos em [padrões de tela](patterns.md)

Estados: hover, `:focus-visible`, active, disabled, loading no salvar (`salvando` no motor).

## Blocos

- `.vd-hoje-bloco` — orientação, evolução, avisos
- `.vd-card` — card histórico ainda usado em várias telas
- `.exercise-card` — exercício da sessão

## Formulário

- `.vd-input`, `.vd-select`, `.vd-textarea`
- Label visível
- Foco com anel `--focus`
- Input de carga e RPE com 16 px e 44 px de altura

## Navegação

- `.vd83-nav` — Hoje, Treino, Evolução, Mais
- `.vd-mais-lista` — destinos secundários em lista de uma coluna
- `aria-current="page"` no destino ativo

## Feedback

- `#toast-container` com `aria-live="polite"`
- `#loading-spinner` com `role="status"`
- `#vd-descanso-persistente` — faixa de descanso após recarregar
- `#vd4-sync-status` — sincronização do treino

## Progresso

- `#vd95-aluno` / `.vd-meta-semanal` — meta semanal com título, texto, percentual e barra
- `#aluno-progresso-wrap` — progresso da sessão

## Vazios e erros

- Sem prescrição: texto no card da sessão e na lista
- Sem meta: “Meta semanal não definida”
- Sem orientação nova: o bloco some
- Falha de meta: “Meta indisponível. Atualize a tela para tentar novamente.”

## Compatibilidade

A Central de Contratos carrega os tokens compartilhados e mantém regras próprias de impressão. Telas internas do treinador ainda têm estilos históricos em painel.css e no HTML. Reutilizar os tokens na manutenção de cada componente.

## Componentes de rotina

| Componente | Uso |
|---|---|
| `.vd45-hero`, `.vd-anilha` | Sessão principal. SVG decorativo com `aria-hidden`, sem requisição externa |
| `.vd-hoje-bloco` | Seção plana com divisória e ação secundária |
| `.vd-mais-lista > section` | Grupo com título, ícone, nome e descrição por item |
| `.vd-ajuste`, `.vd-passo` | Ajuste de carga. Botão nomeado por ação e série. Respeitar os limites do campo |
| `#vd-descanso-persistente` | Faixa com `role="timer"` e anúncio contínuo desligado |
| `#vd83-treinos` | Seletor expansível de semana e sessão |
| `#vd-agenda-lista` | Datas e títulos em texto com alternativa em imagem |
| `.vd-nav-secundaria` | Navegação reutilizada nas telas internas do aluno |

Ícones funcionais usam traço simples, cor herdada, texto visível ou nome acessível. Botões de ícone isolado devem ter 44 × 44 px. Evitar emojis como único nome de ação. Em diálogos, fornecer título acessível, controle de saída, foco inicial e devolução de foco. Testar o teclado após alterações.

Eventos de apresentação incluem `vd:descanso` para início e término, `vd:cargas` para atualização do resumo, `vd:revelar` para abrir o exercício inválido e `vd:sair` para limpar a apresentação. O motor permanece como fonte do estado de execução.
