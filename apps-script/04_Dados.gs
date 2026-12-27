/**
 * V.DIAS — acesso à planilha
 * Extraído de Codigo_GS_VDIAS_R4_8_45_RC2.txt. Nomes públicos preservados.
 */
function planilha() { vd4ExigirContextoInterno_();
  if (!planilha._ss) planilha._ss = SpreadsheetApp.openById(ID_PLANILHA);
  return planilha._ss;
}

function aba(nome) { vd4ExigirContextoInterno_();
  var s = planilha().getSheetByName(nome);
  if (!s) throw new Error('Aba nao encontrada: ' + nome);
  return s;
}

function CRIAR_ABAS_MODULO() { vd4ExigirContextoInterno_();
  var ss = SpreadsheetApp.openById(ID_PLANILHA);
  var abas = {
    'Avaliacoes': [
      'codigo', 'data', 'metodo', 'idade', 'sexo', 'peso', 'altura',
      'dobra_peitoral', 'dobra_axilar', 'dobra_triceps', 'dobra_subescapular',
      'dobra_abdominal', 'dobra_suprailiaca', 'dobra_coxa',
      'soma_dobras', 'densidade', 'percentual_gordura', 'massa_magra', 'imc',
      'circ_pescoco', 'circ_ombros', 'circ_torax',
      'circ_braco_esq', 'circ_braco_dir',
      'circ_cintura', 'circ_abdomen', 'circ_quadril',
      'circ_coxa_esq', 'circ_coxa_dir',
      'circ_panturrilha_esq', 'circ_panturrilha_dir',
      'observacoes', 'timestamp'
    ],
    'Anamnese': [
      'codigo', 'data', 'versao', 'status',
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
    ],
    'Notificacoes': [
      'id', 'data', 'tipo', 'codigo', 'aluno', 'mensagem', 'lida', 'timestamp'
    ]
  };
  Object.keys(abas).forEach(function (nome) {
    var aba = ss.getSheetByName(nome);
    if (!aba) {
      aba = ss.insertSheet(nome);
      aba.getRange(1, 1, 1, abas[nome].length).setValues([abas[nome]]);
      aba.getRange(1, 1, 1, abas[nome].length)
        .setFontWeight('bold')
        .setBackground('#FFC93C')
        .setFontColor('#070707');
      aba.setFrozenRows(1);
      Logger.log('Aba criada: ' + nome);
    } else {
      Logger.log('Aba já existia: ' + nome);
    }
  });
  Logger.log('Módulo pronto.');
}

function vd4Coluna_(sh, coluna, cabecalho, criar) {
  if (sh.getMaxColumns() < coluna) {
    if (!criar) return false;
    sh.insertColumnsAfter(sh.getMaxColumns(), coluna - sh.getMaxColumns());
  }
  var celula = sh.getRange(1,coluna);
  var valor = texto(celula.getValue());
  if (valor === cabecalho) return true;
  if (valor || (sh.getLastRow() > 1 && sh.getLastColumn() >= coluna &&
      !sh.getRange(2,coluna,sh.getLastRow()-1,1).isBlank())) throw Error('Coluna de metadados ocupada em ' + sh.getName() + '.');
  if (criar) celula.setValue(cabecalho);
  return criar;
}

function VERIFICAR_ESTRUTURA_R4_() {
  return vd4Interno_(function () {
    var presc = aba(ABA_PRESC), reg = aba(ABA_REG);
    var resultado = {
      prescricao:vd4Coluna_(presc,14,'VDIAS_R4_Posicao',false),
      registros:vd4Coluna_(reg,13,'VDIAS_R4_Execucao',false)
    };
    Logger.log(JSON.stringify(resultado));
    return resultado;
  });
}

