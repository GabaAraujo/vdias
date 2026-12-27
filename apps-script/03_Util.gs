/**
 * V.DIAS — utilitários
 * Extraído de Codigo_GS_VDIAS_R4_8_45_RC2.txt. Nomes públicos preservados.
 */
/* =============================================================
   UTILITARIOS
   ============================================================= */
function mensagem(err) {
  return (err && err.message) ? err.message : String(err);
}

function texto(v) { vd4ExigirContextoInterno_();
  return (v === null || v === undefined) ? '' : String(v).trim();
}

function numero(v) { vd4ExigirContextoInterno_();
  if (v === null || v === undefined || v === '') return '';
  var n = Number(String(v).replace(',', '.'));
  return isNaN(n) ? '' : n;
}

function normCodigo(v) { vd4ExigirContextoInterno_();
  return String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function emailValido(v) { vd4ExigirContextoInterno_();
  var e = texto(v).toLowerCase();
  if (!e || e.length>254 || /^[=+@-]/.test(e)) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
}

function fmtData(v) { vd4ExigirContextoInterno_();
  if (v instanceof Date && !isNaN(v)) {
    return Utilities.formatDate(v, 'UTC', 'dd/MM/yyyy');
  }
  return texto(v);
}

function hoje() { vd4ExigirContextoInterno_();
  return Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'dd/MM/yyyy');
}

function normData(v) { vd4ExigirContextoInterno_();
  var s = texto(v);
  var m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
  if (!m) return s;
  return ('0' + m[1]).slice(-2) + '/' + ('0' + m[2]).slice(-2) + '/' + (m[3].length < 4 ? '20' + m[3] : m[3]);
}

function compararData(a, b) { vd4ExigirContextoInterno_();
  var pa = String(a || '').split('/');
  var pb = String(b || '').split('/');
  if (pa.length !== 3 || pb.length !== 3) return 0;
  var da = new Date(Number(pa[2]), Number(pa[1]) - 1, Number(pa[0]));
  var db = new Date(Number(pb[2]), Number(pb[1]) - 1, Number(pb[0]));
  return da.getTime() - db.getTime();
}

function parseListaNumeros(txt) { vd4ExigirContextoInterno_();
  var s = texto(txt);
  if (!s) return [];
  var partes = s.split(/[\/;|,]+/);
  var out = [];
  for (var i = 0; i < partes.length; i++) {
    var p = String(partes[i]).trim().replace(',', '.');
    if (!p) continue;
    var n = Number(p);
    if (!isNaN(n)) out.push(n);
  }
  return out;
}

function formatarDataHora(valor) { vd4ExigirContextoInterno_();
  if (!valor) return null;
  if (valor instanceof Date) {
    return Utilities.formatDate(valor, Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm:ss');
  }
  return String(valor);
}

/* =============================================================
   VOLUME DE TREINO
   ============================================================= */
var ABA_GRUPOS = 'GRUPOS';
var ABA_PRESCRICAO = 'Prescrição';
var ABA_REGISTROS = 'Registros';
var PERCENTUAL_SECUNDARIO = 0.5;

function escaparHtml(v) { vd4ExigirContextoInterno_();
  return String(v === null || v === undefined ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
/* =============================================================
   LEMBRETES AUTOMATICOS - FOTOS E MENSALIDADE
   - Mensalidade: vencimento no mesmo dia do mes do inicio
   - Aviso: 3 dias antes, 1 dia antes e no dia do vencimento
   - Fotos: 24 dias desde a ultima avaliacao
   - Aluno sem avaliacao: aviso 30 dias apos o cadastro
   ============================================================= */
var DIAS_LEMBRETE_FOTOS = 24;
var DIAS_AVISO_ANTES = 3;
var DIAS_SEM_AVALIACAO = 30;

function dataParaMs(txt) { vd4ExigirContextoInterno_();
  var p = String(txt || '').split('/');
  if (p.length !== 3) return 0;
  var d = new Date(Number(p[2]), Number(p[1]) - 1, Number(p[0]));
  return isNaN(d.getTime()) ? 0 : d.getTime();
}

function msParaData(ms) { vd4ExigirContextoInterno_();
  return Utilities.formatDate(new Date(ms), 'America/Sao_Paulo', 'dd/MM/yyyy');
}

function normDataNascimento(v) { vd4ExigirContextoInterno_();
  if (!v) return '';
  if (v instanceof Date && !isNaN(v)) {
    return Utilities.formatDate(v, 'America/Sao_Paulo', 'dd/MM/yyyy');
  }
  var s = String(v).trim();
  // formato ISO yyyy-mm-dd (input type=date)
  var iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return iso[3] + '/' + iso[2] + '/' + iso[1];
  // formato dd/mm/yyyy
  var br = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
  if (br) {
    var ano = br[3].length < 4 ? '19' + br[3] : br[3];
    return ('0' + br[1]).slice(-2) + '/' + ('0' + br[2]).slice(-2) + '/' + ano;
  }
  return '';
}
/* =============================================================
   EDICAO E EXCLUSAO DE AVALIACAO FISICA
   Identifica a linha pelo timestamp (coluna 33).
   ============================================================= */
}function horarioEmMinutosVD(hora) { vd4ExigirContextoInterno_();
  var partes = String(hora).split(':');

  return Number(partes[0]) * 60 +
    Number(partes[1]);
}


function isoDataVD95_(v){
 var s=normData(fmtData(v)), m=s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
 if(m)s=m[3]+'-'+m[2]+'-'+m[1];
 if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return '';
 var d=new Date(s+'T12:00:00Z');return !isNaN(d)&&d.toISOString().slice(0,10)===s?s:'';
}
function deslocarVD95_(iso,n){var d=new Date(iso+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
function semanaDataVD95_(iso){var d=new Date(iso+'T12:00:00Z');return deslocarVD95_(iso,-((d.getUTCDay()+6)%7));}
function vd10Data_(v){var s=String(v||'').trim();return /^\d{4}-\d{2}-\d{2}$/.test(s)?s.split('-').reverse().join('/'):s;}
function vd1462Hoje_() {
  return Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'yyyy-MM-dd');
}

