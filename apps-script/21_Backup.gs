/**
 * V.DIAS — backup
 * Arquivo: 21_Backup.gs
 * Funções movidas do dump R4.8.45-RC2 sem reescrever o corpo.
 */

function BACKUP_DIARIO(eventoVD4) {
  if (!vd4DentroServidor_) {
    vd4ExigirGatilho_("BACKUP_DIARIO",eventoVD4);
    return vd4Interno_(function () { return BACKUP_DIARIO(eventoVD4); });
  }
  try {
    var ss = planilha();
    var tz = 'America/Sao_Paulo';
    var agora = new Date();
    var stamp = Utilities.formatDate(agora, tz, 'yyyy-MM-dd_HHmm');
    var pastas = DriveApp.getFoldersByName(PASTA_BACKUP);
    var pasta = pastas.hasNext() ? pastas.next() : DriveApp.createFolder(PASTA_BACKUP);
    var url = 'https://docs.google.com/spreadsheets/d/' + ss.getId() + '/export?format=xlsx';
    var token = ScriptApp.getOAuthToken();
    var resposta = UrlFetchApp.fetch(url, {
      headers: { Authorization: 'Bearer ' + token },
      muteHttpExceptions: true
    });
    if (resposta.getResponseCode() !== 200) {
      Logger.log('ERRO ao exportar: HTTP ' + resposta.getResponseCode());
      return;
    }
    var nomeArquivo = 'V.DIAS_' + stamp + '.xlsx';
    pasta.createFile(resposta.getBlob().setName(nomeArquivo));
    Logger.log('Backup criado no Drive: ' + nomeArquivo);
    LIMPAR_BACKUPS_ANTIGOS(pasta);
  } catch (err) {
    Logger.log('BACKUP_DIARIO falhou: ' + mensagem(err));
  }
}

function LIMPAR_BACKUPS_ANTIGOS(pasta) { vd4ExigirContextoInterno_();
  var limite = new Date();
  limite.setDate(limite.getDate() - DIAS_RETENCAO_BACKUP);
  var arquivos = pasta.getFiles();
  var removidos = 0;
  while (arquivos.hasNext()) {
    var f = arquivos.next();
    if (f.getDateCreated() < limite) {
      Logger.log('Backup antigo removido: ' + f.getName());
      f.setTrashed(true);
      removidos++;
    }
  }
  Logger.log('Backups antigos removidos: ' + removidos);
}

/* =============================================================
   BACKUP - DRIVE SEMANAL (retencao 90 dias)
   ============================================================= */
var PASTA_BACKUP_DRIVE = 'Backups V.DIAS';
var DIAS_RETENCAO_DRIVE = 90;

function BACKUP_DRIVE(eventoVD4) {
  if (!vd4DentroServidor_) {
    vd4ExigirGatilho_("BACKUP_DRIVE",eventoVD4);
    return vd4Interno_(function () { return BACKUP_DRIVE(eventoVD4); });
  }
  try {
    var ss = planilha();
    var tz = 'America/Sao_Paulo';
    var agora = new Date();
    var stamp = Utilities.formatDate(agora, tz, 'yyyy-MM-dd_HHmm');
    var pastas = DriveApp.getFoldersByName(PASTA_BACKUP_DRIVE);
    var pasta = pastas.hasNext() ? pastas.next() : DriveApp.createFolder(PASTA_BACKUP_DRIVE);
    var url = 'https://docs.google.com/spreadsheets/d/' + ss.getId() + '/export?format=xlsx';
    var token = ScriptApp.getOAuthToken();
    var resposta = UrlFetchApp.fetch(url, {
      headers: { Authorization: 'Bearer ' + token },
      muteHttpExceptions: true
    });
    if (resposta.getResponseCode() !== 200) {
      Logger.log('ERRO ao exportar: HTTP ' + resposta.getResponseCode());
      return;
    }
    var nomeArquivo = 'V.DIAS_' + stamp + '.xlsx';
    pasta.createFile(resposta.getBlob().setName(nomeArquivo));
    Logger.log('Backup no Drive criado: ' + nomeArquivo);
    Logger.log('Pasta: ' + PASTA_BACKUP_DRIVE);
    LIMPAR_BACKUPS_DRIVE(pasta);
  } catch (err) {
    Logger.log('BACKUP_DRIVE falhou: ' + mensagem(err));
  }
}

function LIMPAR_BACKUPS_DRIVE(pasta) { vd4ExigirContextoInterno_();
  var limite = new Date();
  limite.setDate(limite.getDate() - DIAS_RETENCAO_DRIVE);
  var arquivos = pasta.getFiles();
  var removidos = 0;
  while (arquivos.hasNext()) {
    var f = arquivos.next();
    if (f.getDateCreated() < limite) {
      Logger.log('Arquivo antigo removido: ' + f.getName());
      f.setTrashed(true);
      removidos++;
    }
  }
  Logger.log('Arquivos antigos removidos do Drive: ' + removidos);
}

/* =============================================================
   BACKUP - ESPELHO SIMPLES (Registros_Backup)
   ============================================================= */
function BACKUP_REGISTROS(eventoVD4) {
  if (!vd4DentroServidor_) {
    vd4ExigirGatilho_("BACKUP_REGISTROS",eventoVD4);
    return vd4Interno_(function () { return BACKUP_REGISTROS(eventoVD4); });
  }
  var ss = planilha();
  var origem = ss.getSheetByName('Registros');
  if (!origem) {
    Logger.log('ERRO: aba Registros nao encontrada');
    return;
  }
  var destino = ss.getSheetByName('Registros_Backup');
  if (!destino) {
    destino = ss.insertSheet('Registros_Backup');
    Logger.log('Aba Registros_Backup criada.');
  }
  var ult = origem.getLastRow();
  if (ult < 2) {
    Logger.log('Registros vazia. Nada a copiar.');
    return;
  }
  var largura = Math.max(origem.getLastColumn(), 12);
  var dados = origem.getRange(1, 1, ult, largura).getValues();
  destino.clear();
  destino.getRange(1, 1, dados.length, largura).setValues(dados);
  destino.getRange(1, 1, 1, largura).setFontWeight('bold');
  destino.setFrozenRows(1);
  Logger.log('Backup concluido: ' + (dados.length - 1) + ' registros copiados.');
  Logger.log('Data: ' + Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'dd/MM/yyyy HH:mm'));
}

/* =============================================================
   CONFIGURACAO
   ============================================================= */
function LIMPAR_ABAS_BACKUP() { vd4ExigirContextoInterno_();
  var ss = planilha();
  var abas = ss.getSheets();
  var encontradas = [];
  for (var i = 0; i < abas.length; i++) {
    var nome = abas[i].getName();
    if (/^Backup_\d{4}-\d{2}-\d{2}$/.test(nome)) {
      encontradas.push(nome);
    }
  }
  encontradas.sort();
  if (!encontradas.length) {
    Logger.log('Nenhuma aba Backup_AAAA-MM-DD encontrada.');
    return;
  }
  var manter = encontradas.slice(-2);
  var apagar = encontradas.slice(0, encontradas.length - 2);
  for (var j = 0; j < apagar.length; j++) {
    var sh = ss.getSheetByName(apagar[j]);
    if (sh) {
      ss.deleteSheet(sh);
      Logger.log('Removida: ' + apagar[j]);
    }
  }
  Logger.log('Total removidas: ' + apagar.length);
  Logger.log('Mantidas: ' + manter.join(', '));
}
function REMOVER_TRIGGER_BACKUP_DRIVE() { vd4ExigirContextoInterno_();
  var triggers = ScriptApp.getProjectTriggers();
  var n = 0;
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'BACKUP_DRIVE') {
      ScriptApp.deleteTrigger(triggers[i]);
      n++;
    }
  }
  Logger.log('Triggers BACKUP_DRIVE removidos: ' + n);
}
/* =============================================================
   RELATORIO DE ADESAO
   Le a aba Registros e classifica cada aluno ativo.
   Nao cria aba nova. Nao altera dados.
   ============================================================= */
var DIAS_EM_RISCO_PADRAO = 10;
var DIAS_PARADO_PADRAO = 21;

function INSTALAR_LIMPEZA_VDIAS_() {
  var handler = 'vd479LimpezaDiaria_';
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var existe = ScriptApp.getProjectTriggers().some(function(t) {
      return t.getHandlerFunction() === handler;
    });
    if (!existe) {
      ScriptApp.newTrigger(handler).timeBased().everyDays(1).atHour(3)
        .inTimezone('America/Sao_Paulo').create();
    }
    Logger.log(existe ? 'Limpeza já agendada.' : 'Limpeza diária agendada.');
  } finally { lock.releaseLock(); }
}

function vd479LimpezaDiaria_(evento) {
  vd4ExigirGatilho_('vd479LimpezaDiaria_',evento);
  return vd4Interno_(function() {
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      var abaDados = planilha().getSheetByName('VDIAS_Rascunhos');
      if (!abaDados || abaDados.getLastRow()<2) return 0;
      var cab = abaDados.getRange(1,1,1,2).getValues()[0];
      if (cab[0]!=='Conta' || cab[1]!=='Rascunhos do dia') throw Error('Cabeçalho de rascunhos incompatível.');
      var limite = Date.now()-604800000;
      var limpar = [];
      var linhas = abaDados.getRange(2,1,abaDados.getLastRow()-1,2);
      var valores = linhas.getValues();
      var formulas = linhas.getFormulas();
      valores.forEach(function(row,i) {
        if (!/^u_[\w-]+$/.test(row[0]) || !row[1] || formulas[i][0] || formulas[i][1]) return;
        try {
          var raw=vd432Abrir_(row[1],row[0]); if(typeof raw==='string' && raw.indexOf('VD429:')===0){var n=Number(raw.slice(6));if(!Number.isInteger(n)||n<1||n>20)return;raw=abaDados.getRange(i+2,3,1,n).getValues()[0].join('');}
          if (vd479Expirou_(JSON.parse(raw),limite)) limpar.push(abaDados.getRange(i+2,2,1,(String(row[1]).indexOf('VD429:')===0?n+1:1)).getA1Notation());
        } catch (_) { /* Preserva conteúdo que não segue o formato esperado. */ }
      });
      if (limpar.length) {
        abaDados.getRangeList(limpar).clearContent();
        SpreadsheetApp.flush();
      }
      var extra=planilha().getSheetByName('VDIAS_Partes432');
      if(extra && extra.getLastRow()>1 && extra.getRange(1,1).getValue()==='VDIAS_PARTES_432'){
        var ativos=new Set(linhas.getValues().map(function(r){return String(r[1]).split(':');}).filter(function(p){return p[0]==='VD432';}).map(function(p){return Number(p[1]);}));
        var extras=extra.getRange(2,1,extra.getLastRow()-1,21).getValues();
        extras.forEach(function(r,j){
          if(ativos.has(j+2)||!/^u_[\w-]+$/.test(r[0])||!r[1])return;
          try{
            var obj=JSON.parse(r.slice(1).map(function(x){return String(x).slice(1);}).join(''));
            if(vd479Expirou_(obj,limite))extra.getRange(j+2,2,1,20).clearContent();
          }catch(_){}
        });
      }
      Logger.log('Cópias temporárias removidas: '+limpar.length);
      return limpar.length;
    } finally { lock.releaseLock(); }
  });
}

function vd479Expirou_(dados,limite) {
  if (!dados || !Array.isArray(dados.itens) ||
      !Array.isArray(dados.confirmados || []) || !/^\d{2}\/\d{2}\/\d{4}$/.test(dados.dia)) return false;
  // Para registros anteriores à atualização, use o fim do dia como limite conservador.
  var fim = Date.parse(dados.dia.split('/').reverse().join('-')+'T23:59:59.999-03:00');
  var ultima = dados.atualizadoEm === undefined ? fim : dados.atualizadoEm;
  if (!Number.isSafeInteger(ultima) || ultima<=0 || ultima>=limite) return false;
  return dados.itens.concat(dados.confirmados || []).every(function(item) {
    return item && typeof item.k==='string' && Number.isSafeInteger(item.ts) &&
      item.ts>0 && item.ts<limite;
  });
}


// R4.8.19 — Google Calendar como fonte dos compromissos profissionais novos.
var VD419_TZ='America/Sao_Paulo';
