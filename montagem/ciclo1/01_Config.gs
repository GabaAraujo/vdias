/**
 * V.DIAS — configuração
 * Extraído de Codigo_GS_VDIAS_R4_8_45_RC2.txt sem alterar valores nem nomes.
 * IDs e PIN continuam iguais aos do dump de referência.
 */
var ID_PLANILHA = PropertiesService.getScriptProperties().getProperty('VD4_PLANILHA_ID') || '1_FcifokEE5gyCSz_GBMAc66-I14lzCvPyB7eVQwoUhw';
var PIN_MESTRE = PropertiesService.getScriptProperties().getProperty('PIN_MESTRE') || '';
var VERSAO     = '14.6.5-R4.8.45';
var EXIGIR_LOGIN = false;
var EMAILS_TREINADOR = ['dias645266@gmail.com'];
var LIMITES = {
  globalMinuto:    300,
  codigoMinuto:     40,
  codigoHora:      400,
  pinFalhasHora:     5,
  pinBloqueioMin:   30
};
var ABA_ALUNOS = 'Alunos';
var ABA_PRESC  = 'Prescrição';
var ABA_REG    = 'Registros';
var ABA_HORARIOS = 'HorariosContratados';

var MODO_ACESSO = 'auto';
var BLOQUEAR_EMAIL_DIFERENTE = true;
