# 1. Diagnóstico do frontend atual

## 1.1 Stack identificada

O frontend **não usa** React, Next.js, Vue, Tailwind, bundler nem `package.json`.

| Camada | Tecnologia confirmada |
|---|---|
| Marcação | HTML estático, 25 telas `.screen` no mesmo documento |
| Estilo | CSS puro, `frontend/css/painel.css` (42 blocos concatenados) |
| Comportamento | JavaScript vanilla, IIFE e funções globais |
| API em produção | `google.script.run` → `apiServidor` |
| API fora do Apps Script | `frontend/js/14-api-http.js` + `POST` HTTP |
| Persistência local | `localStorage`, `sessionStorage`, IndexedDB |
| Publicação de teste | Firebase Hosting, pasta `hosting/public/` gerada por `scripts/montar_hosting.py` |
| Backend atual | Google Apps Script + planilha |

Arquivos principais:

| Arquivo | Linhas | Bytes |
|---|---|---|
| `frontend/html/index.html` | 1.598 | 152.492 |
| `frontend/css/painel.css` | 1.879 | 124.124 |
| `frontend/js/01-runtime.js` | 10.947 | 702.954 |
| Demais JS do painel | — | ~93 KB |
| Primeira carga HTML+CSS+JS | — | ~1,07 MB sem compressão |

Não há dependências npm. PDF.js é carregado sob demanda a partir de CDN apenas na leitura de PDF da avaliação.

## 1.2 Estrutura

```
frontend/
  html/index.html          painel (aluno + treinador)
  html/contrato.html       Central de Contratos
  css/painel.css           estilos do painel
  css/blocos/01.css–42.css origem histórica dos 42 blocos
  css/contrato.css
  js/00-boot.js            boot legado por textarea (referência)
  js/01-runtime.js         runtime principal
  js/02-motor-2d.js        atlas corporal
  js/03–13                 instalar app, contratos, calendário
  js/14-api-http.js        ponte HTTP e dados fictícios de teste
  sw-api-teste.js          service worker do Hosting de teste
```

`hosting/public/` é uma cópia montada. CSS e JS coincidem com `frontend/`; o HTML só troca `../css/` e `../js/` por caminhos absolutos.

O `index.html` ainda contém um `<textarea id="vd-runtime-source">` vazio. O runtime real já está em `01-runtime.js`. Há um guarda de boot que desativa os botões da home se `window.vdiasPainelPronto` não existir.

## 1.3 Telas

25 seções `.screen` no mesmo HTML. A troca é feita por `navigateTo(screenId)`, que remove `.active` de todas e aplica na alvo. Não há URL por tela, histórico do navegador nem deep link.

**Aluno:** home institucional, login por código, onboarding, plano/dashboard, evolução, avaliações, orientações/perfil, pagamentos, anamnese pública.

**Treinador:** PIN, painel, catálogo, adesão, exercícios, novo aluno, prescrição, volume, agenda, horários, edição, comparação, avaliação, anamnese, orientações, pagamentos.

A home do aluno (`#vd83-home`) e a execução (`#vd83-workout`) convivem **dentro** de `screen-aluno-plano`. `vd83Ir()` alterna `hidden` entre as duas.

## 1.4 Componentes existentes

Não há biblioteca de componentes. Os padrões reais são classes CSS e HTML gerado em string:

| Padrão | Onde | Papel |
|---|---|---|
| `.vd-card` | CSS bloco 01 | Card base |
| `.vd83-card` | aluno | Card paralelo, outra superfície |
| `.exercise-card` | treino | Card de exercício |
| `.vd83-tile` | dashboard | Atalho em grade |
| `.btn-gold` / `.btn-outline-gold` / `.btn-ghost-sm` | global | Ações |
| `.btn-icon-circle` | cabeçalhos | 34×34 px |
| `.vd83-nav` | aluno | Início, Treinos, Pagamentos, Perfil |
| `#vd8341-menu` | treinador | Menu administrativo |
| `showToast()` | runtime | Feedback de 3 s |
| `#loading-spinner` | global | Overlay de carga |
| `<dialog>` | check-in, dieta, plano, calendário | Modais nativos |

O HTML do aluno mistura markup estático com `onclick` inline (15 ocorrências no `index.html`). Listas de exercícios, alunos e evolução são remontadas com `innerHTML` (82 ocorrências em `01-runtime.js`). Há `escapeHtml()` e cerca de 200 usos, o que reduz XSS, mas a remontagem destrói foco, valor de input e posição de leitura.

## 1.5 Padrões visuais atuais

Identidade presente e reconhecível:

- Fundo `#070707`
- Superfície `#121212`
- Destaque `#FFC93C`
- Texto `#F5F5F5` / muted `#9A9A9A`
- Cards escuros, raio 14 px
- Tipografia `system-ui`

Tokens em `:root` (`painel.css` 3–16):

`--accent`, `--accent-text`, `--accent-contrast`, `--bg`, `--surface`, `--surface-border`, `--text`, `--text-muted`, `--success`, `--warning`, `--danger`, `--radius`.

Uso real: **695** hex em `painel.css` contra **79** `var(--…)`. Há **257** hex únicos. Ouros concorrentes incluem `#FFC93C`, `#e2bd70`, `#efc56f`, `#ffcd58`, `#d2a451`. Tiles do aluno usam `--idcor` arco-íris (`#f4c05d`, `#62d9bb`, `#b59aff`, `#6cbaff`, `#f19984`, `#efafda`, `#f7cc69`, `#6adb90`).

A home institucional usa retrato, kicker em caixa alta, gradiente dourado nos botões e versículo. O painel do treinador redefine `--painel-ouro`. A agenda e a dieta têm paletas próprias.

## 1.6 Navegação

```
Home
 ├─ Área do aluno → login → onboarding (1ª vez) → screen-aluno-plano
 │     ├─ Início (dashboard)
 │     ├─ Treinos (execução)
 │     ├─ Pagamentos
 │     └─ Perfil
 │     atalhos: evolução, avaliações, frequência, orientações,
 │              meu plano, calendário, dieta, WhatsApp
 └─ Área do treinador → PIN → painel + menu
```

No aluno, abaixo de 701 px a `.vd83-nav` fica fixa acima do rodapé (`bottom: 40px`, depois `safe-area`). A partir de 701 px vira coluna sticky de 190 px. O botão **Salvar treino** (`.sticky-bottom-action`) sobe para `bottom: 108px` no mobile para não colidir com a nav.

Problemas de arquitetura de navegação:

- `navigateTo('screen-aluno-plano')` força a volta ao Início e esconde o treino (`01-runtime.js` 398–401).
- Voltar de evolução, pagamentos ou orientações reabre o dashboard, mesmo se o aluno estava no meio da sessão.
- A nav inferior não marca `aria-current`.
- Não existe rota. Recarregar a página depende da sessão local e de `vd4SalvarNavegacao()`.

## 1.7 O que o dashboard do aluno mostra hoje

Ordem atual em `#vd83-home` (`index.html` 166–180):

1. Marca V.DIAS, nome e código
2. Bloco “próximo treino” + **Acessar treino** + **Acessar dieta**
3. Card de meta semanal (`#vd95-aluno`), alimentado por `progressoMetaVD95`
4. Título “Atalhos” e **oito tiles** com o mesmo peso visual
5. Nav de quatro itens

O recado do treinador (`vdTreinoLerRecado`) aparece no diálogo de check-in ao iniciar o treino, não no dashboard. Orientações exigem abrir o tile correspondente. Evolução e frequência também.

## 1.8 Fluxo de treino existente (preservar)

O motor atual já cobre regras de negócio que o redesign deve manter:

- Check-in emocional e recado do treinador (`vdTreinoIniciar`)
- Prescrição por semana/sessão, alternativas, pirâmide, técnicas
- Última carga, guia, vídeo YouTube nocookie
- Registro de carga, RPE obrigatório para salvar, checkbox “Feito”
- Cronômetro de descanso por exercício
- Rascunho local e fila de envio (`vd4` + IndexedDB)
- Confirmação ao sair com dados não salvos (`vd4Sair`)
- Bloqueio de duplo clique no salvar (`salvando`)
- Card de conclusão e mensagem do dia

Dependências de backend já existentes: `historico`, `progressoMetaVD95`, `vdTreinoLerRecado`, `vdTreinoCheckin`, registro em lote, `ultimasCargas`, `orientacoesVD833`, dieta, calendário, pagamentos.

## 1.9 Duplicações

Funções repetidas no mesmo arquivo (a segunda declaração prevalece no `function` hoisting de bloco, mas o código morto permanece):

- `carregarProximoTreino` em 532 e 826
- `renderProximoTreino` em 614 e 699
- `calcularProximoTreino` em 572 e 649
- `sessoesDaSemana` / `semanasDisponiveis` duplicadas

UI duplicada:

- Login do aluno e PIN do treinador
- Quatro cards iguais de onboarding
- Vários “← Voltar”
- Dois retratos do treinador em base64
- Seis famílias de card
- Três sistemas de botão dourado (painel, home, contratos)
- `frontend/` e `hosting/public/`

## 1.10 Performance (código, sem medição de CWV)

| Fator | Evidência |
|---|---|
| JS monolítico | 703 KB em um arquivo, parseado inteiro na abertura |
| 14 scripts | Sem `defer` explícito além da ordem do documento |
| `innerHTML` | Remonta listas grandes |
| Base64 no HTML | Dois WebP inline (~31 KB de dados) |
| Cache | Hosting com `Cache-Control: no-cache` em tudo |
| Sem minify | CSS e JS legíveis, porém grandes |
| Layout | `.app-viewport` muda de 480 px a 1800 px conforme a tela |
| Fonte | system-ui, sem webfont (positivo) |

LCP, INP e CLS **não foram medidos** nesta etapa.

## 1.11 Segurança e privacidade no frontend

- Código do aluno e PIN trafegam no contrato atual; o redesign não deve alterar autenticação.
- Há WhatsApp institucional hardcoded no tile do aluno.
- `14-api-http.js` contém PIN e alunos fictícios **somente** para o Hosting de teste. Isso não pode vazar para produção.
- Fotos de avaliação já pedem consentimento no fluxo do treinador.
- Logs de `console.warn` existem em falhas de carga; o redesign não deve passar a registrar anamnese, medidas ou pagamento.

## 1.12 O que já funciona e deve permanecer

- Identidade preta e dourada
- Login por código e sessão deslizante
- Prescrição, execução, rascunho, fila offline
- Meta semanal e sequência
- Evolução de carga, frequência, avaliações, Corpo 2D
- Dieta, calendário, pagamentos, contrato, WhatsApp
- Check-in e recado do treinador
- Área completa do treinador

O caminho seguro é reorganizar apresentação e interação **sobre** esse motor, sem reescrever o sistema.
