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
