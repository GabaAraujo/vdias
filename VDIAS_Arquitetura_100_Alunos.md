# V.DIAS — arquitetura para mais de 100 alunos

**Data:** 27 de dezembro de 2026  
**Pedido:** adaptar a arquitetura para mais de 100 alunos.  
**Stack escolhida:** Firebase Hosting, Cloud Firestore e Firebase Auth.  
**Produção:** permanece no `/exec`.  
**Ambiente de teste:** `https://projeto-vdias.web.app`.

## O limite de hoje

Com cerca de 15 alunos o sistema atual funciona. Acima de 100, três pontos apertam:

1. O Apps Script aceita **30 execuções simultâneas** por conta. No horário de pico, vários alunos abrindo o treino ao mesmo tempo podem receber erro.
2. A planilha lê faixas inteiras. `listarAlunos_`, `acharAluno_` e o dashboard percorrem cadastro, registros e avaliações. O histórico cresce com o número de alunos e de sessões.
3. A gravação usa `LockService`. Um aluno salvando o treino segura a fila dos demais.

Fontes: código R4.8.45 e [cotas do Apps Script](https://developers.google.com/apps-script/guides/services/quotas), 27/12/2026.

## Arquitetura alvo

```
Navegador
  → Firebase Hosting (tela)
    → Firebase Auth (login)
      → API HTTP
        → Cloud Firestore
Google Agenda continua nos compromissos
Drive continua nos backups e no arquivo antigo
```

O navegador não fala com o banco. A API confere o token do Auth e lê só o documento do aluno, a sessão do dia e o resumo do painel.

## Como o banco fica organizado

| Caminho | Uso |
|---|---|
| `alunos/{codigo}` | Cadastro e resumo |
| `alunos/{codigo}/prescricoes/{id}` | Plano de treino |
| `alunos/{codigo}/sessoes/{id}` | Uma sessão completa, com as séries dentro |
| `alunos/{codigo}/avaliacoes/{id}` | Avaliação física |
| `alunos/{codigo}/anamnese/{id}` | Anamnese |
| `pagamentos/{id}` | Financeiro, consulta por código |
| `painel/dashboard` | Contadores do treinador |
| `sessoesAuth/{token}` | Sessão com validade |

O modelo está em `backend/dados/firestore-modelo.json`. Os índices estão em `firestore.indexes.json`. As regras continuam fechadas: leitura e escrita negadas no cliente.

## Cota gratuita do Firestore

No plano Spark: 50 mil leituras/dia, 20 mil escritas/dia, 1 GiB. Fonte: [Firebase Pricing](https://firebase.google.com/pricing), 27/12/2026.

Estimativa com consulta por aluno, sem varrer histórico:

| Alunos | Leituras/dia | Escritas/dia |
|---|---|---|
| 15 | cerca de 800 | cerca de 200 |
| 100 | cerca de 5.000 | cerca de 1.500 |
| 150 | cerca de 7.500 | cerca de 2.200 |

Isso cabe na cota gratuita. Se o painel lesse todas as sessões de todos os alunos, 100 alunos estourariam as 50 mil leituras em poucas aberturas.

## O que o plano gratuito ainda não cobre

Cloud Functions exigem o plano Blaze, com cartão. Sem isso, a API real no Firebase não sobe. Enquanto isso:

- a produção continua no Apps Script e na planilha;
- o Hosting de teste usa API fictícia;
- o Firestore de teste permanece vazio e fechado.

A API no Firebase é o passo que tira o teto de 30 execuções simultâneas. Trocar só a planilha pelo Firestore e manter o Apps Script ainda deixa esse teto.

## Autenticação e permissões

Nesta etapa nada muda na produção. A troca de login será feita só depois da sua aprovação.

Desenho proposto:

- **Treinador:** Firebase Auth com e-mail e senha. O PIN atual deixa de ser a porta principal.
- **Aluno:** Firebase Auth. O código atual pode continuar como vínculo do cadastro na transição.
- A API confere o token. O Firestore permanece fechado no navegador.
- Conta inativa perde o acesso, e o histórico permanece no banco.

No plano Spark, o Auth por e-mail cabe folgado: o limite publicado é de 50 mil usuários ativos por mês. Login por SMS não entra, porque exige Blaze.

## Alunos rotativos e inativos

O teto de 150 vale para alunos **ativos**. Quem sai não precisa ser apagado.

Como guardar:

1. O cadastro muda para `Pausado`, `Encerrado` ou `Inativo`.
2. Anamnese, avaliação, pagamento e contrato ficam no mesmo aluno.
3. O painel padrão lista só `Ativo`. Inativo entra pela busca ou por um filtro.
4. A conta de Auth do aluno inativo é desligada. O histórico continua consultável pelo treinador.
5. Sessões dos últimos 18 meses ficam no Firestore. Sessões mais antigas vão para arquivo no Drive.

O cadastro de inativos **não estoura** a cota de 1 GiB. Mil fichas inativas, com índices, ocupam poucos megabytes.

O que pode aproximar 1 GiB é o histórico de treinos de todos os anos, ativos e inativos. Com 150 ativos e cerca de 4 sessões por semana, a estimativa é:

| Tempo guardando todas as sessões | Espaço estimado |
|---|---|
| 1 ano | cerca de 0,25 GiB |
| 2 anos | cerca de 0,50 GiB |
| 3 anos | cerca de 0,75 GiB |
| 4 anos | cerca de 1,00 GiB |

Por isso o arquivo no Drive entra na regra: o Firestore fica com o que o dia a dia consulta; o histórico antigo continua guardado, fora da cota quente.

Leituras diárias também não sobem só porque existem inativos. Documento parado não conta leitura. A cota de 50 mil leituras/dia só é usada quando alguém abre o dado.

## O que já está no ambiente de teste

- 120 alunos fictícios no painel de teste.
- Busca e filtro por tipo continuam na tela atual.
- A ação `alunos` aceita `pagina`, `limite`, `busca` e `tipo`, e ainda devolve a lista completa quando o limite não vem.
- Login do aluno de teste continua em `VD-TESTE01`.
- Nenhum aluno real, CPF, anamnese ou pagamento foi copiado.

## Próximos passos

1. Aprovar o desenho de login: Auth do treinador e do aluno.
2. Ligar o Blaze, se você autorizar o cartão no projeto `projeto-vdias`.
3. Subir a API em Cloud Functions lendo o modelo acima, ainda sem dados reais.
4. Migrar um módulo por vez.
5. Só então apontar o domínio e considerar desligar o `/exec`.
