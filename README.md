# V.DIAS

Sistema do treinador para alunos, treinos, agenda, financeiro e contratos.

Produção atual: Apps Script, Index `R4.8.45-RC2`, backend `14.6.5-R4.8.45`.

Esta pasta contém dumps de referência e uma cópia de trabalho. A produção continua no `/exec`. O ambiente de teste está em `https://projeto-vdias.web.app`.

O backend atual é Google Apps Script. A divisão em pastas prepara o caminho para um aplicativo depois, sem reescrever o servidor em Java nesta etapa.

O projeto Firebase de teste é `projeto-vdias`. A pasta `hosting/public/` é montada por `scripts/montar_hosting.py` e publicada em `https://projeto-vdias.web.app`. Isso não substitui o `/exec`. No Hosting de teste, o login usa dados fictícios. A produção continua no Apps Script.

Para mais de 100 alunos, o desenho alvo está em `VDIAS_Arquitetura_100_Alunos.md`. A stack escolhida é Firebase Hosting, Cloud Firestore e Firebase Auth. Aluno inativo permanece no banco; o painel lista os ativos. O painel de teste lista 120 cadastros fictícios. O Firestore de teste continua vazio e fechado.

## Interface de trabalho

Veja o [Design System](docs/design-system/README.md), as [capturas do ambiente local](docs/design-system/previas.md) e o [roteiro de testes](docs/design-system/validacao.md). O redesign está em `frontend/` e na montagem local de `hosting/public/`. As capturas e o roteiro não atestam publicação remota.

## Estrutura

| Pasta | Conteúdo |
|---|---|
| `frontend/html/` | Telas: painel e Central de Contratos |
| `frontend/css/` | Estilos extraídos do Index e do Contrato |
| `frontend/js/` | JavaScript do painel, boot, motor 2D e contratos |
| `backend/` | Apps Script separado por responsabilidade |
| `apps-script/` | Pacote plano para o editor do Google, gerado a partir de `backend/` |
| `referencia-r4-8-45-rc2/` | Cópia congelada dos dumps RC2 e contratos |
| `montagem/` | Originais e HTML marcado para remontar o Index |

Os dumps `Codigo_GS_VDIAS_R4_8_45_RC2.txt` e `Index_VDIAS_R4_8_45_RC2.txt` continuam na raiz e não devem ser editados.

## Frontend

O Index publicado misturava HTML, 42 blocos de CSS e o JavaScript principal dentro de um `<textarea>`.

Na cópia de trabalho:

- `frontend/html/index.html` — marcação das 25 telas
- `frontend/css/painel.css` — os 42 blocos, na ordem original
- `frontend/js/01-runtime.js` — o JavaScript que estava no textarea, já decodificado
- demais arquivos em `frontend/js/` — boot, motor 2D e scripts finais

O HTML do aplicativo chama `google.script.run` quando a página vem do Apps Script. Fora dele, `frontend/js/14-api-http.js` envia o mesmo contrato para HTTP. No Hosting de teste, o service worker `sw-api-teste.js` responde com dados fictícios. A Central de Contratos de teste ainda não está ligada.

## Backend

O editor do Google não usa pastas. Por isso `backend/` organiza o código no disco e `apps-script/` repete os mesmos `.gs` numa lista plana.

| Arquivo | Responsabilidade |
|---|---|
| `01_Config.gs` | Versão, limites, abas iniciais, modo de acesso |
| `00_Entrada.gs` | `doGet`, `doPost`, `apiServidor`, `rotear` |
| `02_Auth.gs` | Sessão, PIN, acesso de aluno e treinador |
| `03_Util.gs` | Texto, datas, códigos |
| `04_Dados.gs` | `planilha()`, `aba()` e estrutura |
| `10_Alunos.gs` | Cadastro, aceite, exclusão |
| `11_Exercicios.gs` | Catálogo, grupos, vídeos |
| `12_Prescricao.gs` | Plano de treino e templates |
| `13_Execucao.gs` | Registro, histórico, volume, metas |
| `14_Avaliacao.gs` | Avaliação física e Corpo 2D |
| `15_Anamnese.gs` | Anamnese e histórico |
| `16_Agenda.gs` | Horários e Google Agenda |
| `17_Financeiro.gs` | Planos, PIX, mensalidade |
| `18_Contratos.gs` | Central e assinatura |
| `19_Comunicacao.gs` | Notificações, lembretes, avisos |
| `20_Dieta.gs` | Acompanhamento alimentar |
| `21_Backup.gs` | Backups e limpeza |
| `90_Operacao.gs` | Testes, diagnóstico, instaladores |

Os nomes públicos (`doGet`, `apiServidor`, `planilha`, `texto`, ações do `rotear`) foram preservados. No Apps Script, todos os `.gs` continuam no mesmo escopo global.

## Pacote Google

`apps-script/Index.html` permanece o Index RC2 montado, com o boot por textarea. Isso evita mudar o HTML publicado enquanto o frontend em pastas ainda não foi testado no `/exec`.

Para remontar esse Index a partir das partes:

```bash
python3 scripts/remodularizar_r4.py
```

## O que esta divisão não fez

- Não publicou no `/exec`
- Não alterou planilha, agenda, PIN ou autenticação
- Não converteu o backend para Java
- Não criou APK
- Publicou o Hosting de teste em `projeto-vdias.web.app`, com login fictício
- Não testou o fluxo completo no editor do Apps Script

## Reversão

Usar de novo os dumps em `referencia-r4-8-45-rc2/` ou os `.txt` originais da raiz.
