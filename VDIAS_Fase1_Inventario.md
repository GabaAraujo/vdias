# V.DIAS — Fase 1: preservação e inventário

**Data:** 27 de dezembro de 2026  
**Escopo desta execução:** leitura, análise e documentação.  
**Produção:** não alterada. Nenhuma cópia de dados reais foi criada.

Este arquivo não contém PIN, tokens, e-mails de alunos, CPF, IDs de planilha, IDs de calendário nem o identificador completo da implantação.

---

## 1. O que foi confirmado hoje

| Item | Resultado | Evidência |
|---|---|---|
| App publicado responde | Sim, HTTP 200 | GET somente leitura em `/exec` |
| Título publicado | `V.DIAS Painel R4.8.45` | HTML público |
| Marcador do Index publicado | `R4.8.45-RC2` | HTML público; `R4.8.45-RC3` ausente |
| Menu Alimentação da RC2 | Presente no publicado | `n46manager` no HTML; RC3 local remove esse atalho |
| Backend publicado | `14.6.5-R4.8.45` | `GET ?action=ping` |
| Fuso | `America/Sao_Paulo` | `ping` |
| `modoAcesso` | `auto` | `ping` |
| `bloqueiaEmailDiferente` | `true` | `ping` |
| Central de Contratos | Publicada, versão `2026.12-14.6.5-r2` | `GET ?contrato=1` |
| Dump GS local vs cópia `(1)` | Idênticos | SHA-256 igual |
| Pasta local | Não é repositório Git | `git rev-parse` |
| `clasp` / Node | Ausentes neste ambiente | `which clasp`, `which node` |

Fonte da verdade local para o código publicado: `Index_VDIAS_R4_8_45_RC2.txt` + `Codigo_GS_VDIAS_R4_8_45_RC2.txt`.

O Index RC3 permanece apenas como dump local. Não publicar.

---

## 2. O que ainda não pôde ser confirmado

Estes itens exigem o editor do Apps Script, a planilha ou o Drive da conta do treinador. Não foram inventados.

| Item | Motivo |
|---|---|
| ID do projeto Apps Script | Não aparece no HTML público nem nos dumps |
| Nome do projeto no Drive | Idem |
| Lista real de arquivos HTML no projeto | `Contrato` está publicado; os 12 `VDIAS_Corpo2D_*` são exigidos pelo código, mas não estão nesta pasta |
| Arquivo GS de contratos no projeto | Funções `vd14522*` / `vd146*` não estão no dump principal; o HTML de contratos está no ar |
| Valor atual de `VD4_PLANILHA_ID` | Só existe nas propriedades do script |
| Se o fallback hardcoded da planilha ainda é o ID em uso | O código usa a propriedade ou, se vazia, o ID gravado no fonte |
| Acionadores realmente instalados | O código só descreve instaladores |
| Cabeçalhos reais das abas | Só nomes citados no código |
| Existência e data dos backups no Drive | Sem acesso ao Drive |
| Propriedades preenchidas (`PIN_MESTRE`, PIX, sessões) | Sem acesso ao editor |
| Tipo de conta e cotas atuais | Sem o painel de capacidade nesta execução |

---

## 3. Inventário local

| Arquivo | Papel | SHA-256 (início) | Linhas |
|---|---|---|---|
| `Codigo_GS_VDIAS_R4_8_45_RC2.txt` | Backend publicado de referência | `85f67a395ba3a483` | 8775 |
| `Codigo_GS_VDIAS_R4_8_45_RC2(1).txt` | Cópia bit a bit | igual | 8775 |
| `Index_VDIAS_R4_8_45_RC2.txt` | Frontend publicado de referência | `8b79f3e30d063ffe` | 15181 |
| `Index_VDIAS_R4_8_45_RC3.txt` | Sucessor não publicado | `76c0015ab69a0403` | 15125 |
| `contrato gs.txt` | Backend da Central de Contratos | `4094063d1b05c97c` | 212 |
| `contrato index.txt` | HTML da Central de Contratos | `3c610be3722e7314` | 169 |
| `AgendaGoogle_Piloto_VDIAS_R4_8_15_DEV.txt` | Piloto isolado; não substitui o GS | `fd5fd355b2965a66` | 111 |
| `gs importador do botao de cards.txt` | Importador `VD72_`; fora do GS principal | `78d44be60e5c0ea2` | 35 |
| `configuração de horario app.txt` | Fragmento de `appsscript.json` | `5ac6575f24102779` | 9 |
| `VDIAS_Transicao_Tecnica_RC6_PRO.pdf` | Documento anterior (R4.8.43) | — | — |
| `VDIAS_Auditoria_Tecnica.md` | Auditoria de 27/12/2026 | — | — |
| `TOTVS Educacional _ Processo Seletivo Gustavo(1).html` | Fora do V.DIAS | — | — |

Backend de referência: 403 funções `function` no dump principal.

Fragmento de manifesto local: V8, `America/Sao_Paulo`, web app `USER_DEPLOYING` + `ANYONE_ANONYMOUS`, `dependencies` vazio. O manifesto publicado pode diferir; o serviço avançado Calendar v3 é exigido em tempo de execução por `vd419Cal_()`.

Arquivos HTML esperados no projeto Apps Script:

- `Index`
- `Contrato`
- `VDIAS_Corpo2D_{M\|F}_{magro\|medio\|sobrepeso\|obeso\|atletico\|fisiculturista}` (12 arquivos)

Arquivos GS esperados:

- código principal (dump R4.8.45)
- código da Central de Contratos (não está no dump principal)

---

## 4. Dependências mapeadas no código

### 4.1 Google Sheets

Uma planilha, aberta por `SpreadsheetApp.openById(ID_PLANILHA)`.

`ID_PLANILHA` = propriedade `VD4_PLANILHA_ID`, ou, se vazia, ID de produção gravado no fonte.

Abas citadas:

`Alunos`, `Prescrição`, `Prescricoes_Versoes`, `Registros`, `Registros_Backup`, `Exercicios`, `GRUPOS`, `Templates Treino`, `Catalogo`, `HorariosContratados`, `Mensagens`, `Acessos`, `ACEITES`, `Avaliacoes`, `Anamnese`, `Anamnese_Historico`, `Notificacoes`, `Orientacoes_VD`, `Pagamentos_VD`, `AgendaOcorrencias`, `MetasSessoesVD95`, `ContratosVD14521`, `AssinaturasContrato_VD03`, `FeedbackTreinador`, `CheckinsTreino`, `VDIAS_Rascunhos`, `VDIAS_Partes432`, `VDIAS_Diag`, `VD_Dietas`.

Há rotina antiga que menciona abas `Backup_AAAA-MM-DD`. Existência atual: pendente.

Cabeçalhos reais: pendente. Não alterar estrutura sem aprovação.

### 4.2 Google Agenda

- ID da agenda profissional está hardcoded em `calendarioProfissionalVD_()`.
- Nome esperado: `V.DIAS — Agenda Profissional` (comparação normalizada `v dias agenda profissional`).
- Fuso exigido: `America/Sao_Paulo`.
- `CalendarApp` e serviço avançado Calendar v3.
- Sincronização `sincronizarGoogleAgendaVD945_` pode criar acionador a cada 5 minutos.
- Há funções de teste que criam/apagam evento técnico. Não executar em produção nesta fase.

### 4.3 Google Drive

| Recurso | Como o código localiza |
|---|---|
| Pasta `Backups V.DIAS` | `DriveApp.getFoldersByName` — primeira pasta com esse nome |
| Pasta `VDIAS - Avaliacoes privadas` | propriedade `VD105_FOLDER`, senão cria pasta privada |
| Exportação da planilha | URL de exportação xlsx + token OAuth do script |
| Fotos de avaliação | IDs de arquivo nas propriedades, por aluno/avaliação/vista |

Risco: busca por nome pode pegar a pasta de produção se o ambiente de teste usar o mesmo nome na mesma conta.

### 4.4 Outros serviços

- `PropertiesService` (script): sessões, PIN, PIX, planos, contratos, metas, férias, rascunhos de dia, flags de teste.
- `CacheService`: limites, vídeos, lembretes, tokens curtos de contrato.
- `LockService.getScriptLock()`: gravações concorrentes.
- `MailApp`: código de confirmação de e-mail; cota diária.
- `HtmlService`: Index, Contrato, atlas 2D.
- `UrlFetchApp`: backup xlsx.

### 4.5 Propriedades (nomes, sem valores)

Configuração: `VD4_PLANILHA_ID`, `PIN_MESTRE`, `VD4_SESSAO_DIAS`, `VD13_PIX`, `VD141_PLANOS`, `VD105_FOLDER`, `VDIAS_JORNADA_934`, `VD_FERIAS488`, `VDIAS_SYNC_945`, `VDIAS_CAL_TESTE_942`.

Por aluno ou sessão (prefixos): `VD4:S:`, `VD4:I:`, `VD4:OWNER:`, `VD142:`, `VD142H:`, `VD14522:ALUNO:`, `VD14522:PRESTADOR`, `VD1462:CAL:`, `VD1462:OPCOES:`, `VDIAS_META_951_`, `VD463_TESTE_`, `VD46D:`, `VD108:`, `VD108S:`, `VD109EMAIL:`, `VD44...`.

Não copiar propriedades de produção para o ambiente de teste.

### 4.6 Acionadores previstos no código

Instalação real: pendente.

| Função | Como entra |
|---|---|
| `verificarLembretes` | `INSTALAR_TRIGGERS()`, diário às 8h |
| `sincronizarGoogleAgendaVD945_` | `instalarSincronizacaoVD945_()`, a cada 5 min |
| `vd479LimpezaDiaria_` | `INSTALAR_LIMPEZA_VDIAS_()`, diário às 3h |
| `BACKUP_DIARIO` | função existe e exige gatilho; instalador não está no dump |
| `BACKUP_DRIVE` | função existe; há `REMOVER_TRIGGER_BACKUP_DRIVE()` |
| `BACKUP_REGISTROS` | função existe e exige gatilho; instalador não está no dump |

Há também `VER_TRIGGERS()` e `RASTREAR_CRIACAO_DE_ABAS()` para inventário no editor. Não executar daqui.

### 4.7 Permissões implícitas

Planilhas, Drive, Agenda, envio de e-mail, acionadores, serviço externo de URL, propriedades do script, HTML do web app anônimo executando como o implantador.

---

## 5. Backup existente (somente código)

| Rotina | Conteúdo | Destino | Retenção |
|---|---|---|---|
| `BACKUP_DIARIO` | planilha inteira em xlsx | pasta `Backups V.DIAS` | 30 dias |
| `BACKUP_DRIVE` | o mesmo tipo de exportação | a mesma pasta | 90 dias |
| `BACKUP_REGISTROS` | cópia da aba `Registros` | aba `Registros_Backup` na mesma planilha | substitui a cópia anterior |

Não há, no código, rotina de restauração. Restauração comprovada: ainda não executada.

As duas exportações usam a mesma pasta e o mesmo padrão de nome `V.DIAS_yyyy-MM-dd_HHmm.xlsx`. A retenção efetiva depende de quais gatilhos estão instalados.

---

## 6. Riscos de criar o ambiente isolado

1. **Fallback da planilha.** Se a cópia do script não tiver `VD4_PLANILHA_ID`, ela abre a planilha de produção.
2. **Agenda hardcoded.** A cópia do código aponta para a agenda profissional real. Qualquer sincronização ou teste de escrita alteraria compromissos reais.
3. **Pastas de Drive por nome.** Backup ou fotos no teste podem cair nas pastas de produção.
4. **Gatilhos na cópia.** Um projeto copiado pode nascer sem gatilhos, ou alguém pode instalá-los apontando ainda para recursos reais.
5. **Cópia da planilha com dados reais.** Traz dados pessoais e de saúde. Proibido sem autorização explícita.
6. **Propriedades copiadas.** Levariam PIN, sessões, PIX e IDs de arquivos reais.
7. **Web app anônimo.** Uma implantação de teste publicada como a de produção pode ser encontrada e usada por engano.
8. **E-mail.** Lembretes e OTP no teste não podem usar endereços reais de alunos.
9. **RC3.** Não misturar o Index RC3 na cópia de referência.
10. **Contratos e atlas.** Sem os HTML `VDIAS_Corpo2D_*` e o GS de contratos, a cópia não reproduz o sistema inteiro.

Conclusão: copiar o projeto “como está” **não** isola a produção. A cópia só é segura depois de trocar planilha, agenda, pastas e propriedades, e de impedir fallback para IDs reais.

---

## 7. Estratégia proposta (ainda não executada)

Ordem alinhada à preservação, depois recuperação, depois segurança:

1. Congelar a referência: Index RC2 + GS R4.8.45 + contratos publicados.
2. Inventariar no editor: arquivos, gatilhos, propriedades (só nomes), implantação.
3. Criar planilha nova só com cabeçalhos e dados fictícios.
4. Criar agenda de teste separada.
5. Criar projeto Apps Script novo, copiar código, **alterar só a cópia** para IDs de teste e recusar IDs de produção.
6. Implantar URL própria, marcada como teste.
7. Não instalar gatilhos de sync/backup/e-mail até a isolação estar demonstrada.
8. Validar login fictício, leitura de treino fictício e que a planilha/agenda de produção não mudaram.
9. Só então ensaiar backup e restauração na planilha de teste.

Proteções mínimas na cópia, sujeitas a aprovação:

- `VD4_PLANILHA_ID` obrigatório; sem fallback para o ID de produção.
- ID da agenda lido de propriedade; recusar o ID profissional real.
- Pastas de backup e fotos com sufixo `_TESTE`.
- Prefixo visível na UI: ambiente de teste.
- Lista de e-mails de treinador de teste, sem disparo a alunos reais.

---

## 8. Procedimento de recuperação (rascunho, não ensaiado)

1. Não restaurar por cima da planilha de produção.
2. Localizar o xlsx mais recente em `Backups V.DIAS` e anotar nome e data.
3. Importar esse arquivo para uma planilha nova e isolada.
4. Conferir abas, contagem de linhas e um aluno fictício de ponta a ponta.
5. Só depois de um ensaio bem-sucedido, discutir qualquer restauração real.

Este rascunho não substitui o ensaio. O backup ainda não foi restaurado nesta modernização.

---

## 9. Quadro de execução

| ID | Atividade | Prioridade | Status | Evidência |
|---|---|---|---|---|
| 01 | Confirmar produção | Crítica | Parcial | `/exec` = R4.8.45-RC2; GS `14.6.5-R4.8.45`; falta ID do projeto, arquivos e gatilhos |
| 02 | Criar ambiente isolado | Crítica | Pendente de aprovação | Estratégia na seção 7; nada criado |
| 03 | Validar restauração | Crítica | Bloqueada | Depende de 02 e de acesso aos backups |
| 04 | Corrigir autenticação | Crítica | Pendente | Fase 2; não iniciada |
| 05 | Corrigir autorização | Crítica | Pendente | Fase 2; não iniciada |
| 06 | Testar isolamento | Crítica | Pendente | Fase 2; não iniciada |
| 07 | Modularizar backend | Alta | Pendente | Fase 3; bloqueada até preservação |
| 08 | Modularizar frontend | Alta | Pendente | Fase 3; bloqueada até preservação |
| 09 | Executar regressão | Alta | Pendente | Depois da segurança, na ordem adotada |
| 10 | Medir desempenho | Média | Pendente | Fase 6 |
| 11 | Finalizar documentação | Alta | Em andamento | Este inventário; restante contínuo |

---

## 10. Reversão desta etapa

Nada foi publicado, copiado ou gravado em planilha, agenda ou Drive. Para reverter a documentação local, basta remover `VDIAS_Fase1_Inventario.md`. Os dumps originais não foram editados.
