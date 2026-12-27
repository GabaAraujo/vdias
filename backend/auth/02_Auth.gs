/**
 * V.DIAS — auth
 * Arquivo: 02_Auth.gs
 * Funções movidas do dump R4.8.45-RC2 sem reescrever o corpo.
 */

function emailLogado() { vd4ExigirContextoInterno_();
  try {
    return String(Session.getActiveUser().getEmail() || '').toLowerCase().trim();
  } catch (err) {
    return '';
  }
}

function ehTreinador(email) { vd4ExigirContextoInterno_();
  var e = String(email || '').toLowerCase().trim();
  if (!e) return false;
  for (var i = 0; i < EMAILS_TREINADOR.length; i++) {
    if (String(EMAILS_TREINADOR[i]).toLowerCase().trim() === e) return true;
  }
  return false;
}


function sessao() { vd4ExigirContextoInterno_();
  var email = emailLogado();
  var temEmail = !!email;
  var treinador = temEmail && ehTreinador(email);
  if (MODO_ACESSO === false) {
    return { email: email, temEmail: temEmail, treinador: true, modo: 'codigo' };
  }
  if (MODO_ACESSO === true) {
    if (!temEmail) throw new Error('Entre com sua conta Google para usar o app.');
    return { email: email, temEmail: true, treinador: treinador, modo: 'email' };
  }
  return {
    email: email,
    temEmail: temEmail,
    treinador: treinador,
    modo: temEmail ? 'email' : 'codigo'
  };
}

function exigirTreinador(pin) { vd4ExigirContextoInterno_();
  var s = sessao();
  if (s.modo === 'email' && !s.treinador) {
    throw new Error('Acesso restrito ao treinador.');
  }
  exigirPin(pin);
}

function exigirAcessoAluno(codigoBruto,tipoExplicito485) { vd4ExigirContextoInterno_();
  var alvo = normCodigo(codigoBruto);
  var s = vd4SessaoAtual_;
  if (!s || s.codigo !== alvo) throw Error('Sessão do aluno inválida. Entre novamente.');
  var aluno = acharAluno_(alvo,tipoExplicito485===true);
  if (!vd4Ativo_(aluno)) {
    throw Error('Sessão do aluno inválida. Entre novamente.');
  }
  return aluno;
}

function cache() { vd4ExigirContextoInterno_(); return CacheService.getScriptCache(); }
function janelaMinuto() { vd4ExigirContextoInterno_(); return Math.floor(Date.now() / 60000); }
function janelaHora() { vd4ExigirContextoInterno_(); return Math.floor(Date.now() / 3600000); }

function incChave(chave, ttlSeg) { vd4ExigirContextoInterno_();
  var c = cache();
  var n = Number(c.get(chave) || 0) + 1;
  c.put(chave, String(n), ttlSeg);
  return n;
}

function checarGlobal() { vd4ExigirContextoInterno_();
  var n = incChave('g:' + janelaMinuto(), 120);
  if (n > LIMITES.globalMinuto) {
    throw new Error('Muitas requisicoes agora. Tente novamente em 1 minuto.');
  }
}

function checarCodigo(codigo) { vd4ExigirContextoInterno_();
  var k = normCodigo(codigo);
  if (!k) return;
  var nM = incChave('cm:' + k + ':' + janelaMinuto(), 120);
  if (nM > LIMITES.codigoMinuto) {
    throw new Error('Muitas consultas para este codigo. Aguarde 1 minuto.');
  }
  var nH = incChave('ch:' + k + ':' + janelaHora(), 3700);
  if (nH > LIMITES.codigoHora) {
    throw new Error('Limite de consultas atingido. Aguarde 1 hora.');
  }
}

function checarBloqueioPin() { vd4ExigirContextoInterno_();
  if (cache().get('pb')) {
    throw new Error('Acesso bloqueado por excesso de tentativas. Aguarde '
      + LIMITES.pinBloqueioMin + ' minutos.');
  }
}

function registrarFalhaPin() { vd4ExigirContextoInterno_();
  var n = incChave('pf:' + janelaHora(), 3700);
  if (n >= LIMITES.pinFalhasHora) {
    cache().put('pb', '1', LIMITES.pinBloqueioMin * 60);
  }
}

function limparFalhasPin() { vd4ExigirContextoInterno_(); cache().remove('pb'); }

function exigirPin(pin) { vd4ExigirContextoInterno_();
  checarBloqueioPin();
  var esperado = String(PIN_MESTRE || '').trim();
  if (!esperado) {
    throw new Error('PIN nao configurado. Rode CONFIGURAR_PIN() no editor.');
  }
  if (String(pin || '').trim() !== esperado) {
    registrarFalhaPin();
    throw new Error('PIN incorreto');
  }
  limparFalhasPin();
}


/* =============================================================
   PIRAMIDE - parse de listas "80/85/90"
   ============================================================= */
function CONFIGURAR_PIN() { vd4ExigirContextoInterno_();
  // Nunca armazenar credenciais diretamente no codigo-fonte.
  // Para configurar ou trocar o PIN: Configuracoes do projeto >
  // Propriedades do script > PIN_MESTRE. Use um PIN longo e exclusivo.
  var pinConfigurado = PropertiesService.getScriptProperties().getProperty('PIN_MESTRE');
  if (!pinConfigurado) {
    throw new Error('PIN nao configurado. Defina PIN_MESTRE nas Propriedades do script.');
  }
  Logger.log('PIN_MESTRE configurado. Valor mantido em sigilo.');
}

/* =============================================================
   MODULO AVALIACAO FISICA
   ============================================================= */
function vd4Interno_(fn) {
  var anterior = vd4DentroServidor_;
  var sessaoAnterior = vd4SessaoAtual_;
  vd4DentroServidor_ = true;
  vd4SessaoAtual_ = null;
  try { return fn(); }
  finally {
    vd4DentroServidor_ = anterior;
    vd4SessaoAtual_ = sessaoAnterior;
  }
}

function vd4ExigirContextoInterno_() {
  if (vd4DentroServidor_) return;
  var email = String(Session.getActiveUser().getEmail() || '').trim().toLowerCase();
  var efetivo = String(Session.getEffectiveUser().getEmail() || '').trim().toLowerCase();
  if (!email || email !== efetivo || EMAILS_TREINADOR.indexOf(email) < 0) throw Error('Operação interna.');
}

function vd4Aleatorio_() {
  return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').toLowerCase();
}

function vd4Digest_(s) {
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s))).replace(/=+$/, '');
}

function vd4Ativo_(aluno) {
  return aluno && texto(aluno.status).toLowerCase() !== 'inativo';
}

function vd4SessaoKey_(token) {
  return /^[a-f0-9]{64}$/.test(String(token || '')) ? 'VD4:S:' + vd4Digest_(token) : '';
}

// R4.8.36: a renovação só escreve VD4:S, nunca o marcador de saída VD4:R.
function vd436Rev_(key) { return 'VD4:R:' + key.slice(6); }
function vd436Dados_(raw) {
  try {
    var s = JSON.parse(raw);
    if (s && s.modo==='codigo' && typeof s.owner==='string' && s.owner && s.codigo &&
        Number.isFinite(s.exp)) return s;
  } catch (_) {}
  return null;
}
function vd4LerSessao_(token) {
  var key = vd4SessaoKey_(token);
  if (!key) return null;
  var props = PropertiesService.getScriptProperties();
  var s = vd436Dados_(props.getProperty(key));
  return s && s.exp > Date.now() && !props.getProperty(vd436Rev_(key)) ? s : null;
}

// Recupera índices ausentes ou danificados a partir das sessões do próprio titular.
function vd436Indice_(props,owner,snapshot) {
  var idx='VD4:I:'+owner, lista;
  try { lista=JSON.parse(snapshot ? snapshot[idx] : props.getProperty(idx)); } catch (_) {}
  if (Array.isArray(lista) && lista.every(function(x){
    return x && typeof x.key==='string' && /^VD4:S:[A-Za-z0-9_-]+$/.test(x.key) && Number.isFinite(x.exp);
  })) return lista;
  var vals=snapshot || props.getProperties(), recuperadas=[];
  Object.keys(vals).forEach(function(k){
    if(k.indexOf('VD4:S:')!==0 || vals[vd436Rev_(k)])return;
    var s=vd436Dados_(vals[k]);
    if(s && s.owner===owner && s.exp>Date.now())recuperadas.push({key:k,exp:s.exp,ult:s.ult||0});
  });
  return recuperadas;
}

// R4.8.30: parâmetros de sessão.
var VD4_SESSAO_MAX = 8;                        // sessões simultâneas por aluno (antes: 5)
var VD4_RENOVAR_APOS_MS = 6 * 3600000;         // renovação deslizante: no máximo 1 gravação a cada 6 h por sessão
var VD4_SESSAO_VIDA_MAX_MS = 60 * 86400000;    // teto absoluto desde o login, mesmo com renovação
var VD4_DIAG_EVENTOS = ['login', 'sessao_invalida', 'retomada_falhou', 'armazenamento_bloqueado', 'relogio_fora'];

function vd4DuracaoSessaoMs_(props) {
  return Math.min(30, Math.max(1, Number(props.getProperty('VD4_SESSAO_DIAS')) || 7)) * 86400000;
}

function vd4UltimoUso_(entrada, duracao) {
  return entrada.ult || (entrada.exp - duracao);
}

function vd4NovaSessao_(aluno) {
  var props = PropertiesService.getScriptProperties();
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var codigo = normCodigo(aluno.codigo);
    var agora = Date.now();
    var duracao = vd4DuracaoSessaoMs_(props);
    var exp = agora + duracao;
    var token = vd4Aleatorio_();
    var key = vd4SessaoKey_(token);
    var anterior436 = props.getProperty('VD4:OWNER:' + codigo);
    var owner = anterior436 || vd4Aleatorio_();
    var idx = 'VD4:I:' + owner;
    // Descarta entradas vencidas ou cujo token já foi revogado (logout, revogação do cadastro).
    var sessoes = (anterior436 ? vd436Indice_(props,owner) : []).filter(function (s) {
      var ativa=vd436Dados_(props.getProperty(s.key));
      if(ativa && ativa.owner!==owner)return false;
      if (ativa && ativa.exp > agora && !props.getProperty(vd436Rev_(s.key))) {
        s.exp=ativa.exp;return true;
      }
      props.deleteProperty(s.key);
      return false;
    });
    // Se ainda assim passar do limite, sai a sessão usada há mais tempo (e não a criada há mais tempo).
    while (sessoes.length >= VD4_SESSAO_MAX) {
      var alvo = 0;
      for (var i = 1; i < sessoes.length; i++) {
        if (vd4UltimoUso_(sessoes[i], duracao) < vd4UltimoUso_(sessoes[alvo], duracao)) alvo = i;
      }
      props.deleteProperty(sessoes.splice(alvo, 1)[0].key);
      vd4DiagRegistrar_('sessao_removida_limite', aluno.nome, 'sessoes_restantes=' + sessoes.length, true);
    }
    sessoes.push({key:key, exp:exp, ult:agora});
    var valores = {};
    valores[key] = JSON.stringify({codigo:codigo, owner:owner, exp:exp, modo:'codigo', cri:agora, ult:agora});
    valores[idx] = JSON.stringify(sessoes);
    valores['VD4:OWNER:' + codigo] = owner;
    props.setProperties(valores);
    return {token:token, owner:owner, exp:exp};
  } finally { lock.releaseLock(); }
}

// R4.8.30: renova a validade de uma sessão em uso. Nunca lança erro e nunca ressuscita sessão vencida.
function vd4RenovarSessao_(token, sessao) {
  try {
    var agora = Date.now();
    if (!sessao || agora - (sessao.ult || 0) < VD4_RENOVAR_APOS_MS) return sessao;
    var props = PropertiesService.getScriptProperties();
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(2000)) return vd4LerSessao_(token);
    try {
      var key = vd4SessaoKey_(token);
      var atual = vd4LerSessao_(token);
      agora=Date.now();
      if (!atual || atual.exp<=agora) return null;
      if (agora - (atual.ult || 0) < VD4_RENOVAR_APOS_MS) return atual;
      var duracao = vd4DuracaoSessaoMs_(props);
      var criada = atual.cri || (atual.exp - duracao);
      if (agora - criada >= VD4_SESSAO_VIDA_MAX_MS) return sessao;
      atual.exp = Math.max(atual.exp, Math.min(agora + duracao, criada + VD4_SESSAO_VIDA_MAX_MS));
      atual.cri = criada;
      atual.ult = agora;
      var idx = 'VD4:I:' + atual.owner;
      var lista = vd436Indice_(props,atual.owner);
      var achou = false;
      lista.forEach(function (s) {
        if (s.key === key) { s.exp = atual.exp; s.ult = agora; achou = true; }
      });
      if (!achou) lista.push({key:key, exp:atual.exp, ult:agora});
      var valores = {};
      valores[key] = JSON.stringify(atual);
      valores[idx] = JSON.stringify(lista);
      if(props.getProperty(vd436Rev_(key)))return null;
      props.setProperties(valores);
      if(props.getProperty(vd436Rev_(key))){props.deleteProperty(key);return null;}
      return atual;
    } finally { lock.releaseLock(); }
  } catch (_) {
    return vd4LerSessao_(token);
  }
}

function vd4Logout_(token) {
  var key=vd4SessaoKey_(token);
  if(!key)return {ok:true};
  var props=PropertiesService.getScriptProperties(),lock=LockService.getScriptLock();
  // Mesmo sem a trava, o marcador impede que um envio atrasado reative o acesso.
  if(!lock.tryLock(10000)){
    if(props.getProperty(key)){
      props.setProperty(vd436Rev_(key),'1');
      props.deleteProperty(key);
    }
    return {ok:true};
  }
  try{
    var bruto=props.getProperty(key);
    props.deleteProperty(key);
    var owner=null;
    try{owner=bruto && JSON.parse(bruto).owner;}catch(_){}
    if(owner){
      var idx='VD4:I:'+owner;
      var lista=vd436Indice_(props,owner).filter(function(s){return s.key!==key;});
      if(lista.length)props.setProperty(idx,JSON.stringify(lista));else props.deleteProperty(idx);
    }
    return {ok:true};
  }finally{lock.releaseLock();}
}

// R4.8.30: diagnóstico. Registra eventos curtos na aba VDIAS_Diag (sem código de acesso, sem PIN, sem cargas).
function vd4Diag_(d) {
  var ev = String(d.ev || '');
  if (VD4_DIAG_EVENTOS.indexOf(ev) < 0) return {ok:false};
  if (incChave('dg:' + janelaMinuto(), 120) > 60) return {ok:true, limitado:true};
  var nome = '', det = String(d.det || '');
  var s = vd4SessaoAtual_;
  if (s) {
    try { var a = acharAluno_(s.codigo); nome = a ? a.nome : ''; } catch (_) {}
    try {
      det += ' | sessoes_servidor=' + JSON.parse(PropertiesService.getScriptProperties().getProperty('VD4:I:' + s.owner) || '[]').length;
    } catch (_) {}
  }
  vd4DiagRegistrar_(ev, nome || '(sem sessão)', det);
  return {ok:true};
}

function vd4DiagRegistrar_(ev, nome, det, semLimpeza) {
  var limpo = function (v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, n); };
  try {
    var livro = planilha();
    var sh = livro.getSheetByName('VDIAS_Diag');
    if (!sh) {
      sh = livro.insertSheet('VDIAS_Diag');
      sh.getRange(1, 1, 1, 5).setValues([['Quando', 'Evento', 'Aluno', 'Detalhe', 'Versão']]);
    }
    var quando = Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'yyyy-MM-dd HH:mm:ss');
    var linha = [quando, limpo(ev, 40), limpo(nome, 80), limpo(det, 400), VERSAO].map(function (v) {
      return /^[=+@-]/.test(v) ? "'" + v : v;
    });
    sh.appendRow(linha);
    // Mantém a aba pequena: acima de 2500 linhas, apaga as 1000 mais antigas.
    if (!semLimpeza && sh.getLastRow() > 2500) {
      var lock = LockService.getScriptLock();
      if (lock.tryLock(2000)) {
        try { if (sh.getLastRow() > 2500) sh.deleteRows(2, 1000); } finally { lock.releaseLock(); }
      }
    }
  } catch (e) {
    Logger.log('[VD_DIAG] aba de diagnóstico indisponível');
  }
  console.log('[VDIAS_DIAG] ev=' + limpo(ev, 40) + ' aluno=' + limpo(nome, 80) + ' det=' + limpo(det, 400));
}

function vd4RevogarAluno_(codigo) {
  var props = PropertiesService.getScriptProperties();
  var owner = props.getProperty('VD4:OWNER:' + normCodigo(codigo));
  if (!owner) return;
  var idx = 'VD4:I:' + owner;
  vd436Indice_(props,owner).forEach(function (s) { props.deleteProperty(s.key); });
  props.deleteProperty(idx);
}

function vd4LimparSessoes_() {
  var props = PropertiesService.getScriptProperties(), agora = Date.now();
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var valores = props.getProperties();
    Object.keys(valores).forEach(function (key) {
      if(key.indexOf('VD4:R:')===0){
        props.deleteProperty('VD4:S:'+key.slice(6));
        props.deleteProperty(key);
      }
      if(key.indexOf('VD4:S:')===0){
        var sess=vd436Dados_(valores[key]);
        if(!sess || sess.exp<=agora)props.deleteProperty(key);
      }
      if(key.indexOf('VD4:I:')!==0)return;
      var owner=key.slice(6);
      var ativas=vd436Indice_(props,owner,valores).filter(function(x){
        var s=vd436Dados_(valores[x.key]);
        return s && s.owner===owner && s.exp>agora && !valores[vd436Rev_(x.key)];
      });
      if(!ativas.length)props.deleteProperty(key);
      else if(JSON.stringify(ativas)!==valores[key])props.setProperty(key,JSON.stringify(ativas));
    });
  } finally { lock.releaseLock(); }
}

function vd4EntradaAluno_(aluno) {
  var r = buscarPrescricao(aluno.codigo, aluno);
  r.checkinDia=PropertiesService.getScriptProperties().getProperty(vd46DiaKey_(aluno.codigo))||'';
  r.aluno = {codigo:aluno.codigo,nome:aluno.nome};
  var linhas = vd4LinhasReg_(aba(ABA_REG));
  var resumo=vd14Resumo_(aluno.codigo,linhas);
  try {
    var owner476=PropertiesService.getScriptProperties().getProperty('VD4:OWNER:'+normCodigo(aluno.codigo));
    var linha476=owner476 && vd476Linha_(owner476,false);
    if(linha476){
      r.confirmados480 = linha476.dados.confirmados;
      var limites480 = new Map(r.confirmados480.map(function(c){return [c.k,c];}));
      var gravados480 = new Set(resumo.progresso.map(function(x){
        return x.data+'|'+x.posicao+(x.alternativa?'_'+x.alternativa:'');
      }));
      r.rascunhos476=linha476.dados.itens.filter(function(x){
        var c=limites480.get(x.k);
        if(c) return x.ts>c.ts || (x.op434 && x.op434!==c.op434);
        return !gravados480.has(x.dia+'|'+x.k) || !!x.op434;
      });
    }
  } catch(e) { r.rascunhos429Erro=true; Logger.log('[VD429] leitura de rascunho indisponível'); }
  r.progresso=resumo.progresso;
  r.ultimas=resumo.ultimas;
  r.aceite = verificarAceite(aluno.codigo);
  return r;
}

// Metadados aditivos nas linhas oficiais. As colunas históricas continuam nos mesmos índices.
function vd4ExigirGatilho_(nome, evento) {
  if (evento && evento.triggerUid && ScriptApp.getProjectTriggers().some(function (t) {
    return t.getHandlerFunction() === nome && t.getUniqueId() === String(evento.triggerUid);
  })) return;
  vd4ExigirContextoInterno_();
}

