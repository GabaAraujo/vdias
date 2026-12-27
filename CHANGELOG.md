# Changelog

## 2026-12-27 — alunos rotativos e stack Firebase

### Feito

- Registrada a stack escolhida: Hosting, Firestore e Auth.
- Definida a guarda de aluno inativo sem apagar o histórico.
- Estimada a cota de 1 GiB: cadastro inativo cabe; sessão antiga vai para arquivo no Drive após 18 meses.
- Produção e login atuais não foram alterados.

### Não executado

- Troca de login na produção
- Ativação do Auth no projeto de teste
- Cloud Functions
- Plano Blaze
- Commit Git

## 2026-12-27 — arquitetura para 100+ alunos

### Feito

- Documentada a arquitetura alvo em `VDIAS_Arquitetura_100_Alunos.md`.
- Definido o modelo Firestore em `backend/dados/firestore-modelo.json`.
- Criados índices de consulta para alunos, pagamentos, sessões e avaliações.
- O painel de teste passou a listar 120 alunos fictícios.
- A ação `alunos` de teste aceita página, limite, busca e tipo.
- Nenhum aluno, CPF, anamnese, pagamento ou planilha foi copiado.
- Firestore continua vazio, com regras fechadas.
- O `/exec` de produção não foi alterado.

### Não executado

- Cloud Functions
- Plano Blaze
- Carga de dados reais no Firestore
- Alteração do `/exec` de produção
- Commit Git

## 2026-12-27 — partes 2 e 3 no ambiente de teste

### Feito

- O frontend passou a falar HTTP quando `google.script.run` não existe.
- Criada a API fictícia de teste em `frontend/js/14-api-http.js`.
- Publicado o service worker `sw-api-teste.js` para responder `POST /api` no Hosting, sem Cloud Functions.
- Publicado o Hosting de teste com `Cache-Control: no-cache`.
- Login fictício de aluno e treinador no endereço de teste.
- Nenhum aluno, CPF, anamnese, pagamento ou planilha foi copiado.
- Firestore continua vazio, com regras fechadas.
- O `/exec` de produção não foi alterado.

### Verificação

- Em `https://projeto-vdias.web.app/`, o aluno de teste entrou, abriu o onboarding e viu o treino fictício.
- O treinador de teste entrou e viu 1 aluno fictício no painel.
- A Central de Contratos de teste mostrou que ainda não está ligada.

### Não executado

- Dados no Firestore
- Cloud Functions
- Central de Contratos no ambiente de teste
- Domínio próprio
- Alteração do `/exec` de produção
- Commit Git

## 2026-12-27 — parte 1 Firebase de teste

### Feito

- Autorizado o Firebase CLI na conta do projeto `projeto-vdias`.
- Publicado o Hosting de teste em `https://projeto-vdias.web.app`.
- Publicadas as regras do Firestore fechadas: leitura e escrita negadas.
- Nenhum aluno, CPF, anamnese, pagamento ou planilha foi copiado.

### Verificação

- Home, login do aluno e Central de Contratos abriram no Hosting.
- Login de teste mostrou: `Abra o app pela URL do Apps Script`.
- A Central mostrou: `google is not defined`.

### Não executado

- Ponte HTTP do frontend
- Login fictício
- Dados no Firestore
- Domínio próprio
- Alteração do `/exec` de produção
- Commit Git

## 2026-12-27 — divisão em pastas (local)

### Feito

- Separado o frontend em `frontend/html`, `frontend/css` e `frontend/js`.
- Extraídos os 42 blocos de CSS do Index e o CSS da Central de Contratos.
- Extraído o JavaScript do textarea e os 13 scripts finais do Index.
- Separado o backend Apps Script em pastas por responsabilidade.
- Gerado o pacote plano `apps-script/` com os mesmos `.gs`.
- Mantido `apps-script/Index.html` idêntico ao Index RC2, para o editor do Google.

### Verificação estática

- 425 funções presentes (412 do GS principal, incluindo 9 que não começam no início da linha, + 13 da Central).
- Nenhum nome de função duplicado.
- Remontagem do Index a partir das partes ficou idêntica ao dump RC2.
- Dumps originais com o mesmo SHA-256 de antes.

### Não executado

- Teste no `/exec` publicado
- Teste no editor do Apps Script
- Publicação
- Conversão para Java ou APK
- Commit Git

## 2026-12-27 — ciclo 1 de modularização (local)

### Feito

- Congelados os dumps RC2 e contratos em `referencia-r4-8-45-rc2/`.
- Movidos Config, Utilitários e Dados para arquivos próprios.

### Reversão

Descartar `frontend/`, `backend/` e `apps-script/` e voltar aos dumps originais.
