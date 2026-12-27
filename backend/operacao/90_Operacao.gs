/**
 * V.DIAS — operacao
 * Arquivo: 90_Operacao.gs
 * Funções movidas do dump R4.8.45-RC2 sem reescrever o corpo.
 */

function diagnostico() { vd4ExigirContextoInterno_();
  var email = emailLogado();
  return {
    ok: true,
    versao: VERSAO,
    tz: Session.getScriptTimeZone(),
    modoAcesso: MODO_ACESSO,
    bloqueiaEmailDiferente: BLOQUEAR_EMAIL_DIFERENTE,
    emailDetectado: email,
    treinador: ehTreinador(email)
  };
}

/* =============================================================
   LIMITES
   ============================================================= */
function INSTALAR_TRIGGERS() { vd4ExigirContextoInterno_();
  var existentes = ScriptApp.getProjectTriggers();
  for (var i = 0; i < existentes.length; i++) {
    if (existentes[i].getHandlerFunction() === 'verificarLembretes') {
      ScriptApp.deleteTrigger(existentes[i]);
    }
  }
  ScriptApp.newTrigger('verificarLembretes')
    .timeBased()
    .everyDays(1)
    .atHour(8)
    .create();
  Logger.log('Acionador diario instalado: verificarLembretes as 08h.');
}

function REMOVER_TRIGGERS() { vd4ExigirContextoInterno_();
  var existentes = ScriptApp.getProjectTriggers();
  var n = 0;
  for (var i = 0; i < existentes.length; i++) {
    if (existentes[i].getHandlerFunction() === 'verificarLembretes') {
      ScriptApp.deleteTrigger(existentes[i]);
      n++;
    }
  }
  Logger.log('Acionadores removidos: ' + n);
}

function TESTE_LEMBRETES() { vd4ExigirContextoInterno_();
  var alunos = listarAlunos_();
  var hojeTxt = hoje();
  var hojeMs = dataParaMs(hojeTxt);
  Logger.log('Hoje: ' + hojeTxt);
  Logger.log('Alunos: ' + alunos.length);
  for (var i = 0; i < alunos.length; i++) {
    var al = alunos[i];
    if (String(al.status || '').toLowerCase() !== 'ativo') continue;
    var inicio = normData(al.inicio);
    if (!inicio) { Logger.log(al.nome + ' | sem data de inicio'); continue; }
    var vencMs = proximoVencimento(dataParaMs(inicio), hojeMs);
    var diasAte = vencMs ? Math.round((vencMs - hojeMs) / 86400000) : '-';
    Logger.log(al.nome + ' | inicio: ' + inicio
      + ' | prox.venc: ' + (vencMs ? msParaData(vencMs) : '-')
      + ' | em ' + diasAte + 'd');
  }
}
function VER_TRIGGERS() { vd4ExigirContextoInterno_();
  var lista = ScriptApp.getProjectTriggers();
  Logger.log('Total: ' + lista.length);
  for (var i = 0; i < lista.length; i++) {
    Logger.log((i + 1) + ') ' + lista[i].getHandlerFunction()
      + ' | tipo: ' + lista[i].getEventType());
  }
}
/* =============================================================
   AVISOS DO ALUNO - mensalidade e fotos
   Consulta sem registro de leitura. O aluno ve o aviso e clica OK.
   ============================================================= */
function TESTE_AVISOS_ALUNO() { vd4ExigirContextoInterno_();
  var codigo = 'VD-DIAS';
  var r = avisosAluno(codigo);
  Logger.log('Aluno: ' + codigo);
  Logger.log('ok: ' + r.ok);
  Logger.log('avisos: ' + JSON.stringify(r.avisos, null, 2));
}
function TESTE_VOLUME() { vd4ExigirContextoInterno_();
  var r = calcularVolume({ codigo: 'VD-TVUJ' });
  Logger.log(JSON.stringify(r, null, 2));
}

function TESTE_COMPARAR() { vd4ExigirContextoInterno_();
  var r = compararSemanas({ codigo: 'VD-TVUJ', semanaA: 1, semanaB: 4, base: 'executado' });
  Logger.log(JSON.stringify(r, null, 2));
}

function TESTE_PIRAMIDE() { vd4ExigirContextoInterno_();
  var r = volumeDoExercicio(4, 10, 0, '80/85/90/95', '10/10/10/10');
  Logger.log('Piramide 80/85/90/95 x 10 reps:');
  Logger.log(JSON.stringify(r, null, 2));
  var r2 = volumeDoExercicio(5, 10, 70, '', '');
  Logger.log('Modo antigo 5x10x70:');
  Logger.log(JSON.stringify(r2, null, 2));
}

function TESTE_DICAS() { vd4ExigirContextoInterno_();
  Logger.log('Agachamento livre: ' + dicaExecucao('Agachamento livre'));
  Logger.log('Supino reto: ' + dicaExecucao('Supino reto'));
  Logger.log('Exercicio desconhecido: ' + dicaExecucao('Exercicio XYZ'));
}

function TESTE_MENSAGEM() { vd4ExigirContextoInterno_();
  var codigo = 'VD-TVUJ';
  var treinos = contarTreinosConcluidos(codigo);
  var bruto = (treinos - 1) % 366;
  var final = bruto < 0 ? 0 : bruto;
  Logger.log('Aluno: ' + codigo);
  Logger.log('Treinos concluidos: ' + treinos);
  Logger.log('Indice bruto: ' + bruto);
  Logger.log('Indice final: ' + final);
  Logger.log('Mensagem: ' + mensagemDoDia(codigo));
}

function TESTE_ULTIMAS_CARGAS() { vd4ExigirContextoInterno_();
  var r = ultimasCargas({ codigo: 'VD-TVUJ' });
  Logger.log(JSON.stringify(r, null, 2));
}

function TESTE_LINK_ANAMNESE() { vd4ExigirContextoInterno_();
  var r = gerarLinkAnamnese('VD-TVUJ');
  Logger.log(JSON.stringify(r, null, 2));
}

function DIAGNOSTICAR_MENSAGENS() { vd4ExigirContextoInterno_();
  var ss = planilha();
  var abas = ss.getSheets().map(function (s) { return s.getName(); });
  Logger.log('Abas existentes: ' + JSON.stringify(abas));
  var sh = ss.getSheetByName('Mensagens');
  if (!sh) {
    Logger.log('ERRO: aba "Mensagens" NAO encontrada');
    return;
  }
  Logger.log('Aba encontrada. Ultima linha: ' + sh.getLastRow());
  if (sh.getLastRow() < 2) {
    Logger.log('ERRO: aba vazia (sem dados abaixo do cabecalho)');
    return;
  }
  var dados = sh.getRange(1, 1, Math.min(5, sh.getLastRow()), 2).getValues();
  Logger.log('Primeiras linhas: ' + JSON.stringify(dados));
}

function DIAGNOSTICO_COMPLETO() { vd4ExigirContextoInterno_();
  var ss = planilha();
  Logger.log('=== PLANILHA ===');
  Logger.log('Nome: ' + ss.getName());
  Logger.log('ID: ' + ss.getId());
  Logger.log('URL: ' + ss.getUrl());
  Logger.log('');
  Logger.log('=== ABAS ===');
  var abas = ss.getSheets();
  for (var i = 0; i < abas.length; i++) {
    Logger.log((i + 1) + ') "' + abas[i].getName() + '" — ' + abas[i].getLastRow() + ' linhas');
  }
  Logger.log('');
  Logger.log('=== ABA MENSAGENS ===');
  var sh = ss.getSheetByName('Mensagens');
  if (!sh) {
    Logger.log('NAO ENCONTRADA');
    return;
  }
  Logger.log('Ultima linha: ' + sh.getLastRow());
  Logger.log('Ultima coluna: ' + sh.getLastColumn());
  var n = Math.min(5, sh.getLastRow());
  var dados = sh.getRange(1, 1, n, 2).getValues();
  for (var j = 0; j < dados.length; j++) {
    Logger.log('Linha ' + (j + 1) + ': A="' + dados[j][0] + '" | B="' + dados[j][1] + '"');
  }
  Logger.log('');
  Logger.log('=== TOTAL DE FRASES NA COLUNA B ===');
  var todas = sh.getRange(2, 2, Math.max(1, sh.getLastRow() - 1), 1).getValues();
  var cont = 0;
  for (var k = 0; k < todas.length; k++) {
    if (String(todas[k][0] || '').trim()) cont++;
  }
  Logger.log('Frases nao vazias na coluna B: ' + cont);
}

function VERIFICAR_FRASES() { vd4ExigirContextoInterno_();
  var sh = planilha().getSheetByName('Mensagens');
  Logger.log('Total de linhas: ' + sh.getLastRow());
  var dados = sh.getRange(2, 2, 5, 1).getValues();
  for (var i = 0; i < dados.length; i++) {
    Logger.log('Dia ' + (i + 1) + ': "' + dados[i][0] + '"');
  }
  Logger.log('---');
  Logger.log('Dia 366: "' + sh.getRange(367, 2).getValue() + '"');
}

function VERIFICAR_EMAILS_ALUNOS() { vd4ExigirContextoInterno_();
  var lista = listarAlunos_();
  var comEmail = 0;
  var semEmail = [];
  for (var i = 0; i < lista.length; i++) {
    if (lista[i].email) {
      comEmail++;
    } else {
      semEmail.push(lista[i].codigo + ' - ' + lista[i].nome);
    }
  }
  Logger.log('Total de alunos: ' + lista.length);
  Logger.log('Com e-mail: ' + comEmail);
  Logger.log('Sem e-mail: ' + semEmail.length);
  if (semEmail.length) {
    Logger.log('--- SEM E-MAIL ---');
    Logger.log(semEmail.join('\n'));
  }
}function TESTE_LISTAR_NOTIF() { vd4ExigirContextoInterno_();
  var r = listarNotificacoes();
  Logger.log('Tipo: ' + typeof r);
  Logger.log('ok: ' + r.ok);
  Logger.log('naoLidas: ' + r.naoLidas);
  Logger.log('Primeira notif: ' + JSON.stringify(r.notificacoes[0]));
}
function TESTE_OBTER_ANAMNESE() { vd4ExigirContextoInterno_();
  var r = obterAnamnese_('VD-DIAS');
  Logger.log('Anamnese localizada: ' + !!r.anamnese);
}
function RASTREAR_CRIACAO_DE_ABAS() { vd4ExigirContextoInterno_();
  var ss = planilha();
  var abas = ss.getSheets();
  Logger.log('=== ABAS ATUAIS ===');
  for (var i = 0; i < abas.length; i++) {
    Logger.log((i + 1) + ') "' + abas[i].getName() + '"');
  }
  Logger.log('');
  Logger.log('=== TRIGGERS INSTALADOS ===');
  var tr = ScriptApp.getProjectTriggers();
  for (var j = 0; j < tr.length; j++) {
    Logger.log((j + 1) + ') ' + tr[j].getHandlerFunction()
      + ' | tipo: ' + tr[j].getEventType());
  }
}function LISTAR_ARQUIVOS_DO_PROJETO() { vd4ExigirContextoInterno_();
  var arquivos = DriveApp.getFileById(ScriptApp.getScriptId());
  Logger.log('Projeto: ' + arquivos.getName());
  Logger.log('ID: ' + arquivos.getId());
  Logger.log('');
  Logger.log('=== VERSÕES PUBLICADAS ===');
  try {
    var versoes = DriveApp.getFileById(ScriptApp.getScriptId()).getParents();
    Logger.log('Verifique manualmente em: Implantar > Gerenciar implantações');
  } catch (e) {
    Logger.log('Erro: ' + e.message);
  }
}function TESTE_DASHBOARD() { vd4ExigirContextoInterno_();
  var r = dashboardTreinador();
  Logger.log(JSON.stringify(r, null, 2));
}function TESTE_ANIVERSARIOS() { vd4ExigirContextoInterno_();
  var r = verificarAniversarios();
  Logger.log(JSON.stringify(r, null, 2));
  var sh = planilha().getSheetByName('Anamnese');
  if (sh && sh.getLastRow() >= 2) {
    var dados = sh.getRange(2, 1, Math.min(10, sh.getLastRow() - 1), 6).getValues();
    Logger.log('=== NASCIMENTOS NA ANAMNESE ===');
    for (var i = 0; i < dados.length; i++) {
      Logger.log(dados[i][0] + ' | bruto: "' + dados[i][5] + '" | normalizado: "' + normDataNascimento(dados[i][5]) + '"');
    }
  }
}

