/**
 * V.DIAS — alunos
 * Arquivo: 10_Alunos.gs
 * Funções movidas do dump R4.8.45-RC2 sem reescrever o corpo.
 */

function listarAlunos_() {
  var s = aba(ABA_ALUNOS);
  var ult = s.getLastRow();
  if (ult < 2) return [];
  var vals = s.getRange(2, 1, ult - 1, 11).getValues();
  var lista = [];
  var verificacoes = PropertiesService.getScriptProperties().getProperties();
  for (var i = 0; i < vals.length; i++) {
    var r = vals[i];
    if (!texto(r[1])) continue;
    lista.push({
      codigo: texto(r[0]),
      nome: texto(r[1]),
      whatsapp: texto(r[2]),
      objetivo: texto(r[3]),
      nivel: texto(r[4]),
      freq: texto(r[5]),
      status: texto(r[6]),
      inicio: fmtData(r[7]),
      obs: texto(r[8]),
      email: texto(r[9]).toLowerCase(),
      teste463: verificacoes["VD463_TESTE_"+normCodigo(r[0])]==="1",
      emailVerificado: !!texto(r[9]) && verificacoes[vd109EmailKey_(r[0])] === vd108Hash_(texto(r[9]).toLowerCase()),
      tipo: texto(r[10]) || 'Consultoria'
    });
  }
  return lista;
}

function acharAluno_(codigo,tipoExplicito485) {
  var alvo = normCodigo(codigo);
  if (!alvo) return null;
  var s = aba(ABA_ALUNOS);
  var ult = s.getLastRow();
  if (ult < 2) return null;
  // Uma leitura em lote; nenhum dado de outros alunos sai desta função.
  var linhas = s.getRange(2, 1, ult - 1, 11).getValues();
  for (var i = 0; i < linhas.length; i++) {
    if (normCodigo(linhas[i][0]) !== alvo) continue;
    var r = linhas[i];
    if (!texto(r[1])) return null;
    return {
      codigo: texto(r[0]), nome: texto(r[1]),
      whatsapp: texto(r[2]), objetivo: texto(r[3]),
      nivel: texto(r[4]), freq: texto(r[5]),
      status: texto(r[6]), inicio: fmtData(r[7]),
      obs: texto(r[8]), email: texto(r[9]).toLowerCase(),
      tipo: texto(r[10]) || (tipoExplicito485===true?'':'Consultoria')
    };
  }
  return null;
}

function existeCodigo(lista, codigo) { vd4ExigirContextoInterno_();
  var alvo = normCodigo(codigo);
  for (var i = 0; i < lista.length; i++) {
    if (normCodigo(lista[i].codigo) === alvo) return true;
  }
  return false;
}

function gerarCodigo() { vd4ExigirContextoInterno_();
  // UUID reduz a previsibilidade em relacao a Math.random().
  // O formato dos codigos anteriores continua aceito.
  var hex = Utilities.getUuid().replace(/-/g, '').toUpperCase();
  return 'VD-' + hex.substring(0, 12);
}

function vd4814Telefone_(valor, estrito) {
  var s=String(valor==null?'':valor).trim();
  if(!s)return '';
  function invalido(){if(estrito)throw Error('Confira o WhatsApp: use DDD no Brasil ou + código do país e número completo no exterior.');return '';}
  if(!/^\+?[0-9\s().-]+$/.test(s))return invalido();
  var n=s.replace(/\D/g,''), internacional=s.charAt(0)==='+';
  if(!internacional && n.slice(0,2)==='00'){n=n.slice(2);internacional=true;}
  if(!internacional){
    if(/^55[1-9][0-9]{9,10}$/.test(n))internacional=true;
    else if(/^[1-9][0-9]{9,10}$/.test(n))n='55'+n;
    else return invalido();
  }
  if(/^610[234578][0-9]{8}$/.test(n))n='61'+n.slice(3);
  if(!/^[1-9][0-9]{6,14}$/.test(n))return invalido();
  if(n.slice(0,2)==='61' && !/^61[234578][0-9]{8}$/.test(n))return invalido();
  if(n.slice(0,2)==='55' && !/^55[1-9][0-9]{9,10}$/.test(n))return invalido();
  return '+'+n;
}

function cadastrarAluno_(d) {
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var nome = texto(d.nome);
    if (!nome) throw new Error('Informe o nome do aluno');
    var email = texto(d.email).toLowerCase();
    if (email && !emailValido(email)) throw new Error('E-mail invalido');
    var s = aba(ABA_ALUNOS);
    var lista = listarAlunos_();
    var codigo = texto(d.codigo).toUpperCase();
    if (codigo && d.perfil1462!==undefined && !/^[A-Z0-9][A-Z0-9_-]{0,39}$/.test(codigo)) throw Error('Use letras, números, hífen ou sublinhado no código.');
    if (codigo) {
      if (existeCodigo(lista, codigo)) throw new Error('Ja existe aluno com o codigo ' + codigo);
    } else {
      do { codigo = gerarCodigo(); } while (existeCodigo(lista, codigo));
    }
    var autoMeta = d.metaAutomatica1463 === true;
    var metaInicial = autoMeta ? texto(d.freq) : texto(d.metaInicial1462);
    if (metaInicial && !/^[1-7]$/.test(metaInicial)) throw Error('Informe uma meta inicial de 1 a 7.');
    var perfil = vd1462PrepararPerfil_(d,null);
    var linha = [
      codigo, nome, vd4814Telefone_(d.whatsapp,true), texto(d.objetivo), texto(d.nivel),
      numero(d.freq), texto(d.status) || 'Ativo', texto(d.inicio) || hoje(),
      texto(d.obs), email, texto(d.tipo) || 'Consultoria'
    ];
    if (perfil) linha[vd1462Coluna_(s,true)-1] = perfil;
    s.appendRow(Array.from(linha,function(v){return typeof v==='string' && /^[=+@-]/.test(v) ? "'"+v : v === undefined ? '' : v;}));
    SpreadsheetApp.flush();
    var metaAviso = '';
    if (metaInicial) {
      try {
        var props = PropertiesService.getScriptProperties(), chave = 'VDIAS_META_951_'+normCodigo(codigo);
        if (!props.getProperty(chave)) props.setProperty(chave,JSON.stringify([{semana:metaSemanaVD951_(),meta:Number(metaInicial),modo:autoMeta?'automatica':'personalizada'}]));
      } catch(e) {metaAviso = 'Aluno cadastrado. Defina a meta inicial pela edição do aluno.';}
    }
    metaAviso=vd463Conta_(codigo,d.teste463,metaAviso);
    return { ok: true, codigo: codigo, nome: nome, email: email, whatsapp:linha[2], metaAviso:metaAviso };
  } finally {lock.releaseLock();}
}

function atualizarAluno_(d) {
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var codigo = normCodigo(d.codigo);
    if (!codigo) throw new Error('Informe o codigo do aluno');
    var s = aba(ABA_ALUNOS);
    var ult = s.getLastRow();
    if (ult < 2) throw new Error('Nenhum aluno cadastrado');
    var vals = s.getRange(2, 1, ult - 1, 11).getValues();
    for (var i = 0; i < vals.length; i++) {
      if (normCodigo(vals[i][0]) === codigo) {
        var a = vals[i];
        if (d.email !== undefined && texto(d.email) && !emailValido(d.email)) {
          throw new Error('E-mail invalido');
        }
        var novo = [
          texto(a[0]),
          texto(d.nome) || texto(a[1]),
          (d.whatsapp !== undefined && texto(d.whatsapp)!==texto(a[2])) ? vd4814Telefone_(d.whatsapp,true) : texto(a[2]),
          (d.objetivo !== undefined) ? texto(d.objetivo) : texto(a[3]),
          (d.nivel !== undefined) ? texto(d.nivel) : texto(a[4]),
          (d.freq !== undefined && d.freq !== '') ? numero(d.freq) : a[5],
          (d.status !== undefined && d.status !== '') ? texto(d.status) : texto(a[6]),
          a[7],
          (d.obs !== undefined) ? texto(d.obs) : texto(a[8]),
          (d.email !== undefined) ? texto(d.email).toLowerCase() : texto(a[9]),
          (d.tipo !== undefined && texto(d.tipo)) ? texto(d.tipo) : (texto(a[10]) || 'Consultoria')
        ];
        var perfil = d.perfil1462 === undefined ? null : vd1462PrepararPerfil_(d,vd1462Perfil_(codigo,s,i+2));
        if (perfil) {
          var coluna = vd1462Coluna_(s,true), largura = coluna-11;
          if (largura === 1) novo.push(perfil);
          else s.getRange(i+2,coluna).setValue(perfil);
        }
        s.getRange(i + 2, 1, 1, novo.length).setValues([novo.map(function(v){return typeof v==='string' && /^[=+@-]/.test(v) ? "'"+v : v;})]);
        SpreadsheetApp.flush();
        if(texto(a[9]).toLowerCase()!==novo[9]) PropertiesService.getScriptProperties().deleteProperty(vd109EmailKey_(codigo));
        if (texto(novo[6]).toLowerCase() === 'inativo' || texto(a[9]).toLowerCase() !== novo[9]) vd4RevogarAluno_(codigo);
        var metaAviso = '';
        if (/^[1-7]$/.test(String(novo[5]))) {
          try { vd1463AtualizarAuto_(codigo,Number(novo[5])); }
          catch(e) { metaAviso = 'Cadastro salvo. Confira a atualização da meta automática na edição do aluno.'; }
        }
    metaAviso=vd463Conta_(codigo,d.teste463,metaAviso);
        return { ok: true, codigo: texto(a[0]), whatsapp:novo[2], metaAviso:metaAviso };
      }
    }
    throw new Error('Aluno nao encontrado: ' + codigo);
  } finally {lock.releaseLock();}
}

/* =============================================================
   PRESCRICAO
   ============================================================= */
function abaAcessos() { vd4ExigirContextoInterno_();
  var livro = planilha();
  var aba = livro.getSheetByName('Acessos');
  if (!aba) {
    aba = livro.insertSheet('Acessos');
    aba.getRange(1, 1, 1, 6).setValues([
      ['Data', 'Codigo', 'Nome', 'Modo', 'Acessos', 'UltimaHora']
    ]);
    aba.setFrozenRows(1);
  }
  return aba;
}

function marcarAcesso(aluno, codigo, modo) { vd4ExigirContextoInterno_();
  try {
    var aba = abaAcessos();
    var tz = Session.getScriptTimeZone();
    var agora = new Date();
    var hoje = Utilities.formatDate(agora, tz, 'yyyy-MM-dd');
    var ult = aba.getLastRow();
    if (ult >= 2) {
      var l = aba.getRange(ult, 1, 1, 6).getValues()[0];
      var dataLinha = (l[0] instanceof Date)
        ? Utilities.formatDate(l[0], tz, 'yyyy-MM-dd')
        : String(l[0]).trim();
      if (dataLinha === hoje && String(l[1]).trim() === String(codigo)) {
        aba.getRange(ult, 5, 1, 2).setValues([
          [Number(l[4] || 0) + 1, Utilities.formatDate(agora, tz, 'HH:mm')]
        ]);
        return;
      }
    }
    var nome = (aluno && (aluno.nome || aluno.name)) ? (aluno.nome || aluno.name) : '';
    aba.appendRow([hoje, codigo, nome, modo, 1, Utilities.formatDate(agora, tz, 'HH:mm')]);
  } catch (err) {
    Logger.log('marcarAcesso falhou: ' + mensagem(err)
      + ' | codigo=' + (codigo || '?')
      + ' | modo=' + (modo || '?'));
  }
}

/* =============================================================
   VIDEOS
   ============================================================= */
var VIDEO_CACHE_KEY = 'MAPA_VIDEOS_V1';
var VIDEO_CACHE_SEG = 600;

function criarAbaAceites() { vd4ExigirContextoInterno_();
  var ss = planilha();
  var nome = 'ACEITES';
  var s = ss.getSheetByName(nome);
  if (s) {
    Logger.log('Aba ACEITES ja existe.');
    return;
  }
  s = ss.insertSheet(nome);
  var cabecalho = ['CODIGO', 'NOME', 'VERSAO_TERMO', 'DATA_HORA', 'ACEITE', 'USER_AGENT'];
  s.getRange(1, 1, 1, cabecalho.length).setValues([cabecalho]);
  s.getRange(1, 1, 1, cabecalho.length)
    .setFontWeight('bold')
    .setBackground('#FFC93C')
    .setFontColor('#000000');
  s.setFrozenRows(1);
  Logger.log('Aba ACEITES criada com sucesso.');
}

function verificarAceite(codigo) { vd4ExigirContextoInterno_();
  var cod = normCodigo(codigo);
  if (!cod) throw new Error('Informe o codigo do aluno');
  var s = planilha().getSheetByName(ABA_ACEITES);
  if (!s) return { aceito: false, dataHora: null };
  var dados = s.getDataRange().getValues();
  if (dados.length < 2) return { aceito: false, dataHora: null };
  for (var i = dados.length - 1; i >= 1; i--) {
    var linhaCod = normCodigo(dados[i][0]);
    var linhaVersao = String(dados[i][2] || '').trim();
    var linhaAceite = String(dados[i][4] || '').trim().toUpperCase();
    if (linhaCod === cod && linhaVersao === VERSAO_TERMO_ATUAL && linhaAceite === 'SIM') {
      return {
        aceito: true,
        dataHora: dados[i][3] ? formatarDataHora(dados[i][3]) : null,
        versao: linhaVersao
      };
    }
  }
  return { aceito: false, dataHora: null };
}

function registrarAceite(d) { vd4ExigirContextoInterno_();
  var cod = normCodigo(d.codigo);
  if (!cod) throw new Error('Informe o codigo do aluno');
  var aluno = acharAluno_(cod);
  if (!aluno) throw new Error('Aluno nao encontrado: ' + cod);
  var s = planilha().getSheetByName(ABA_ACEITES);
  if (!s) throw new Error('Aba ACEITES nao existe. Rode criarAbaAceites() primeiro.');
  var jaAceitou = verificarAceite(cod);
  if (jaAceitou.aceito) {
    return { ok: true, jaAceitou: true, dataHora: jaAceitou.dataHora };
  }
  var agora = new Date();
  var userAgent = texto(d.userAgent) || 'nao informado';
  s.appendRow([aluno.codigo, aluno.nome, VERSAO_TERMO_ATUAL, agora, 'SIM', userAgent]);
  var ultimaLinha = s.getLastRow();
  s.getRange(ultimaLinha, 4).setNumberFormat('dd/MM/yyyy HH:mm:ss');
  return {
    ok: true,
    jaAceitou: false,
    dataHora: formatarDataHora(agora),
    versao: VERSAO_TERMO_ATUAL
  };
}

function alunosNovosParados() { vd4ExigirContextoInterno_();
  try {
    var alunos = listarAlunos_();
    alunos=alunos.filter(function(a){return !a.teste463;});
    var hojeMs = dataParaMs(hoje());

    var treinosPorAluno = {};
    var shReg = planilha().getSheetByName(ABA_REG);
    if (shReg && shReg.getLastRow() >= 2) {
      var dados = shReg.getRange(2, 1, shReg.getLastRow() - 1, 2).getValues();
      for (var i = 0; i < dados.length; i++) {
        var cod = normCodigo(dados[i][1]);
        if (!cod) continue;
        var dataTxt = normData(fmtData(dados[i][0]));
        if (!dataTxt) continue;
        if (!treinosPorAluno[cod]) treinosPorAluno[cod] = [];
        if (treinosPorAluno[cod].indexOf(dataTxt) === -1) {
          treinosPorAluno[cod].push(dataTxt);
        }
      }
    }

    var lista = [];
    for (var a = 0; a < alunos.length; a++) {
      var al = alunos[a];
      var st = String(al.status || '').trim().toLowerCase();
      var ehAtivo = (st === 'ativo' || st === '' || st.indexOf('ativo') === 0);
      if (!ehAtivo) continue;

      var msInicio = dataParaMs(normData(fmtData(al.inicio)));
      if (!msInicio) continue;

      var diasDesdeCadastro = Math.floor((hojeMs - msInicio) / 86400000);
      if (diasDesdeCadastro > DIAS_NOVO) continue;

      var codAl = normCodigo(al.codigo);
      var datas = treinosPorAluno[codAl] || [];
      if (datas.length > 0) continue;
      if (diasDesdeCadastro < DIAS_NOVO_PARADO) continue;

      lista.push({
        codigo: al.codigo,
        nome: al.nome,
        whatsapp: al.whatsapp || '',
        diasDesdeCadastro: diasDesdeCadastro,
        inicio: al.inicio
      });
    }

    lista.sort(function (x, y) { return y.diasDesdeCadastro - x.diasDesdeCadastro; });

    return { ok: true, total: lista.length, alunos: lista };
  } catch (err) {
    Logger.log('alunosNovosParados erro: ' + mensagem(err));
    return { ok: false, erro: mensagem(err) };
  }
}
/* =============================================================
   HISTORICO DE ANAMNESE
   A aba Anamnese guarda a versao atual.
   A aba Anamnese_Historico guarda todas as versoes anteriores.
   ============================================================= */
var ABA_ANAMNESE_HIST = 'Anamnese_Historico';

function excluirAluno(d) { vd4ExigirContextoInterno_();
  try {
    var codigo = normCodigo(d.codigo);
    if (!codigo) throw new Error('Informe o codigo do aluno.');

    var aluno = acharAluno_(codigo);
    if (!aluno) throw new Error('Aluno nao encontrado: ' + codigo);

    var nomeAluno = aluno.nome || codigo;
    var removidos = { cadastro: 0, prescricao: 0 };

    salvarVersaoPrescVD_(codigo, 'Antes de excluir aluno');

    var lock45=LockService.getScriptLock();lock45.waitLock(10000);
    try{
    // 1) remove da aba Alunos
    var shAlunos = aba(ABA_ALUNOS);
    var ultAlunos = shAlunos.getLastRow();
    if (ultAlunos >= 2) {
      var dadosAlunos = shAlunos.getRange(2, 1, ultAlunos - 1, 1).getValues();
      for (var i = dadosAlunos.length - 1; i >= 0; i--) {
        if (normCodigo(dadosAlunos[i][0]) === codigo) {
          shAlunos.deleteRow(i + 2);
          removidos.cadastro++;
        }
      }
    }

    if(removidos.cadastro){
      // R4.8.45 RC2: a dieta sai junto. Uma falha aqui avisa o treinador, mas nao interrompe a exclusao.
      try{removidos.dieta=vd45ApagarDieta_(codigo);}
      catch(eDieta){removidos.dieta=0;removidos.dietaFalha=true;Logger.log('excluirAluno: dieta nao removida');}
      vd4RevogarAluno_(codigo);
      PropertiesService.getScriptProperties().deleteProperty('VD4:OWNER:'+codigo);
      SpreadsheetApp.flush();
    }
    }finally{lock45.releaseLock();}
    // 2) remove da aba Prescricao
    var shPresc = aba(ABA_PRESC);
    var ultPresc = shPresc.getLastRow();
    if (ultPresc >= 2) {
      var dadosPresc = shPresc.getRange(2, 1, ultPresc - 1, 1).getValues();
      for (var j = dadosPresc.length - 1; j >= 0; j--) {
        if (normCodigo(dadosPresc[j][0]) === codigo) {
          shPresc.deleteRow(j + 2);
          removidos.prescricao++;
        }
      }
    }

    Logger.log('excluirAluno: ' + codigo + ' | cadastro=' + removidos.cadastro
      + ' | prescricao=' + removidos.prescricao);

    return {
      ok: true,
      codigo: aluno.codigo,
      nome: nomeAluno,
      removidos: removidos
    };
  } catch (err) {
    Logger.log('excluirAluno erro: ' + mensagem(err));
    return { ok: false, erro: mensagem(err) };
  }
}
/* =============================================================
   MENSAGEM DE ENTREGA DO APP
   Gera a mensagem de WhatsApp com o link do app e o codigo.
   Usada depois que o treino esta prescrito.
   ============================================================= */
function vd109EmailKey_(codigo){return "VD109EMAIL:"+vd108Hash_(normCodigo(codigo));}

// VD11: somente imagens genericas, sem acesso a planilhas ou dados de alunos.
function vd1462Coluna_(s, criar) {
  var ultima = Math.max(11,s.getLastColumn());
  var coluna = s.getRange(1,1,1,ultima).getDisplayValues()[0].indexOf(VD1462_PERFIL_) + 1;
  if (coluna && coluna <= 11) throw Error('Confira a posição da coluna de perfil em Alunos.');
  if (coluna || !criar) return coluna;
  coluna = ultima + 1;
  if (coluna > s.getMaxColumns()) s.insertColumnAfter(ultima);
  s.getRange(1,coluna).setValue(VD1462_PERFIL_);
  return coluna;
}

function vd1462Normalizar_(d, campo) {
  var v = texto(d[campo]);
  if (!v) return '';
  if (v.length > (campo === 'enderecoLegado' ? 300 : 120) || /[\x00-\x1f]/.test(v)) throw Error('Confira o campo '+campo+'.');
  if (campo === 'cpf' || campo === 'cpfResponsavel') {
    if (!/^(?:\d{11}|\d{3}\.\d{3}\.\d{3}-\d{2})$/.test(v) || !vd14522Cpf_(v)) throw Error('CPF inválido: '+campo+'.');
    v = v.replace(/\D/g,'');
  }
  if (campo === 'nascimento') {
    v = vd14522Data_(v);
    if (!v || v < '1900-01-01' || v > vd1462Hoje_()) throw Error('Nascimento inválido.');
  }
  if (campo === 'cep') {
    if (!/^\d{5}-?\d{3}$/.test(v)) throw Error('CEP inválido.');
    v = v.replace(/\D/g,'');
  }
  if (campo === 'estado') {
    v = v.toUpperCase();
    if (!'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ').includes(v)) throw Error('Informe uma UF válida.');
  }
  return v;
}

function vd1462Perfil_(codigo, s, linha, conferirAnamnese) {
  s = s || aba(ABA_ALUNOS);
  if (!linha) {
    var n = s.getLastRow();
    linha = n > 1 ? s.getRange(2,1,n-1,1).getDisplayValues().findIndex(function(r){return normCodigo(r[0])===codigo;}) + 2 : 1;
    if (linha < 2) throw Error('Aluno inexistente.');
  }
  var coluna = vd1462Coluna_(s,false);
  var raw = coluna ? s.getRange(linha,coluna).getValue() : '';
  var perfil = raw ? JSON.parse(raw) : {};
  var legado = JSON.parse(PropertiesService.getScriptProperties().getProperty('VD14522:ALUNO:'+codigo)||'{}');
  var avisos = [];
  var campos = {cpf:'cpf',nascimento:'nascimento',responsavel:'responsavel',enderecoLegado:'endereco'};
  Object.keys(campos).forEach(function(k){
    var chave = campos[k], candidato = '';
    if (legado[chave]) {
      try { candidato = vd1462Normalizar_({[k]:legado[chave]},k); }
      catch(e) { avisos.push('Confira '+k+' no cadastro legado.'); }
    }
    if (!raw && candidato) perfil[k] = candidato;
    else if (candidato && perfil[k] !== candidato) avisos.push('Cadastro atual e contrato anterior divergem em '+k+'.');
  });
  var nascimentoSugerido = '';
  if (conferirAnamnese || !raw) {
    var anamnese = vd1462NascimentoAnamnese_(codigo);
    if (anamnese && anamnese.nascimento) {
      try {
        var data = vd1462Normalizar_(anamnese,'nascimento');
        if (perfil.nascimento && perfil.nascimento !== data) avisos.push('Nascimento diverge da anamnese.');
        if (!perfil.nascimento) nascimentoSugerido = data;
      } catch(e) { avisos.push('Confira o nascimento informado na anamnese.'); }
    }
  }
  return {perfil:perfil,nascimentoSugerido:nascimentoSugerido,confirmado:!!raw,avisos:avisos,versao:String(raw||''),legado:legado};
}

function vd1462PrepararPerfil_(d, atual) {
  if (d.perfil1462 === undefined) return null;
  if (!d.perfil1462 || typeof d.perfil1462 !== 'object' || Array.isArray(d.perfil1462)) throw Error('Perfil inválido.');
  if (atual && d.versaoPerfil !== atual.versao) throw Error('Perfil atualizado em outra tela. Reabra o cadastro.');
  var perfil = Object.assign({},atual ? atual.perfil : {});
  VD1462_CAMPOS_.forEach(function(k){
    if (Object.prototype.hasOwnProperty.call(d.perfil1462,k)) perfil[k] = vd1462Normalizar_(d.perfil1462,k);
  });
  return JSON.stringify(perfil);
}

function vd1462Cadastro_(d) {
  var codigo = normCodigo(d.codigo), aluno = acharAluno_(codigo);
  if (!aluno) throw Error('Aluno inexistente.');
  var p = vd1462Perfil_(codigo,null,null,true);
  var raw = PropertiesService.getScriptProperties().getProperty('VD142:'+codigo);
  var plano = raw ? JSON.parse(raw).plano : null;
  var dados = vd14522Dados_(codigo,aluno,null,null,p,true);
  var perfil = Object.assign({},p.perfil);
  if (!perfil.nascimento && p.nascimentoSugerido) perfil.nascimento = p.nascimentoSugerido;
  return {ok:true,perfil:perfil,versaoPerfil:p.versao,avisos:p.avisos,horario:dados.dados.horario,
    referencia:dados.referenciaHorarios,plano:plano ? {nome:plano.nome,modalidade:plano.modalidade,frequencia:plano.frequencia,valor:plano.valor} : null};
}

/* Feriados nacionais fixos: Leis 662/1949, 6.802/1980 e 14.759/2023. */
