# 7. Plano de implementação por etapas

Cada etapa é pequena, testável e reversível. Nada começa sem aprovação. Produção `/exec` permanece intocada até um aceite específico.

## Etapa 0 — acordo

- Aprovar esta auditoria
- Aprovar ou ajustar a proposta de redesign
- Skills do pacote mínimo instaladas em `.cursor/skills/` neste ambiente de testes
- Confirmar ambiente de trabalho: Hosting de teste, nunca dados reais

**Saída:** lista P0 fechada.

## Etapa 1 — acessibilidade de base (P0, sem redesenhar)

Arquivos: `frontend/html/index.html`, `frontend/css/painel.css`

- Viewport sem bloqueio de zoom
- `:focus-visible` em botões, links, inputs
- Alvos de 44 px nos controles de treino e ícones
- Toast com `aria-live`
- Spinner com `role="status"`
- Contraste de textos `#666` / `#777`

**Teste:** teclado na home, login e dashboard; zoom 200%; `prefers-reduced-motion`.  
**Reversão:** diff pequeno de HTML/CSS.

## Etapa 2 — tokens

Arquivo: `frontend/css/painel.css` (bloco inicial)

- Completar tokens semânticos
- Trocar hex dos componentes base (`.vd-card`, botões, inputs) para `var(--…)`
- Manter o visual atual nesta etapa

**Teste:** home, login, aluno, treinador sem regressão de cor.  
**Reversão:** tokens são aditivos.

## Etapa 3 — dashboard do aluno

Arquivos: trecho `#vd83-home` em `index.html`, CSS do aluno, funções de render já existentes

- Reordenar: treino → semana → orientação → evolução → mais
- CTA iniciar/continuar
- Tiles viram lista secundária ou “Mais”
- Estados vazios com texto real

**Teste:** aluno fictício `VD-TESTE01` no Hosting de teste; sem prescrição; com meta; sem meta.  
**Reversão:** o markup antigo pode ficar atrás de uma classe até o aceite.

## Etapa 4 — navegação e retomada

Arquivos: `navigateTo`, `vd83Ir`, nav do aluno

- Voltar de telas secundárias restaura o treino se ele estava aberto
- Dashboard mostra sessão em andamento
- `aria-current` na nav
- Confirmação ao sair do modo treino

**Teste:** iniciar treino, abrir evolução, voltar, recarregar.  
**Reversão:** funções de navegação isoladas.

## Etapa 5 — modo academia

Arquivos: render de exercícios, descanso, salvar

- Exercício atual em destaque
- Stepper de carga
- Timer persistente
- Próximo exercício visível
- Lista completa continua acessível
- Preservar RPE obrigatório, rascunho, fila e trava de salvamento

**Teste:** registrar série, matar a aba, reabrir, conferir rascunho e timer; salvar; tentar salvar de novo.  
**Reversão:** modo novo ao lado do render atual, desligável.

## Etapa 6 — nav mobile/desktop

- 4 destinos no aluno
- “Mais” com dieta, calendário, pagamentos, perfil, orientações, WhatsApp
- Desktop em coluna
- Verificar 320, 375, 390, 768, 1024, 1440

## Etapa 7 — estados, performance medida, limpeza

- Empty/error/loading por bloco do dashboard
- Baseline Lighthouse/CWV no teste
- Só então: imagens fora do HTML, scripts com `defer` se seguro
- Funções duplicadas por último, com regressão do próximo treino

## Etapa 8 — treinador e contratos

Alinhar tokens e foco. Sem mudar regras de prescrição, agenda ou financeiro.

## Validação obrigatória antes de qualquer etapa ser dada como concluída

- Rotas visuais (telas) abrem
- Botões da etapa funcionam
- Viewports combinados
- Teclado e foco
- Erro e carregamento
- API de teste responde o mesmo contrato
- Nenhuma função existente removida
- Resultado registrado: o que rodou e o que não rodou

## O que esta etapa 1 da auditoria não executou

- Clique real no Hosting de teste
- Login de aluno ou treinador
- Lighthouse
- axe / pa11y
- Leitor de tela
- Publicação

Esses testes entram a partir da Etapa 1 de implementação, no ambiente fictício.
