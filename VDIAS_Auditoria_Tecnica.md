# V.DIAS — Auditoria técnica inicial

**Data:** 27 de dezembro de 2026  
**Responsável pela análise:** auditoria assistida no workspace local + `/exec` publicado  
**Produção identificada:** R4.8.45-RC2 · GS `14.6.5-R4.8.45`  
**Status:** diagnóstico e inventário — **nenhuma alteração de código ou de dados foi publicada**

Legenda usada em todo o documento:

| Classificação | Significado |
|---|---|
| **Confirmado** | Comprovado por código, configuração ou teste nesta auditoria |
| **Documentado** | Descrito no PDF RC6, ainda não revalidado em produção |
| **Hipótese** | Possibilidade que precisa de investigação |
| **Pendente** | Depende de acesso, teste ou decisão do responsável |

Este arquivo **não** contém PIN, tokens, e-mails de alunos, CPF, IDs de planilha ou IDs de calendário.

---

## 1. Escopo e regras seguidas

Objetivo: compreender o sistema atual, documentá-lo e preparar reorganização incremental, **preservando o que já funciona**.

Não foi feito nesta etapa:

- Alteração de código
- Publicação no `/exec`
- Criação, edição ou exclusão de treinos, pagamentos, avaliações ou compromissos
- Mudança de planilhas ou acionadores
- Troca de tecnologia

Fontes usadas:

1. `VDIAS_Transicao_Tecnica_RC6_PRO.pdf` (lido por completo)
2. Dumps locais R4.8.45
3. HTML público e API do `/exec`
4. Telas de produção (treinador): home, painel, agenda Dia/Semana/Mês, comercial, capacidade, biblioteca, prescrever, ••• (espelho, volume, comparar, avaliação Resumo, anamnese, cadastro), sino. Área do aluno: só via API/espelho.

---

## 2. Diagnóstico executivo

O V.DIAS é um web app Google Apps Script (HTML + CSS + JS no cliente; um arquivo GS no servidor; Google Sheets como banco; Google Agenda para compromissos; `localStorage` / `sessionStorage` / IndexedDB no aparelho).

A produção **não** é a RC6 do PDF (R4.8.43). A versão no ar é **R4.8.45-RC2**. Existe um Index RC3 nesta pasta que **não** está publicado.

O sistema está em uso real: cadastro de alunos, prescrições, histórico, rascunhos de treino, agenda e PIX institucional. A conta usada nesta auditoria tem treino ativo.

O código é monolítico (~15 mil linhas de HTML/JS e ~8,7 mil linhas de GS). Isso não impede o funcionamento; impede manutenção segura se alguém reescrever tudo de uma vez.

**Decisão já registrada no RC6 (produto):** manter JavaScript e Apps Script enquanto atenderem; não substituir produção nem descartar dados.

---

## 3. Versões

| Fonte | Versão | Estado |
|---|---|---|
| PDF de transição | R4.8.43 · RC6 · 24/12/2026 | Documentado; anterior à produção |
| Dump GS local | `14.6.5-R4.8.45` | Confirmado; idêntico ao par `(1).txt` |
| Dump Index RC2 | `R4.8.45-RC2` | **Confirmado como produção** |
| Dump Index RC3 | `R4.8.45-RC3` | Confirmado como dump diferente; **não publicado** |
| Título do `/exec` | V.DIAS Painel R4.8.45 | Confirmado |
| Marcador no HTML publicado | `R4.8.45-RC2` | Confirmado |
| `ping` / `quemSou` | `14.6.5-R4.8.45`, fuso `America/Sao_Paulo` | Confirmado |
| Rótulo da agenda | Index R4.8.29 · GS 14.6.5-R4.8.45 | Confirmado (rótulo antigo no módulo) |

Fonte da verdade para auditoria e futuras mudanças: **Index RC2 + GS R4.8.45**.

O Index RC3 altera sobretudo alimentação (gestão do treinador, título da dieta do aluno, aviso ao excluir aluno com dieta). Não publicar sem comparação e aprovação.

---

## 4. Arquivos do workspace

O projeto nesta pasta **não é um repositório Git**. São dumps e anexos.

| Arquivo | Papel | Observação |
|---|---|---|
| `VDIAS_Transicao_Tecnica_RC6_PRO.pdf` | Transição técnica | Lido |
| `Codigo_GS_VDIAS_R4_8_45_RC2.txt` | Backend (~8775 linhas, 403 funções) | Fonte da verdade do servidor |
| `Codigo_GS_VDIAS_R4_8_45_RC2(1).txt` | Cópia bit a bit do GS | Pode ser ignorado |
| `Index_VDIAS_R4_8_45_RC2.txt` | Frontend publicado | Fonte da verdade da UI |
| `Index_VDIAS_R4_8_45_RC3.txt` | Frontend sucessor | Não está no ar |
| `contrato index.txt` / `contrato gs.txt` | Central de Contratos `2026.12-14.6.5-r2` | Esperado no GAS como `Contrato` |
| `AgendaGoogle_Piloto_VDIAS_R4_8_15_DEV.txt` | Piloto isolado da Agenda | DEV; não substitui GS |
| `gs importador do botao de cards.txt` | Importador `VD72_` da aba Exercicios | Não está no GS principal |
| `configuração de horario app.txt` | Fragmento de `appsscript.json` | V8, `America/Sao_Paulo`, web app anônimo |
| `TOTVS Educacional _ Processo Seletivo Gustavo(1).html` | Fora do V.DIAS | Irrelevante |

HTML esperados no projeto Apps Script:

- `Index`
- `Contrato` (`?contrato=1`)
- `VDIAS_Corpo2D_{sexo}_{tipo}` (atlas 2D) — **pendente** confirmar se existem no projeto publicado

Ausentes nesta pasta (pedidos pelo RC6): `test6.js`, `local6.json`, os 12 modelos corporais, lista de acionadores instalados, cópia isolada com dados fictícios.

---

## 5. Arquitetura (confirmada no código; parte vista em produção)

```
Navegador (Index HTML/CSS/JS)
    google.script.run → apiServidor(params)
        doGet  → entrega Index ou Contrato
        doPost → JSON (action na query; corpo JSON mesclado depois)
        rotear() → ações de aluno (código + sessão) ou treinador (PIN)
            Google Sheets  (cadastros, treinos, financeiro, avaliações…)
            PropertiesService (sessões, PIN, rascunhos, config)
            CalendarApp / Calendar API (agenda profissional)
            Drive (backups)
    localStorage / sessionStorage / IndexedDB (sessão, rascunho, atlas)
```

Pontos de entrada do servidor:

- `doGet` — UI; bloqueia login/PIN/token na query GET
- `doPost` — JSON; **não** aplica o mesmo bloqueio do GET
- `apiServidor` — caminho do `google.script.run` (usado pela tela)

Autenticação:

- Aluno: código de acesso → `entradaAlunoVD853` → sessão (`token`, `owner`, `exp`), renovação deslizante (R4.8.30)
- Treinador: PIN em `PIN_MESTRE` (propriedades do script)
- `MODO_ACESSO = 'auto'`
- `BLOQUEAR_EMAIL_DIFERENTE = true`
- `EXIGIR_LOGIN = false`
- Web app (fragmento): acesso anônimo, execução como o implantador

Armazenamento no aparelho (Index):

- `localStorage` como fonte principal
- fallback `sessionStorage`
- IndexedDB `VDIAS_Sessao432` e `VDIAS_atlas_2D`

Limites no GS: 300 req/min globais; 40/min e 400/h por código; 5 falhas de PIN/hora → bloqueio 30 min.

---

## 6. Google Sheets — abas referenciadas no código

Existência real na planilha: **pendente** (só nomes no GS; cabeçalhos não foram exportados).

| Aba | Finalidade (pelo código) |
|---|---|
| Alunos | Cadastro |
| Prescrição | Plano de treino |
| Prescricoes_Versoes | Histórico de prescrição |
| Registros | Séries executadas |
| Registros_Backup | Cópia de registros |
| Exercicios | Catálogo de exercícios |
| GRUPOS | Grupos musculares |
| Templates Treino | Modelos |
| Catalogo | Prescrições-modelo |
| HorariosContratados | Horários semanais |
| Mensagens | Mensagem do dia |
| Acessos | Log de entrada |
| ACEITES | Termo |
| Avaliacoes | Avaliação física |
| Anamnese / Anamnese_Historico | Anamnese e versões |
| Notificacoes | Avisos ao treinador |
| Orientacoes_VD | Orientações |
| Pagamentos_VD | Financeiro |
| AgendaOcorrencias | Espelho/ocorrências da agenda |
| MetasSessoesVD95 | Meta semanal |
| ContratosVD14521 | Contratos |
| AssinaturasContrato_VD03 | Assinaturas |
| FeedbackTreinador | Recados |
| CheckinsTreino | Check-in de sessão |
| VDIAS_Rascunhos / VDIAS_Partes432 | Rascunho de treino |
| VDIAS_Diag | Diagnóstico (sem PIN/cargas) |
| VD_Dietas | Plano alimentar |

Não alterar estrutura dessas abas sem autorização e análise de impacto.

---

## 7. Google Apps Script — rotinas e acionadores

Funções de gatilho **citadas no código** (instalação real: **pendente**):

| Função | Papel no código |
|---|---|
| `verificarLembretes` | Diário ~8h (mensalidade, fotos, etc.) |
| `sincronizarGoogleAgendaVD945_` | Pode criar trigger a cada 5 min |
| `BACKUP_DIARIO` | Export xlsx, pasta `Backups V.DIAS`, retenção 30 dias |
| `BACKUP_REGISTROS` | Cópia da aba Registros |
| `BACKUP_DRIVE` | Backup semanal, retenção 90 dias |

`INSTALAR_TRIGGERS()` só (re)instala `verificarLembretes`. Os demais dependem de outras rotinas.

`onFormSubmit` no RC6 pertencia a **outro** projeto.

---

## 8. Inventário de telas (Index RC2)

### 8.1 Aluno

| Tela | id | Vista em produção |
|---|---|---|
| Home | `screen-home` | Sim |
| Login aluno | `screen-aluno-login` | Não (login via API) |
| Onboarding | `screen-onboarding` | Não |
| Início / treinos | `screen-aluno-plano` | Sim — via **Espelho** do treinador; nada salvo |
| Evolução | `screen-evolucao` | Sim — modo treinador (acompanhamento); sem histórico neste aluno |
| Avaliações do aluno | `screen-vd832` | API: pede confirmação extra |
| Dieta | diálogo `vd44` | API: conflito de sessão |
| Pagamentos / plano | `screen-vd834` | API: sem lançamentos nesta conta |
| Perfil / orientações | `screen-vd833-aluno` | API: perfil ok; 0 orientações |
| Calendário do aluno | ação `vd1463CalendarioAluno` | API: 13 itens + 1 aviso |
| Anamnese pública | `screen-anamnese-publica` | Não |
| Termo de aceite | modal | API: aceite true |

Atalhos do aluno no código: treinos, evolução, avaliações, frequência/meta, orientações, meu plano, calendário, WhatsApp.

### 8.2 Treinador

| Tela | id / ação | Vista em produção |
|---|---|---|
| PIN | `screen-coach-pin` | Sim (você entrou) |
| Painel | `screen-coach-painel` | Sim — 15 alunos |
| Agenda | `screen-vd93` | Sim — Dia, Semana e Mês (dez/2026) |
| Gestão comercial | `screen-vd834` | Sim — Recebimentos, Planos, Acordos, PIX |
| Capacidade operacional | `vdCapacidadeAbrir` | Sim — diálogo com cotas lidas |
| Alimentação | `n46manager` / `#nut46` | Sim — lista + aluno sem plano (“Somente leitura”) |
| Indicadores | dashboard no painel | Sim — 6 cartões; listas por cartão não abertas |
| Catálogo | `screen-catalogo` | Sim — 30 condições; filtros não mudados |
| Gerenciar exercícios | `screen-gerenciar-exercicios` | Sim — lista + formulário de edição aberto; nada salvo |
| Orientações | `screen-vd833-coach` | Sim — formulário; lista vazia; nada salvo |
| Novo aluno | `screen-novo-aluno` | Sim — formulário vazio; não cadastrado |
| Prescrever | `screen-prescrever` | Sim — Semana 1 / Sessão A; nada gravado |
| Editar aluno | `screen-editar-aluno` | Sim — preenchido; **nada salvo** |
| Horários contratados | `screen-vd91-horarios` | Código (tela dedicada); atalho **Agendar aluno** visto |
| Acompanhamento / Evolução | `screen-evolucao` modo `ambos` | Sim — vazio neste aluno; recado/feedback não enviados |
| Espelho do treino | `vd46Espelho` / `screen-aluno-plano.vd46-coach` | Sim — sessão aberta; nada salvo |
| Menu ••• do cartão | `#sheet-acoes` | Sim — 9 itens |
| Comparar semanas | `screen-comparar` | Aberta; totais não capturados nesta rodada |
| Volume de treino | `screen-volume` | Sim — prescrito / todas as semanas; filtros não mudados |
| Anamnese (treinador) | `screen-anamnese` | Sim — vazia; link WhatsApp **não** enviado |
| Avaliação física | `screen-avaliacao` | Sim — aba **Resumo**; outras abas e PDF não abertos |
| Notificações | modal do sino | Sim — gaveta aberta, lista com avisos |

Menu do painel (visto na UI):

- Gestão: Minha agenda, Gestão comercial, Capacidade operacional
- Acompanhamento: Alimentação, Ver indicadores
- Biblioteca: Catálogo, Gerenciar exercícios, Gerenciar orientações
- Topo: + Novo aluno, sino, Sair

### 8.3 Contratos (arquivo separado)

Central de Contratos: prévia, minuta, impressão/PDF, histórico. Abre por `?contrato=1`. **Pendente** confirmar o arquivo `Contrato` no projeto GAS publicado.

---

## 9. Inventário de funcionalidades (resumo)

Estado: **C** = confirmado em produção ou API; **K** = só no código; **D** = só no PDF RC6.

| Módulo | Funcionalidade | Estado | Notas |
|---|---|---|---|
| Acesso | Login por código, sessão, logout | C | Sessão criada e encerrada nesta auditoria |
| Acesso | PIN treinador | C | Funcionou no navegador |
| Cadastro | Lista, tipos presencial/consultoria, status | C | 15 alunos no painel |
| Indicadores | 6 KPIs (`dashboardTreinador`) | C | Listas por cartão não abertas |
| Infra | Capacidade (Drive, e-mail, execuções) | C | 0,031/400 GiB; 100 e-mails restantes |
| Prescrição | 156 itens na conta de processo | C | Catálogo de exercícios (aluno) com ilustração/execução/cuidados |
| Prescrição | Tela Prescrever (treinador) | C | Uma sessão aberta; sem salvar/excluir |
| Prescrição | Catálogo de condições (`screen-catalogo`) | C | 30 itens; sync/novo/editar/excluir não acionados |
| Prescrição | Biblioteca de exercícios | C | Edição vista; salvar/desativar/lote não acionados |
| Execução | Histórico 46; rascunhos 21; confirmados 12 | C | Não gravamos treino |
| Meta semanal | Meta 6, 2 feitos | C | |
| Agenda | UI Dia, lote 28, Google 0/0/0 | C | Domingo vazio |
| Agenda | Semana | C | 21–27/12; 7 registros cancelados; Google 1/1/0 |
| Agenda | Mês | C | Dez/2026; 28 registros; Google 18/4/14 |
| Agenda | Sync / Novo | K | Não acionado |
| Comercial | PIX institucional presente; 0 pagamentos na conta de processo | C | |
| Comercial | Recebimentos do treinador | C | 6 lançamentos, todos pagos; R$ 1.351,00 |
| Comercial | Tabela de planos (`vd141`) | C | Vista; não salva |
| Comercial | Acordos por aluno (`vd142`) | C | Tela de seleção; contrato de um aluno não aberto |
| Comercial | PIX admin (`salvarPixVD13`) | C | Formulário preenchido; chave **não** copiada para este arquivo |
| Contratos | Emissão/assinatura | K / API sem documento nesta conta | |
| Comunicação | WhatsApp nos cartões; 1 aviso ao aluno | C | |
| Comunicação | Orientações do treinador (`vd833`) | C | Lista vazia na produção; não gravado |
| Comunicação | Sino do treinador (fotos, treino, salvamento) | C | Gaveta vista; não marcada como lida |
| Dieta | Gestor do treinador (`n46manager`) | C | Lista + busca; “somente leitura” no código ao abrir aluno |
| Dieta | Plano/marcações do aluno | C / parcial | Coach: aluno sem plano; com texto de dieta ainda não visto |
| Avaliações | Anamnese, dobras, silhueta 2D | K / D | Avaliação do aluno pede token extra |
| Backup | Drive + registros | K / D | Restauração não testada |
| Safari iPhone | Perda de sessão/treino | D | Prioridade RC6; não reproduzido aqui |

Técnicas de treino no código/PDF (preservar): pirâmides, drop-set, rest-pause, cluster, bi-set, tri-set, superséries, isometria, cadência, RPE.

---

## 10. Varredura visual de produção (27/12/2026)

### Home — confirmado

- Marca V.DIAS, retrato, texto de propósito
- **Minha evolução** e **Área do treinador**
- Instalar no celular (link oficial `/exec`)
- Rodapé CREF (já público na home)

### Comparar semanas — aberto; números não capturados nesta rodada

Tela `screen-comparar` (`abrirComparar` → `carregarComparacao`). Você abriu; o navegador embutido não entregou a imagem dos totais (timeout de captura; iframe do Google). Identidade no canto **não** copiada. **Não** alterei filtros.

Estrutura (Index + GS `compararSemanas`, exige PIN):

- Semana A e Semana B (1–9; B padrão **4**)
- Base: **Executado** (padrão) / **Prescrito** — troca recarrega a API
- Visão: **Volume por grupo** (padrão) / **Carga por exercício** — só re-renderiza o que já veio
- Cartão **Totais · Semana A → B**: séries e volume (kg) com variação % (verde +, vermelho −, cinza 0%)
- Grupo: tabela Grupo / S_A / S_B / Var.; linha extra de volume se `temCarga`; vazio = “Sem dados de grupo nas semanas selecionadas.”; o servidor ignora o grupo “Não classificado” e ordena por séries da semana B
- Exercício: carga (kg) + RPE se houver + leitura: Progressão limpa, Atenção: carga e esforço subiram, Sinal de fadiga, Recuperação comprometida, Progressão com esforço maior, Estável, RPE não registrado; vazio = “Sem dados de exercício nas semanas selecionadas.”; ordena por volume da semana B

O servidor monta os dois lados com `calcularVolume` + `agruparExerciciosSemana` (abas de prescrição vs registros conforme a base). Somente leitura: mudar Semana/Base dispara GET, não grava.

### Avaliação física — Resumo confirmado

Tela `screen-avaliacao` (`abrirAvaliacao` → `vdGestAval('overview')` + `carregarAvaliacoesUI`). Identidade no canto **não** copiada. **Não** clicado **IMPRIMIR / SALVAR PDF** nem **SALVAR AVALIAÇÃO**.

Cinco abas: **RESUMO** (aberta) · **REALIZAR AVALIAÇÃO** · **COMPARAÇÃO / PROJEÇÃO** · **HISTÓRICO / GRÁFICOS** · **FOTOS**. As outras quatro não abertas nesta captura.

Resumo visto: **Evolução corporal**, Avaliação inicial **01/10/2026** × final **01/11/2026**, Objetivo **Análise neutra**. Aviso: “Composição corporal: métodos diferentes ou não especificados podem limitar a comparação…”

Cartões: Peso 74,5 kg (0) · Gordura 32 % (−4,9 p.p.) · Massa magra 50,66 kg (+3,65) · Cintura 80 cm (0). Painéis verde/vermelho: “Selecione um objetivo para contextualizar.”

Tabela **Todas as medidas** (Inicial / Final / Variação): peso estável; gordura 36,9 → 32; massa magra 47,01 → 50,66; IMC 26,4 (0); pescoço/ombros/tórax/cintura/abdômen/coxas/panturrilhas estáveis; quadril −3,7 cm; braço E −5 cm; braço D −4,9 cm.

No código, **Realizar** tem: importar PDF MFIT, data, método Dobras JP7 / Bioimpedância / Importada, idade, sexo, peso, altura, composição opcional, postura, dobras mm, circunferências, observações, prévia anatômica Corpo2D (não salva). Área do aluno (`screen-vd832`) pede confirmação extra por e-mail — não aberta aqui.

### Volume de treino — confirmado

Tela `screen-volume` (`abrirVolume` → API `volume` / `calcularVolume`). Identidade no canto **não** copiada (cartão do painel distinto do cadastro recém documentado). **Não** alterei filtros.

Padrão visto: Semana **Todas** · Sessão **Todas** · Base **Prescrito** · Visualização **Gráfico de barras**. Sem cartão de desequilíbrio (`vol-alertas` vazio). **Cards numéricos** e base **Executado** não abertos nesta captura.

Volume por grupo muscular (barras = séries; dourado = tem carga):

| Grupo | Séries | % | Volume |
|---|---|---|---|
| Quadríceps | 50,0 | 66,7% | 3.780 kg |
| Glúteos | 25,0 | 33,3% | 1.890 kg |
| **Total** | **75,0** | **100%** | **8.100 kg** |

Rodapé: 576 repetições contabilizadas. “Nas faixas, usamos o menor valor se as repetições feitas estiverem em branco.” Grupo “Não classificado” some da UI. Semana/Sessão/Base recarregam a API; Visualização só re-renderiza. Somente leitura.

### Espelho do treino — confirmado

Mesma UI do aluno (`screen-aluno-plano` + classe `vd46-coach`). Abre com `vd46Espelho` / `operacao:abrir`. Sair vira **Voltar ao painel**. Identidade **não** copiada. **Não** marcado Feito, descanso nem **Salvar treino executado**.

Vista: **Meus treinos**, Semana 1, sessão com selo **CONCLUÍDA**, progresso 0 feitos / 0 salvos nesta sessão. Cartão de exercício com séries **Aquecimento / Ajuste / Válida**, carga, última carga, **Aprender**, **Ver vídeo**, timer de descanso, RPE (1–10), recado ao treinador, checkbox Feito.

É o fluxo real de execução. Gravar daqui alteraria o histórico do aluno.

### Anamnese (treinador) — confirmado

Tela `screen-anamnese`. Estado visto: **Anamnese não preenchida** + “Envie o link para o aluno preencher pelo WhatsApp.” **ENVIAR LINK NO WHATSAPP** não clicado (dispara `enviarAnamneseWhatsApp`). Identidade no canto **não** copiada. Nenhuma resposta de saúde neste relatório.

Com anamnese preenchida (`obterAnamnese`): respostas + histórico de versões (`listarHistoricoAnamnese`, PAR-Q, lesões). Não visto nesta captura. Formulário público: `screen-anamnese-publica` / `?` anamnese.

### Cadastrar aluno — confirmado

Tela `screen-novo-aluno`. Título **Cadastrar Aluno**. Formulário vazio (só padrões). **Não** cadastrado. Grupos `vd1462`: Identificação e Contato e Treinamento abertos; **Endereço** e **Gestão profissional** fechados.

| Grupo | Campos vistos / no código |
|---|---|
| Identificação pessoal | Nome * · código gerado automaticamente · CPF · nascimento (`mm/dd/aaaa`) · responsável legal · CPF do responsável |
| Contato | WhatsApp (DDD ou + país) · e-mail (opcional; “necessário para confirmação das avaliações”) |
| Endereço (fechado) | CEP, logradouro, número, complemento, bairro, cidade, UF, texto livre |
| Treinamento | Objetivo · nível (padrão Intermediário) · frequência 1–7× (padrão 4) · Consultoria (online) / Presencial · aluno de teste (tira dos indicadores) · meta automática = frequência; checkbox para personalizar |
| Gestão profissional (fechado) | Status (Ativo/Pausado/Encerrado) · observações/restrições |

Botão **CADASTRAR**. Depois do sucesso (não visto): código, horários contratados, copiar, anamnese no WhatsApp.

### Editar cadastro — confirmado

Tela `screen-editar-aluno` (`abrirEdicao` + `vd1462CargaPerfil` / API `vd1462Cadastro`). Título **Editar Aluno**. Formulário preenchido desta conta. Identidade, CPF, contato, nascimento e texto de observações **não** copiados. **Não** clicado **SALVAR ALTERAÇÕES**, **Salvar meta semanal** nem **GERENCIAR HORÁRIOS CONTRATADOS**.

Grupos `vd1462` (no cadastro novo a Gestão começa fechada; aqui abre sozinha):

| Grupo | Estado visto |
|---|---|
| Identificação pessoal | Aberto. Nome * · código **somente leitura** (dourado) · CPF · nascimento (date) · responsável legal e CPF do responsável vazios |
| Contato | Aberto. WhatsApp · e-mail. Status: **E-mail cadastrado — aguardando confirmação** |
| Endereço | Fechado (não aberto nesta captura). No código: CEP, logradouro, número, complemento, bairro, cidade, UF, texto livre |
| Treinamento | Aberto. Objetivo preenchido · nível **Avançado** · frequência **6× / sem** · tipo **Presencial** · aluno de teste **desmarcado** · **Personalizar meta semanal** marcado · meta **6 sessão(ões) / semana** · texto “A meta inclui sessões completas com o treinador e por conta própria.” · aviso “Para mudar o modo, salve a meta semanal…” · **Salvar meta semanal** visível (grava `vd951`, separado do cadastro) |
| Gestão profissional | Aberto. Status **Ativo** · observações preenchidas (dado de saúde; texto fora deste arquivo) · resumo de acordo + horários fixos vigentes (plano individual, 4 atendimentos com o treinador, valor de teste, vários dias 60 min tipo POWER) |

Dois gravames distintos: **SALVAR ALTERAÇÕES** (`atualizar` + `perfil1462` / `versaoPerfil`) e **Salvar meta semanal**. **← Cancelar** volta ao painel. Código HTML bruto tem `edit-objetivo` duplicado; o rearranjo `vd1462` deixa um grupo só na UI.

### Menu ••• do aluno — confirmado

Sheet `#sheet-acoes` sobre o painel. Título = nome do aluno (não copiado). **Nenhuma ação acionada.**

| Item | `data-acao` | Destino no código |
|---|---|---|
| Espelho do treino | `espelho` | `vd46Abrir` |
| Volume de treino | `volume` | `abrirVolume` |
| Comparar semanas | `comparar` | `abrirComparar` |
| Avaliação física | `avaliacao` | `abrirAvaliacao` |
| Anamnese | `anamnese` | `abrirAnamneseTreinador` |
| Enviar acesso ao app | `entrega` | `enviarAcessoApp` (grava/envia) |
| Baixar plano em PDF | `pdf` | `baixarPdfPlano` |
| Editar cadastro | `editar` | `abrirEdicao` |
| Excluir aluno | `excluir` | `abrirConfirmacaoExclusao` |

Não clicar **Excluir**, **Enviar acesso** nem **PDF** nesta auditoria.

### Painel do treinador — confirmado

- 15 alunos
- Cartões: status, modalidade, frequência, WhatsApp, Prescrever, Evolução
- Filtros Todos / Consultoria / Presencial
- Busca
- Sino com pendência (gaveta aberta nesta etapa — ver abaixo)
- Mistura de e-mail verificado, não verificado e ausente

Nenhum nome, e-mail ou código de aluno é copiado para este relatório.

### Agenda (Dia, 27/12/2026) — confirmado

- Cabeçalho Index R4.8.29 · GS 14.6.5-R4.8.45
- + Novo, Agendar aluno, Gerenciar em lote · 28
- Dia / Semana / Mês
- Data em formato `12/27/2026` no campo; texto em português
- 0 atendimentos no domingo
- 0 registros / 0 realizados / 0h
- Google Agenda profissional: 0 encontrado · 0 exibido · 0 duplicado
- Não foi acionado: Novo, lote, sincronizar, salvar jornada, salvar calendário
- **Agendar aluno** e **Gerenciar em lote** abertos (ver abaixo)
- Modos **Semana** e **Mês** — ver abaixo

### Agenda (Semana, 21–27/12/2026) — confirmado

Aba **Semana** selecionada. Grade Seg–Dom: 21 a 27. Dia 27 destacado. O 21 mostra **1**; o 25 tem marcador especial; o 27 mostra traço (vazio). **Ver lista da semana** não clicado (exporia nomes).

Indicadores do **período da semana** (não só do domingo):

- 7 registros · 0 realizados · 0h previstas · 0h trabalhadas
- 0 faltas · **7 cancelados**
- Sem próximos atendimentos neste período

Google Agenda profissional: **1 encontrado · 1 exibido · 0 duplicado** — diferente do modo Dia no domingo (0/0/0). O evento Google está em outro dia da semana.

**Datas do período · 1** (fechado). Ferramentas: Filtros, Livres, Baixar, Ajustes (jornada). **Não** abertas. Não Novo, não recarregar/sync.

### Agenda (Mês, dezembro/2026) — confirmado

Aba **Mês**. Grade Seg–Dom, 1–31; 27 destacado. **Ver lista do mês** não clicado.

Indicadores do mês: **28 registros** · 0 realizados · **15h previstas** · 0h trabalhadas · 0 faltas · **13 cancelados**. Sem próximos a partir do 27 (28–31 só com marcador, sem contagem).

Google Agenda: **18 encontrado(s) · 4 exibido(s) · 14 duplicado(s) comprovado(s)**. **Datas do período · 3** (fechado).

Dias com número (atendimentos internos, sem nomes): 4, 5, 7, 10–12, 14, 16–18, 21. Marcador tipo losango em 1, 4, 8, 15, 25, **28–31** — bate com pausa/férias no código (`pausa483` / evento Google dia inteiro). RC6 citava férias 24–31/12; o 24 não tem losango nesta grade.

### Agendar aluno (horários recorrentes) — confirmado

Diálogo sobre a agenda Dia. Título **Horários recorrentes do aluno**. Não grava ao abrir; grava só em **Verificar e agendar** (prévia `salvarHorariosLoteVD` + `confirm` + gravação). **Não foi confirmado.**

Campos vistos:

- Select de aluno (lista do painel, omite inativos; o primeiro da lista já vem selecionado)
- Início (`type=date`, hoje; na UI `12/27/2026`)
- Término vazio (`mm/dd/aaaa`) — obrigatório no código
- Academia, padrão **POWER**
- Duração em minutos, padrão **60**
- Segunda a domingo: checkbox + horário, padrão **07:00** (o navegador mostrou AM)
- Texto: “Os horários contratados serão exibidos durante a vigência.”
- **Fechar** e **Verificar e agendar**

Validação no cliente: aluno, período (término ≥ início) e pelo menos um dia marcado; senão “Preencha aluno, período e dias.”

O formulário **não** carrega horários já contratados — só cria lote novo. A tela `screen-vd91-horarios` continua sendo o cadastro por aluno.

### Gerenciar em lote — confirmado

Diálogo **Gerenciar em lote · R4.8.29** (rótulo antigo; o botão da barra diz **· 28**). Ao abrir, dispara sozinho **Consultar período** (`vd426Previa`) — leitura. **Não** foram usados Editar, Excluir / cancelar nem Retirar avisos Google.

Campos e ações vistos (período 27/12/2026–27/12/2026, o mesmo dia da agenda):

- Início / Término (`type=date`, UI `12/27/2026`)
- Filtro de origem: Todos os registros (código também tem Atendimentos internos / Google Agenda)
- Filtro de aluno: Todos os alunos
- Consultar período
- Selecionar até 40 (0 marcados)
- Lista vazia: “Nenhum registro elegível neste filtro. Histórico e cancelados protegidos.”
- **0 elegíveis** — coerente com domingo sem atendimentos
- Novo local, Novo horário, Duração (min) 15–180
- Editar selecionados · Excluir / cancelar · Retirar avisos Google · Fechar

No código: teto de 40 por operação; edição mistura interno+Google é recusada; cada operação pede `confirm`; internos vão a `vd426Interno`, Google a `vd422Lote`.

### Evolução / Acompanhamento do aluno — confirmado

Aberta pelo botão **Evolução** da prescrição. Título **Acompanhamento do aluno** (`data-vd-visao=ambos`). Identidade no subtítulo **não** copiada. **Não** enviado recado, feedback nem aberta Alimentação daqui.

Vista (aluno sem treino salvo):

- **Relatório de treino:** nenhuma sessão registrada; **Enviar feedback**
- **Recado para o próximo treino** e **Feedback do treinador** (fechados)
- Centro: “Nenhum treino registrado ainda”
- Direita: **Alimentação**; “Meta semanal não definida”; texto padrão de propósito; **Mensal / Anual**
- **Calendário de frequência** dezembro/2026 (semana começa no domingo); **0 dias** com treino neste mês

Com histórico, o relatório lista sessões e o calendário marca dias em verde.

### Prescrever — confirmado

Tela `screen-prescrever`. **Não** foi salvo, excluído, importado nem gerado PDF. Identidade do aluno no canto **não** é copiada para este relatório.

Topo: Voltar, **Evolução**, **Consultar versões anteriores**. Barra **Consultar catálogo de prescrições** (overlay `presc-catalogo` — não aberto). Select **Semana** (1–9) e **Sessão** (A–G); nesta captura Semana 1 / Sessão A. **Imprimir / Salvar PDF**.

Lista **Exercícios desta sessão**: 8 itens nesta sessão, **16 no plano**. **Editar sessão em lote**, selecionar todos, **Excluir selecionados**. Cada linha: ordem, nome, séries×reps×carga, **Séries**, bandeira, remover.

Painel direito (fechados): **Prescrever exercício**, **Importar PDF**, **Biblioteca de modelos**, **Ações da semana e da sessão**. Semanas no código: 1–9; sessões A–G.

### Gestão comercial — confirmado (Recebimentos)

Tela `screen-vd834` em modo treinador. Título **Gestão comercial**. Intro: “Acompanhe recebimentos e organize seus serviços em um só lugar.” Nav: **Recebimentos** (ativa) · Planos e valores · Acordos por aluno · Configurar PIX.

Resumo visto: **Pago R$ 1.351,00** · **Pendente R$ 0,00** · **Vencido R$ 0,00**. Seis cartões, todos **Pago**. Sem nomes neste relatório.

Tipos de descrição: pagamento inicial do plano; consultoria online 30 dias (R$ 250); mensalidade treino em dupla (R$ 350); pagamento inicial do plano e avaliação (**R$ 1,00** — valor de teste). Formas: Pix e Dinheiro. Vencimentos/recebimentos em nov–dez/2026. Cada cartão: **Editar / registrar recebimento** e **Excluir**. Botão **+ Lançamento manual**.

**Não acionado:** lançamento, editar, excluir. Planos, Acordos e PIX — ver abaixo.

### Planos e valores — confirmado

Aba **Planos e valores** (`vd141Planos`). Texto: “Valores por pessoa. Alterações não modificam pagamentos ou contratos existentes.” **Não** foi clicado **Salvar tabela comercial**.

Tabela vista em 27/12/2026:

| Modalidade | Plano | Valor (R$) | Extra |
|---|---|---|---|
| Presencial individual | Base 2×/sem | 400 | Avaliação 200 |
| | Evolução 3×/sem | 600 | Avaliação 200 |
| | Performance 4×/sem | 800 | Avaliação 200 |
| Presencial em dupla (por pessoa) | Base 2×/sem | 300 | Avaliação 200 |
| | Evolução 3×/sem | 450 | Avaliação 200 |
| | Performance 4×/sem | 600 | Avaliação 200 |
| Aula avulsa | Aula avulsa | 100 | Avaliação 200 |
| Consultoria online | 30 dias | 250 | 30 dias de suporte |
| | Bimestral | 460 | 60 |
| | Trimestral | 630 | 90 |
| | Quadrimestral | 800 | 120 |
| | Semestral | 1080 | 180 |
| | Anual | 1920 | 365 |

Online usa **dias de suporte** no lugar da avaliação. Gravação: `vd141Planos` + `operacao:salvar` + revisão.

### Acordos por aluno — confirmado (sem aluno selecionado)

Aba **Acordos por aluno**. Painel **Planos contratados por aluno**. Select: **Selecione o aluno**. Nenhum contrato carregado. **Não** abri a lista de nomes.

No código, ao escolher aluno: `vd142Contrato`; resumo se status Confirmado; atalhos (inclui Contratos assinados); rascunho/confirmado via `vd1452Painel`. Não selecionar aluno nesta etapa, para não expor dados contratuais no relatório.

### Configurar PIX — confirmado

Aba **Configurar PIX**. Cartão **Configuração PIX**. **Não** foi clicado Salvar. **Chave, titular e banco não são repetidos neste relatório.**

Campos (preenchidos na produção):

- Chave PIX (vazio para desativar) — máx. 77; havia chave tipo e-mail
- Nome do titular — máx. 120
- Banco — máx. 100
- **Salvar configuração PIX** (`salvarPixVD13`) — o código pede `confirm` antes de gravar

No aluno: titular, banco, copiar chave, aviso para conferir no app do banco, atalho de comprovante. Chave vazia desativa o PIX.

### Capacidade operacional — confirmado

Diálogo `#vd-capacidade` sobre o painel. Título **Capacidade operacional**, **Fechar**, **Atualizar dados**. Consultado às **14:21** (27/12/2026). **Não** foi clicado Atualizar nem Abrir Execuções.

| Cartão | Valor visto | Fonte |
|---|---|---|
| Armazenamento do Drive | **0,031 / 400 GiB** · menos de 0,01% da cota | `DriveApp.getStorageUsed/Limit` |
| Envio de e-mail | **100 destinatários restantes** | `MailApp.getRemainingDailyQuota` (saldo diário) |
| Execuções e gatilhos | Texto + **Abrir Execuções ↗** | Link para o histórico do projeto GAS |

Cota de Drive folgada. Saldo de e-mail em 100 é o teto típico da cota diária do Apps Script (conta consumer); se for Workspace, o teto seria maior — **hipótese**: o app está no limite/cota consumer ou a API devolve o restante, não o total. Só um diálogo por vez.

### Orientações — confirmado

Tela `screen-vd833-coach`. Título **Orientações**. Lista: **Nenhuma orientação cadastrada.** (bate com a API da conta de processo: 0 itens). **Não** foi salvo nem limpo o formulário.

Formulário visto:

- Destinatário: **Todos os alunos** (`GERAL`); o select também recebe cada aluno do painel
- Categoria (padrão **Treinamento**): Treinamento, Recuperação, Sono, Hidratação, Comunicado, Outros
- Título (máx. 120) e texto (máx. 5000), ambos obrigatórios
- **Salvar orientação** (`salvarVD833`) e **Limpar / cancelar edição**

Com itens, cada cartão teria Editar e Excluir (`excluirVD833` + `confirm`). O aluno vê as publicadas em Minhas orientações.

### Gerenciar exercícios — confirmado

Tela `screen-gerenciar-exercicios`. Título no código: **Gerenciar Exercícios** / **Catálogo de Exercícios**.

Abaixo da ficha: filtros **Todos os grupos musculares** e **Todas as ilustrações**; cartões com miniatura, grupo, vídeo, ativo, ilustração, “Orientações completas”, **EDITAR** e **DESATIVAR**.

**Cadastrar exercício** (ficha única de novo) e busca não foram abertos nesta etapa. **Cadastrar em lote** — ver abaixo.

### Editor de exercício — confirmado

Mesmo formulário `#form-cadastro-exercicio` serve para novo e edição. Nesta captura o título era **Editar Exercício**; o botão **SALVAR ALTERAÇÕES**. **Não salvo.** **Visualizar ilustração** não clicado.

Campos vistos (um exercício de Core, sem grupo secundário):

| Campo | Observação |
|---|---|
| Nome | Obrigatório |
| Grupo muscular principal | Obrigatório; datalist de `listarGruposMusculares` |
| Grupo muscular secundário | Opcional |
| Link do vídeo | Opcional; HTTP(S) |
| Ilustração ou GIF | HTTPS; Cloudinary no exemplo |
| Visualizar ilustração | Prévia no próprio formulário |
| Orientações de execução | Texto; não pode começar com `=` |
| Cuidados técnicos | Idem |

Ao abrir a edição: nome/grupos começam **bloqueados** e o salvar desligado até `consultarProtecaoExercicio`. Histórico = nome presente em **Prescrição** ou **Registros**.

- Sem histórico (visto): “todos os campos podem ser editados.”
- Com histórico: nome e grupos protegidos; vídeo, ilustração e orientações livres.
- Falha na consulta: edição bloqueada.

Gravação: `editarExercicio` (ou `cadastrarExercicio` no novo). Esvaziar ilustração/execução/cuidados que já existiam pede confirmação.

### Cadastrar exercícios em lote — confirmado

Painel `#vd-lote-painel` na mesma tela. Título **Cadastro em lote**. Texto: “Preencha os cartões. Campos totalmente vazios serão ignorados.” **Não** foi clicado SALVAR TODOS, Limpar, Adicionar nem Remover.

Aberto com **6 cartões** vazios (Exercício 1–6). Cada um: Nome, Link do vídeo, Grupo principal, Grupo secundário, **Remover**. **Não** há ilustração, execução nem cuidados neste lote (isso só na ficha individual).

Ações: **+ Adicionar 3 campos** (teto 200 cartões) · **SALVAR TODOS** · **Limpar cadastrados** · **Fechar**.

No código: só linhas com algum campo preenchido entram; nome + grupo obrigatórios; vídeo HTTP(S); nomes duplicados no lote recusados; textos não podem começar com `= + @ -`; grava em fatias de 10 (`cadastrarExerciciosLoteVD`) depois de `confirm`. “Limpar cadastrados” tira da tela os já salvos; **não** apaga o catálogo.

### Catálogo de prescrições — confirmado

Tela `screen-catalogo`. Título **Catálogo de Prescrições**. Topo: Voltar, **Sincronizar**, **+ Novo**.

Vista com filtro **Todos**: **30 de 30 condições**. Dropdown “Todos os problemas (30)”. Busca por problema ou tratamento.

Chips de categoria: Todos · Musculação · Funcional · Prep. Física · Fisio.

Cartões: badge de categoria, texto do problema, protocolo de tratamento, **editar** / **excluir**. No recorte visível, os itens eram da categoria **Fisioterapêutico** (condições clínicas, não dados de aluno).

**Não acionado:** Sincronizar (grava na aba `Catalogo` o que faltar de `CATALOGO_BASE`, sem sobrescrever edição manual), Novo, editar, excluir, troca de filtro.

Há um overlay irmão para usar o catálogo ao prescrever (`presc-catalogo-overlay`) — não aberto.

### Indicadores — confirmado

O botão vira **Recolher indicadores**. Seis cartões no topo do painel (produção em 27/12/2026). São agregados; nenhum aluno listado nesta vista.

| Cartão | Valor visto | Critério no GS |
|---|---|---|
| Em risco ou parados | 5 | Carteira com status ≠ Ativo (`relatorioAdesao`) |
| Sem treinar 7+ dias | 6 | Sem treino ou ≥ 7 dias sem treinar |
| Reavaliações vencidas | 5 | Ativos sem avaliação ou última há ≥ 90 dias |
| Novos no mês | 12 | Cadastro nos últimos 30 dias |
| Adesão da carteira | 54% | Ativos com treino nos últimos 7 dias |
| Carga estagnada | 14 | Mesma carga em registros recentes (janela ~3 semanas, ≥ 2 registros) |

Alunos marcados como teste (`teste463`) saem desses indicadores. Cada cartão abre `screen-adesao` (evolução / configurar meta). **Nenhum cartão foi clicado.**

### Alimentação (treinador) — confirmado

Diálogo `#nut46` sobre o painel. Cabeçalho **V.DIAS / ACOMPANHAMENTO · Alimentação** e **Fechar**.

Vista inicial (nenhum aluno selecionado):

- Busca por nome ou código
- Lista à esquerda (nome + código; vem de `state.coachAlunos`)
- Direita: **Selecione um aluno** / “Consulte o plano e as marcações por data.”

Aluno selecionado nesta etapa: rótulo **Somente leitura**. Mensagem **Nenhum plano alimentar salvo.** (sem seletor de dia nem marcações). Identidade **não** copiada. **Não** marcada refeição.

Com plano, o código mostra seletor de dia (hoje + registros) e avisos de que as marcações são do aluno (`vd45DietaCoach`). A dieta do aluno é outro diálogo (`#vd44` Minha alimentação).

### Sino / notificações — confirmado

Gaveta à direita sobre o painel. Título **Notificações**. Ações no topo: **Marcar todas** e fechar. Cada item mostra tipo, data/hora, mensagem, identificação do aluno e **Marcar como lida**. Treinos parciais/concluídos também têm **Ver treino**.

Tipos vistos nesta captura (sem copiar nomes, e-mails ou códigos):

| Tipo na UI | Tipo no código | O que mostra |
|---|---|---|
| Aviso de sessão sem salvamento (≥ 2 h) | `treino_iniciado` | Data, semana, sessão; texto de salvamento não confirmado |
| **Fotos pendentes** | `fotos_vencidas` | Reavaliação após última avaliação (N dias) **ou** nenhuma avaliação desde o cadastro (N dias). Vários itens com hora `05:00` — rotina diária, não clique do treinador |
| **Treino parcial** | `treino_parcial` | Semana/sessão e quantos exercícios foram salvos |
| **Treino concluído** | `treino_concluido` | Semana/sessão com todos os exercícios da sessão salvos |

Não foi clicado: Marcar como lida, Marcar todas, Ver treino.

No servidor: aba `Notificacoes`; a lista é só o que ainda não está lido; marcar grava leitura na planilha. O cliente recarrega o sino a cada 60 s se a aba estiver visível.

Tipos previstos no Index e **não** vistos nesta captura: contato atualizado, anamnese nova/editada, aniversário, mensalidade.

### Encerramento da varredura visual (27/12/2026)

O responsável considerou a varredura **suficiente para organizar o código**. Itens abaixo são **não bloqueantes** (existem no Index RC2; não precisam de novo clique para modularizar):

números da comparação de semanas; abas Realizar / Comparação / Histórico / Fotos da avaliação; anamnese preenchida; grupo Endereço; detalhe de acordo; overlay do catálogo na prescrição; listas Semana/Mês da agenda; login próprio do aluno; dieta com texto; detalhe de um cartão de indicador; Evolução com histórico; Volume em Executado/Cards; `?contrato=1`; horários `vd91` dedicados.

---

## 11. Segurança, integridade e LGPD

### Confirmado

- Login de aluno por código basta para obter prescrição, histórico e rascunhos
- GET bloqueia `entradaAluno` / PIN / token na URL; POST com `action` na query executa as mesmas operações
- PIN comparado a `PIN_MESTRE` nas propriedades; 5 falhas/hora bloqueiam 30 min
- Web app anônimo
- Anamnese e avaliações no código incluem dados de saúde
- Identificadores e dados de prestador aparecem em dumps de código (risco se a pasta for compartilhada)
- PIN de treinador circulou em chat — **trocar depois da auditoria**

### Documentado / pendente

- Isolamento entre alunos no servidor: sessão exige `codigo` = titular; **não** foi feito teste de acesso cruzado
- Consentimento LGPD na anamnese (campos no código)
- Retenção de backups 30/90 dias; restauração não ensaiada
- Fotos de avaliação sob gestão do treinador (RC6)
- Logs em `VDIAS_Diag` (sem PIN/cargas, segundo comentário do código)

### Recomendações (não implementadas)

1. Não versionar dumps com ID de planilha, e-mail, CPF ou calendário
2. Trocar PIN após a auditoria
3. Testar isolamento de sessão em conta de teste
4. Tratar avaliações/anamnese como dados de saúde (acesso mínimo, backup, retenção)
5. Separar ambiente de teste com dados fictícios antes de qualquer escrita

---

## 12. Riscos do RC6 — estado nesta auditoria

| Item RC6 | Estado |
|---|---|
| Safari iPhone: logout / perda de preenchimento | Pendente (não testado no aparelho) |
| Backup e restauração | Só código; não restaurado |
| Agenda: férias 24–31/12, exclusão, ID | Mês: losango em 25 e 28–31; 24 sem marcador; sync não disparado |
| Desempenho da agenda (~12 s / ~59 s no RC6) | Não medido de novo |
| Silhueta corporal (coxas, pescoço, tórax) | Não testado; atlas 2D no código |
| Telefone internacional / seleção de compromissos | RC6 diz que o responsável confirmou |

---

## 13. Problemas

### Comprovados

1. Documentação RC6 (R4.8.43) desatualizada em relação à produção (R4.8.45-RC2)
2. Index RC3 local ≠ produção
3. Rótulo da agenda ainda diz Index R4.8.29
4. Projeto monolítico, nomenclatura histórica (`vd4`, `VD834`, missões numeradas)
5. Dumps duplicados e arquivo TOTVS alheio na pasta
6. Superfície POST vs GET para as mesmas ações
7. Importador `VD72_` não está no GS; `VD73_` (biblioteca) está

### Hipóteses

- Dieta: “Plano alterado em outra sessão” pode ser proteção de revisão, não falha
- Google 0/0/0 no domingo e 1/1/0 na semana: o evento Google não cai no dia 27
- Os 7 registros da semana serem todos cancelados explica 0h previstas/trabalhadas na semana
- 14 “duplicados comprovados” no mês: espelho interno vs Google filtrado, não falha de sync
- Losangos 28–31 = férias/descanso; 15h previstas estão antes do dia 27
- Falha do PIN na API (antes do login visual) pode ter sido valor/encoding diferente; não repetir teste de PIN por API
- Itens de fotos às 05:00 batem com lembrete diário de reavaliação (`fotos_vencidas`), não com ação manual na hora da captura

---

## 14. Plano de reorganização (proposta — não executar sem aprovação)

Princípio: incremental, com reversão, em cópia de teste.

| Fase | Objetivo | Critério de conclusão |
|---|---|---|
| 0 | Congelar fonte da verdade (RC2 + GS 4.8.45) | Este documento aceito |
| 1 | Cópia GAS + planilha fictícia; testar restore de backup | Restore ok; produção intocada |
| 2 | Inventário de acionadores e cabeçalhos reais das abas | Lista assinada |
| 3 | Reprodução Safari/iPhone (rascunho/sessão) | Caso aceito ou causa encontrada |
| 4 | Medir agenda (p95, erros) sem mudar fórmula | Números antes/depois |
| 5 | Organizar GS/Index por módulos **sem** mudar comportamento | Diff só de arquivos; regressão ok |
| 6 | Segurança: PIN, dumps, POST, LGPD | Itens 11 tratados |
| 7 | RC3 de alimentação, se ainda desejado | Comparação + aprovação |

Não reescrever o sistema. Não migrar para Firebase/Supabase/Kotlin sem medição e decisão sua.

---

## 15. Melhorias (classificadas)

**A. Correções necessárias** (quando houver evidência e aprovação)

- Alinhar documentação à R4.8.45-RC2
- Investigar Safari/iPhone
- Testar restore dos backups
- Esclarecer 0 eventos no Google em 27/12

**B. Melhorias recomendadas**

- Modularizar GS/Index em arquivos do projeto GAS
- Centralizar config (PIN, planilha, calendário) só em propriedades — sem fallbacks no fonte
- Padronar nomes
- Medir `[VDIAS_PERF]` já existente

**C. Futuro (RC6 / PRO — só com aprovação)**

- RIR e %1RM
- Relatório mensal automático
- Periodização
- Cobrança automática
- Apps nativos / domínio próprio

---

## 16. Registro de decisões

| Data | Decisão |
|---|---|
| RC6 | Manter stack atual; não descartar dados |
| 27/12/2026 | Produção = R4.8.45-RC2 |
| 27/12/2026 | Auditoria usa conta de processo (aluno real desse processo) |
| 27/12/2026 | Não gravar treino/pagamento/avaliação |
| 27/12/2026 | Não sincronizar nem criar compromisso na agenda |
| 27/12/2026 | Não marcar notificações como lidas nem abrir “Ver treino” |
| 27/12/2026 | Agendar aluno: só leitura; não clicar Verificar e agendar |
| 27/12/2026 | Gerenciar em lote: só leitura; não editar/excluir/retirar avisos |
| 27/12/2026 | Alimentação: só a lista; não abrir plano nem marcar refeição |
| 27/12/2026 | Alimentação: aluno sem plano; somente leitura; não marcar |
| 27/12/2026 | Indicadores: só os 6 cartões; não abrir lista nem meta |
| 27/12/2026 | Catálogo: só leitura da lista; não sincronizar/novo/editar/excluir |
| 27/12/2026 | Gerenciar exercícios: ficha aberta; não salvar/desativar/lote |
| 27/12/2026 | Editor de exercício: só leitura; não salvar nem visualizar ilustração |
| 27/12/2026 | Cadastro em lote de exercícios: painel aberto; não salvar |
| 27/12/2026 | Orientações: só leitura; não salvar |
| 27/12/2026 | Capacidade: não atualizar de novo nem abrir Execuções |
| 27/12/2026 | Gestão comercial: só Recebimentos; não lançar/editar/excluir |
| 27/12/2026 | Planos e valores: só leitura; não salvar tabela |
| 27/12/2026 | Acordos: só a seleção; não abrir contrato de aluno |
| 27/12/2026 | PIX: só leitura; não salvar; chave fora deste arquivo |
| 27/12/2026 | Agenda Semana: só leitura; não lista, sync, novo, baixar |
| 27/12/2026 | Agenda Mês: só leitura; não lista, sync, novo |
| 27/12/2026 | Prescrever: só leitura; não salvar, excluir, PDF nem importar |
| 27/12/2026 | Evolução: só leitura; não enviar recado/feedback |
| 27/12/2026 | Menu •••: só o sheet; não excluir, enviar acesso nem PDF |
| 27/12/2026 | Novo aluno: só o formulário; não cadastrar |
| 27/12/2026 | Anamnese: vazia; não enviar WhatsApp |
| 27/12/2026 | Espelho: só leitura; não salvar treino |
| 27/12/2026 | Comparar semanas: não alterar filtros para gravar (só lê) |
| 27/12/2026 | Editar cadastro: só leitura; não salvar, meta nem horários |
| 27/12/2026 | Volume: só leitura; não mudar filtros |
| 27/12/2026 | Avaliação: só Resumo; não salvar, PDF nem importar |
| 27/12/2026 | Varredura visual do treinador encerrada; restante não bloqueia organizar código |

---

## 17. Próxima etapa

Varredura visual do treinador **encerrada** (decisão do responsável, 27/12/2026). Produção intocada.

Antes de mexer em código:

1. Aceitar este documento como fonte da verdade (Index RC2 + GS R4.8.45)
2. Trabalhar só em **cópia** GAS + planilha fictícia
3. Não publicar Index RC3
4. Trocar o PIN de treinador depois da auditoria
5. Modularizar **sem** mudar comportamento (fase 5); cabeçalhos/acionadores/Safari/restore ficam para as fases 1–3 se for gravar dados ou mexer em gatilhos

---

## 18. Como usar este documento

- Outro desenvolvedor deve tratar **Index RC2 + GS R4.8.45** como produção
- Qualquer mudança começa por cópia de teste e este inventário
- Perguntas em aberto: acionadores reais, cabeçalhos das abas, arquivos `VDIAS_Corpo2D_*`, restore de backup, Safari
