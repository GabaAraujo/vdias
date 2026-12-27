# V.DIAS — análise para modularização

**Data:** 27 de dezembro de 2026  
**Etapa:** 1 — compreender o código. Nenhuma função foi movida, renomeada ou apagada.  
**Produção:** não alterada.

Fonte local usada: dumps R4.8.45-RC2. A publicação `/exec` já havia sido confirmada como Index `R4.8.45-RC2` e GS `14.6.5-R4.8.45`. A lista real de arquivos no editor do Apps Script ainda não foi vista.

Inventários nominais:

- `VDIAS_Inventario_Funcoes_GS.md` — 403 funções do backend principal
- `VDIAS_Inventario_Funcoes_Index.md` — 532 nomes únicos no frontend

Este documento não contém PIN, tokens, CPF, IDs de planilha nem IDs de calendário.

---

## 1. Inventário dos arquivos existentes

A pasta local **não** é o projeto Apps Script. São dumps e anexos.

| Arquivo | Papel | Linhas | Entra na modularização? |
|---|---|---|---|
| `Codigo_GS_VDIAS_R4_8_45_RC2.txt` | Backend principal | 8775 | Sim — fonte da verdade do servidor |
| `Codigo_GS_VDIAS_R4_8_45_RC2(1).txt` | Cópia idêntica | 8775 | Não — duplicata |
| `Index_VDIAS_R4_8_45_RC2.txt` | Frontend publicado | 15181 | Sim — fonte da verdade da UI |
| `Index_VDIAS_R4_8_45_RC3.txt` | Frontend sucessor, não publicado | 15125 | Não nesta etapa |
| `contrato gs.txt` | Backend da Central de Contratos | 212 | Sim — o GS principal chama `vd14522Dados_` e `vd146Abrir_`, mas essas funções não estão no dump principal |
| `contrato index.txt` | HTML `Contrato` | 169 | Sim |
| `AgendaGoogle_Piloto_VDIAS_R4_8_15_DEV.txt` | Piloto isolado | 111 | Não — não substitui o GS |
| `gs importador do botao de cards.txt` | Importador `VD72_` | 35 | Não — fora do GS principal |
| `configuração de horario app.txt` | Fragmento de manifesto | 9 | Referência de fuso/runtime |
| `VDIAS_Auditoria_Tecnica.md` | Auditoria | — | Consulta |
| `VDIAS_Fase1_Inventario.md` | Inventário de preservação | — | Consulta |
| `VDIAS_Transicao_Tecnica_RC6_PRO.pdf` | Documento anterior | — | Consulta |
| `TOTVS Educacional _ Processo Seletivo Gustavo(1).html` | Fora do V.DIAS | — | Ignorar |

Arquivos esperados no projeto publicado e **ausentes desta pasta**:

- HTML `Index`, `Contrato`
- 12 atlas `VDIAS_Corpo2D_{M|F}_{tipo}`
- `appsscript.json` completo
- confirmação de `Contrato.gs` no editor

---

## 2. Estrutura atual

```
Navegador
  Index.html  (HTML + 42 blocos <style> + JS)
    api() → google.script.run.apiServidor({ action, ... })
    também: obterModelosAnatomicosVD11, obterCorpo2DVD39
  Contrato.html
    google.script.run.vd146Entrar / vd146Api

Apps Script (um arquivo GS grande + arquivo de contratos)
  doGet / doPost / apiServidor → rotear(action)
    Sheets, PropertiesService, Cache, Lock
    CalendarApp + Calendar v3
    DriveApp, MailApp, UrlFetchApp
```

O JavaScript principal do Index **não** está em `<script>` convencional. Está num `<textarea id="vd-runtime-source">` e um boot copia esse texto para um script. Qualquer divisão do frontend precisa preservar esse boot ou substituí-lo com teste explícito.

Há 13 blocos `<script>` no Index. Os posteriores ao boot incluem o motor 2D (`vd39`, `vd41`).

---

## 3. Mapeamento das funções

### 3.1 Backend principal

- 403 funções `function nome(`
- 0 nomes duplicados
- 245 com sufixo `_` (convenção interna)
- 158 sem sufixo `_` (candidatas a API pública, gatilho ou utilitário legado)
- ~50 `var` de topo de arquivo
- Estado de requisição: `vd4DentroServidor_`, `vd4SessaoAtual_`

O arquivo já tem banners (`ENTRADA`, `ACESSO`, `ALUNOS`, `PRESCRICAO`…). Depois da linha 5318 o código cresceu por missões (`vd4`, `VD834`, `vd419`) sem novos banners equivalentes. Por isso o inventário por banner **não** serve sozinho como mapa de módulos.

### 3.2 Contratos

13 funções em `contrato gs.txt`. Dependem de helpers do GS principal: `texto`, `VD834_data_`, `exigirTreinador`, `acharAluno_`, `normCodigo`, `planilha`. O HTML de contratos chama `vd146Entrar` e `vd146Api`.

### 3.3 Frontend

- 25 seções `screen-*`
- 7 `<dialog>`
- objeto global `state`
- 145 chamadas `api(...)`
- 114 `action` distintas no Index RC2
- comunicação padrão: **uma** função pública, `apiServidor`
- exceções: `obterModelosAnatomicosVD11`, `obterCorpo2DVD39`

### 3.4 Funções de entrada obrigatórias (não renomear)

Servidor: `doGet`, `doPost`, `apiServidor`  
Gatilhos citados no código: `verificarLembretes`, `sincronizarGoogleAgendaVD945_`, `vd479LimpezaDiaria_`, `BACKUP_DIARIO`, `BACKUP_DRIVE`, `BACKUP_REGISTROS`  
Editor: `INSTALAR_TRIGGERS`, `INSTALAR_LIMPEZA_VDIAS_`, `VER_TRIGGERS`, testes `TESTE_*`

A instalação real dos gatilhos continua pendente.

---

## 4. Módulos principais identificados

Estes módulos existem no comportamento, mesmo misturados no arquivo.

| Módulo | Onde está hoje | Responsabilidade |
|---|---|---|
| Entrada HTTP | `doGet`, `doPost`, `apiServidor`, `rotear` | UI, JSON, despacho |
| Auth / sessão | `ACESSO`, `vd4*`, `exigirTreinador`, `exigirAcessoAluno` | PIN, código, token, limites |
| Alunos | banner `ALUNOS`, `vd1462*` | cadastro, perfil, exclusão |
| Exercícios / catálogo | banners de exercícios e catálogo | biblioteca, grupos, modelos |
| Prescrição | `PRESCRICAO`, templates, versões | plano de treino |
| Execução / histórico | `REGISTROS`, rascunho, check-in, metas | séries, cargas, técnicas |
| Avaliação / anamnese / Corpo2D | banners próprios + scripts finais do Index | saúde, fotos, atlas |
| Agenda | horários + `vd419*` + sync 945 | compromissos e Google Agenda |
| Financeiro | `VD834`, PIX, planos, acordos | pagamentos |
| Contratos | `contrato gs/index` + rotas `vd03`/`vd146` | emissão e assinatura |
| Comunicação | notificações, orientações, feedback, WhatsApp | avisos |
| Dieta | `vd44` / `vd45` | plano alimentar |
| Backup / ops | `BACKUP_*`, instaladores, testes | operação |
| Dados | `planilha()`, `aba()`, Properties | acesso bruto |

---

## 5. Dependências

### 5.1 Frontend → backend

Quase tudo passa por `api({ action })` → `apiServidor` → `rotear`.  
A lista das 114 ações do Index está na análise automática desta etapa; o `rotear` trata cerca de 142 literais de ação, incluindo aliases (`vdReusarTreino`, `V2`, `V3`).

Ponto a confirmar no publicado: o Index RC2 chama `action: 'contextosWhatsapp'`. No dump GS existe `contextosWhatsapp_`, mas **não** há desvio dessa ação em `rotear()`. Pode ser falha já existente ou diferença entre dump e projeto publicado. Não corrigir nesta etapa; registrar.

### 5.2 Backend → serviços

| Serviço | Uso |
|---|---|
| SpreadsheetApp | `openById(ID_PLANILHA)` |
| PropertiesService | sessão, PIN, PIX, planos, contratos, metas |
| CacheService | limites, vídeos, tokens curtos |
| LockService | escritas |
| CalendarApp / Calendar | agenda profissional |
| DriveApp | backup e fotos |
| MailApp | OTP de e-mail |
| HtmlService | Index, Contrato, atlas |
| UrlFetchApp | exportação xlsx |

### 5.3 Contratos → GS principal

O arquivo de contratos não é autônomo. Modularizar o GS principal sem manter esses helpers públicos quebra a Central.

### 5.4 Globais e conflitos

- GAS: todas as funções de todos os `.gs` compartilham o mesmo escopo global. Dividir arquivos **não** cria isolamento; só organiza.
- Ordem de carga importa para `var` de topo. Constantes usadas no load (`ID_PLANILHA`, `VERSAO`) devem ficar num arquivo de configuração carregado de forma estável.
- Index: `state`, `vd4Sessao`, `coachPin` são globais de UI.
- 28 nomes de função se repetem no Index (`render`, `btn`, `open`…). A maioria parece interna a IIFE. Não unificar sem conferir escopo.

---

## 6. Problemas de organização

1. Um GS com 8775 linhas e um Index com 15181 linhas.
2. Nomes históricos (`vd4`, `VD834`, missões numeradas) no lugar de nomes de domínio.
3. `rotear()` concentra autenticação, regra de negócio e despacho.
4. HTML, CSS e JS no mesmo Index; JS principal dentro de `<textarea>`.
5. Contratos em arquivo separado, mas helpers no GS principal — dependência implícita.
6. Funções de teste, instalação e diagnóstico misturadas ao código de produção.
7. Versões paralelas de rota (`vdReusarTreino` / `V2` / `V3`) apontando para a mesma função.
8. Dumps duplicados e arquivos alheios na pasta de trabalho.
9. Sem Git, sem `clasp`, sem ambiente de teste isolado ainda demonstrado.
10. Possível ação `contextosWhatsapp` sem rota no dump.

Código aparentemente só de editor (`TESTE_*`, `INSTALAR_*`, `criarEventoTesteGoogleAgendaVD`) **não** deve ser apagado. São entradas manuais.

---

## 7. Proposta de estrutura

O editor do Apps Script **não tem pastas**. A organização profissional fica no Git local. No projeto Google, os arquivos continuam numa lista plana, com prefixos.

Ferramentas: Git + clasp, só depois da aprovação. Sem bundler, sem framework novo.

```
vdias/
  README.md
  ARCHITECTURE.md
  MODULES.md
  DATA_MODEL.md
  DEVELOPMENT.md
  DEPLOYMENT.md
  CHANGELOG.md
  docs/
    inventario-funcoes.md
    riscos.md
  apps-script/                 ← rootDir do clasp
    appsscript.json
    00_Entrada.gs              doGet, doPost, apiServidor, rotear
    01_Config.gs               versão, IDs via propriedades, limites
    02_Auth.gs                 sessão, PIN, acesso aluno/treinador
    03_Util.gs                 texto, datas, códigos
    04_Dados.gs                planilha(), aba(), locks
    10_Alunos.gs
    11_Exercicios.gs
    12_Prescricao.gs
    13_Execucao.gs
    14_Avaliacao.gs
    15_Anamnese.gs
    16_Agenda.gs
    17_Financeiro.gs
    18_Contratos.gs            conteúdo atual de contrato gs.txt
    19_Comunicacao.gs
    20_Dieta.gs
    21_Backup.gs
    90_Operacao.gs             instaladores, testes, diagnóstico
    Index.html                 permanece único no primeiro ciclo
    Contrato.html
    VDIAS_Corpo2D_*.html
  frontend-src/                ← só depois, origem para includes
    css/
    js/
    telas/
```

No primeiro ciclo de implementação, **não** fatiar o Index. O risco do boot por textarea é alto. Primeiro o backend em arquivos `.gs`, preservando nomes.

`rotear()` permanece o contrato público. Por dentro, cada `action` só delega ao módulo.

---

## 8. Estratégia para dividir sem quebrar

1. Congelar dumps RC2 + contratos como referência. Não usar RC3.
2. Trabalhar em cópia local versionada. Produção intacta.
3. Não renomear funções públicas, ações, IDs de tela, chaves de armazenamento.
4. Mover funções; não reescrever o corpo.
5. Um módulo por vez.
6. Depois de cada módulo: as mesmas ações respondem; gatilhos continuam com o mesmo nome.
7. Só então considerar includes no HTML.
8. Padronização de nomes novos fica para código novo; aliases preservam o legado.

Critério de aceite de um movimento: o diff é só de arquivo/posição; entradas e saídas das ações afetadas iguais.

---

## 9. Ordem recomendada

| Ordem | Módulo | Por quê |
|---|---|---|
| 0 | Git local + inventário congelado | reversão |
| 1 | Config, Util, Dados | base de todos |
| 2 | Auth / sessão | usado por `rotear` |
| 3 | Entrada / `rotear` fino | contrato único com o Index |
| 4 | Alunos | cadastro central |
| 5 | Exercícios e prescrição | núcleo do produto |
| 6 | Execução e histórico | depende de prescrição |
| 7 | Comunicação e notificações | gatilho diário |
| 8 | Avaliação, anamnese, Corpo2D | dados de saúde; HTML atlas |
| 9 | Agenda | integração Google; não mudar comportamento |
| 10 | Financeiro e contratos | PIX e documentos |
| 11 | Dieta | menor acoplamento com treino |
| 12 | Backup e operação | gatilhos |
| 13 | Frontend: CSS, depois JS, depois telas | por último |
| 14 | Documentação final | contínua, fecha no fim |

Segurança (PIN, POST, isolamento) **não** entra nesta fila. Vai para registro separado.

---

## 10. Riscos e cuidados

| Risco | Cuidado |
|---|---|
| Escopo global do GAS | não repetir nome de função ao fatiar |
| Ordem de `var` | Config primeiro; sem lógica de aluno no load |
| `google.script.run` | manter `apiServidor` e nomes chamados pelo HTML |
| Gatilhos | manter nomes exatos das funções handler |
| textarea boot | não fatiar Index no primeiro ciclo |
| Contratos | manter helpers usados por `contrato gs` |
| Atlas 2D | 12 HTML precisam ir juntos na cópia |
| Fallback de planilha/agenda | modularizar não pode apontar teste para produção |
| RC3 | não misturar |
| Ambiente isolado ainda incompleto | não publicar modularização na produção |

---

## 11. Achados fora desta etapa (não corrigir agora)

| Achado | Classe | Prioridade |
|---|---|---|
| `EXIGIR_LOGIN=false`, PIN, POST vs GET | Necessária, etapa de segurança | Crítica |
| Ação `contextosWhatsapp` sem rota no dump | Necessária confirmar | Alta |
| IDs de planilha/agenda no fonte | Recomendada, depois da cópia | Alta |
| Backup sem restore ensaiado | Necessária, Fase 1 | Crítica |
| Funções `TESTE_*` no mesmo arquivo | Opcional mover para `90_Operacao.gs` | Média |

---

## 12. Informações que ainda preciso

Uma de cada vez. A primeira:

A lista de arquivos do projeto Apps Script publicado (nomes no editor), para confirmar `Contrato`, os atlas `VDIAS_Corpo2D_*` e se o dump GS corresponde ao que está no ar.

Sem isso, a modularização local pode ser preparada, mas a publicação não.

---

## 13. O que esta entrega não fez

- Não moveu código
- Não criou pastas `apps-script/`
- Não instalou clasp
- Não alterou autenticação, agenda, financeiro nem visual
- Não testou fluxos no `/exec` nesta etapa

Próximo passo, após aprovação: congelar a referência em Git local e fatiar só `Config` / `Util` / `Dados` numa cópia de trabalho.
