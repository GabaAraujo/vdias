/**
 * V.DIAS — anamnese
 * Arquivo: 15_Anamnese.gs
 * Funções movidas do dump R4.8.45-RC2 sem reescrever o corpo.
 */

function salvarAnamnese(dados) { vd4ExigirContextoInterno_();
  try {
    if (!dados || !dados.codigo) {
      return { ok: false, erro: 'Código do aluno não informado.' };
    }
    var ss = SpreadsheetApp.openById(ID_PLANILHA);
    var aba = ss.getSheetByName('Anamnese');
    if (!aba) {
      return { ok: false, erro: 'Aba Anamnese não encontrada. Rode CRIAR_ABAS_MODULO.' };
    }
    var agora = new Date();
    var ts = agora.getTime();
    var dataStr = Utilities.formatDate(agora, 'America/Sao_Paulo', 'dd/MM/yyyy HH:mm');
    var parqSim = ['parq_cardiaco', 'parq_peito', 'parq_tontura', 'parq_osseo', 'parq_medicamento', 'parq_outro']
      .some(function (k) { return String(dados[k] || '').toLowerCase() === 'sim'; });
    var linha = [
      dados.codigo,
      dataStr,
      'v1',
      'concluida',
      dados.nome || '',
      dados.nascimento || '',
      dados.idade || '',
      dados.sexo || '',
      dados.whatsapp_emergencia || '',
      dados.doencas || '', dados.doencas_quais || '',
      dados.lesoes || '', dados.lesoes_quais || '',
      dados.cirurgias || '', dados.cirurgias_quais || '',
      dados.medicamentos || '', dados.medicamentos_quais || '',
      dados.alergias || '', dados.alergias_quais || '',
      dados.historico_familiar || '',
      dados.parq_cardiaco || '', dados.parq_peito || '',
      dados.parq_tontura || '', dados.parq_osseo || '',
      dados.parq_medicamento || '', dados.parq_outro || '',
      parqSim ? 'SIM - liberação médica necessária' : 'Não',
      dados.experiencia_musculacao || '',
      dados.frequencia_atual || '',
      dados.acompanhamento || '',
      dados.obstaculos || '',
      dados.objetivo || '',
      dados.meta_prazo || '',
      dados.comprometimento || '',
      dados.sono_horas || '',
      dados.sono_qualidade || '',
      dados.refeicoes_dia || '',
      dados.padrao_alimentar || '',
      dados.agua || '',
      dados.alcool || '',
      dados.tabagismo || '',
      dados.estresse || '',
      dados.ansiedade || '',
      dados.lgpd_aceite || '',
      dataStr,
      ts,
      ''
    ];
    var valores = aba.getDataRange().getValues();
    var linhaExistente = -1;
    for (var i = 1; i < valores.length; i++) {
      if (String(valores[i][0]).trim() === String(dados.codigo).trim()) {
        linhaExistente = i + 1;
        break;
      }
    }
    if (linhaExistente > 0) {
      // arquiva a versao atual antes de sobrescrever
      var linhaAntiga = valores[linhaExistente - 1];
      var versaoAtual = contarVersoesAnamnese(dados.codigo) + 1;
      arquivarAnamneseAtual(linhaAntiga, versaoAtual);

      linha[45] = dataStr;
      aba.getRange(linhaExistente, 1, 1, linha.length).setValues([linha]);
      registrarNotificacao('anamnese_editada', dados.codigo, dados.nome || dados.codigo,
        'Aluno editou a anamnese (versão ' + versaoAtual + ' arquivada).');
      return { ok: true, atualizado: true, versaoArquivada: versaoAtual };
    }
    aba.appendRow(linha);
    registrarNotificacao('anamnese_nova', dados.codigo, dados.nome || dados.codigo,
      'Nova anamnese preenchida.');
    return { ok: true, atualizado: false };
  } catch (e) {
    Logger.log('salvarAnamnese erro: ' + e.message);
    return { ok: false, erro: e.message };
  }
}

function obterAnamnese(codigo,pin) { vd4ExigirContextoInterno_();
  exigirTreinador(pin);
  return obterAnamnese_(codigo);
}

function obterAnamnese_(codigo) {
  try {
    if (!codigo) return { ok: false, erro: 'Código não informado.' };
    var ss = SpreadsheetApp.openById(ID_PLANILHA);
    var aba = ss.getSheetByName('Anamnese');
    if (!aba) return { ok: false, erro: 'Aba Anamnese não encontrada.' };
    var valores = aba.getDataRange().getDisplayValues();
    if (valores.length < 2) return { ok: true, anamnese: null };
    var cab = valores[0];
    var alvo = String(codigo).trim().toUpperCase();
    for (var i = 1; i < valores.length; i++) {
      if (String(valores[i][0]).trim().toUpperCase() !== alvo) continue;
      var obj = {};
      for (var c = 0; c < cab.length; c++) {
        obj[cab[c]] = String(valores[i][c] || '');
      }
      return { ok: true, anamnese: obj };
    }
    return { ok: true, anamnese: null };
  } catch (e) {
    Logger.log('obterAnamnese erro: ' + e.message);
    return { ok: false, erro: e.message };
  }
}

/* =============================================================
   MODULO NOTIFICACOES
   ============================================================= */
function gerarLinkAnamnese(codigo) { vd4ExigirContextoInterno_();
  try {
    if (!codigo) return { ok: false, erro: 'Código não informado.' };
    var aluno = acharAluno_(codigo);
    if (!aluno) return { ok: false, erro: 'Aluno não encontrado.' };
    var url = ScriptApp.getService().getUrl();
    if (!url) {
      return { ok: false, erro: 'O app precisa estar publicado como aplicativo da web para gerar o link.' };
    }
    var link = url + '?anamnese=' + encodeURIComponent(aluno.codigo);
    var primeiroNome = String(aluno.nome || '').split(' ')[0];
    var msg = 'Olá, ' + primeiroNome + '! Aqui é o V.DIAS COACH. ' +
              'Para montar seu treino com segurança, preciso que você preencha sua anamnese. ' +
              'Leva cerca de 8 minutos: ' + link;
    var wpp = vd4814Telefone_(aluno.whatsapp,false).replace(/^\+/, '');
    return {
      ok: true,
      link: link,
      mensagem: msg,
      whatsapp: wpp,
      waLink: wpp ? ('https://wa.me/' + wpp + '?text=' + encodeURIComponent(msg)) : ''
    };
  } catch (e) {
    Logger.log('gerarLinkAnamnese erro: ' + e.message);
    return { ok: false, erro: e.message };
  }
}
/* =============================================================
   PDF DO PLANO DE TREINO - 8 ULTIMAS SEMANAS
   ============================================================= */
function garantirAbaHistoricoAnamnese() { vd4ExigirContextoInterno_();
  var ss = planilha();
  var sh = ss.getSheetByName(ABA_ANAMNESE_HIST);
  if (sh) return sh;

  sh = ss.insertSheet(ABA_ANAMNESE_HIST);
  var cabecalho = [
    'codigo', 'versao', 'data_original', 'data_arquivamento',
    'nome', 'nascimento', 'idade', 'sexo', 'whatsapp_emergencia',
    'doencas', 'doencas_quais', 'lesoes', 'lesoes_quais',
    'cirurgias', 'cirurgias_quais', 'medicamentos', 'medicamentos_quais',
    'alergias', 'alergias_quais', 'historico_familiar',
    'parq_cardiaco', 'parq_peito', 'parq_tontura', 'parq_osseo',
    'parq_medicamento', 'parq_outro', 'parq_liberacao',
    'experiencia_musculacao', 'frequencia_atual', 'acompanhamento',
    'obstaculos', 'objetivo', 'meta_prazo', 'comprometimento',
    'sono_horas', 'sono_qualidade', 'refeicoes_dia', 'padrao_alimentar',
    'agua', 'alcool', 'tabagismo', 'estresse', 'ansiedade',
    'lgpd_aceite', 'lgpd_data', 'timestamp', 'editado_em'
  ];
  sh.getRange(1, 1, 1, cabecalho.length).setValues([cabecalho]);
  sh.getRange(1, 1, 1, cabecalho.length)
    .setFontWeight('bold')
    .setBackground('#C77DFF')
    .setFontColor('#070707');
  sh.setFrozenRows(1);
  Logger.log('Aba Anamnese_Historico criada.');
  return sh;
}

function arquivarAnamneseAtual(linhaValores, numeroVersao) { vd4ExigirContextoInterno_();
  try {
    var shHist = garantirAbaHistoricoAnamnese();
    var agora = new Date();
    var dataArquivamento = Utilities.formatDate(
      agora, 'America/Sao_Paulo', 'dd/MM/yyyy HH:mm'
    );

    // linhaValores tem 47 colunas (0..46)
    // historico: codigo, versao, data_original, data_arquivamento, + 43 campos restantes
    var nova = [
      linhaValores[0],              // codigo
      numeroVersao,                 // versao
      linhaValores[1],              // data_original (data do preenchimento)
      dataArquivamento,             // data_arquivamento (quando foi substituida)
      linhaValores[4],              // nome
      linhaValores[5],              // nascimento
      linhaValores[6],              // idade
      linhaValores[7],              // sexo
      linhaValores[8],              // whatsapp_emergencia
      linhaValores[9],              // doencas
      linhaValores[10],             // doencas_quais
      linhaValores[11],             // lesoes
      linhaValores[12],             // lesoes_quais
      linhaValores[13],             // cirurgias
      linhaValores[14],             // cirurgias_quais
      linhaValores[15],             // medicamentos
      linhaValores[16],             // medicamentos_quais
      linhaValores[17],             // alergias
      linhaValores[18],             // alergias_quais
      linhaValores[19],             // historico_familiar
      linhaValores[20],             // parq_cardiaco
      linhaValores[21],             // parq_peito
      linhaValores[22],             // parq_tontura
      linhaValores[23],             // parq_osseo
      linhaValores[24],             // parq_medicamento
      linhaValores[25],             // parq_outro
      linhaValores[26],             // parq_liberacao
      linhaValores[27],             // experiencia_musculacao
      linhaValores[28],             // frequencia_atual
      linhaValores[29],             // acompanhamento
      linhaValores[30],             // obstaculos
      linhaValores[31],             // objetivo
      linhaValores[32],             // meta_prazo
      linhaValores[33],             // comprometimento
      linhaValores[34],             // sono_horas
      linhaValores[35],             // sono_qualidade
      linhaValores[36],             // refeicoes_dia
      linhaValores[37],             // padrao_alimentar
      linhaValores[38],             // agua
      linhaValores[39],             // alcool
      linhaValores[40],             // tabagismo
      linhaValores[41],             // estresse
      linhaValores[42],             // ansiedade
      linhaValores[43],             // lgpd_aceite
      linhaValores[44],             // lgpd_data
      linhaValores[45],             // timestamp
      linhaValores[46]              // editado_em
    ];

    shHist.appendRow(nova);
    return true;
  } catch (e) {
    Logger.log('arquivarAnamneseAtual erro: ' + e.message);
    return false;
  }
}

function contarVersoesAnamnese(codigo) { vd4ExigirContextoInterno_();
  try {
    var shHist = planilha().getSheetByName(ABA_ANAMNESE_HIST);
    if (!shHist || shHist.getLastRow() < 2) return 0;
    var dados = shHist.getRange(2, 1, shHist.getLastRow() - 1, 2).getValues();
    var alvo = normCodigo(codigo);
    var maior = 0;
    for (var i = 0; i < dados.length; i++) {
      if (normCodigo(dados[i][0]) !== alvo) continue;
      var v = Number(dados[i][1]) || 0;
      if (v > maior) maior = v;
    }
    return maior;
  } catch (e) {
    Logger.log('contarVersoesAnamnese erro: ' + e.message);
    return 0;
  }
}

function listarHistoricoAnamnese(codigo) { vd4ExigirContextoInterno_();
  try {
    if (!codigo) return { ok: false, erro: 'Código não informado.' };
    var shHist = planilha().getSheetByName(ABA_ANAMNESE_HIST);
    if (!shHist || shHist.getLastRow() < 2) {
      return { ok: true, versoes: [] };
    }
    var valores = shHist.getDataRange().getDisplayValues();
    var cab = valores[0];
    var alvo = normCodigo(codigo);
    var lista = [];

    for (var i = 1; i < valores.length; i++) {
      if (normCodigo(valores[i][0]) !== alvo) continue;
      var obj = {};
      for (var c = 0; c < cab.length; c++) {
        obj[cab[c]] = String(valores[i][c] || '');
      }
      lista.push(obj);
    }

    lista.sort(function (a, b) {
      return (Number(b.versao) || 0) - (Number(a.versao) || 0);
    });

    return { ok: true, versoes: lista };
  } catch (e) {
    Logger.log('listarHistoricoAnamnese erro: ' + e.message);
    return { ok: false, erro: e.message };
  }
}
/* =============================================================
   EXCLUIR ALUNO
   Remove o cadastro (aba Alunos), a prescricao (aba Prescricao)
   e o plano alimentar (aba VD_Dietas).
   PRESERVA: Registros, Avaliacoes, Anamnese, Anamnese_Historico,
   ACEITES e Notificacoes — sao registro de saude e contratual.
   ============================================================= */
function vd1462NascimentoAnamnese_(codigo) {
  var sh = planilha().getSheetByName('Anamnese');
  if (!sh || sh.getLastRow()<2) return null;
  var cab = sh.getRange(1,1,1,sh.getLastColumn()).getDisplayValues()[0];
  var col = cab.indexOf('nascimento')+1;
  if (!col) return null;
  var codigos = sh.getRange(2,1,sh.getLastRow()-1,1).getDisplayValues();
  var i = codigos.findIndex(function(r){return normCodigo(r[0])===codigo;});
  return i<0 ? null : {nascimento:sh.getRange(i+2,col).getDisplayValue()};
}

/* Referência de 2026. Para outros anos, as datas recorrentes são sugestões editáveis. */
