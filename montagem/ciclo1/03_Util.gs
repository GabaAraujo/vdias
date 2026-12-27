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
