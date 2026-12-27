# V.DIAS — domínio próprio e banco Google

**Data:** 27 de dezembro de 2026  
**Pedido:** publicar no domínio próprio e usar Firebase ou outro banco Google gratuito, em partes.  
**Produção:** permanece no `/exec` atual.  
**Projeto Firebase de teste:** `projeto-vdias`.

## Por que a cópia local não entra

O painel chama `google.script.run`. Essa ponte só existe quando a página é servida pelo Apps Script. Hospedar o HTML em outro domínio, sozinho, não autentica aluno nem treinador.

## Banco gratuito do Google

Para este tamanho (cerca de 15 alunos hoje, mais de 100 depois), o banco gratuito adequado é o **Cloud Firestore**, com consulta por aluno e resumo no painel.

| Serviço | Gratuito? | Uso no V.DIAS |
|---|---|---|
| Firebase Hosting | Sim, com domínio e SSL | Publicar o painel |
| Cloud Firestore | Sim, no plano Spark | Guardar alunos, treinos e registros |
| Firebase Auth | Sim, no plano Spark | Login |
| Cloud Functions | Cota grátis só no Blaze, com cartão | API das regras de negócio |
| Cloud SQL | Só teste de 3 meses | Não usar |

Fonte: [Firebase Pricing](https://firebase.google.com/pricing), 27/12/2026.

## Partes

1. Criar um projeto Firebase isolado, sem dados reais. **Feito:** Hosting em `https://projeto-vdias.web.app` e Firestore vazio com regras fechadas.
2. Fazer o frontend falar HTTP, além de `google.script.run`. **Feito no ambiente de teste.**
3. Login fictício de aluno e treinador. **Feito em** `https://projeto-vdias.web.app`.
4. Adaptar a arquitetura para mais de 100 alunos. **Base feita no teste:** modelo Firestore, índices e 120 alunos fictícios. A API real no Firebase depende do plano Blaze.
5. Migrar módulos um a um.
6. Só então apontar o domínio e considerar desligar o `/exec`.

Nenhuma parte copia CPF, anamnese, pagamentos ou a planilha de produção.
