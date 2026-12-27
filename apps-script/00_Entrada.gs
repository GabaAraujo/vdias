/**
 * V.DIAS — entrada HTTP
 * doGet, doPost, apiServidor e rotear.
 * Funções movidas do dump R4.8.45-RC2 sem reescrever o corpo.
 */

/* =============================================================
   ENTRADA
   ============================================================= */
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.action) {
    if (['vd1462Cadastro','vd1462Calendario','vd1462AgendaCalendario','vd146Abrir'].includes(p.action)) {
      return ContentService.createTextOutput(JSON.stringify({ok:false,erro:'Abra a operação pelo painel.'}))
        .setMimeType(ContentService.MimeType.JSON);
    }
    var r;
    try {
      if (p.tokenAluno || p.pin || /^(vd4|entradaAluno)/.test(p.action)) throw Error('Abra a operação pelo aplicativo.');
      r = vd4Interno_(function () { return rotear(p, null); });
    }
    catch (err) { r = { ok: false, erro: mensagem(err) }; }
    return ContentService.createTextOutput(JSON.stringify(r))
      .setMimeType(ContentService.MimeType.JSON);
  }
  if (p.contrato === '1') return HtmlService.createHtmlOutputFromFile('Contrato').setTitle('V.DIAS — Central de Contratos').addMetaTag('viewport','width=device-width, initial-scale=1');
  var t = HtmlService.createTemplateFromFile('Index');
  t.vdiasBuild = VERSAO;
  t.anamnesePublica = p.anamnese ? String(p.anamnese).trim() : '';
  return t.evaluate()
    .setTitle('V.DIAS Painel R4.8.45')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1');
}

function doPost(e) {
  var p = (e && e.parameter) || {};
  var corpo = null;
  try {
    if (e && e.postData && e.postData.contents) {
      corpo = JSON.parse(e.postData.contents);
    }
  } catch (err) { corpo = null; }
  var r;
  try { r = vd4Interno_(function () { return rotear(p, corpo); }); }
  catch (err) { r = { ok: false, erro: mensagem(err) }; }
  return ContentService.createTextOutput(JSON.stringify(r))
    .setMimeType(ContentService.MimeType.JSON);
}

function apiServidor(params) {
  var p = params || {};
  var acaoVD = String(p.action || 'ping');
  if (!/^[A-Za-z][A-Za-z0-9_]{0,45}$/.test(acaoVD)) acaoVD = 'desconhecida';
  var inicioVD = Date.now();
  var statusVD = 'ok';
  try {
    var resultadoVD = vd4Interno_(function () { return rotear(p, null); });
    if (resultadoVD && resultadoVD.ok === false) statusVD = 'resposta_erro';
    return resultadoVD;
  } catch (err) {
    statusVD = 'excecao';
    return { ok: false, erro: mensagem(err) };
  } finally {
    // Diagnostico temporario: somente acao, duracao e status; sem dados de alunos, PIN ou cargas.
    console.log('[VDIAS_PERF] acao=' + acaoVD + ' duracaoMs=' + (Date.now() - inicioVD) + ' status=' + statusVD);
  }
}

function rotear(p, corpo) { vd4ExigirContextoInterno_();
  var acao = p.action || 'ping';
  var d = Object.assign(Object.create(null),p,corpo || {});
  checarGlobal();
  if (acao === 'vdIlustracaoEducativa') return vdIlustracaoEducativa_(d.chave);
  if (acao === 'vd4Sair') return vd4Logout_(d.tokenAluno);
  if (d.tokenAluno) {
    vd4SessaoAtual_ = vd4LerSessao_(d.tokenAluno);
    // R4.8.30: sessão deslizante. Quem usa o app não é deslogado no dia 7.
    if (vd4SessaoAtual_) vd4SessaoAtual_ = vd4RenovarSessao_(d.tokenAluno, vd4SessaoAtual_);
  }
  if (acao === 'vd4Diag') return vd4Diag_(d);
  if (acao === 'vd434Hora') { if(!vd4SessaoAtual_) return {ok:false,expirada:true}; return {ok:true,agoraServidor:Date.now()}; }
  if(acao==='vd476Rascunho'){
    exigirAcessoAluno(d.codigo);
    return vd476Salvar_(vd4SessaoAtual_.owner,d.itens);
  }
  if(acao==='vd46Dispensou'){
    var titular46=exigirAcessoAluno(d.codigo);
    if(isoDataVD95_(d.data)===isoDataVD95_(hoje()))PropertiesService.getScriptProperties().setProperty(vd46DiaKey_(titular46.codigo),hoje());
    return {ok:true};
  }
  if(acao==='vd141Salvar')return vd141Salvar_(d);
  if(acao==='vd44Dieta')return vd44Dieta_(d,false);
  if(acao==='vd45DietaCoach')return vd44Dieta_(d,true);
  if(acao==='vd46Contato')return vd46Contato_(d);
  if(acao==='vd46Lida'){
    exigirTreinador(d.pin);
    var lock46=LockService.getScriptLock();lock46.waitLock(10000);
    try{return marcarNotificacaoLida(d.id,d.versao,d.tipo);}finally{lock46.releaseLock();}
  }
  if(acao==='vd46Espelho'){
    exigirTreinador(d.pin);checarCodigo(d.codigo);
    var alvo46=acharAluno_(d.codigo);
    if(!vd4Ativo_(alvo46))throw Error('Aluno indisponível.');
    if(d.operacao==='abrir'){
      var plano46=buscarPrescricao(alvo46.codigo,alvo46),rows46=vd4LinhasReg_(aba(ABA_REG));
      return {ok:true,aluno:{codigo:alvo46.codigo,nome:alvo46.nome},prescricao:plano46.prescricao,
        progresso:historico({codigo:alvo46.codigo},rows46).historico,ultimas:ultimasCargas({codigo:alvo46.codigo},rows46).ultimas,
        espaco:'coach-'+vd4Digest_(normCodigo(alvo46.codigo))};
    }
    if(d.operacao==='ultimasCargas')return ultimasCargas({codigo:alvo46.codigo});
    if(d.operacao==='prescricao')return buscarPrescricao(alvo46.codigo,alvo46);
    if(d.operacao!=='vd4RegistrarLote')throw Error('Operação indisponível no espelho.');
    acao='vd4RegistrarLote';
  }
  if (acao === 'vd4Retomar') {
    if (!vd4SessaoAtual_) return {ok:false,expirada:true,erro:'Sessão expirada. Entre novamente.'};
    var titular = exigirAcessoAluno(vd4SessaoAtual_.codigo);
    var retorno = vd4EntradaAluno_(titular);
    retorno.sessaoAluno = {token:d.tokenAluno,owner:vd4SessaoAtual_.owner,exp:vd4SessaoAtual_.exp};
    retorno.agoraServidor = Date.now();
    return vd14Transporte_(retorno,d);
  }

  if (['vd1462Cadastro','vd1462Calendario','vd1462AgendaCalendario'].includes(acao)) {
    exigirTreinador(d.pin);
    if (acao === 'vd1462Cadastro') return vd1462Cadastro_(d);
    if (acao === 'vd1462Calendario') return vd1462Calendario_(d);
    return {ok:true,itens:vd1462AgendaCalendario_(d.inicio,d.fim)};
  }
  if (acao === 'vd03ListarAssinadosCoach' || acao === 'vd03AbrirAssinadoCoach') {
    exigirTreinador(d.pin);
    var alunoAssinado = acharAluno_(d.codigo);
    if (!alunoAssinado) throw Error('Selecione um aluno do cadastro.');
    if (acao === 'vd03AbrirAssinadoCoach') return vd03Comprovante_(alunoAssinado.codigo,d.recibo);
    var assinados = vd03Registros_(vd03Aba_(false),alunoAssinado.codigo).map(function(registro) {
      var recibo = JSON.parse(registro.row[3]);
      return {id:recibo.id,nome:recibo.nome,assinadoEm:recibo.assinadoEm,versao:recibo.versao};
    }).sort(function(a,b){return String(b.assinadoEm).localeCompare(String(a.assinadoEm));});
    return {ok:true,assinados:assinados};
  }
  if (acao === 'vd03AssinarContrato' || acao === 'vd03ComprovanteContrato') {
    var titularContrato = exigirAcessoAluno(d.codigo);
    if (acao === 'vd03ComprovanteContrato') return vd03Comprovante_(titularContrato.codigo,d.recibo);
    checarCodigo(titularContrato.codigo);
    return vd03Assinar_(titularContrato,d);
  }
  if (acao === 'vd09PlanoAluno' || acao === 'vd09ContratoAluno') {
    var alunoPlano = exigirAcessoAluno(d.codigo);
    return acao === 'vd09ContratoAluno' ? vd09ContratoAluno_(alunoPlano.codigo) : vd09PlanoAluno_(alunoPlano.codigo);
  }
  if (acao === 'vdTreinoLerRecado' || acao === 'vdTreinoCheckin') {
    var alunoCheckin = exigirAcessoAluno(d.codigo);
    return acao === 'vdTreinoLerRecado' ? vdTreinoRecadoAluno_(alunoCheckin.codigo) : vdTreinoCheckin_(alunoCheckin.codigo,d,alunoCheckin.nome);
  }
  if (acao === 'vdTreinoPainel' || acao === 'vdTreinoEnviarRecado') {
    exigirTreinador(d.pin);
    var alunoRecado = acharAluno_(d.codigo);
    if (!alunoRecado) throw Error('Aluno não encontrado.');
    if (acao === 'vdTreinoPainel') return vdTreinoPainel_(alunoRecado.codigo);
    if (!vd4Ativo_(alunoRecado)) throw Error('O aluno está inativo.');
    if (typeof d.mensagem !== 'string' || d.mensagem.trim().length > 600) throw Error('Use até 600 caracteres.');
    return vdTreinoEnviarRecado_(alunoRecado.codigo,d);
  }
  if (acao === 'vd43LerFeedback') { var titularFeedback = exigirAcessoAluno(d.codigo); return vd43Confirmar_(titularFeedback.codigo,d.id); }
  if (acao === 'vd08LerAluno') {
    var alunoFeedback = exigirAcessoAluno(d.codigo);
    return vd08Listar_(alunoFeedback.codigo,d.antes);
  }
  if (acao === 'vd08LerTreinador' || acao === 'vd08Enviar') {
    exigirTreinador(d.pin);
    var destinatarioFeedback = acharAluno_(d.codigo);
    if (!destinatarioFeedback) throw Error('Aluno não encontrado.');
    if (acao === 'vd08LerTreinador') return vd08Listar_(destinatarioFeedback.codigo,d.antes);
    if (!vd4Ativo_(destinatarioFeedback)) throw Error('O aluno está inativo.');
    return vd08Enviar_(destinatarioFeedback.codigo,d);
  }
  if (acao === 'vd1463CalendarioAluno') {
    checarCodigo(d.codigo);
    var titular485=exigirAcessoAluno(d.codigo,true);
    var calendario485=vd1463CalendarioAluno_(d.ano);
    // R4.8.21: uma única fonte de publicação de compromissos. Nunca recorrer a avisos antigos em caso de falha.
    calendario485.avisos485=[];
    try{calendario485.avisos485=vd419AvisosAluno_(titular485,Number(d.ano||vd1462Hoje_().slice(0,4)));}catch(e){calendario485.avisosIndisponiveis=true;Logger.log('Avisos profissionais Google indisponíveis.');}
    return calendario485;
  }
  if (acao === 'vdCapacidade') { exigirTreinador(d.pin); return vdCapacidade_(); }
  if (acao === 'vd1452Documento') { throw Error('Emissão antiga desativada. Abra a Central de Contratos.'); }
  if (acao === 'vd146Abrir') { exigirTreinador(d.pin); return vd146Abrir_(d); }
  if (acao === 'vd142Contrato') { exigirTreinador(d.pin); return vd142Contrato_(d); }
  if (acao === 'vd141Planos') { exigirTreinador(d.pin); return vd141Planos_(d); }
  if (acao === 'ping' || acao === 'quemSou') return diagnostico();

  if (acao === 'entradaAlunoVD853') {
    checarCodigo(d.codigo);
    var alunoEntrada = acharAluno_(d.codigo);
    if (!vd4Ativo_(alunoEntrada)) return {ok:false,erro:'Código inválido ou cadastro inativo.'};
    var googleAtivo = emailLogado(), cadastrado = texto(alunoEntrada.email).toLowerCase();
    if (BLOQUEAR_EMAIL_DIFERENTE && googleAtivo && cadastrado && googleAtivo !== cadastrado && !ehTreinador(googleAtivo)) {
      return {ok:false,erro:'Este código está vinculado a outra conta Google.'};
    }
    var respostaEntrada = vd4EntradaAluno_(alunoEntrada);
    respostaEntrada.sessaoAluno = vd4NovaSessao_(alunoEntrada);
    respostaEntrada.agoraServidor = Date.now();
    marcarAcesso(alunoEntrada,alunoEntrada.codigo,'codigo');
    return vd14Transporte_(respostaEntrada,d);
  }

  if (acao === 'prescricao') {
    var t0VD = Date.now();
    checarCodigo(d.codigo);
    var alunoAcesso = exigirAcessoAluno(d.codigo);
    var t1VD = Date.now();
    var respostaVD = buscarPrescricao(d.codigo, alunoAcesso);
    var t2VD = Date.now();
    console.log('[VDIAS_PERF_DETALHE] acessoMs=' + (t1VD-t0VD) + ' prescricaoMs=' + (t2VD-t1VD));
    // Somente tempos: nenhum dado pessoal e nenhuma alteracao de registros.
    respostaVD.desempenhoVD = { acessoMs: t1VD - t0VD, prescricaoMs: t2VD - t1VD, totalServidorMs: t2VD - t0VD };
    return respostaVD;
  }
  if (acao === 'historico')  {
    var inicioHistVD = Date.now();
    checarCodigo(d.codigo);
    if (d.pin) exigirTreinador(d.pin); else exigirAcessoAluno(d.codigo);
    var aposAcessoHistVD = Date.now();
    var respHistVD = historico(d);
    if (d.pin && d.emociograma437 === true) {
      try { respHistVD.emociograma437 = vd437Emocoes_(d.codigo,respHistVD.historico); }
      catch (_) { respHistVD.emociograma437 = null; }
    }
    if (d.incluirMetaVD95 === true) {
      try { respHistVD.meta95 = progressoMetasVD95_([d.codigo])[normCodigo(d.codigo)]; }
      catch (errMeta) { respHistVD.meta95 = { indisponivel:true }; Logger.log('Meta VD95: '+mensagem(errMeta)); }
    }
    respHistVD.desempenhoVD = { acessoMs: aposAcessoHistVD - inicioHistVD, historicoMs: Date.now() - aposAcessoHistVD };
    return respHistVD;
  }
  if (acao === 'vd4RegistrarLote') {
    var titularLote = alvo46 || exigirAcessoAluno(d.codigo);
    if (!Array.isArray(d.itens) || d.itens.length < 1 || d.itens.length > 24 ||
        d.itens.some(function(item){return !item || typeof item !== 'object' || Array.isArray(item);})) {
      throw Error('Lote de registros inválido.');
    }
    checarCodigo(titularLote.codigo);
    return {ok:true, resultados:vd4RegistrarLote_(d.itens,titularLote,!!alvo46)};
  }
  if (acao === 'registrar')  { checarCodigo(d.codigo); var alunoRegistro = exigirAcessoAluno(d.codigo); return vd4Registrar_(d, alunoRegistro); }
  if (acao === 'ultimasCargas') { checarCodigo(d.codigo); exigirAcessoAluno(d.codigo); return ultimasCargas(d); }

  if (acao === 'operarAgendaVD93' || acao === 'excluirHorarioVD') { exigirTreinador(d.pin); return operarAgendaVD93_(d,acao); }
  if (acao === 'jornadaVD934') { exigirTreinador(d.pin); return jornadaVD934_(d); }
  if (acao === 'googleAgendaVD945') { exigirTreinador(d.pin); if(d.conferir488===true)return conferirFerias488_(); if(d.publicar488!==undefined)return {ok:false,erro:'Use Visibilidade no compromisso da Agenda Google profissional.'}; return d.sincronizar === true ? sincronizarGoogleAgendaVD945_() : estadoGoogleAgendaVD945_(); }
  if (acao === 'vd426Previa') { exigirTreinador(d.pin); return vd426Previa_(d); }
  if (acao === 'vd426Interno') { exigirTreinador(d.pin); return vd426Interno_(d); }
  if (acao === 'vd424Previa') { exigirTreinador(d.pin); return vd424Previa_(d); }
  if (acao === 'vd424Cancelar') { exigirTreinador(d.pin); return vd424Cancelar_(d); }
  if (acao === 'vd422Lote') { exigirTreinador(d.pin); return vd422Lote_(d); }
  if (acao === 'vd419Operar') { exigirTreinador(d.pin); return vd419Operar_(d); }
  if (acao === 'vd421Publicados') { exigirTreinador(d.pin); return vd421Publicados_(); }
  if (acao === 'vd418AgendaDireta') { exigirTreinador(d.pin); return vd418AgendaDireta_(d); }
  if (acao === 'agendaVD93') { exigirTreinador(d.pin); var agenda = agendaVD93_(d); if (agenda.ok) agenda.calendario = juntar488_(vd1462AgendaCalendario_(d.inicio,d.fim,true),d.inicio,d.fim,false); return agenda; }
  if (acao === 'salvarHorariosLoteVD') { exigirTreinador(d.pin); return salvarHorariosLoteVD_(d); }
  // MISSÃO 9.1 — horários exclusivos do treinador
  if (acao === 'listarHorariosVD' || acao === 'salvarHorarioVD' || acao === 'inativarHorarioVD' || acao === 'verificarHorarioVD') {
    exigirTreinador(d.pin);
    if (acao === 'listarHorariosVD') return listarHorariosContratadosVD_(d.codigo);
    if (acao === 'verificarHorarioVD') return verificarConflitosPlanilhaVD_(d, '');
    return gravarHorarioVD_(d, acao === 'inativarHorarioVD');
  }

  if (acao === 'progressoMetaVD95') { checarCodigo(d.codigo); var a95=exigirAcessoAluno(d.codigo); return {ok:true,progresso:progressoMetasVD95_([a95.codigo])[normCodigo(a95.codigo)]}; }
  if (acao === 'metaVD951') { exigirTreinador(d.pin); return metaVD951_(d); }
  if (acao === 'alunos')     { exigirTreinador(d.pin); return { ok: true, alunos: listarAlunos_() }; }
  if (acao === 'cadastrar')  { exigirTreinador(d.pin); return cadastrarAluno_(d); }
  if (acao === 'atualizar')  { exigirTreinador(d.pin); return atualizarAluno_(d); }
  if (acao === 'excluirAluno') { exigirTreinador(d.pin); return excluirAluno(d); }
  if (acao === 'vd44SalvarOrdem') { exigirTreinador(d.pin); return vd44Salvar_(d); }
  if (acao === 'vdPrescricaoCoachV3') { exigirTreinador(d.pin); return buscarPrescricao(d.codigo); }
  if (acao === 'vdReusarTreinoV3' || acao === 'vdReusarTreinoV2' || acao === 'vdReusarTreino') { exigirTreinador(d.pin); return vdReusarTreino_(d); }
  if (acao === 'vdExcluirBlocoPresc') { exigirTreinador(d.pin); return vdExcluirBlocoPresc_(d); }
  if (acao === 'vdDuplicarPresc') { exigirTreinador(d.pin); return vdDuplicarPresc_(d); }
  if (acao === 'prescrever') { exigirTreinador(d.pin); return prescrever(d); }
  if (acao === 'prescreverLote') {
  exigirTreinador(d.pin);
  return prescreverLote(d);
}

if (acao === 'salvarTemplate') {
  exigirTreinador(d.pin);
  return salvarTemplate(d);
}

if (acao === 'listarTemplates') {
  exigirTreinador(d.pin);
  return listarTemplates();
}

if (acao === 'excluirTemplate') {
  exigirTreinador(d.pin);
  return excluirTemplate(d);
}

if (acao === 'aplicarTemplate') {
  exigirTreinador(d.pin);
  return aplicarTemplate(d);
}
  if (acao === 'editarPrescLoteVD') { exigirTreinador(d.pin); return editarPrescLoteVD_(d); }
  if (acao === 'editarItemPrescVD') { exigirTreinador(d.pin); return editarItemPrescVD_(d); }
  if (acao === 'vdRemoverLote') { exigirTreinador(d.pin); return vdRemoverLote_(d); }
  if (acao === 'removerItem'){ exigirTreinador(d.pin); return removerItem(d); }
  if (acao === 'versoesPrescricao') { exigirTreinador(d.pin); return listarVersoesPrescricaoVD(d); }

  if (acao === 'verificarAceite') { exigirAcessoAluno(d.codigo); return verificarAceite(d.codigo); }
  if (acao === 'registrarAceite') { exigirAcessoAluno(d.codigo); return registrarAceite(d); }
  if (acao === 'mensagemDoDia') { exigirAcessoAluno(d.codigo); return { ok: true, mensagem: mensagemDoDia(d.codigo) }; }
  if (acao === 'avisosAluno') { var alunoAvisos = exigirAcessoAluno(d.codigo); return avisosAluno(d.codigo, alunoAvisos); }

  if (acao === 'volume') { exigirTreinador(d.pin); return calcularVolume(d); }
  if (acao === 'compararSemanas') { exigirTreinador(d.pin); return compararSemanas(d); }

  if (acao === 'pagamentosVD834') { checarCodigo(d.codigo); var a834=exigirAcessoAluno(d.codigo); return {ok:true,itens:VD834_lista_(a834.codigo),pix:vd13Pix_()}; }
  if (acao === 'gerenciarVD834') { exigirTreinador(d.pin); return {ok:true,itens:VD834_lista_(''),pix:vd13Pix_()}; }
  if (acao === 'salvarPixVD13') { exigirTreinador(d.pin); return vd13SalvarPix_(d); }
  if (acao === 'salvarVD834' || acao === 'excluirVD834') { exigirTreinador(d.pin); return VD834_gravar_(d,acao === 'excluirVD834'); }
  if (acao === 'perfilVD833' || acao === 'orientacoesVD833') {
    checarCodigo(d.codigo); var a833 = exigirAcessoAluno(d.codigo);
    if (acao === 'perfilVD833') return {ok:true, perfil:{email:a833.email,whatsapp:a833.whatsapp,nome:a833.nome,codigo:a833.codigo,objetivo:a833.objetivo,nivel:a833.nivel,freq:a833.freq,tipo:a833.tipo,status:a833.status,inicio:a833.inicio}};
    return {ok:true, itens:VD833_listar_(a833.codigo,false)};
  }
  if (acao === 'gerenciarVD833') { exigirTreinador(d.pin); return {ok:true,itens:VD833_listar_('',true)}; }
  if (acao === 'salvarVD833') { exigirTreinador(d.pin); return VD833_salvar_(d); }
  if (acao === 'excluirVD833') { exigirTreinador(d.pin); return VD833_excluir_(d); }
  if (acao === 'vd108Enviar' || acao === 'vd108Confirmar' || acao === 'vd108Sair') { exigirAcessoAluno(d.codigo); return vd108Operar_(acao,d); }
  // ===== MODULO AVALIACAO =====
  if (acao === 'salvarAvaliacao') { exigirTreinador(d.pin); if(d.metodo==='importada') return vd10Salvar_(d); return salvarAvaliacao_(d); }
  if (acao === 'atualizarAvaliacao') { exigirTreinador(d.pin); return atualizarAvaliacao_(d); }
  if (acao === 'fotosVD105') { exigirTreinador(d.pin); return vd105Fotos_(d); }
  if (acao === 'excluirAvaliacao') { exigirTreinador(d.pin); return vd105ExcluirAvaliacao_(d); }
  if (acao === 'avaliacoesAlunoVD832') { exigirAcessoAluno(d.codigo); return avaliacoesAlunoVD832_(d.codigo,d.avToken); }
  if (acao === 'listarAvaliacoes') { exigirTreinador(d.pin); return listarAvaliacoes_(d.codigo); }
  if (acao === 'dadosGraficosEvolucao') { exigirTreinador(d.pin); return dadosGraficosEvolucao_(d.codigo); }

  // ===== MODULO ANAMNESE =====
  if (acao === 'salvarAnamnese') { return salvarAnamnese(d); }
  if (acao === 'obterAnamnese') { exigirTreinador(d.pin); return obterAnamnese_(d.codigo); }
  if (acao === 'listarHistoricoAnamnese') { exigirTreinador(d.pin); return listarHistoricoAnamnese(d.codigo); }
  if (acao === 'gerarLinkAnamnese') { exigirTreinador(d.pin); return gerarLinkAnamnese(d.codigo); }
  if (acao === 'gerarMensagemEntrega') { exigirTreinador(d.pin); return gerarMensagemEntrega(d.codigo); }

  // ===== MODULO NOTIFICACOES =====
  if (acao === 'listarNotificacoes') { exigirTreinador(d.pin); return listarNotificacoes(); }
  if (acao === 'marcarTodasNotificacoesLidas') { exigirTreinador(d.pin); return marcarTodasNotificacoesLidas(); }
  if (acao === 'relatorioAdesao') { exigirTreinador(d.pin); return relatorioAdesao(); }
  if (acao === 'dashboardTreinador') { exigirTreinador(d.pin); return dashboardTreinador(); }
  if (acao === 'alunosNovosParados') { exigirTreinador(d.pin); return alunosNovosParados(); }
  if (acao === 'gerarPdfPlano') { exigirTreinador(d.pin); return gerarPdfPlano(d.codigo); }
  if (acao === 'listarExercicios') { exigirTreinador(d.pin); return listarExerciciosCadastrados(); }
  if (acao === 'listarGerenciamentoExercicios') { exigirTreinador(d.pin); return listarGerenciamentoExerciciosVD_(); }
  if (acao === 'editarExercicio') { exigirTreinador(d.pin); return editarExercicioVD_(d); }
  if (acao === 'consultarProtecaoExercicio') {
    exigirTreinador(d.pin);
    var nomeProtecao = String(d.nome || '').trim();
    if (!nomeProtecao) return {ok:false,erro:'Informe o exercício.'};
    var shProtecao = planilha().getSheetByName('Exercicios');
    if (!shProtecao || !localizarExercicioVD_(shProtecao,nomeProtecao))
      return {ok:false,erro:'Exercício não encontrado.'};
    return {ok:true,temHistorico:exercicioTemHistoricoVD_(nomeProtecao)};
  }
  if (acao === 'alterarStatusExercicio') { exigirTreinador(d.pin); return alterarStatusExercicioVD_(d); }
  
if (acao === 'cadastrarExerciciosLoteVD') { exigirTreinador(d.pin); return cadastrarExerciciosLoteVD_(d); }

if (acao === 'cadastrarExercicio') {
  exigirTreinador(d.pin);
  return cadastrarNovoExercicio(d);
}

if (acao === 'listarGruposMusculares') {
  exigirTreinador(d.pin);
  return listarGruposMusculares();
}


    // ===== CATALOGO DE PRESCRICOES =====
  if (acao === 'listarCatalogo') { exigirTreinador(d.pin); return listarCatalogo(); }
  if (acao === 'salvarCatalogo') { exigirTreinador(d.pin); return salvarCatalogo(d); }
  if (acao === 'excluirCatalogo') { exigirTreinador(d.pin); return excluirCatalogo(d); }
  if (acao === 'popularCatalogoInicial') { exigirTreinador(d.pin); return popularCatalogoInicial(); }
  if (acao === 'sincronizarCatalogo') { exigirTreinador(d.pin); return sincronizarCatalogo(); }

  return { ok: false, erro: 'Ação desconhecida: ' + acao };
}

/* =============================================================
   ACESSO
   ============================================================= */

