/**
 * V.DIAS — núcleo ainda monolítico (ciclo 1).
 * Config, utilitários e acesso à planilha foram para 01_Config.gs, 03_Util.gs e 04_Dados.gs.
 * Nenhuma função deste arquivo foi reescrita.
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

function testarValidacaoGrupos() { vd4ExigirContextoInterno_();
  var resultado = verificarValidacaoGrupos();
  Logger.log(JSON.stringify(resultado));
}

function verificarValidacaoGrupos() { vd4ExigirContextoInterno_();
  var sh = planilha().getSheetByName('Exercicios');

  if (!sh) {
    return { ok: false, erro: 'Aba Exercicios não encontrada.' };
  }

  var regra = sh.getRange('C3').getDataValidation();

  if (!regra) {
    return { ok: true, tipo: 'SEM_VALIDACAO' };
  }

  var tipo = regra.getCriteriaType();
  var valores = regra.getCriteriaValues();

  return {
    ok: true,
    tipo: String(tipo),
    quantidadeOpcoes: Array.isArray(valores[0])
      ? valores[0].length
      : 0,
    permiteInvalidos: regra.getAllowInvalid()
  };
}

function listarGruposMusculares() { vd4ExigirContextoInterno_();
  var ss = planilha();
  var sh = ss.getSheetByName('GRUPOS');

  if (!sh) {
    return {
      ok: false,
      erro: 'Aba GRUPOS não encontrada.'
    };
  }

  var ultima = sh.getLastRow();

  if (ultima < 2) {
    return { ok: true, grupos: [] };
  }

  var dados = sh.getRange(2, 2, ultima - 1, 2).getValues();
  var grupos = [];
  var encontrados = {};

  dados.forEach(function (linha) {
    linha.forEach(function (valor) {
      var nome = String(valor || '').trim();

      if (!nome) return;

      var chave = nome.toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, ' ');

      if (!encontrados[chave]) {
        encontrados[chave] = true;
        grupos.push(nome);
      }
    });
  });

  grupos.sort(function (a, b) {
    return a.localeCompare(b, 'pt-BR');
  });

  return {
    ok: true,
    grupos: grupos
  };
}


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

function diagnostico() { vd4ExigirContextoInterno_();
  var email = emailLogado();
  return {
    ok: true,
    versao: VERSAO,
    tz: Session.getScriptTimeZone(),
    modoAcesso: MODO_ACESSO,
    bloqueiaEmailDiferente: BLOQUEAR_EMAIL_DIFERENTE,
    emailDetectado: email,
    treinador: ehTreinador(email)
  };
}

/* =============================================================
   LIMITES
   ============================================================= */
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

function vdRepsVolume_(valor) {
  var t = String(valor ?? '').trim();
  if (/^\d+$/.test(t)) return Number(t);
  var intervalo = /^(\d+)\s*(?:[-–—]|a)\s*(\d+)$/i.exec(t);
  return intervalo ? Math.min(Number(intervalo[1]),Number(intervalo[2])) : 0;
}

function volumeDoExercicio(series, reps, carga, cargasTxt, repsPorSerieTxt) { vd4ExigirContextoInterno_();
  var cargas = parseListaNumeros(cargasTxt);
  var repsLista = parseListaNumeros(repsPorSerieTxt);
  if (cargas.length > 0) {
    // Uma barra separa séries. Duas unem etapas da mesma série.
    var totalSeries = String(cargasTxt).includes('//') && String(repsPorSerieTxt).includes('//') ? Number(series) : cargas.length;
    var volume = 0, volumeCarga = 0, repeticoes = 0;
    var temCarga = false;
    for (var i = 0; i < cargas.length; i++) {
      var c = cargas[i];
      var r = repsLista.length > i ? repsLista[i] : (repsLista.length === 1 ? repsLista[0] : vdRepsVolume_(reps));
      repeticoes += r;
      if (c > 0) {
        volumeCarga += c * r;
        volume += c * r;
        temCarga = true;
      } else {
        volume += r;
      }
    }
    return {
      series: totalSeries,
      volume: volume,
      volumeCarga: volumeCarga,
      repeticoes: repeticoes,
      temCarga: temCarga,
      primeiraCarga: cargas[0],
      ultimaCarga: cargas[cargas.length - 1]
    };
  }
  var s = Number(series) || 0;
  var rp = vdRepsVolume_(reps);
  var cg = Number(carga) || 0;
  var tem = cg > 0;
  return {
    series: s,
    volume: tem ? s * rp * cg : s,
    volumeCarga: s * rp * cg,
    repeticoes: s * rp,
    temCarga: tem,
    primeiraCarga: cg,
    ultimaCarga: cg
  };
}

/* =============================================================
   ALUNOS
   ============================================================= */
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
function contarOrdem(codigo, semana, sessao) { vd4ExigirContextoInterno_();
  var alvo = normCodigo(codigo);
  var s = aba(ABA_PRESC);
  var ult = s.getLastRow();
  if (ult < 2) return 0;
  var vals = s.getRange(2, 1, ult - 1, 12).getValues();
  var n = 0;
  for (var i = 0; i < vals.length; i++) {
    if (normCodigo(vals[i][0]) === alvo
      && String(numero(vals[i][2])) === String(numero(semana))
      && texto(vals[i][3]).toUpperCase() === sessao) n++;
  }
  return n;
}

/* MISSAO 6.66 — arquivo de versoes, sem alterar abas existentes */
var ABA_VERSOES_PRESC_VD = 'Prescricoes_Versoes';
function abaVersoesPrescVD_() {
  var ss = planilha();
  var sh = ss.getSheetByName(ABA_VERSOES_PRESC_VD);
  if (!sh) {
    sh = ss.insertSheet(ABA_VERSOES_PRESC_VD);
    sh.getRange(1, 1, 1, 6).setValues([[
      'ID versao', 'Data/hora', 'Codigo aluno', 'Motivo', 'Quantidade itens', 'Prescricao JSON'
    ]]);
    sh.setFrozenRows(1);
  }
  return sh;
}
function salvarVersaoPrescVD_(codigo, motivo) {
  var alvo = normCodigo(codigo);
  if (!alvo) throw new Error('Codigo do aluno invalido para arquivamento.');
  var sh = aba(ABA_PRESC);
  var ult = sh.getLastRow();
  var itens = [];
  if (ult >= 2) {
    var dados = vd4LinhasPresc_(sh);
    for (var i = 0; i < dados.length; i++) {
      if (normCodigo(dados[i][0]) === alvo) {
        itens.push(dados[i].map(function(v) {
          return v instanceof Date ? Utilities.formatDate(v, Session.getScriptTimeZone(), "yyyy-MM-dd'T'HH:mm:ss") : v;
        }));
      }
    }
  }
  // Um plano vazio tambem e um estado valido; gravar antes da primeira inclusao.
  var id = Utilities.getUuid();
  abaVersoesPrescVD_().appendRow([id, new Date(), alvo, String(motivo || 'Alteracao'), itens.length, JSON.stringify(itens)]);
  SpreadsheetApp.flush();
  return id;
}
function listarVersoesPrescricaoVD(d) { vd4ExigirContextoInterno_();
  var alvo = normCodigo(d.codigo);
  if (!alvo) throw new Error('Informe o codigo do aluno.');
  var sh = abaVersoesPrescVD_();
  var ult = sh.getLastRow();
  var lista = [];
  if (ult >= 2) {
    var dados = sh.getRange(2, 1, ult - 1, 6).getValues();
    for (var i = dados.length - 1; i >= 0; i--) {
      var r = dados[i];
      if (normCodigo(r[2]) !== alvo) continue;
      var itens = [];
      try { itens = JSON.parse(String(r[5] || '[]')); } catch(e) { itens = []; }
      lista.push({
        id: String(r[0]), data: r[1] instanceof Date ? Utilities.formatDate(r[1], 'America/Sao_Paulo', 'dd/MM/yyyy HH:mm') : String(r[1]),
        motivo: String(r[3] || ''), total: itens.length,
        itens: itens.map(function(x) { return {
          semana: x[2], sessao: x[3], ordem: x[4], exercicio: x[5],
          series: x[6], reps: x[7], carga: x[8], rpe: x[9], descanso: x[10], obs: x[11]
        }; })
      });
    }
  }
  return {ok:true, versoes:lista};
}

function prescrever(d) { vd4ExigirContextoInterno_();
  var codigo = normCodigo(d.codigo);
  if (!codigo) throw new Error('Informe o codigo do aluno');
  var exercicio = texto(d.exercicio);
  if (!exercicio) throw new Error('Informe o exercicio');
  var semana = numero(d.semana);
  var sessao = texto(d.sessao).toUpperCase();
  var aluno = acharAluno_(codigo);
  if (!aluno) throw new Error('Aluno nao encontrado: ' + codigo);
  var s = aba(ABA_PRESC);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
  var meta = vd4NovaPosicao_(vd4ValidarAlternativas_(d.alternativas,exercicio),vd47PlanoItem_(d));
  vd4Coluna_(s,14,'VDIAS_R4_Posicao',true);
  salvarVersaoPrescVD_(codigo, 'Antes de adicionar exercicio');
  var linhaPresc = s.getLastRow()+1;
  s.getRange(linhaPresc,8).setNumberFormat("@");
  s.getRange(linhaPresc,1,1,14).setValues([[
    aluno.codigo, aluno.nome, semana, sessao,
    numero(d.ordem) || contarOrdem(codigo, semana, sessao) + 1,
    exercicio, numero(d.series), vdRepsTexto_(texto(d.reps)), numero(d.carga),
    numero(d.rpe), texto(d.descanso), texto(d.obs), '', meta
  ]]);
  SpreadsheetApp.flush();
  return { ok: true, codigo: aluno.codigo, exercicio: exercicio, semana: semana, sessao: sessao };
  } finally { lock.releaseLock(); }
}


function prescreverLote(d, modeloConfiavel) { vd4ExigirContextoInterno_();
  var codigo = normCodigo(d.codigo);
  var itens = d.itens;
var idEnvio = texto(d.idEnvio);

if (idEnvio && !/^[A-Za-z0-9_-]{8,100}$/.test(idEnvio)) {
  throw new Error('Identificador de envio inválido.');
}
  if (!codigo) throw new Error('Informe o código do aluno.');
  if (!Array.isArray(itens) || !itens.length) {
    throw new Error('Nenhum exercício informado.');
  }
  if (itens.length > 200) {
    throw new Error('Limite de 200 exercícios por envio.');
  }

  var aluno = acharAluno_(codigo);
  if (!aluno) throw new Error('Aluno não encontrado.');

  var s = aba(ABA_PRESC);
  var lock = LockService.getScriptLock();

  lock.waitLock(20000);

try {
  if (idEnvio) {
    var ultimaLinha = s.getLastRow();

    if (ultimaLinha >= 2) {
      var enviosAnteriores = s.getRange(
        2, 13, ultimaLinha - 1, 1
      ).getValues();

      for (var j = 0; j < enviosAnteriores.length; j++) {
        if (texto(enviosAnteriores[j][0]) === idEnvio) {
          return {
            ok: true,
            codigo: aluno.codigo,
            total: 0,
            duplicado: true,
            mensagem: 'Este envio já foi processado.'
          };
        }
      }
    }
  }

  var ordens = {};
  var novasLinhas = [];
  var catalogo = itens.some(function(it) { return it.alternativas && it.alternativas.length; }) ? vd4Catalogo_() : null;

    itens.forEach(function(item, index) {
      var exercicio = texto(item.exercicio);
      var semana = numero(item.semana);
      var sessao = texto(item.sessao).toUpperCase();

      if (!exercicio) {
        throw new Error('Exercício vazio na posição ' + (index + 1));
      }
      if (!semana || semana < 1) {
        throw new Error('Semana inválida na posição ' + (index + 1));
      }
      if (!sessao) {
        throw new Error('Sessão não informada na posição ' + (index + 1));
      }

      var chave = semana + '|' + sessao;

      if (!ordens[chave]) {
        ordens[chave] = contarOrdem(codigo, semana, sessao);
      }

      ordens[chave]++;

      novasLinhas.push([
        aluno.codigo,
        aluno.nome,
        semana,
        sessao,
        ordens[chave],
        exercicio,
        numero(item.series),
        vdRepsTexto_(texto(item.reps)),
        numero(item.carga),
        numero(item.rpe),
        texto(item.descanso),
        texto(item.obs),
        idEnvio, vd4NovaPosicao_(vd4ValidarAlternativas_(item.alternativas,exercicio,catalogo,modeloConfiavel ? item.alternativas : null),vd47PlanoItem_(item))
      ]);
    });

    vd4Coluna_(s,14,'VDIAS_R4_Posicao',true);
    salvarVersaoPrescVD_(codigo, 'Antes de adicionar lote de exercicios');

    var primeiraLinha = s.getLastRow() + 1;
    s.getRange(primeiraLinha,8,novasLinhas.length,1).setNumberFormat("@");

    s.getRange(
      primeiraLinha,
      1,
      novasLinhas.length,
      14
    ).setValues(novasLinhas);

    SpreadsheetApp.flush();

    return {
      ok: true,
      codigo: aluno.codigo,
      total: novasLinhas.length,
      mensagem: novasLinhas.length + ' exercícios salvos.'
    };

  } finally {
    lock.releaseLock();
  }
}


var ABA_TEMPLATES = 'Templates Treino';

function abaTemplates() { vd4ExigirContextoInterno_();
  var ss = planilha();
  var s = ss.getSheetByName(ABA_TEMPLATES);

  if (!s) {
    s = ss.insertSheet(ABA_TEMPLATES);

    s.getRange(1, 1, 1, 7).setValues([[
      'ID',
      'Nome',
      'Tipo',
      'Descrição',
      'Dados',
      'Criado em',
      'Atualizado em'
    ]]);

    s.setFrozenRows(1);
  }

  return s;
}

function salvarTemplate(d) { vd4ExigirContextoInterno_();
  var nome = texto(d.nome);
  var tipo = texto(d.tipo).toLowerCase();
  var itens = d.itens;

  if (!nome) throw new Error('Informe o nome do template.');

  if (tipo !== 'sessao' && tipo !== 'programa') {
    throw new Error('Tipo de template inválido.');
  }

  if (!Array.isArray(itens) || !itens.length) {
    throw new Error('O template não possui exercícios.');
  }

  if (itens.length > 200) {
    throw new Error('Limite de 200 exercícios.');
  }

  var catalogo = itens.some(function(it) { return it.alternativas && it.alternativas.length; }) ? vd4Catalogo_() : null;
  var dados = itens.map(function(item) {
    return {
      semana: numero(item.semana) || 1,
      sessao: texto(item.sessao).toUpperCase(),
      exercicio: texto(item.exercicio),
      series: numero(item.series),
      reps: vdRepsTexto_(texto(item.reps)),
      carga: numero(item.carga),
      rpe: numero(item.rpe),
      descanso: texto(item.descanso),
      obs: texto(item.obs),
      plano14:vd47PlanoItem_(item),alternativas:vd4ValidarAlternativas_(item.alternativas,item.exercicio,catalogo)
    };
  });

  dados.forEach(function(item) {
    if (!item.exercicio || !item.sessao) {
      throw new Error('Existem exercícios com dados incompletos.');
    }
  });

  var s = abaTemplates();
  var lock = LockService.getScriptLock();

  lock.waitLock(20000);

  try {
    if (JSON.stringify(dados).length > 45000) throw Error('O modelo excede o tamanho permitido pela planilha. Divida em modelos menores.');
    var agora = new Date();
    var id = texto(d.id);

    if (id) {
      var ult = s.getLastRow();

      if (ult >= 2) {
        var ids = s.getRange(2, 1, ult - 1, 1).getValues();

        for (var i = 0; i < ids.length; i++) {
          if (texto(ids[i][0]) === id) {
            var criado = s.getRange(i + 2, 6).getValue();

            s.getRange(i + 2, 1, 1, 7).setValues([[
              id,
              nome,
              tipo,
              texto(d.descricao),
              JSON.stringify(dados),
              criado || agora,
              agora
            ]]);

            return { ok: true, id: id, atualizado: true };
          }
        }
      }

      throw new Error('Template não encontrado.');
    }

    id = 'TPL' + agora.getTime() + Math.floor(Math.random() * 1000);

    s.appendRow([
      id,
      nome,
      tipo,
      texto(d.descricao),
      JSON.stringify(dados),
      agora,
      agora
    ]);

    return { ok: true, id: id, atualizado: false };

  } finally {
    lock.releaseLock();
  }
}

function listarTemplates() { vd4ExigirContextoInterno_();
  var s = abaTemplates();
  var ult = s.getLastRow();

  if (ult < 2) return { ok: true, templates: [] };

  var valores = s.getRange(2, 1, ult - 1, 7).getValues();

  var templates = valores.map(function(r) {
    var itens = [];

    try {
      itens = JSON.parse(texto(r[4]) || '[]');
    } catch (e) {}

    return {
      id: texto(r[0]),
      nome: texto(r[1]),
      tipo: texto(r[2]),
      descricao: texto(r[3]),
      total: itens.length,
      itens: itens,
      criado: texto(r[5])
    };
  });

  return { ok: true, templates: templates };
}

function excluirTemplate(d) { vd4ExigirContextoInterno_();
  var id = texto(d.id);
  if (!id) throw new Error('Informe o ID do template.');

  var s = abaTemplates();
  var ult = s.getLastRow();

  if (ult < 2) throw new Error('Biblioteca vazia.');

  var ids = s.getRange(2, 1, ult - 1, 1).getValues();

  for (var i = ids.length - 1; i >= 0; i--) {
    if (texto(ids[i][0]) === id) {
      s.deleteRow(i + 2);
      return { ok: true, removido: id };
    }
  }

  throw new Error('Template não encontrado.');
}


function aplicarTemplate(d) { vd4ExigirContextoInterno_();
  var idEnvio = texto(d.idEnvio);

  if (!idEnvio) {
    throw new Error(
      'Identificador de envio obrigatório para aplicar modelos.'
    );
  }

  var id = texto(d.id);

  if (!id) throw new Error('Selecione um template.');

  var resposta = listarTemplates();
  var modelo = resposta.templates.find(function(t) {
    return t.id === id;
  });

  if (!modelo) throw new Error('Template não encontrado.');

  var itens = modelo.itens.map(function(item) {
    return {
      semana: modelo.tipo === 'sessao'
        ? numero(d.semana) || 1
        : item.semana,
      sessao: modelo.tipo === 'sessao'
        ? texto(d.sessao || item.sessao).toUpperCase()
        : item.sessao,
      exercicio: item.exercicio,
      series: item.series,
      reps: item.reps,
      carga: item.carga,
      rpe: item.rpe,
      descanso: item.descanso,
      obs: item.obs, plano14:item.plano14, alternativas:item.alternativas
    };
  });


return prescreverLote({
  codigo: d.codigo,
  idEnvio: d.idEnvio,
  itens: itens
}, true);

}

function removerItem(d) { vd4ExigirContextoInterno_();
  var alvo = normCodigo(d.codigo);
  var semana = String(numero(d.semana));
  var sessao = texto(d.sessao).toUpperCase();
  var exercicio = texto(d.exercicio).toLowerCase();
  var s = aba(ABA_PRESC);
  var ult = s.getLastRow();
  if (ult < 2) throw new Error('Nada prescrito ainda');
  var vals = s.getRange(2, 1, ult - 1, 12).getValues();
  for (var i = vals.length - 1; i >= 0; i--) {
    if (normCodigo(vals[i][0]) === alvo
      && String(numero(vals[i][2])) === semana
      && texto(vals[i][3]).toUpperCase() === sessao
      && texto(vals[i][5]).toLowerCase() === exercicio) {
      salvarVersaoPrescVD_(alvo, 'Antes de remover exercicio');
      s.deleteRow(i + 2);
      return { ok: true, removido: exercicio, semana: semana, sessao: sessao };
    }
  }
  throw new Error('Item nao encontrado');
}

function buscarPrescricao(codigoBruto) { vd4ExigirContextoInterno_();
  var alvo = normCodigo(codigoBruto);
  if (!alvo) throw new Error('Informe o codigo do aluno');
  var aluno = (arguments.length > 1 && arguments[1]) || acharAluno_(alvo);
  if (!aluno) throw new Error('Codigo nao encontrado.');
  var s = aba(ABA_PRESC);
  var linhas = vd4LinhasPresc_(s);
  var lista = [];
  if (linhas.length) {
    for (var i = 0; i < linhas.length; i++) {
      var r = linhas[i];
      if (normCodigo(r[0]) !== alvo) continue;
      var meta = vd4MetaPresc_(r);
      lista.push({
        posicao:meta.id, alternativas:meta.alternativas, 
        semana: numero(r[2]), sessao: texto(r[3]), ordem: numero(r[4]),
        exercicio: texto(r[5]), series: numero(r[6]), reps: texto(r[7]),
        carga: numero(r[8]), rpe: numero(r[9]), descanso: texto(r[10]), obs: texto(r[11])
      });
      if(meta.revisao14)lista[lista.length-1].revisao14=meta.revisao14;
      if(meta.plano14)lista[lista.length-1].plano14=meta.plano14;
    }
  }
  var sequencias=vd44Ler_(alvo);
  lista.forEach(function(it){if(sequencias[it.semana])it.sequenciaVD=sequencias[it.semana];});
  lista.sort(function (a, b) {
    return (a.semana - b.semana)
      || String(a.sessao).localeCompare(String(b.sessao))
      || (a.ordem - b.ordem);
  });
  if (lista.some(function(it) { return it.alternativas.length; })) {
    var catalogo = vd4Catalogo_();
    lista.forEach(function (it) { it.opcoesAlternativas = vd4ExpandirAlternativas_(it,catalogo); });
  }
  anexarVideos(lista);
  try { VD73_anexarBiblioteca_(lista); } catch(e) { Logger.log("Biblioteca: "+e); }
  var dicas14 = new Map();
  for (var j = 0; j < lista.length; j++) {
    var nome14=lista[j].exercicio;
    if(!dicas14.has(nome14))dicas14.set(nome14,dicaExecucao(nome14));
    lista[j].dica=dicas14.get(nome14);
  }
  return { ok: true, aluno: aluno, prescricao: lista };
}

/* =============================================================
   REGISTROS - com suporte a piramide (colunas K e L)
   ============================================================= */
function vdRepsRegistro_(valor) {
  if (valor instanceof Date) return '';
  var t = texto(valor);
  return /^\d+$/.test(t) ? Number(t) : t;
}

function historico(d, linhasVD853) { vd4ExigirContextoInterno_();
  var alvo = normCodigo(d.codigo);
  if (!alvo) throw new Error('Informe o codigo do aluno');
  var s = linhasVD853 ? null : aba(ABA_REG);
  var ult = linhasVD853 ? linhasVD853.length + 1 : s.getLastRow();
  var lista = [];
  if (ult >= 2) {
    var vals = linhasVD853 || vd4LinhasReg_(s);
    for (var i = 0; i < vals.length; i++) {
      var r = vals[i];
      if (normCodigo(r[1]) !== alvo) continue;
      var cargasTxt = texto(r[10]);
      var repsPorSerieTxt = texto(r[11]);
      var cargas = parseListaNumeros(cargasTxt);
      var primeira = cargas.length ? cargas[0] : (numero(r[7]) || 0);
      var ultima = cargas.length ? cargas[cargas.length - 1] : (numero(r[7]) || 0);
      var meta = vd4MetaRegistro_(r);
      lista.push({
        porTempo463:meta.tempo463===true&&!texto(r[6])&&!repsPorSerieTxt,
        estimado463:!repsPorSerieTxt&&(meta.referencia463===true||(/^\d+\s*(?:[-–—]|a)\s*\d+$/i.test(texto(r[6])))),
        letraExec:meta.letraExec || '', repsInvalidas:r[6] instanceof Date || (!texto(r[6]) && !repsPorSerieTxt && !meta.tempo463),
        volumeKg:linhasVD853 ? undefined : volumeDoExercicio(r[5],vdRepsRegistro_(r[6]),r[7],cargasTxt,repsPorSerieTxt).volumeCarga,
        posicao:meta.posicao || '', principal:meta.principal || texto(r[4]),
        alternativa:meta.alternativa || '', revisao:meta.revisao || '', obs:meta.obs || '',
        data: fmtData(r[0]),
        sessao: texto(r[3]),
        exercicio: texto(r[4]),
        series: numero(r[5]),
        reps: vdRepsRegistro_(r[6]),
        carga: ultima,
        cargaPrimeira: primeira,
        cargaUltima: ultima,
        cargas: cargasTxt,
        repsPorSerie: repsPorSerieTxt,
        rpe: numero(r[8]),
        semana: numero(r[9])
      });
    }
  }
  return { ok: true, historico: lista };
}

/* =============================================================
   ULTIMAS CARGAS - para exibir ao lado da prescricao
   ============================================================= */
function ultimasCargas(d, linhasVD853) { vd4ExigirContextoInterno_();
  var alvo = normCodigo(d.codigo);
  if (!alvo) throw new Error('Informe o codigo do aluno');
  var s = linhasVD853 ? null : aba(ABA_REG);
  var ult = linhasVD853 ? linhasVD853.length + 1 : s.getLastRow();
  var mapa = {};
  if (ult >= 2) {
    var vals = linhasVD853 || s.getRange(2, 1, ult - 1, 12).getValues();
    for (var i = 0; i < vals.length; i++) {
      var r = vals[i];
      if (normCodigo(r[1]) !== alvo) continue;
      var nome = texto(r[4]).toLowerCase();
      if (!nome) continue;
      var cargas = parseListaNumeros(texto(r[10]));
      var primeira = cargas.length ? cargas[0] : (numero(r[7]) || 0);
      var ultima = cargas.length ? cargas[cargas.length - 1] : (numero(r[7]) || 0);
      var dataTxt = fmtData(r[0]);
      if (!mapa[nome] || compararData(dataTxt, mapa[nome].data) > 0) {
        mapa[nome] = {
          exercicio: texto(r[4]),
          cargaPrimeira: primeira,
          cargaUltima: ultima,
          cargas: texto(r[10]),
          reps: vdRepsRegistro_(r[6]),
          series: numero(r[5]),
          rpe: numero(r[8]),
          data: dataTxt,
          semana: numero(r[9])
        };
      }
    }
  }
  return { ok: true, ultimas: mapa };
}

/* =============================================================
   DICAS DE EXECUCAO - texto generico por padrao de nome
   ============================================================= */
var DICAS_EXECUCAO = [
  {
    padrao: /agachamento|squat/i,
    dicas: 'Pés na largura dos ombros, pontas levemente para fora. Desça controlando até coxas paralelas ao chão, joelhos alinhados com os pés. Mantenha o tronco firme e o core contraído. Suba empurrando o chão com os pés.'
  },
  {
    padrao: /leg press|prensa/i,
    dicas: 'Costas e lombar apoiadas no banco. Pés na plataforma na largura dos ombros. Desça até 90° no joelho sem tirar o quadril do apoio. Não trave os joelhos no topo.'
  },
  {
    padrao: /cadeira extensora|extensora/i,
    dicas: 'Ajuste o encosto para o joelho alinhar com o eixo da máquina. Estenda sem travar o joelho no topo. Segure 1 segundo na contração e desça controlando.'
  },
  {
    padrao: /cadeira flexora|flexora|mesa flexora/i,
    dicas: 'Alinhe o joelho com o eixo da máquina. Puxe o peso até a panturrilha encostar na coxa. Segure 1 segundo e volte controlando sem soltar a carga.'
  },
  {
    padrao: /stiff|levantamento terra|terra/i,
    dicas: 'Pés na largura do quadril, barra próxima ao corpo. Empurre o quadril para trás mantendo a coluna neutra. Desça até sentir alongar o posterior da coxa. Suba contraindo o glúteo.'
  },
  {
    padrao: /supino/i,
    dicas: 'Escápulas retraídas e pés firmes no chão. Desça a barra/halteres até a linha do peito, cotovelos a 45° do tronco. Empurre sem travar os cotovelos no topo.'
  },
  {
    padrao: /crucifixo|crossover|peck deck|voador/i,
    dicas: 'Cotovelos levemente flexionados e fixos. Abra até sentir alongar o peitoral, sem forçar o ombro. Feche contraindo o peito, sem bater os pesos.'
  },
  {
    padrao: /desenvolvimento|militar|ombro/i,
    dicas: 'Core firme e coluna neutra. Empurre acima da cabeça sem arquear a lombar. Desça controlando até a linha do queixo.'
  },
  {
    padrao: /eleva[cç][aã]o lateral|lateral raise/i,
    dicas: 'Cotovelos levemente flexionados. Suba até a linha dos ombros, sem usar impulso. Desça controlando em 2 a 3 segundos.'
  },
  {
    padrao: /puxada|pulldown|barra fixa|pull.?up/i,
    dicas: 'Pegada um pouco mais aberta que os ombros. Puxe levando o peito à barra, escápulas para baixo e para trás. Desça controlando até estender os braços.'
  },
  {
    padrao: /remada/i,
    dicas: 'Tronco firme, coluna neutra. Puxe o peso em direção ao abdômen, cotovelos próximos ao corpo. Aperte as escápulas no topo e volte controlando.'
  },
  {
    padrao: /rosca|b[ií]ceps|curl/i,
    dicas: 'Cotovelos fixos ao lado do corpo. Suba contraindo o bíceps sem balançar o tronco. Desça controlando até estender quase por completo.'
  },
  {
    padrao: /tr[ií]ceps|testa|franc[eê]s|pulley/i,
    dicas: 'Cotovelos fixos e apontados para frente. Estenda o antebraço sem mover o braço. Segure 1 segundo na contração e volte controlando.'
  },
  {
    padrao: /panturrilha|g[eê]meos/i,
    dicas: 'Amplitude completa: desça até alongar bem e suba até a ponta dos pés. Segure 1 segundo no topo. Evite impulso.'
  },
  {
    padrao: /abdominal|prancha|core/i,
    dicas: 'Mantenha o core contraído e a lombar apoiada. Movimento controlado, sem puxar o pescoço. Respire de forma contínua, sem prender a respiração.'
  },
  {
    padrao: /gl[uú]teo|hip thrust|eleva[cç][aã]o p[eé]lvica/i,
    dicas: 'Costas apoiadas e pés firmes no chão. Suba o quadril contraindo o glúteo no topo. Segure 1 segundo e desça controlando.'
  },
  {
    padrao: /afundo|passada|lunge|b[uú]lgaro/i,
    dicas: 'Tronco ereto e core firme. Desça até o joelho de trás quase tocar o chão. Empurre com a perna da frente para subir. Mantenha o joelho alinhado com o pé.'
  }
];

function dicaExecucao(nomeExercicio) { vd4ExigirContextoInterno_();
  var nome = String(nomeExercicio || '');
  for (var i = 0; i < DICAS_EXECUCAO.length; i++) {
    if (DICAS_EXECUCAO[i].padrao.test(nome)) return DICAS_EXECUCAO[i].dicas;
  }
  return 'Execute o movimento de forma controlada, priorizando a técnica sobre a carga. Mantenha o core firme e a respiração contínua. Em caso de dor, interrompa e comunique ao treinador.';
}

/* =============================================================
   MENSAGENS - avanca a cada treino concluido (nao por dia do ano)
   ============================================================= */
var ABA_MENSAGENS = 'Mensagens';
var MENSAGEM_PADRAO = 'Você apareceu hoje. Isso já é uma vitória.';

function contarTreinosConcluidos(codigo) { vd4ExigirContextoInterno_();
  var alvo = normCodigo(codigo);
  if (!alvo) return 0;
  try {
    var s = aba(ABA_REG);
    var ult = s.getLastRow();
    if (ult < 2) return 0;
    var vals = s.getRange(2, 1, ult - 1, 2).getValues();
    var datas = {};
    var total = 0;
    for (var i = 0; i < vals.length; i++) {
      if (normCodigo(vals[i][1]) !== alvo) continue;
      var d = normData(fmtData(vals[i][0]));
      if (!d) continue;
      if (!datas[d]) {
        datas[d] = true;
        total++;
      }
    }
    return total;
  } catch (err) {
    return 0;
  }
}

function mensagemDoDia(codigo) { vd4ExigirContextoInterno_();
  try {
    var ss = planilha();
    var sh = ss.getSheetByName(ABA_MENSAGENS);
    if (!sh) return MENSAGEM_PADRAO;
    var ult = sh.getLastRow();
    if (ult < 2) return MENSAGEM_PADRAO;
    var dados = sh.getRange(2, 1, ult - 1, 2).getValues();
    var lista = [];
    for (var i = 0; i < dados.length; i++) {
      var txt = String(dados[i][1] || '').trim();
      if (txt) lista.push(txt);
    }
    if (!lista.length) return MENSAGEM_PADRAO;
    var treinos = contarTreinosConcluidos(codigo);
    var indice = (treinos - 1) % lista.length;
    if (indice < 0) indice = 0;
    return lista[indice];
  } catch (err) {
    Logger.log('mensagemDoDia falhou: ' + mensagem(err)
      + ' | codigo=' + (codigo || '?'));
    return MENSAGEM_PADRAO;
  }
}

/* =============================================================
   ACESSOS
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

function normalizarNome(txt) { vd4ExigirContextoInterno_();
  return String(txt || '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function exercicioEstaAtivo(status) { vd4ExigirContextoInterno_();
  var valor = texto(status).toLowerCase();

  return valor !== 'inativo';
}

function mapaVideos(forcar) { vd4ExigirContextoInterno_();
  var cache = CacheService.getScriptCache();
  if (!forcar) {
    var emCache = cache.get(VIDEO_CACHE_KEY);
    if (emCache) {
      try { return JSON.parse(emCache); } catch (e) { }
    }
  }
  var mapa = {};
  try {
    var aba = planilha().getSheetByName('Exercicios');
    if (!aba) {
      Logger.log('mapaVideos: aba Exercicios nao encontrada');
      return mapa;
    }
    var dados = aba.getDataRange().getValues();
    for (var i = 1; i < dados.length; i++) {
      var nome = String(dados[i][0] || '').trim();
      var link = String(dados[i][1] || '').trim();
      if (!nome || !link) continue;
      if (link.indexOf('http') !== 0) continue;
      mapa[normalizarNome(nome)] = link;
    }
    cache.put(VIDEO_CACHE_KEY, JSON.stringify(mapa), VIDEO_CACHE_SEG);
  } catch (e) {
    Logger.log('mapaVideos erro: ' + e);
  }
  return mapa;
}

function linkDoExercicio(nome) { vd4ExigirContextoInterno_();
  var mapa = mapaVideos(false);
  return mapa[normalizarNome(nome)] || '';
}

function anexarVideos(exercicios, forcar) { vd4ExigirContextoInterno_();
  var mapa = mapaVideos(forcar === true);
  return (exercicios || []).map(function (ex) {
    var nome = ex.exercicio || ex.nome || ex.Exercicio || '';
    ex.video = mapa[normalizarNome(nome)] || '';
    return ex;
  });
}

function limparCacheVideos() { vd4ExigirContextoInterno_();
  CacheService.getScriptCache().remove(VIDEO_CACHE_KEY);
  Logger.log('Cache de videos limpo.');
}

function testarMapaVideos() { vd4ExigirContextoInterno_();
  var mapa = mapaVideos(true);
  var nomes = Object.keys(mapa);
  Logger.log('Total de exercicios com video: ' + nomes.length);
  if (nomes.length) Logger.log('Exemplo: ' + nomes[0] + ' -> ' + mapa[nomes[0]]);
}

function listarSemVideo() { vd4ExigirContextoInterno_();
  var aba = planilha().getSheetByName('Exercicios');
  if (!aba) { Logger.log('Aba Exercicios nao encontrada'); return; }
  var dados = aba.getDataRange().getValues();
  var semVideo = [];
  for (var i = 1; i < dados.length; i++) {
    var nome = String(dados[i][0] || '').trim();
    var link = String(dados[i][1] || '').trim();
    if (!nome) continue;
    if (!link || link.indexOf('http') !== 0) {
      semVideo.push((i + 1) + ' - ' + nome + ' [' + (link || 'vazio') + ']');
    }
  }
  Logger.log('Sem video: ' + semVideo.length);
  Logger.log(semVideo.join('\n'));
}

function converterIconesEmTexto() { vd4ExigirContextoInterno_();
  var aba = planilha().getSheetByName('Exercicios');
  if (!aba) { Logger.log('Aba Exercicios nao encontrada'); return; }
  var ult = aba.getLastRow();
  if (ult < 2) return;
  var range = aba.getRange(2, 2, ult - 1, 1);
  var valores = range.getValues();
  var rich = range.getRichTextValues();
  var convertidos = 0;
  var semLink = 0;
  for (var i = 0; i < valores.length; i++) {
    var atual = String(valores[i][0] || '').trim();
    if (atual.indexOf('http') === 0) continue;
    var url = '';
    try {
      var runs = rich[i][0].getRuns();
      for (var j = 0; j < runs.length; j++) {
        var u = runs[j].getLinkUrl();
        if (u && u.indexOf('http') === 0) { url = u; break; }
      }
    } catch (e) { }
    if (url) {
      valores[i][0] = url;
      convertidos++;
    } else if (atual) {
      semLink++;
    }
  }
  range.setValues(valores);
  Logger.log('Convertidos: ' + convertidos);
  Logger.log('Sem link (so titulo): ' + semLink);
}

/* =============================================================
   ACEITE
   ============================================================= */
var VERSAO_TERMO_ATUAL = '1.0';
var ABA_ACEITES = 'ACEITES';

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

function getMapaGrupos() { vd4ExigirContextoInterno_();
  var ss = planilha();
  var sheet = ss.getSheetByName(ABA_GRUPOS);
  if (!sheet) return {};
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return {};
  var dados = sheet.getRange(2, 1, lastRow - 1, 3).getValues();
  var mapa = {};
  for (var i = 0; i < dados.length; i++) {
    var nome = String(dados[i][0] || '').trim();
    if (!nome) continue;
    mapa[nome.toLowerCase()] = {
      grupo: String(dados[i][1] || '').trim(),
      secundario: String(dados[i][2] || '').trim()
    };
  }
  return mapa;
}

function getGrupoExercicio(nomeExercicio, mapa) { vd4ExigirContextoInterno_();
  var chave = String(nomeExercicio || '').trim().toLowerCase();
  if (!chave) return { grupo: 'Não classificado', secundario: '' };
  if (mapa[chave]) return mapa[chave];
  return { grupo: 'Não classificado', secundario: '' };
}

function calcularVolume(params) { vd4ExigirContextoInterno_();
  try {
    var codigo = String(params.codigo || '').trim().toUpperCase();
    if (!codigo) return { ok: false, erro: 'Código do aluno não informado.' };
    var semanaFiltro = params.semana ? Number(params.semana) : null;
    var sessaoFiltro = params.sessao ? String(params.sessao).trim().toUpperCase() : null;
    var base = params.base || 'ambos';
    var ss = planilha();
    var mapa = getMapaGrupos();

    function acumular(bloco, exercicio, series, reps, carga, cargasTxt, repsPorSerieTxt) {
      var classif = getGrupoExercicio(exercicio, mapa);
      var calc = volumeDoExercicio(series, reps, carga, cargasTxt, repsPorSerieTxt);
      if (classif.grupo === 'Não classificado') {
        if (bloco.naoClassificados.indexOf(exercicio) === -1) {
          bloco.naoClassificados.push(exercicio);
        }
      }
      bloco.totalSeries += calc.series;
      bloco.total += calc.volume;
      bloco.totalCarga += calc.volumeCarga;
      bloco.totalRepeticoes += calc.repeticoes;
      if (!bloco.grupos[classif.grupo]) {
        bloco.grupos[classif.grupo] = { series: 0, volume: 0, volumeCarga: 0, repeticoes: 0, temCarga: false };
      }
      bloco.grupos[classif.grupo].series += calc.series;
      bloco.grupos[classif.grupo].volume += calc.volume;
      bloco.grupos[classif.grupo].volumeCarga += calc.volumeCarga;
      bloco.grupos[classif.grupo].repeticoes += calc.repeticoes;
      if (calc.temCarga) bloco.grupos[classif.grupo].temCarga = true;
      if (classif.secundario) {
        if (!bloco.grupos[classif.secundario]) {
          bloco.grupos[classif.secundario] = { series: 0, volume: 0, volumeCarga: 0, repeticoes: 0, temCarga: false };
        }
        bloco.grupos[classif.secundario].series += calc.series * PERCENTUAL_SECUNDARIO;
        bloco.grupos[classif.secundario].volume += calc.volume * PERCENTUAL_SECUNDARIO;
        bloco.grupos[classif.secundario].volumeCarga += calc.volumeCarga * PERCENTUAL_SECUNDARIO;
        bloco.grupos[classif.secundario].repeticoes += calc.repeticoes * PERCENTUAL_SECUNDARIO;
        if (calc.temCarga) bloco.grupos[classif.secundario].temCarga = true;
      }
    }

    var prescrito = { grupos: {}, naoClassificados: [], total: 0, totalSeries: 0, totalCarga: 0, totalRepeticoes: 0 };
    if (base === 'prescrito' || base === 'ambos') {
      var shPresc = ss.getSheetByName(ABA_PRESCRICAO);
      if (shPresc && shPresc.getLastRow() > 1) {
        var dadosPresc = shPresc.getRange(2, 1, shPresc.getLastRow() - 1, 12).getValues();
        for (var i = 0; i < dadosPresc.length; i++) {
          var linha = dadosPresc[i];
          if (String(linha[0] || '').trim().toUpperCase() !== codigo) continue;
          var sem = Number(linha[2]);
          var ses = String(linha[3] || '').trim().toUpperCase();
          if (semanaFiltro !== null && sem !== semanaFiltro) continue;
          if (sessaoFiltro !== null && ses !== sessaoFiltro) continue;
          acumular(
            prescrito,
            String(linha[5] || '').trim(),
            Number(linha[6]) || 0,
            linha[7],
            Number(linha[8]) || 0,
            '', ''
          );
        }
      }
    }

    var executado = { grupos: {}, naoClassificados: [], total: 0, totalSeries: 0, totalCarga: 0, totalRepeticoes: 0 };
    if (base === 'executado' || base === 'ambos') {
      var shReg = ss.getSheetByName(ABA_REGISTROS);
      if (shReg && shReg.getLastRow() > 1) {
        var dadosReg = shReg.getRange(2, 1, shReg.getLastRow() - 1, 12).getValues();
        for (var j = 0; j < dadosReg.length; j++) {
          var l = dadosReg[j];
          if (String(l[1] || '').trim().toUpperCase() !== codigo) continue;
          var semReg = Number(l[9]);
          var sesReg = String(l[3] || '').trim().toUpperCase();
          if (semanaFiltro !== null && semReg !== semanaFiltro) continue;
          if (sessaoFiltro !== null && sesReg !== sessaoFiltro) continue;
          acumular(
            executado,
            String(l[4] || '').trim(),
            Number(l[5]) || 0,
            l[6],
            Number(l[7]) || 0,
            String(l[10] || '').trim(),
            String(l[11] || '').trim()
          );
        }
      }
    }

    var alertas = [];
    var gruposValidos = Object.keys(prescrito.grupos).filter(function (g) {
      return g !== 'Não classificado' && prescrito.grupos[g].series >= 6;
    });
    if (gruposValidos.length >= 3) {
      var seriesPorGrupo = gruposValidos.map(function (g) {
        return prescrito.grupos[g].series;
      });
      var maior = Math.max.apply(null, seriesPorGrupo);
      var menor = Math.min.apply(null, seriesPorGrupo);
      if (menor > 0 && maior / menor >= 2) {
        var grupoMaior = gruposValidos[seriesPorGrupo.indexOf(maior)];
        var grupoMenor = gruposValidos[seriesPorGrupo.indexOf(menor)];
        alertas.push({
          tipo: 'desequilibrio',
          mensagem: grupoMaior + ' tem ' + (maior / menor).toFixed(1) + 'x mais séries que ' + grupoMenor + '.',
          grupoMaior: grupoMaior,
          grupoMenor: grupoMenor,
          proporcao: Number((maior / menor).toFixed(1))
        });
      }
    }

    return {
      ok: true,
      codigo: codigo,
      semana: semanaFiltro,
      sessao: sessaoFiltro,
      prescrito: prescrito,
      executado: executado,
      alertas: alertas,
      percentualSecundario: PERCENTUAL_SECUNDARIO
    };
  } catch (err) {
    return { ok: false, erro: err.message };
  }
}

/* =============================================================
   COMPARACAO DE SEMANAS
   ============================================================= */
function compararSemanas(params) { vd4ExigirContextoInterno_();
  try {
    var codigo = String(params.codigo || '').trim().toUpperCase();
    if (!codigo) return { ok: false, erro: 'Código do aluno não informado.' };
    var semanaA = params.semanaA ? Number(params.semanaA) : null;
    var semanaB = params.semanaB ? Number(params.semanaB) : null;
    if (semanaA === null || semanaB === null) {
      return { ok: false, erro: 'Informe as duas semanas para comparar.' };
    }
    var base = params.base || 'executado';
    var volA = calcularVolume({ codigo: codigo, semana: semanaA, base: base });
    var volB = calcularVolume({ codigo: codigo, semana: semanaB, base: base });
    if (!volA.ok) return volA;
    if (!volB.ok) return volB;
    var blocoA = base === 'prescrito' ? volA.prescrito : volA.executado;
    var blocoB = base === 'prescrito' ? volB.prescrito : volB.executado;

    var gruposSet = {};
    Object.keys(blocoA.grupos || {}).forEach(function (g) { gruposSet[g] = true; });
    Object.keys(blocoB.grupos || {}).forEach(function (g) { gruposSet[g] = true; });
    var porGrupo = [];
    Object.keys(gruposSet).forEach(function (g) {
      if (g === 'Não classificado') return;
      var a = blocoA.grupos[g] || { series: 0, volume: 0, temCarga: false };
      var b = blocoB.grupos[g] || { series: 0, volume: 0, temCarga: false };
      if (a.series === 0 && b.series === 0) return;
      var varSeries = a.series > 0 ? ((b.series - a.series) / a.series) * 100 : (b.series > 0 ? 100 : 0);
      var varVolume = a.volume > 0 ? ((b.volume - a.volume) / a.volume) * 100 : (b.volume > 0 ? 100 : 0);
      porGrupo.push({
        grupo: g,
        seriesA: a.series,
        seriesB: b.series,
        volumeA: a.volume,
        volumeB: b.volume,
        temCarga: a.temCarga || b.temCarga,
        varSeries: Number(varSeries.toFixed(1)),
        varVolume: Number(varVolume.toFixed(1))
      });
    });
    porGrupo.sort(function (x, y) { return y.seriesB - x.seriesB; });

    var exA = agruparExerciciosSemana(codigo, semanaA, base);
    var exB = agruparExerciciosSemana(codigo, semanaB, base);
    var exSet = {};
    Object.keys(exA).forEach(function (k) { exSet[k] = true; });
    Object.keys(exB).forEach(function (k) { exSet[k] = true; });
    var porExercicio = [];
    Object.keys(exSet).forEach(function (k) {
      var a = exA[k] || null;
      var b = exB[k] || null;
      var nome = (b && b.nome) || (a && a.nome) || k;
      var cargaA = a ? a.cargaMax : 0;
      var cargaB = b ? b.cargaMax : 0;
      var varCarga = cargaA > 0 ? ((cargaB - cargaA) / cargaA) * 100 : (cargaB > 0 ? 100 : 0);
      var rpeA = (a && a.rpeCount > 0) ? a.rpeSoma / a.rpeCount : 0;
      var rpeB = (b && b.rpeCount > 0) ? b.rpeSoma / b.rpeCount : 0;
      var varRpe = rpeA > 0 ? ((rpeB - rpeA) / rpeA) * 100 : (rpeB > 0 ? 100 : 0);
      var leitura = '';
      if (cargaA > 0 && cargaB > 0 && rpeA > 0 && rpeB > 0) {
        var dCarga = cargaB - cargaA;
        var dRpe = rpeB - rpeA;
        if (dCarga > 0 && dRpe <= 0.5) leitura = 'Progressão limpa';
        else if (dCarga > 0 && dRpe > 1.5) leitura = 'Atenção: carga e esforço subiram';
        else if (Math.abs(dCarga) < 0.01 && dRpe > 1) leitura = 'Sinal de fadiga';
        else if (dCarga < 0 && dRpe > 0) leitura = 'Recuperação comprometida';
        else if (dCarga > 0) leitura = 'Progressão com esforço maior';
        else leitura = 'Estável';
      } else if (cargaA > 0 || cargaB > 0) {
        leitura = 'RPE não registrado';
      }
      porExercicio.push({
        exercicio: nome,
        cargaA: cargaA,
        cargaB: cargaB,
        seriesA: a ? a.series : 0,
        seriesB: b ? b.series : 0,
        volumeA: a ? a.volume : 0,
        volumeB: b ? b.volume : 0,
        varCarga: Number(varCarga.toFixed(1)),
        rpeA: Number(rpeA.toFixed(1)),
        rpeB: Number(rpeB.toFixed(1)),
        varRpe: Number(varRpe.toFixed(1)),
        leitura: leitura
      });
    });
    porExercicio.sort(function (x, y) { return y.volumeB - x.volumeB; });

    var totalSeriesA = blocoA.totalSeries || 0;
    var totalSeriesB = blocoB.totalSeries || 0;
    var totalVolA = blocoA.total || 0;
    var totalVolB = blocoB.total || 0;

    return {
      ok: true,
      codigo: codigo,
      semanaA: semanaA,
      semanaB: semanaB,
      base: base,
      totais: {
        seriesA: totalSeriesA,
        seriesB: totalSeriesB,
        volumeA: totalVolA,
        volumeB: totalVolB,
        varSeries: totalSeriesA > 0 ? Number((((totalSeriesB - totalSeriesA) / totalSeriesA) * 100).toFixed(1)) : (totalSeriesB > 0 ? 100 : 0),
        varVolume: totalVolA > 0 ? Number((((totalVolB - totalVolA) / totalVolA) * 100).toFixed(1)) : (totalVolB > 0 ? 100 : 0)
      },
      porGrupo: porGrupo,
      porExercicio: porExercicio
    };
  } catch (err) {
    return { ok: false, erro: err.message };
  }
}

function agruparExerciciosSemana(codigo, semana, tipo) { vd4ExigirContextoInterno_();
  var alvo = normCodigo(codigo);
  var out = {};
  var ss = planilha();
  var nomeAba = (tipo === 'prescrito') ? ABA_PRESCRICAO : ABA_REGISTROS;
  var sh = ss.getSheetByName(nomeAba);
  if (!sh || sh.getLastRow() < 2) return out;
  var dados = sh.getRange(2, 1, sh.getLastRow() - 1, 12).getValues();
  for (var i = 0; i < dados.length; i++) {
    var l = dados[i];
    var cod = (tipo === 'prescrito') ? normCodigo(l[0]) : normCodigo(l[1]);
    if (cod !== alvo) continue;
    var sem = (tipo === 'prescrito') ? Number(l[2]) : Number(l[9]);
    if (String(sem) !== String(semana)) continue;
    var nome = (tipo === 'prescrito') ? String(l[5] || '').trim() : String(l[4] || '').trim();
    if (!nome) continue;
    var k = nome.toLowerCase();
    if (!out[k]) out[k] = { nome: nome, series: 0, volume: 0, cargaMax: 0, rpeSoma: 0, rpeCount: 0 };
    if (tipo === 'prescrito') {
      var series = Number(l[6]) || 0;
      var reps = vdRepsVolume_(l[7]);
      var carga = Number(l[8]) || 0;
      out[k].series += series;
      out[k].volume += series * reps * carga;
      if (carga > out[k].cargaMax) out[k].cargaMax = carga;
      var rpeP = Number(l[9]) || 0;
      if (rpeP > 0) { out[k].rpeSoma += rpeP; out[k].rpeCount++; }
    } else {
      var calc = volumeDoExercicio(
        Number(l[5]) || 0,
        l[6],
        Number(l[7]) || 0,
        String(l[10] || '').trim(),
        String(l[11] || '').trim()
      );
      if (!calc || !calc.series) continue;
      out[k].series += calc.series;
      out[k].volume += calc.volume;
      if (calc.ultimaCarga > out[k].cargaMax) out[k].cargaMax = calc.ultimaCarga;
      var rpeR = Number(l[8]) || 0;
      if (rpeR > 0) { out[k].rpeSoma += rpeR; out[k].rpeCount++; }
    }
  }
  return out;
}

/* =============================================================
   BACKUP - DIARIO NO DRIVE (v22)
   Exporta .xlsx para o Drive em vez de criar aba na planilha.
   Retencao: 30 dias.
   ============================================================= */
var PASTA_BACKUP = 'Backups V.DIAS';
var DIAS_RETENCAO_BACKUP = 30;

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

function calcularJacksonPollock7(dobras, idade, sexo) { vd4ExigirContextoInterno_();
  var soma = dobras.peitoral + dobras.axilar + dobras.triceps +
             dobras.subescapular + dobras.abdominal +
             dobras.suprailiaca + dobras.coxa;
  var densidade;
  var s = String(sexo).toLowerCase();
  var masculino = (s.indexOf('m') === 0);
  if (masculino) {
    densidade = 1.112 - (0.00043499 * soma) + (0.00000055 * soma * soma) - (0.00028826 * idade);
  } else {
    densidade = 1.097 - (0.00046971 * soma) + (0.00000056 * soma * soma) - (0.00012828 * idade);
  }
  var percentual = ((4.95 / densidade) - 4.50) * 100;
  if (percentual < 0) percentual = 0;
  if (percentual > 60) percentual = 60;
  return {
    soma: Math.round(soma * 10) / 10,
    densidade: Math.round(densidade * 10000) / 10000,
    percentual: Math.round(percentual * 10) / 10
  };
}

function vdMedidaNumerica_(v) {
  if (v === '' || v == null) return '';
  var n = Number(String(v).trim().replace(',', '.'));
  if (!isFinite(n) || n < 0) throw new Error('Medida corporal inválida: confira os valores digitados.');
  return n;
}

function salvarAvaliacao_(dados) {
  try {
    Object.keys(dados || {}).forEach(function(k){if (/^(circ_|dobra_)/.test(k)) dados[k] = vdMedidaNumerica_(dados[k]);});
    if (!dados || !dados.codigo) {
      return { ok: false, erro: 'Código do aluno não informado.' };
    }
    var ss = SpreadsheetApp.openById(ID_PLANILHA);
    var aba = ss.getSheetByName('Avaliacoes');
    if (!aba) {
      return { ok: false, erro: 'Aba Avaliacoes não encontrada. Rode CRIAR_ABAS_MODULO.' };
    }
    var peso = Number(dados.peso) || 0;
    var altura = Number(dados.altura) || 0;
    var idade = Number(dados.idade) || '';
    var sexo = dados.sexo || '';
    var metodo = dados.metodo === 'importada' ? 'importada' : (dados.metodo === 'bioimpedancia' ? 'bioimpedancia' : 'dobras');
    var somaDobras = '';
    var densidade = '';
    var percentual = 0;
    if (metodo === 'dobras') {
      var d = {
        peitoral: Number(dados.dobra_peitoral) || 0,
        axilar: Number(dados.dobra_axilar) || 0,
        triceps: Number(dados.dobra_triceps) || 0,
        subescapular: Number(dados.dobra_subescapular) || 0,
        abdominal: Number(dados.dobra_abdominal) || 0,
        suprailiaca: Number(dados.dobra_suprailiaca) || 0,
        coxa: Number(dados.dobra_coxa) || 0
      };
      var calc = calcularJacksonPollock7(d, idade, sexo);
      somaDobras = calc.soma;
      densidade = calc.densidade;
      percentual = calc.percentual;
    } else {
      percentual = Number(dados.percentual_gordura) || 0;
    }
    var massaMagra = peso > 0 ? Math.round(peso * (1 - percentual / 100) * 100) / 100 : '';
    var imc = (peso > 0 && altura > 0)
      ? Math.round((peso / Math.pow(altura / 100, 2)) * 100) / 100
      : '';
    var linha = [
      dados.codigo,
      vd10Data_(dados.data) || Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'dd/MM/yyyy'),
      metodo,
      idade, sexo, peso, altura,
      vdMedidaNumerica_(dados.dobra_peitoral), vdMedidaNumerica_(dados.dobra_axilar), vdMedidaNumerica_(dados.dobra_triceps),
      vdMedidaNumerica_(dados.dobra_subescapular), vdMedidaNumerica_(dados.dobra_abdominal),
      vdMedidaNumerica_(dados.dobra_suprailiaca), vdMedidaNumerica_(dados.dobra_coxa),
      somaDobras, densidade, percentual, massaMagra, imc,
      vdMedidaNumerica_(dados.circ_pescoco), vdMedidaNumerica_(dados.circ_ombros), vdMedidaNumerica_(dados.circ_torax),
      vdMedidaNumerica_(dados.circ_braco_esq), vdMedidaNumerica_(dados.circ_braco_dir),
      vdMedidaNumerica_(dados.circ_cintura), vdMedidaNumerica_(dados.circ_abdomen), vdMedidaNumerica_(dados.circ_quadril),
      vdMedidaNumerica_(dados.circ_coxa_esq), vdMedidaNumerica_(dados.circ_coxa_dir),
      vdMedidaNumerica_(dados.circ_panturrilha_esq), vdMedidaNumerica_(dados.circ_panturrilha_dir),
      dados.observacoes || '',
      new Date().getTime()
    ];
    var postura39 = vd39ValidatePostura_(dados.postura);
    var extras = vd104Colunas_(aba,dados);
    var destino = aba.getLastRow()+1;
    if(destino>aba.getMaxRows()) aba.insertRowsAfter(aba.getMaxRows(),1);
    aba.getRange(destino,8,1,24).setNumberFormat("0.##");
    aba.getRange(destino,34,1,6).setNumberFormat("0.##");
    if(Object.prototype.hasOwnProperty.call(dados,"postura")){vd39PostColumn_(aba);extras.push(postura39);}
    aba.appendRow(linha.concat(extras));
    return {
      ok: true,
      percentual: percentual,
      massaMagra: massaMagra,
      imc: imc,
      somaDobras: somaDobras
    };
  } catch (e) {
    Logger.log('salvarAvaliacao erro: ' + e.message);
    return { ok: false, erro: e.message };
  }
}

function listarAvaliacoes_(codigo) {
  try {
    if (!codigo) return { ok: false, erro: 'Código não informado.' };

    var ss = SpreadsheetApp.openById(ID_PLANILHA);
    var aba = ss.getSheetByName('Avaliacoes');
    if (!aba) return { ok: false, erro: 'Aba Avaliacoes não encontrada.' };

    var ult = aba.getLastRow();
    if (ult < 2) return { ok: true, avaliacoes: [] };

    var ultCol = aba.getLastColumn();
    var dados = aba.getRange(1, 1, ult, ultCol).getValues();

    var cab = dados[0];
    var idxCodigo = -1;
    for (var c = 0; c < cab.length; c++) {
      var nomeCol = String(cab[c]).trim().toLowerCase();
      if (nomeCol === 'codigo' || nomeCol === 'código' || nomeCol === 'cod') {
        idxCodigo = c;
        break;
      }
    }
    if (idxCodigo === -1) {
      return { ok: false, erro: 'Coluna codigo não encontrada na aba Avaliacoes.' };
    }

    var alvo = normCodigo(codigo);
    var lista = [];

    for (var i = 1; i < dados.length; i++) {
      if (normCodigo(dados[i][idxCodigo]) !== alvo) continue;
      var obj = {};
      for (var c2 = 0; c2 < cab.length; c2++) {
        var chave = String(cab[c2]).trim();
        var valor = dados[i][c2];
        if (valor instanceof Date) {
          obj[chave] = Utilities.formatDate(valor, 'America/Sao_Paulo', 'dd/MM/yyyy');
        } else if (valor === null || valor === undefined) {
          obj[chave] = '';
        } else {
          obj[chave] = valor;
        }
      }
      lista.push(obj);
    }

    lista.sort(function (a, b) {
      return vd10Data_(b.data).split("/").reverse().join("").localeCompare(vd10Data_(a.data).split("/").reverse().join("")) || (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0);
    });

    return { ok: true, avaliacoes: lista };
  } catch (e) {
    Logger.log('listarAvaliacoes erro: ' + e.message);
    return { ok: false, erro: e.message };
  }
}

function dadosGraficosEvolucao_(codigo) {
  try {
    var res = listarAvaliacoes_(codigo);
    if (!res.ok) return res;

    var avals = res.avaliacoes.slice().reverse();

    var series = {
      datas: [],
      peso: [],
      percentual_gordura: [],
      massa_magra: [],
      imc: [],
      variacao: null
    };

    for (var i = 0; i < avals.length; i++) {
      var a = avals[i];
      series.datas.push(a.data || '');
      series.peso.push(Number(a.peso) || 0);
      series.percentual_gordura.push(Number(a.percentual_gordura) || 0);
      series.massa_magra.push(Number(a.massa_magra) || 0);
      series.imc.push(Number(a.imc) || 0);
    }

    if (avals.length >= 2) {
      var primeira = avals[0];
      var ultima = avals[avals.length - 1];
      series.variacao = {
        peso: Math.round((Number(ultima.peso) - Number(primeira.peso)) * 10) / 10,
        percentual_gordura: Math.round((Number(ultima.percentual_gordura) - Number(primeira.percentual_gordura)) * 10) / 10,
        massa_magra: Math.round((Number(ultima.massa_magra) - Number(primeira.massa_magra)) * 10) / 10,
        imc: Math.round((Number(ultima.imc) - Number(primeira.imc)) * 10) / 10,
        periodo: primeira.data + ' a ' + ultima.data
      };
    }

    return { ok: true, series: series, total: avals.length };
  } catch (e) {
    Logger.log('dadosGraficosEvolucao erro: ' + e.message);
    return { ok: false, erro: e.message };
  }
}

/* =============================================================
   MODULO ANAMNESE
   ============================================================= */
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
function registrarNotificacao(tipo, codigo, aluno, mensagem) { vd4ExigirContextoInterno_();
  try {
    var ss = SpreadsheetApp.openById(ID_PLANILHA);
    var aba = ss.getSheetByName('Notificacoes');
    if (!aba) return false;
    var agora = new Date();
    var id = 'N' + agora.getTime() + Math.floor(Math.random() * 1000);
    aba.appendRow([
      id,
      Utilities.formatDate(agora, 'America/Sao_Paulo', 'dd/MM/yyyy HH:mm'),
      tipo,
      codigo || '',
      aluno || '',
      mensagem || '',
      'nao',
      agora.getTime()
    ]);
    return true;
  } catch (e) {
    Logger.log('registrarNotificacao erro: ' + e.message);
    return false;
  }
}

function listarNotificacoes() { vd4ExigirContextoInterno_();
  try {
    var ss = SpreadsheetApp.openById(ID_PLANILHA);
    var aba = ss.getSheetByName('Notificacoes');
    if (!aba) return { ok: true, naoLidas: 0, notificacoes: [] };
    var valores = aba.getDataRange().getValues();
    if (valores.length < 2) return { ok: true, naoLidas: 0, notificacoes: [] };
    var cab = valores[0];
    var lista = [];
    for (var i = 1; i < valores.length; i++) {
      if (!vdAvisoVisivel_(valores[i])) continue;
      var obj = {};
      for (var c = 0; c < cab.length; c++) {
        obj[cab[c]] = valores[i][c] instanceof Date ? Utilities.formatDate(valores[i][c],'America/Sao_Paulo','dd/MM/yyyy HH:mm') : String(valores[i][c] || '');
      }
      lista.push(obj);
    }
    lista.sort(function (a, b) {
      return (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0);
    });
    return { ok: true, naoLidas: lista.length, notificacoes: lista };
  } catch (e) {
    Logger.log('listarNotificacoes erro: ' + e.message);
    return { ok: false, erro: e.message };
  }
}

function marcarNotificacaoLida(id,versao,tipo) { vd4ExigirContextoInterno_();
  try {
    if (!id) return { ok: false, erro: 'ID não informado.' };
    var ss = SpreadsheetApp.openById(ID_PLANILHA);
    var aba = ss.getSheetByName('Notificacoes');
    if (!aba) return { ok: false, erro: 'Aba Notificacoes não encontrada.' };
    var valores = aba.getDataRange().getValues();
    for (var i = 1; i < valores.length; i++) {
      if (String(valores[i][0]) === String(id)) {
        if(String(valores[i][7])!==String(versao)||String(valores[i][2])!==String(tipo))
          return {ok:false,erro:'Aviso atualizado. Confira a nova mensagem.'};
        aba.getRange(i + 1, 7).setValue('sim');
        return { ok: true };
      }
    }
    return { ok: false, erro: 'Notificação não encontrada.' };
  } catch (e) {
    Logger.log('marcarNotificacaoLida erro: ' + e.message);
    return { ok: false, erro: e.message };
  }
}

function marcarTodasNotificacoesLidas() { vd4ExigirContextoInterno_();
  var trava=LockService.getScriptLock();trava.waitLock(10000);
  try {
    var ss = SpreadsheetApp.openById(ID_PLANILHA);
    var aba = ss.getSheetByName('Notificacoes');
    if (!aba) return { ok: false, erro: 'Aba Notificacoes não encontrada.' };
    var valores = aba.getDataRange().getValues();
    var cont = 0;
    for (var i = 1; i < valores.length; i++) {
      if (vdAvisoVisivel_(valores[i])) {
        aba.getRange(i + 1, 7).setValue('sim');
        cont++;
      }
    }
    return { ok: true, marcadas: cont };
  } catch (e) {
    Logger.log('marcarTodasNotificacoesLidas erro: ' + e.message);
    return { ok: false, erro: e.message };
  } finally {trava.releaseLock();}
}

/* =============================================================
   LINK DE ANAMNESE (WhatsApp)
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
function gerarPdfPlano(codigo) { vd4ExigirContextoInterno_();
  try {
    var alvo = normCodigo(codigo);
    if (!alvo) return { ok: false, erro: 'Informe o codigo do aluno' };
    var aluno = acharAluno_(alvo);
    if (!aluno) return { ok: false, erro: 'Aluno nao encontrado' };

    var s = aba(ABA_PRESC);
    var ult = s.getLastRow();
    var lista = [];
    if (ult >= 2) {
      var vals = vd4LinhasPresc_(s);
      for (var i = 0; i < vals.length; i++) {
        var r = vals[i];
        if (normCodigo(r[0]) !== alvo) continue;
        lista.push({
          semana: Number(r[2]) || 0,
          sessao: texto(r[3]).toUpperCase(),
          ordem: Number(r[4]) || 0,
          exercicio: texto(r[5]),
          series: numero(r[6]),
          reps: vdRepsRegistro_(r[7]), plano14:vd4MetaPresc_(r).plano14, alternativas:vd4MetaPresc_(r).alternativas || [],
          carga: numero(r[8]),
          rpe: numero(r[9]),
          descanso: texto(r[10]),
          obs: texto(r[11])
        });
      }
    }
    if (!lista.length) {
      return { ok: false, erro: 'Este aluno ainda nao tem treino prescrito.' };
    }

    var semanas = [];
    var mapaSem = {};
    for (var j = 0; j < lista.length; j++) {
      var sem = lista[j].semana;
      if (!mapaSem[sem]) { mapaSem[sem] = true; semanas.push(sem); }
    }
    semanas.sort(function (a, b) { return a - b; });
    var ultimas8 = semanas.slice(-8);

    var filtrada = lista.filter(function (it) {
      return ultimas8.indexOf(it.semana) !== -1;
    });
    filtrada.sort(function (a, b) {
      return (a.semana - b.semana)
        || String(a.sessao).localeCompare(String(b.sessao))
        || (a.ordem - b.ordem);
    });

    var html = montarHtmlPlano(aluno, filtrada, ultimas8, vd44Ler_(alvo));
    var blob = HtmlService.createHtmlOutput(html)
      .getBlob()
      .setName('Plano_' + aluno.codigo + '_' + aluno.nome.replace(/\s+/g, '_') + '.pdf');
    var blobPdf = blob.getAs('application/pdf');
    blobPdf.setName('Plano_' + aluno.codigo + '.pdf');

    return {
      ok: true,
      nome: blobPdf.getName(),
      base64: Utilities.base64Encode(blobPdf.getBytes()),
      mime: 'application/pdf',
      semanas: ultimas8.length,
      exercicios: filtrada.length
    };
  } catch (err) {
    Logger.log('gerarPdfPlano erro: ' + mensagem(err));
    return { ok: false, erro: mensagem(err) };
  }
}

function montarHtmlPlano(aluno, itens, semanas, sequencias) { vd4ExigirContextoInterno_();
  var porSemana = {};
  for (var i = 0; i < itens.length; i++) {
    var it = itens[i];
    if (!porSemana[it.semana]) porSemana[it.semana] = {};
    if (!porSemana[it.semana][it.sessao]) porSemana[it.semana][it.sessao] = [];
    porSemana[it.semana][it.sessao].push(it);
  }

  var corpo = '';
  for (var w = 0; w < semanas.length; w++) {
    var sem = semanas[w];
    var letras = Object.keys(porSemana[sem] || {});
    var ordemSalva = sequencias && sequencias[sem];
    // A sequência do PDF é a mesma da prescrição para cada semana.
    var sessoes = ordemSalva ? vd44Ordem_(letras, ordemSalva).split('') : letras.sort();
    corpo += '<h2 class="semana">Semana ' + sem + '</h2>';
    for (var k = 0; k < sessoes.length; k++) {
      var ses = sessoes[k];
      var exs = porSemana[sem][ses];
      var letraExibida = ordemSalva ? 'ABCDEFG'.charAt(k) || ses : ses;
      corpo += '<h3 class="sessao">Sessao ' + letraExibida + '</h3>';
      corpo += '<table><thead><tr>'
        + '<th style="width:26px">#</th>'
        + '<th>Exercicio</th>'
        + '<th style="width:52px">Series</th>'
        + '<th style="width:52px">Reps</th>'
        + '<th style="width:58px">Carga</th>'
        + '<th style="width:44px">RPE</th>'
        + '<th style="width:62px">Descanso</th>'
        + '</tr></thead><tbody>';
      for (var e = 0; e < exs.length; e++) {
        var x = exs[e];
        corpo += '<tr>'
          + '<td class="c">' + (e + 1) + '</td>'
          + '<td>' + escaparHtml(x.exercicio) + '</td>'
          + '<td class="c">' + (x.series || '-') + '</td>'
          + '<td class="c">' + (x.plano14?'Ver séries':escaparHtml(String(x.reps || '-'))) + '</td>'
          + '<td class="c">' + (x.plano14?'Ver séries':x.carga ? x.carga + ' kg' : '-') + '</td>'
          + '<td class="c">' + (x.rpe || '-') + '</td>'
          + '<td class="c">' + (x.plano14?'Ver séries':escaparHtml(x.descanso) || '-') + '</td>'
          + '</tr>';
        var notas = [];
        if(x.plano14){
          x.plano14.forEach(function(s,i){
            var msg='Série '+(i+1)+' · '+['Aquecimento','Ajuste','Válida'][s.t]+' · '+s.r+' repetições'+(s.semCarga47?'':' com '+s.k+' kg');
            if(s.c)msg+=' · Descida em '+s.c+' segundos';
            if(s.i)msg+=' · Isometria de '+s.i+' segundos';
            s.d.forEach(function(t,j){msg+=(t.pausa?' · Pausa de '+t.pausa+' s, bloco '+(j+2):' · Redução '+(j+1))+': '+t.r+' repetições'+(s.semCarga47?'':' com '+t.k+' kg');});
            notas.push(escaparHtml(msg+' · Descanso de '+s.p+' segundos'));
          });
        }
        if(x.obs) notas.push(escaparHtml(x.obs).replace(/\r?\n/g,'<br>'));
        (x.alternativas||[]).forEach(function(a){
          var linha=[a.exercicio,(a.series||x.series||'–')+' × '+(a.reps||x.reps||'–'),
            a.carga!=='' && a.carga!=null ? a.carga+' kg':'',a.rpe?'RPE '+a.rpe:'',
            a.descanso,a.metodo,a.obs].filter(Boolean).join(' · ');
          notas.push('Alternativa: '+escaparHtml(linha));
        });
        if(notas.length)corpo+='<tr><td colspan="7">'+notas.join('<br>')+'</td></tr>';
      }
      corpo += '</tbody></table>';
    }
  }

  var dataHoje = Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'dd/MM/yyyy');

  return '<!DOCTYPE html><html><head><meta charset="UTF-8"><style>'
    + '@page { margin: 18mm 14mm; }'
    + 'body { font-family: Arial, Helvetica, sans-serif; color: #111; font-size: 11px; }'
    + '.topo { border-bottom: 3px solid #C99700; padding-bottom: 10px; margin-bottom: 16px; }'
    + '.marca { font-size: 26px; font-weight: 800; letter-spacing: 2px; color: #C99700; margin: 0; }'
    + '.sub { font-size: 10px; color: #666; margin: 2px 0 0 0; letter-spacing: 1px; }'
    + '.aluno { margin-top: 12px; font-size: 13px; }'
    + '.aluno b { font-size: 15px; }'
    + '.meta { font-size: 10px; color: #666; margin-top: 3px; }'
    + 'h2.semana { font-size: 14px; background: #F5F0E0; border-left: 4px solid #C99700;'
    + ' padding: 6px 10px; margin: 18px 0 8px 0; page-break-after: avoid; }'
    + 'h3.sessao { font-size: 12px; color: #8A6A00; margin: 12px 0 6px 0;'
    + ' text-transform: uppercase; letter-spacing: 0.5px; page-break-after: avoid; }'
    + 'table { width: 100%; border-collapse: collapse; margin-bottom: 8px; }'
    + 'th { background: #1A1A1A; color: #FFF; font-size: 9px; text-transform: uppercase;'
    + ' padding: 5px 6px; text-align: left; letter-spacing: 0.4px; }'
    + 'td { border-bottom: 1px solid #DDD; padding: 5px 6px; font-size: 10px; }'
    + 'td.c { text-align: center; }'
    + 'tr:nth-child(even) td { background: #FAFAFA; }'
    + '.rodape { margin-top: 22px; padding-top: 8px; border-top: 1px solid #CCC;'
    + ' font-size: 9px; color: #777; text-align: center; }'
    + '</style></head><body>'
    + '<div class="topo">'
    + '<p class="marca">V.DIAS</p>'
    + '<p class="sub">CONSULTORIA DE TREINAMENTO FISICO</p>'
    + '<div class="aluno"><b>' + escaparHtml(aluno.nome) + '</b>'
    + ' &nbsp;|&nbsp; ' + escaparHtml(aluno.codigo) + '</div>'
    + '<div class="meta">Objetivo: ' + (escaparHtml(aluno.objetivo) || '-')
    + ' &nbsp;|&nbsp; Nivel: ' + (escaparHtml(aluno.nivel) || '-')
    + ' &nbsp;|&nbsp; Frequencia: ' + (aluno.freq ? aluno.freq + 'x/sem' : '-')
    + '</div>'
    + '<div class="meta">Plano gerado em ' + dataHoje
    + ' &nbsp;|&nbsp; ' + semanas.length + ' semana(s) &nbsp;|&nbsp; '
    + itens.length + ' exercicio(s)</div>'
    + '</div>'
    + corpo
    + '<div class="rodape">V.DIAS - CREF 054511-G/MG - WhatsApp (31) 98944-5509</div>'
    + '</body></html>';
}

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

function verificarLembretes(eventoVD4) {
  if (!vd4DentroServidor_) {
    vd4ExigirGatilho_("verificarLembretes",eventoVD4);
    return vd4Interno_(function () { return verificarLembretes(eventoVD4); });
  }
  try { vd4LimparSessoes_(); } catch (_) { Logger.log('R4: limpeza de sessões adiada.'); }
  var res = { fotos: 0, mensalidade: 0, aniversarios: 0, erros: [] };
  try { res.fotos = verificarLembreteFotos(); }
  catch (e) { res.erros.push('fotos: ' + mensagem(e)); }
  try { res.mensalidade = verificarLembreteMensalidade(); }
  catch (e) { res.erros.push('mensalidade: ' + mensagem(e)); }
  try { res.aniversarios = verificarAniversarios().criados || 0; }
  catch (e) { res.erros.push('aniversarios: ' + mensagem(e)); }
  Logger.log('verificarLembretes: ' + JSON.stringify(res));
  return res;
}

function verificarLembreteFotos() { vd4ExigirContextoInterno_();
  var ss = planilha();
  var shAval = ss.getSheetByName('Avaliacoes');
  var ultimaPorAluno = {};
  if (shAval && shAval.getLastRow() >= 2) {
    var dados = shAval.getRange(2, 1, shAval.getLastRow() - 1, 2).getValues();
    for (var i = 0; i < dados.length; i++) {
      var cod = normCodigo(dados[i][0]);
      if (!cod) continue;
      var dataTxt = normData(fmtData(dados[i][1]));
      if (!dataTxt) continue;
      if (!ultimaPorAluno[cod] || compararData(dataTxt, ultimaPorAluno[cod]) > 0) {
        ultimaPorAluno[cod] = dataTxt;
      }
    }
  }
  var hojeTxt = hoje();
  var hojeMs = dataParaMs(hojeTxt);
  var alunos = listarAlunos_();
  var criados = 0;
  for (var a = 0; a < alunos.length; a++) {
    var al = alunos[a];
    if (String(al.status || '').toLowerCase() !== 'ativo') continue;
    var codAl = normCodigo(al.codigo);
    var ultima = ultimaPorAluno[codAl];
    var dias;
    var referencia;
    if (ultima) {
      dias = Math.floor((hojeMs - dataParaMs(ultima)) / 86400000);
      referencia = ultima;
      if (dias < DIAS_LEMBRETE_FOTOS) continue;
    } else {
      var inicio = normData(al.inicio);
      if (!inicio) continue;
      dias = Math.floor((hojeMs - dataParaMs(inicio)) / 86400000);
      referencia = inicio;
      if (dias < DIAS_SEM_AVALIACAO) continue;
    }
    var chave = 'fotos:' + codAl + ':' + referencia;
    if (jaNotificado(chave)) continue;
    var msg = ultima
      ? 'Fotos e reavaliacao pendentes. Ultima avaliacao em ' + ultima + ' (' + dias + ' dias).'
      : 'Nenhuma avaliacao registrada. Aluno cadastrado ha ' + dias + ' dias.';
    registrarNotificacao('fotos_vencidas', al.codigo, al.nome, msg);
    marcarNotificado(chave);
    criados++;
  }
  return criados;
}

function vd143Ciclo_(al,props,hojeISO){
 var raw=props.getProperty('VD142:'+normCodigo(al.codigo)), c=raw?JSON.parse(raw):null;
 if(c&&(c.status!=='Confirmado'||['individual','dupla'].indexOf(c.plano.modalidade)<0||!c.dataAvaliacao))return null;
 var ref=c&&c.dataAvaliacao; if(!ref){var p=normData(al.inicio).split('/');ref=p.length===3?p[2]+'-'+p[1]+'-'+p[0]:'';}
 if(!VD834_data_(ref))return null;
 var day=Number(ref.slice(8)), y=Number(hojeISO.slice(0,4)), m=Number(hojeISO.slice(5,7))-1;
 for(var i=0;i<3;i++){var dt=new Date(Date.UTC(y,m+i,1));var yy=dt.getUTCFullYear(),mm=dt.getUTCMonth();var due=new Date(Date.UTC(yy,mm,Math.min(day,new Date(Date.UTC(yy,mm+1,0)).getUTCDate()))).toISOString().slice(0,10);if(due>ref&&due>=hojeISO&&(!c||!c.regularizacao||due>=(c.regularizacao.proximo||c.confirmadoEm)))return {due:due,dias:Math.round((Date.parse(due)-Date.parse(hojeISO))/86400000),aviso:c&&c.avisoDias||DIAS_AVISO_ANTES};}return null;
}
function vd143Pago_(al,ciclo,pags){return pags.some(function(p){return normCodigo(p.codigo)===normCodigo(al.codigo)&&p.vencimento===ciclo.due&&p.recebimento&&/^mensalidade\b/i.test(p.descricao);});}
function verificarLembreteMensalidade(){ vd4ExigirContextoInterno_();
 var lock=LockService.getScriptLock();lock.waitLock(10000);try{var props=PropertiesService.getScriptProperties(),today=Utilities.formatDate(new Date(),'America/Sao_Paulo','yyyy-MM-dd'),pags=vd144Sincronizar_(props,today),n=0;var sh=planilha().getSheetByName('Notificacoes');if(!sh)return 0;var rows=sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,6).getDisplayValues():[];
 listarAlunos_().forEach(function(al){if(String(al.status).toLowerCase()!=='ativo')return;var c=vd143Ciclo_(al,props,today);if(!c||![0,1,c.aviso].includes(c.dias)||vd143Pago_(al,c,pags))return;var msg='Mensalidade '+(c.dias===0?'vence hoje':c.dias===1?'vence amanha':'vence em '+c.dias+' dias')+' ('+c.due.split('-').reverse().join('/')+').';if(rows.some(function(r){return r[2]==='mensalidade_proxima'&&normCodigo(r[3])===normCodigo(al.codigo)&&r[5]===msg;}))return;if(registrarNotificacao('mensalidade_proxima',al.codigo,al.nome,msg))n++;});return n;}finally{lock.releaseLock();}
}
function proximoVencimento(inicioMs, hojeMs) { vd4ExigirContextoInterno_();
  var dIni = new Date(inicioMs);
  var diaIni = dIni.getDate();
  var hoje = new Date(hojeMs);
  var mes = hoje.getMonth();
  var ano = hoje.getFullYear();
  for (var k = 0; k < 24; k++) {
    var diasNoMes = new Date(ano, mes + 1, 0).getDate();
    var dia = Math.min(diaIni, diasNoMes);
    var cand = new Date(ano, mes, dia);
    // o primeiro ciclo ja foi pago: o vencimento comeca no mes seguinte
    if (cand.getTime() <= inicioMs) {
      mes++;
      if (mes > 11) { mes = 0; ano++; }
      continue;
    }
    if (cand.getTime() >= hojeMs - 86400000) {
      return cand.getTime();
    }
    mes++;
    if (mes > 11) { mes = 0; ano++; }
  }
  return 0;
}
function dataParaMs(txt) { vd4ExigirContextoInterno_();
  var p = String(txt || '').split('/');
  if (p.length !== 3) return 0;
  var d = new Date(Number(p[2]), Number(p[1]) - 1, Number(p[0]));
  return isNaN(d.getTime()) ? 0 : d.getTime();
}

function msParaData(ms) { vd4ExigirContextoInterno_();
  return Utilities.formatDate(new Date(ms), 'America/Sao_Paulo', 'dd/MM/yyyy');
}

function jaNotificado(chave) { vd4ExigirContextoInterno_();
  return !!CacheService.getScriptCache().get('lemb:' + chave);
}

function marcarNotificado(chave) { vd4ExigirContextoInterno_();
  CacheService.getScriptCache().put('lemb:' + chave, '1', 21600);
}

function INSTALAR_TRIGGERS() { vd4ExigirContextoInterno_();
  var existentes = ScriptApp.getProjectTriggers();
  for (var i = 0; i < existentes.length; i++) {
    if (existentes[i].getHandlerFunction() === 'verificarLembretes') {
      ScriptApp.deleteTrigger(existentes[i]);
    }
  }
  ScriptApp.newTrigger('verificarLembretes')
    .timeBased()
    .everyDays(1)
    .atHour(8)
    .create();
  Logger.log('Acionador diario instalado: verificarLembretes as 08h.');
}

function REMOVER_TRIGGERS() { vd4ExigirContextoInterno_();
  var existentes = ScriptApp.getProjectTriggers();
  var n = 0;
  for (var i = 0; i < existentes.length; i++) {
    if (existentes[i].getHandlerFunction() === 'verificarLembretes') {
      ScriptApp.deleteTrigger(existentes[i]);
      n++;
    }
  }
  Logger.log('Acionadores removidos: ' + n);
}

function TESTE_LEMBRETES() { vd4ExigirContextoInterno_();
  var alunos = listarAlunos_();
  var hojeTxt = hoje();
  var hojeMs = dataParaMs(hojeTxt);
  Logger.log('Hoje: ' + hojeTxt);
  Logger.log('Alunos: ' + alunos.length);
  for (var i = 0; i < alunos.length; i++) {
    var al = alunos[i];
    if (String(al.status || '').toLowerCase() !== 'ativo') continue;
    var inicio = normData(al.inicio);
    if (!inicio) { Logger.log(al.nome + ' | sem data de inicio'); continue; }
    var vencMs = proximoVencimento(dataParaMs(inicio), hojeMs);
    var diasAte = vencMs ? Math.round((vencMs - hojeMs) / 86400000) : '-';
    Logger.log(al.nome + ' | inicio: ' + inicio
      + ' | prox.venc: ' + (vencMs ? msParaData(vencMs) : '-')
      + ' | em ' + diasAte + 'd');
  }
}
function LIMPAR_NOTIFICACOES_ANTIGAS() { vd4ExigirContextoInterno_();
  var sh = planilha().getSheetByName('Notificacoes');
  if (!sh) { Logger.log('Aba nao existe'); return; }
  var ult = sh.getLastRow();
  if (ult < 2) { Logger.log('Nada para limpar'); return; }
  var dados = sh.getRange(2, 1, ult - 1, 8).getValues();
  var apagadas = 0;
  for (var i = dados.length - 1; i >= 0; i--) {
    var dataVal = String(dados[i][1] || '');
    if (dataVal.indexOf('T') !== -1 && dataVal.indexOf('Z') !== -1) {
      sh.deleteRow(i + 2);
      apagadas++;
    }
  }
  Logger.log('Notificacoes com formato ISO removidas: ' + apagadas);
}
function VER_TRIGGERS() { vd4ExigirContextoInterno_();
  var lista = ScriptApp.getProjectTriggers();
  Logger.log('Total: ' + lista.length);
  for (var i = 0; i < lista.length; i++) {
    Logger.log((i + 1) + ') ' + lista[i].getHandlerFunction()
      + ' | tipo: ' + lista[i].getEventType());
  }
}
/* =============================================================
   AVISOS DO ALUNO - mensalidade e fotos
   Consulta sem registro de leitura. O aluno ve o aviso e clica OK.
   ============================================================= */
function avisosAluno(codigoBruto, alunoValidado) { vd4ExigirContextoInterno_();
  try {
    var alvo = normCodigo(codigoBruto);
    if (!alvo) return { ok: true, avisos: [] };
    var aluno = alunoValidado || acharAluno_(alvo);
    if (!aluno) return { ok: true, avisos: [] };
    if (String(aluno.status || '').toLowerCase() !== 'ativo') {
      return { ok: true, avisos: [] };
    }
    var avisos = [];
    var mens = avisoMensalidadeAluno(aluno);
    if (mens) avisos.push(mens);
    var fot = avisoFotosAluno(aluno);
    if (fot) avisos.push(fot);
    try{avisos=avisos.concat(vd419AvisosAluno_(aluno).map(function(x){return {tipo:x.tipo,titulo:x.titulo,texto:x.texto+" ("+x.data.split("-").reverse().join("/")+(x.dataFim!==x.data?" a "+x.dataFim.split("-").reverse().join("/"):"")+")"};}));}catch(e){Logger.log("Avisos profissionais Google indisponíveis.");}
    return { ok: true, avisos: avisos };
  } catch (e) {
    Logger.log('avisosAluno erro: ' + e.message);
    return { ok: false, erro: e.message };
  }
}

function avisoMensalidadeAluno(aluno){ vd4ExigirContextoInterno_();var c=vd143Ciclo_(aluno,PropertiesService.getScriptProperties(),Utilities.formatDate(new Date(),'America/Sao_Paulo','yyyy-MM-dd'));if(!c||c.dias>c.aviso||vd143Pago_(aluno,c,VD834_lista_(aluno.codigo)))return null;var data=c.due.split('-').reverse().join('/');return {tipo:'mensalidade',titulo:'Mensalidade',texto:'Sua mensalidade '+(c.dias===0?'vence hoje':'vence em '+c.dias+' dia(s)')+' ('+data+').',data:data,diasAte:c.dias};}

function avisoFotosAluno(aluno) { vd4ExigirContextoInterno_();
  var ss = planilha();
  var shAval = ss.getSheetByName('Avaliacoes');
  var alvo = normCodigo(aluno.codigo);
  var ultima = '';
  if (shAval && shAval.getLastRow() >= 2) {
    var dados = shAval.getRange(2, 1, shAval.getLastRow() - 1, 2).getValues();
    for (var i = 0; i < dados.length; i++) {
      if (normCodigo(dados[i][0]) !== alvo) continue;
      var dataTxt = normData(fmtData(dados[i][1]));
      if (!dataTxt) continue;
      if (!ultima || compararData(dataTxt, ultima) > 0) ultima = dataTxt;
    }
  }
  var hojeMs = dataParaMs(hoje());
  var dias;
  var referencia;
  if (ultima) {
    dias = Math.floor((hojeMs - dataParaMs(ultima)) / 86400000);
    referencia = ultima;
    if (dias < DIAS_LEMBRETE_FOTOS) return null;
  } else {
    var inicio = normData(aluno.inicio);
    if (!inicio) return null;
    dias = Math.floor((hojeMs - dataParaMs(inicio)) / 86400000);
    referencia = inicio;
    if (dias < DIAS_SEM_AVALIACAO) return null;
  }
  var texto = ultima
    ? 'Suas fotos e reavaliacao estao pendentes. Ultima avaliacao em ' + ultima + ' (' + dias + ' dias atras).'
    : 'Voce ainda nao fez sua primeira avaliacao. Ja se passaram ' + dias + ' dias desde o cadastro.';
  return {
    tipo: 'fotos',
    titulo: 'Fotos e avaliacao',
    texto: texto,
    data: referencia,
    dias: dias
  };
}

function TESTE_AVISOS_ALUNO() { vd4ExigirContextoInterno_();
  var codigo = 'VD-DIAS';
  var r = avisosAluno(codigo);
  Logger.log('Aluno: ' + codigo);
  Logger.log('ok: ' + r.ok);
  Logger.log('avisos: ' + JSON.stringify(r.avisos, null, 2));
}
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

function relatorioAdesao(alunosCarregados,treinosCarregados) { vd4ExigirContextoInterno_();
  try {
    var alunos = alunosCarregados || listarAlunos_();
    alunos=alunos.filter(function(a){return !a.teste463;});
    var shReg = treinosCarregados ? null : planilha().getSheetByName(ABA_REG);
    var treinosPorAluno = treinosCarregados || {};
    if (shReg && shReg.getLastRow() >= 2) {
      var dados = shReg.getRange(2, 1, shReg.getLastRow() - 1, 10).getValues();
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
    var hojeMs = dataParaMs(hoje());
    var inicioMesMs = hojeMs - (29 * 86400000);
    var inicioSemanaMs = hojeMs - (6 * 86400000);
    var lista = [];
    for (var a = 0; a < alunos.length; a++) {
      var al = alunos[a];
      var stAdesao = String(al.status || '').trim().toLowerCase();
      if (!(stAdesao === 'ativo' || stAdesao === '' || stAdesao.indexOf('ativo') === 0)) continue;
      var codAl = normCodigo(al.codigo);
      var datas = treinosPorAluno[codAl] || [];
      var treinosMes = 0;
      var treinosSemana = 0;
      var ultimaMs = 0;
      var ultimaTxt = '';
      for (var d = 0; d < datas.length; d++) {
        var ms = dataParaMs(datas[d]);
        if (!ms) continue;
        if (ms >= inicioMesMs) treinosMes++;
        if (ms >= inicioSemanaMs) treinosSemana++;
        if (ms > ultimaMs) { ultimaMs = ms; ultimaTxt = datas[d]; }
      }
      var diasSemTreinar = ultimaMs > 0
        ? Math.floor((hojeMs - ultimaMs) / 86400000)
        : null;
      var freqPrescrita = Number(al.freq) || 3;
      var limiteRisco = Math.max(DIAS_EM_RISCO_PADRAO, Math.round(freqPrescrita * 2.5));
      var limiteParado = Math.max(DIAS_PARADO_PADRAO, Math.round(freqPrescrita * 5));
      var status = 'Ativo';
      if (diasSemTreinar === null) status = 'Parado';
      else if (diasSemTreinar >= limiteParado) status = 'Parado';
      else if (diasSemTreinar >= limiteRisco) status = 'Em risco';
      var freqSemanal = Math.round((treinosMes / 30 * 7) * 10) / 10;
      lista.push({
        codigo: al.codigo,
        nome: al.nome,
        tipo: al.tipo || 'Consultoria',
        treinosMes: treinosMes,
        treinosSemana: treinosSemana,
        freqSemanal: freqSemanal,
        ultimoTreino: ultimaTxt || 'nunca',
        diasSemTreinar: diasSemTreinar === null ? -1 : diasSemTreinar,
        status: status
      });
    }
    var ordem = { 'Parado': 0, 'Em risco': 1, 'Ativo': 2 };
    lista.sort(function (x, y) {
      if (ordem[x.status] !== ordem[y.status]) return ordem[x.status] - ordem[y.status];
      var dx = x.diasSemTreinar === null ? 9999 : x.diasSemTreinar;
      var dy = y.diasSemTreinar === null ? 9999 : y.diasSemTreinar;
      return dy - dx;
    });
    var resumo = { ativos: 0, risco: 0, parados: 0 };
    for (var r = 0; r < lista.length; r++) {
      if (lista[r].status === 'Ativo') resumo.ativos++;
      else if (lista[r].status === 'Em risco') resumo.risco++;
      else resumo.parados++;
    }
    if (!treinosCarregados) {
      var metas95=progressoMetasVD95_(lista.map(function(a){return a.codigo;}));
      lista.forEach(function(a){a.meta95=metas95[normCodigo(a.codigo)];});
    }
    return { ok: true, alunos: lista, resumo: resumo, hoje: hoje() };
  } catch (err) {
    Logger.log('relatorioAdesao erro: ' + mensagem(err));
    return { ok: false, erro: mensagem(err) };
  }
}
/* =============================================================
   DASHBOARD DO TREINADOR - v2
   Retencao (3 fixos) + crescimento/qualidade (3 no "ver mais")
   ============================================================= */
function dashboardTreinador() { vd4ExigirContextoInterno_();
  try {
    var alunos = listarAlunos_();
    alunos=alunos.filter(function(a){return !a.teste463;});
    var hojeMs = dataParaMs(hoje());
    var inicioMesMs = hojeMs - (29 * 86400000);

    // ===== BASE: alunos ativos =====
    var codigosAtivos = [];
    var mapaAlunos = {};
    for (var i = 0; i < alunos.length; i++) {
      var st = String(alunos[i].status || '').trim().toLowerCase();
      var ehAtivo = (st === 'ativo' || st === '' || st.indexOf('ativo') === 0);
      if (!ehAtivo) continue;
      var cod = normCodigo(alunos[i].codigo);
      codigosAtivos.push(cod);
      mapaAlunos[cod] = alunos[i];
    }

    // ===== REGISTROS: treinos, dias, cargas =====
    var treinosPorAluno = {};
    var cargasPorExercicio = {};
    var shReg = planilha().getSheetByName(ABA_REG);
    if (shReg && shReg.getLastRow() >= 2) {
      var dados = shReg.getRange(2, 1, shReg.getLastRow() - 1, 12).getValues();
      for (var j = 0; j < dados.length; j++) {
        var codR = normCodigo(dados[j][1]);
        if (!codR) continue;
        var dataTxt = normData(fmtData(dados[j][0]));
        var ms = dataParaMs(dataTxt);
        if (!ms) continue;
        if (!treinosPorAluno[codR]) treinosPorAluno[codR] = [];
        if (treinosPorAluno[codR].indexOf(dataTxt) === -1) {
          treinosPorAluno[codR].push(dataTxt);
        }
        var exNome = String(dados[j][4] || '').trim().toLowerCase();
        if (!exNome) continue;
        var cargaNum = Number(dados[j][7]) || 0;
        var cargasTxt = String(dados[j][10] || '').trim();
        if (cargasTxt) {
          var lista = cargasTxt.split('/').filter(function (v) { return v !== ''; });
          if (lista.length) cargaNum = Number(lista[lista.length - 1]) || cargaNum;
        }
        if (cargaNum <= 0) continue;
        var chaveEx = codR + '|' + exNome;
        if (!cargasPorExercicio[chaveEx]) cargasPorExercicio[chaveEx] = [];
        cargasPorExercicio[chaveEx].push({ ms: ms, carga: cargaNum, data: dataTxt });
      }
    }

    var adesao = relatorioAdesao(alunos,treinosPorAluno);
    if (!adesao.ok) throw Error(adesao.erro);
    var carteira = adesao.alunos;
    var listaRisco = carteira.filter(function(a){return a.status !== 'Ativo';});
    var listaSemTreinar = carteira.filter(function(a){return a.diasSemTreinar < 0 || a.diasSemTreinar >= 7;});

    // ===== RETENCAO 3: reavaliacoes vencidas (90+ dias) =====
    var ultimaAvalPorAluno = {};
    var shAval = planilha().getSheetByName('Avaliacoes');
    if (shAval && shAval.getLastRow() >= 2) {
      var dadosAval = shAval.getRange(2, 1, shAval.getLastRow() - 1, 2).getValues();
      for (var k = 0; k < dadosAval.length; k++) {
        var codA = normCodigo(dadosAval[k][0]);
        if (!codA) continue;
        var msA = dataParaMs(normData(fmtData(dadosAval[k][1])));
        if (!msA) continue;
        if (!ultimaAvalPorAluno[codA] || msA > ultimaAvalPorAluno[codA]) {
          ultimaAvalPorAluno[codA] = msA;
        }
      }
    }
    var reavaliacoesVencidas = 0;
    var listaReavaliacao = [];
    for (var r = 0; r < codigosAtivos.length; r++) {
      var cAt = codigosAtivos[r];
      var ultAval = ultimaAvalPorAluno[cAt] || 0;
      var diasAval = ultAval > 0 ? Math.floor((hojeMs - ultAval) / 86400000) : null;
      if (diasAval !== null && diasAval < 90) continue;
      reavaliacoesVencidas++;
      listaReavaliacao.push({
        codigo: mapaAlunos[cAt].codigo,
        nome: mapaAlunos[cAt].nome,
        dias: diasAval
      });
    }

    // ===== CRESCIMENTO 1: novos alunos no mes =====
    var listaNovos = alunos.filter(function(a) {
      var inicio = dataParaMs(normData(fmtData(a.inicio)));
      return inicio && inicio >= inicioMesMs;
    }).map(function(a) { return {codigo:a.codigo,nome:a.nome,inicio:a.inicio}; });

    // ===== CRESCIMENTO 2: taxa de adesao da carteira =====
    var treinaramSemana = carteira.filter(function(a){return a.treinosSemana > 0;}).length;
    var taxaAdesao = codigosAtivos.length > 0
      ? Math.round((treinaramSemana / codigosAtivos.length) * 100)
      : 0;

    // ===== QUALIDADE: carga estagnada 3+ semanas =====
    var tresSemanasMs = hojeMs - (20 * 86400000);
    var estagnados = 0;
    var listaEstagnados = [];
    Object.keys(cargasPorExercicio).forEach(function (chave) {
      var hist = cargasPorExercicio[chave];
      hist.sort(function (x, y) { return x.ms - y.ms; });
      var recentes = hist.filter(function (h) { return h.ms >= tresSemanasMs; });
      if (recentes.length < 2) return;
      var cargasDistintas = {};
      for (var q = 0; q < recentes.length; q++) {
        cargasDistintas[recentes[q].carga] = true;
      }
      if (Object.keys(cargasDistintas).length > 1) return;
      var partes = chave.split('|');
      var codE = partes[0];
      if (codigosAtivos.indexOf(codE) === -1) return;
      estagnados++;
      listaEstagnados.push({
        codigo: mapaAlunos[codE] ? mapaAlunos[codE].codigo : codE,
        nome: mapaAlunos[codE] ? mapaAlunos[codE].nome : codE,
        exercicio: partes[1],
        carga: recentes[recentes.length - 1].carga,
        sessoes: recentes.length
      });
    });

    var novosParados = 0;
    var listaNovosParados = [];
    try {
      var np = alunosNovosParados();
      if (np && np.ok) {
        novosParados = np.total;
        listaNovosParados = np.alunos;
      }
    } catch (eNp) {
      Logger.log('dashboardTreinador: alunosNovosParados falhou -> ' + mensagem(eNp));
    }

    return {
      ok: true,
      retencao: {
        emRisco: listaRisco.length,
        semTreinar7: listaSemTreinar.length,
        reavaliacoesVencidas: reavaliacoesVencidas,
        novosParados: novosParados
      },
      crescimento: {
        novosMes: listaNovos.length,
        taxaAdesao: taxaAdesao,
        treinaramSemana: treinaramSemana,
        totalAtivos: codigosAtivos.length
      },
      qualidade: {
        estagnados: estagnados
      },
      listas: {
        reavaliacao: listaReavaliacao,
        estagnados: listaEstagnados,
        novosParados: listaNovosParados,
        risco: listaRisco, semTreinar: listaSemTreinar, novosMes: listaNovos, carteira: carteira
      }
    };
  } catch (err) {
    Logger.log('dashboardTreinador erro: ' + mensagem(err));
    return { ok: false, erro: mensagem(err) };
  }
}
/* =============================================================
   NOTIFICACAO DE ANIVERSARIO
   Le a data de nascimento da aba Anamnese.
   Cria notificacao no sino no dia do aniversario.
   ============================================================= */
function verificarAniversarios() { vd4ExigirContextoInterno_();
  try {
    var alunos = listarAlunos_();
    if (!alunos.length) return { ok: true, criados: 0 };

    // mapa de nascimento por codigo, vindo da Anamnese
    var nascPorAluno = {};
    var shAnam = planilha().getSheetByName('Anamnese');
    if (shAnam && shAnam.getLastRow() >= 2) {
      var dadosAnam = shAnam.getRange(2, 1, shAnam.getLastRow() - 1, 6).getValues();
      for (var i = 0; i < dadosAnam.length; i++) {
        var codA = normCodigo(dadosAnam[i][0]);
        if (!codA) continue;
        var nasc = normDataNascimento(dadosAnam[i][5]);
        if (nasc) nascPorAluno[codA] = nasc;
      }
    }

    var hojeMs = dataParaMs(hoje());
    var hojeDia = Number(hoje().split('/')[0]);
    var hojeMes = Number(hoje().split('/')[1]);
    var criados = 0;

    for (var a = 0; a < alunos.length; a++) {
      var al = alunos[a];
      var st = String(al.status || '').trim().toLowerCase();
      var ehAtivo = (st === 'ativo' || st === '' || st.indexOf('ativo') === 0);
      if (!ehAtivo) continue;

      var codAl = normCodigo(al.codigo);
      var nasc = nascPorAluno[codAl];
      if (!nasc) continue;

      var partes = nasc.split('/');
      if (partes.length !== 3) continue;
      var diaNasc = Number(partes[0]);
      var mesNasc = Number(partes[1]);
      var anoNasc = Number(partes[2]);
      if (diaNasc !== hojeDia || mesNasc !== hojeMes) continue;

      var idade = new Date().getFullYear() - anoNasc;
      var chave = 'aniv:' + codAl + ':' + new Date().getFullYear();
      if (jaNotificado(chave)) continue;

      var msg = idade > 0
        ? 'Hoje é aniversário de ' + al.nome + ' — ' + idade + ' anos.'
        : 'Hoje é aniversário de ' + al.nome + '.';
      registrarNotificacao('aniversario', al.codigo, al.nome, msg);
      marcarNotificado(chave);
      criados++;
    }

    Logger.log('verificarAniversarios: ' + criados + ' notificacao(oes) criada(s).');
    return { ok: true, criados: criados };
  } catch (err) {
    Logger.log('verificarAniversarios erro: ' + mensagem(err));
    return { ok: false, erro: mensagem(err) };
  }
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
function atualizarAvaliacao_(dados) {
  try {
    Object.keys(dados || {}).forEach(function(k){if (/^(circ_|dobra_)/.test(k)) dados[k] = vdMedidaNumerica_(dados[k]);});
    if (!dados || !dados.codigo) {
      return { ok: false, erro: 'Código do aluno não informado.' };
    }
    if (!dados.timestamp) {
      return { ok: false, erro: 'Avaliação não identificada.' };
    }
    var ss = SpreadsheetApp.openById(ID_PLANILHA);
    var aba = ss.getSheetByName('Avaliacoes');
    if (!aba) return { ok: false, erro: 'Aba Avaliacoes não encontrada.' };

    var ult = aba.getLastRow();
    if (ult < 2) return { ok: false, erro: 'Nenhuma avaliação registrada.' };

    var dadosAba = aba.getRange(2, 1, ult - 1, 33).getValues();
    var linhaAlvo = -1;
    var alvoCod = normCodigo(dados.codigo);
    var alvoTs = String(dados.timestamp).trim();

    for (var i = 0; i < dadosAba.length; i++) {
      var codLinha = normCodigo(dadosAba[i][0]);
      var tsLinha = String(dadosAba[i][32]).trim();
      if (codLinha === alvoCod && tsLinha === alvoTs) {
        linhaAlvo = i + 2;
        break;
      }
    }

    if (linhaAlvo === -1) {
      return { ok: false, erro: 'Avaliação não encontrada. Recarregue a tela.' };
    }

    var peso = Number(dados.peso) || 0;
    var altura = Number(dados.altura) || 0;
    var idade = Number(dados.idade) || '';
    var sexo = dados.sexo || '';
    var metodo = dados.metodo === 'importada' ? 'importada' : (dados.metodo === 'bioimpedancia' ? 'bioimpedancia' : 'dobras');

    var somaDobras = '';
    var densidade = '';
    var percentual = 0;

    if (metodo === 'dobras') {
      var d = {
        peitoral: Number(dados.dobra_peitoral) || 0,
        axilar: Number(dados.dobra_axilar) || 0,
        triceps: Number(dados.dobra_triceps) || 0,
        subescapular: Number(dados.dobra_subescapular) || 0,
        abdominal: Number(dados.dobra_abdominal) || 0,
        suprailiaca: Number(dados.dobra_suprailiaca) || 0,
        coxa: Number(dados.dobra_coxa) || 0
      };
      var calc = calcularJacksonPollock7(d, idade, sexo);
      somaDobras = calc.soma;
      densidade = calc.densidade;
      percentual = calc.percentual;
    } else {
      percentual = Number(dados.percentual_gordura) || 0;
    }

    var massaMagra = peso > 0 ? Math.round(peso * (1 - percentual / 100) * 100) / 100 : '';
    var imc = (peso > 0 && altura > 0)
      ? Math.round((peso / Math.pow(altura / 100, 2)) * 100) / 100
      : '';

    var nova = [
      dados.codigo,
      vd10Data_(dados.data) || Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'dd/MM/yyyy'),
      metodo,
      idade, sexo, peso, altura,
      vdMedidaNumerica_(dados.dobra_peitoral), vdMedidaNumerica_(dados.dobra_axilar), vdMedidaNumerica_(dados.dobra_triceps),
      vdMedidaNumerica_(dados.dobra_subescapular), vdMedidaNumerica_(dados.dobra_abdominal),
      vdMedidaNumerica_(dados.dobra_suprailiaca), vdMedidaNumerica_(dados.dobra_coxa),
      somaDobras, densidade, percentual, massaMagra, imc,
      vdMedidaNumerica_(dados.circ_pescoco), vdMedidaNumerica_(dados.circ_ombros), vdMedidaNumerica_(dados.circ_torax),
      vdMedidaNumerica_(dados.circ_braco_esq), vdMedidaNumerica_(dados.circ_braco_dir),
      vdMedidaNumerica_(dados.circ_cintura), vdMedidaNumerica_(dados.circ_abdomen), vdMedidaNumerica_(dados.circ_quadril),
      vdMedidaNumerica_(dados.circ_coxa_esq), vdMedidaNumerica_(dados.circ_coxa_dir),
      vdMedidaNumerica_(dados.circ_panturrilha_esq), vdMedidaNumerica_(dados.circ_panturrilha_dir),
      dados.observacoes || '',
      Number(alvoTs)
    ];

    var postura39 = vd39ValidatePostura_(dados.postura);
    var extras = vd104Colunas_(aba,dados);
    aba.getRange(linhaAlvo,8,1,24).setNumberFormat("0.##");
    aba.getRange(linhaAlvo,34,1,6).setNumberFormat("0.##");
    if(Object.prototype.hasOwnProperty.call(dados,"postura")){vd39PostColumn_(aba);extras.push(postura39);}
    aba.getRange(linhaAlvo, 1, 1, 33+extras.length).setValues([nova.concat(extras)]);

    return {
      ok: true,
      atualizado: true,
      percentual: percentual,
      massaMagra: massaMagra,
      imc: imc,
      somaDobras: somaDobras
    };
  } catch (e) {
    Logger.log('atualizarAvaliacao erro: ' + e.message);
    return { ok: false, erro: e.message };
  }
}

function excluirAvaliacao_(dados) {
  try {
    if (!dados || !dados.codigo) {
      return { ok: false, erro: 'Código do aluno não informado.' };
    }
    if (!dados.timestamp) {
      return { ok: false, erro: 'Avaliação não identificada.' };
    }
    var ss = SpreadsheetApp.openById(ID_PLANILHA);
    var aba = ss.getSheetByName('Avaliacoes');
    if (!aba) return { ok: false, erro: 'Aba Avaliacoes não encontrada.' };

    var ult = aba.getLastRow();
    if (ult < 2) return { ok: false, erro: 'Nenhuma avaliação registrada.' };

    var dadosAba = aba.getRange(2, 1, ult - 1, 33).getValues();
    var alvoCod = normCodigo(dados.codigo);
    var alvoTs = String(dados.timestamp).trim();

    for (var i = 0; i < dadosAba.length; i++) {
      var codLinha = normCodigo(dadosAba[i][0]);
      var tsLinha = String(dadosAba[i][32]).trim();
      if (codLinha === alvoCod && tsLinha === alvoTs) {
        aba.deleteRow(i + 2);
        return { ok: true, excluido: true };
      }
    }

    return { ok: false, erro: 'Avaliação não encontrada. Recarregue a tela.' };
  } catch (e) {
    Logger.log('excluirAvaliacao erro: ' + e.message);
    return { ok: false, erro: e.message };
  }
}
/* =============================================================
   ALUNOS NOVOS SEM TREINAR
   Novo = cadastrado nos ultimos 30 dias.
   Parado = passou de 5 dias sem nenhum treino.
   ============================================================= */
var DIAS_NOVO = 30;
var DIAS_NOVO_PARADO = 5;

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
function gerarMensagemEntrega(codigo) { vd4ExigirContextoInterno_();
  try {
    var aluno = acharAluno_(codigo);
    if (!aluno) return { ok: false, erro: 'Aluno nao encontrado.' };

    var url = ScriptApp.getService().getUrl();
    if (!url) {
      return { ok: false, erro: 'O app precisa estar publicado como aplicativo da web.' };
    }

    var linkApp = url;
    var primeiroNome = String(aluno.nome || '').split(' ')[0];

    var msg = 'Fala, ' + primeiroNome + '! Seu treino esta pronto.\n\n' +
      'Acesse o app por este link:\n' + linkApp + '\n\n' +
      'Seu codigo de acesso: ' + aluno.codigo + '\n\n' +
      'Ao abrir, toque em SOU ALUNO e digite o codigo. ' +
      'Guarde este link nos favoritos — e por ele que voce acessa seu treino todos os dias.';

    var wpp = vd4814Telefone_(aluno.whatsapp,false).replace(/^\+/, '');

    return {
      ok: true,
      codigo: aluno.codigo,
      nome: aluno.nome,
      linkApp: linkApp,
      mensagem: msg,
      whatsapp: wpp,
      waLink: wpp ? ('https://wa.me/' + wpp + '?text=' + encodeURIComponent(msg)) : ''
    };
  } catch (err) {
    Logger.log('gerarMensagemEntrega erro: ' + mensagem(err));
    return { ok: false, erro: mensagem(err) };
  }
}
/* =============================================================
   CATALOGO DE PRESCRICOES
   Aba "Catalogo": id | categoria | problema | tratamento | timestamp
   ============================================================= */
var ABA_CATALOGO = 'Catalogo';

function abaCatalogo() { vd4ExigirContextoInterno_();
  var livro = planilha();
  var s = livro.getSheetByName(ABA_CATALOGO);
  if (!s) {
    s = livro.insertSheet(ABA_CATALOGO);
    s.getRange(1, 1, 1, 5).setValues([
      ['id', 'categoria', 'problema', 'tratamento', 'timestamp']
    ]);
    s.getRange(1, 1, 1, 5)
      .setFontWeight('bold')
      .setBackground('#FFC93C')
      .setFontColor('#070707');
    s.setFrozenRows(1);
    s.setColumnWidth(1, 90);
    s.setColumnWidth(2, 150);
    s.setColumnWidth(3, 320);
    s.setColumnWidth(4, 520);
    s.setColumnWidth(5, 120);
  }
  return s;
}

function listarCatalogo() { vd4ExigirContextoInterno_();
  try {
    var s = abaCatalogo();
    var ult = s.getLastRow();
    if (ult < 2) return { ok: true, itens: [] };
    var dados = s.getRange(2, 1, ult - 1, 5).getValues();
    var lista = [];
    for (var i = 0; i < dados.length; i++) {
      var r = dados[i];
      if (!texto(r[2])) continue;
      lista.push({
        id: texto(r[0]),
        categoria: texto(r[1]),
        problema: texto(r[2]),
        tratamento: texto(r[3]),
        timestamp: Number(r[4]) || 0
      });
    }
    lista.sort(function (a, b) {
      if (a.categoria !== b.categoria) return a.categoria.localeCompare(b.categoria, 'pt-BR');
      return a.problema.localeCompare(b.problema, 'pt-BR');
    });
    return { ok: true, itens: lista, total: lista.length };
  } catch (err) {
    Logger.log('listarCatalogo erro: ' + mensagem(err));
    return { ok: false, erro: mensagem(err) };
  }
}

function salvarCatalogo(d) { vd4ExigirContextoInterno_();
  try {
    var s = abaCatalogo();
    var categoria = texto(d.categoria);
    var problema = texto(d.problema);
    var tratamento = texto(d.tratamento);
    if (!categoria) throw new Error('Informe a categoria.');
    if (!problema) throw new Error('Informe o problema.');
    if (!tratamento) throw new Error('Informe o tratamento.');

    var id = texto(d.id);
    var ult = s.getLastRow();
    var agora = new Date().getTime();

    if (id) {
      if (ult >= 2) {
        var dados = s.getRange(2, 1, ult - 1, 5).getValues();
        for (var i = 0; i < dados.length; i++) {
          if (texto(dados[i][0]) === id) {
            s.getRange(i + 2, 1, 1, 5).setValues([
              [id, categoria, problema, tratamento, agora]
            ]);
            return { ok: true, id: id, atualizado: true };
          }
        }
      }
      throw new Error('Item nao encontrado para atualizar.');
    }

    var novoId = 'CAT' + agora + Math.floor(Math.random() * 1000);
    s.appendRow([novoId, categoria, problema, tratamento, agora]);
    return { ok: true, id: novoId, atualizado: false };
  } catch (err) {
    Logger.log('salvarCatalogo erro: ' + mensagem(err));
    return { ok: false, erro: mensagem(err) };
  }
}

function excluirCatalogo(d) { vd4ExigirContextoInterno_();
  try {
    var id = texto(d.id);
    if (!id) throw new Error('Informe o id do item.');
    var s = abaCatalogo();
    var ult = s.getLastRow();
    if (ult < 2) throw new Error('Catalogo vazio.');
    var dados = s.getRange(2, 1, ult - 1, 1).getValues();
    for (var i = dados.length - 1; i >= 0; i--) {
      if (texto(dados[i][0]) === id) {
        s.deleteRow(i + 2);
        return { ok: true, removido: id };
      }
    }
    throw new Error('Item nao encontrado.');
  } catch (err) {
    Logger.log('excluirCatalogo erro: ' + mensagem(err));
    return { ok: false, erro: mensagem(err) };
  }
}

function popularCatalogoInicial() { vd4ExigirContextoInterno_();
  try {
    var s = abaCatalogo();
    if (s.getLastRow() >= 2) {
      return { ok: true, jaExistia: true, mensagem: 'Catalogo ja tem itens. Nada foi adicionado.' };
    }
    var itens = [
      ['Musculação', 'Sarcopenia e perda de massa muscular após os 40 anos', 'Treino resistido progressivo 2-3x/sem, 8-12 reps, 60-75% 1RM, 3-4 séries por grupo muscular. Priorizar agachamento, terra, supino e remada. Progressão de carga a cada 2 semanas. Proteína 1,6 g/kg/dia.'],
      ['Musculação', 'Osteoporose e osteopenia em mulheres pós-menopausa', 'Treino resistido progressivo com cargas altas (70-85% 1RM), 2-3x/sem. Incluir exercícios de impacto (saltos leves, step) e carga axial (agachamento, terra, desenvolvimento). Evitar flexão de coluna com carga em casos graves.'],
      ['Musculação', 'Obesidade sarcopênica', 'Treino resistido 3x/sem em circuito (8-10 exercícios, 2-3 séries, 12-15 reps, 60s descanso) + 150 min/semana de aeróbio moderado. Déficit calórico moderado com proteína alta (1,6-2,0 g/kg).'],
      ['Musculação', 'Diabetes tipo 2 e resistência à insulina', 'Treino resistido 2-3x/sem, 8-12 reps, multiarticulares. Adicionar 3 min de caminhada leve após cada refeição. Evitar treino em jejum prolongado em usuários de insulina.'],
      ['Musculação', 'Hipertensão arterial controlada', 'Treino resistido moderado 2-3x/sem, 10-15 reps, 50-70% 1RM, sem apneia (evitar Valsalva). Aeróbio 150 min/sem. Monitorar PA antes e após. Evitar cargas máximas em hipertensão não controlada.'],
      ['Musculação', 'Dor lombar crônica inespecífica', 'Treino resistido de tronco e quadril 2-3x/sem: prancha, ponte de glúteo, remada curvada, terra com técnica. Progressão gradual. Exercício é primeira linha; repouso é contraindicado.'],
      ['Funcional', 'Perda de equilíbrio e risco de queda em idosos', 'Treino funcional 3x/sem: agachamento para cadeira, step-up, marcha com obstáculos, apoio unipodal progressivo (olhos abertos → fechados → superfície instável). 3 séries de 30-45s.'],
      ['Funcional', 'Rigidez de quadril e tornozelo por sedentarismo', 'Mobilidade diária 10 min: mobilização de tornozelo na parede (3x10), agachamento profundo sustentado (3x30s), 90/90 de quadril (3x8 cada lado), alongamento de flexor de quadril (3x30s).'],
      ['Funcional', 'Desequilíbrio muscular por postura sentada prolongada', 'Treino corretivo 3x/sem: glúteo médio (monster walk 3x15), remada com elástico (3x15), face pull (3x15), alongamento de peitoral na porta (3x30s). Pausa ativa de 5 min a cada 60 min sentado.'],
      ['Funcional', 'Core fraco e instabilidade lombopélvica', 'Treino de core anti-movimento 3x/sem: prancha frontal (3x30-60s), prancha lateral (3x20-40s), dead bug (3x10), pallof press (3x12). Progressão por tempo e instabilidade.'],
      ['Funcional', 'Mobilidade torácica limitada e ombro rígido', 'Mobilidade torácica 3x/sem: rotação torácica em quatro apoios (3x8 cada lado), foam roller em extensão torácica (3x10), alongamento de peitoral em 90/90 (3x30s), rotação externa com elástico (3x15).'],
      ['Funcional', 'Sedentarismo com baixa capacidade cardiorrespiratória', 'Progressão de caminhada: semana 1-2 15 min/dia, semana 3-4 25 min/dia, semana 5-6 35 min/dia, semana 7+ 45 min/dia. Intensidade 5-6 de 10. Adicionar 2x/sem de força após semana 4.'],
      ['Preparação Física', 'Risco de lesão de LCA em esportes com salto e mudança de direção', 'Programa neuromuscular tipo FIFA 11+ 2-3x/sem, mínimo 20 min: controle de aterrissagem (drop jump 3x6), agachamento nórdico (3x5-8), equilíbrio unipodal, mudanças de direção controladas. Reduz lesão de LCA em 30-70%.'],
      ['Preparação Física', 'Entorse de tornozelo recorrente', 'Treino proprioceptivo 3x/sem: apoio unipodal em disco instável (3x30s), saltos unipodais com aterrissagem estável (3x8), hop test em Y (3x6 cada direção), fibulares com elástico (3x15). Reduz recidiva de 30-60%.'],
      ['Preparação Física', 'Tendinopatia patelar em saltadores', 'Fase 1: isométrico de extensora a 60° (5x45s a 70% CVM, 2x/dia). Fase 2: nórdico e extensora excêntrica (3x8, 3x/sem). Fase 3: HSR (4x6 a 80% 1RM, 3x/sem).'],
      ['Preparação Física', 'Baixo desempenho em potência e velocidade', 'Treino de potência 2x/sem: agachamento com salto (3x5 a 30-40% 1RM), arremesso de medicine ball (3x6), sprint 10-20 m (4-6 reps), pliometria progressiva (drop jump 3x5). Volume baixo, qualidade alta.'],
      ['Preparação Física', 'Lesão de isquiotibiais em corredores e futebolistas', 'Fortalecimento excêntrico 2x/sem: agachamento nórdico (3x5, progredir para 3x8), stiff unilateral (3x8), ponte de glúteo unilateral (3x10). Nórdico reduz lesão primária e recidiva.'],
      ['Preparação Física', 'Falta de base aeróbia em atletas amadores', 'Base aeróbia 3x/sem: corrida contínua 30-40 min em zona 2, 1x/sem intervalado 4x4 min com 3 min de recuperação. Progressão de volume de 10% por semana.'],
      ['Fisioterapêutico', 'Síndrome do impacto subacromial / manguito rotador', 'Fortalecimento do manguito e escápula 3x/sem: rotação externa com elástico (3x15), rotação interna (3x15), face pull (3x15), serrátil na parede (3x12), elevação no plano da escápula (3x12).'],
      ['Fisioterapêutico', 'Epicondilite lateral (cotovelo de tenista)', 'Protocolo de Tyler 3x/sem: extensão de punho excêntrica com peso (3x15, 2s subida e 4s descida), progressão semanal. Fortalecimento de supinadores e preensão. Carga é o tratamento.'],
      ['Fisioterapêutico', 'Fascite plantar', 'Protocolo de Rathleff 3x/sem: elevação de calcanhar em degrau com toalha sob dedos (3x12, progressão para carga em mochila), 3s subida e 3s descida. Alongamento para alívio sintomático.'],
      ['Fisioterapêutico', 'Síndrome da dor patelofemoral', 'Fortalecimento de quadril e quadríceps 3x/sem: agachamento em parede (3x30s), step-down controlado (3x8), abdução de quadril com elástico (3x15), leg press em amplitude parcial indolor (3x12).'],
      ['Fisioterapêutico', 'Osteoartrite de joelho', 'Exercício terapêutico 3x/sem: fortalecimento de quadríceps e glúteos (leg press, cadeira extensora em amplitude indolor, ponte), 2-3 séries de 10-15 reps. Combinar com controle de peso e caminhada.'],
      ['Fisioterapêutico', 'Cervicalgia e cefaleia tensional por uso de tela', 'Fortalecimento cervical profundo e escapular 3x/sem: retração cervical em decúbito (3x10 com 5s), elevação de ombro com elástico (3x15), remada baixa (3x12), alongamento de trapézio superior (3x30s).'],
      ['Fisioterapêutico', 'Escoliose idiopática do adolescente (curva 10° a 45°)', 'Exercícios específicos (PSSE/Schroth) 3-5x/sem, 30-45 min: respiração rotacional, alongamento ativo do lado côncavo, fortalecimento do lado convexo, correção tridimensional com espelho. Curvas >25°: colete + ortopedia. NÃO usar carga axial pesada ou torção forçada.'],
      ['Fisioterapêutico', 'Hérnia de disco cervical (C5-C6 e C6-C7)', 'Fase aguda: repouso relativo em neutro, isométricos cervicais neutros (3x10 com 5s). Reabilitação: retração em decúbito (3x10), remada baixa (3x12), face pull (3x15). Evitar agachamento barra alta, desenvolvimento e extensão com carga.'],
      ['Fisioterapêutico', 'Hérnia de disco torácico (T11-T12 mais comum)', 'Fase aguda: mobilização suave em extensão (foam roller 3x10 sem pressão focal), respiração diafragmática (3x10). Reabilitação: extensores torácicos em decúbito ventral (3x12), serrátil (3x12), pallof press (3x12). Cuidado com compressão medular.'],
      ['Fisioterapêutico', 'Hérnia de disco lombar (L4-L5 e L5-S1)', 'Fase aguda: evitar flexão com carga, caminhadas curtas, decúbito ventral com cotovelos (McKenzie). Reabilitação (McGill Big 3): curl-up modificado (3x8 com 8s), prancha lateral (3x20-40s), bird dog (3x8 cada lado). Evitar terra, agachamento profundo e remada curvada.'],
      ['Fisioterapêutico', 'Hérnia de disco sacral / síndrome da cauda equina', 'BANDEIRA VERMELHA ABSOLUTA: anestesia em sela, incontinência urinária/fecal, retenção, perda de força bilateral súbita. NENHUM exercício prescrito. Encaminhamento para PRONTO-SOCORRO IMEDIATO (janela 24-48h).'],
      ['Fisioterapêutico', 'Estenose de canal lombar', 'Exercício 3x/sem com foco em flexão: bike ergométrica (20-30 min), esteira inclinada com apoio, agachamento parcial, pontes e dead bug. Evitar extensão lombar forçada e caminhada plana prolongada sem pausa.']
    ];
    var agora = new Date().getTime();
    var linhas = itens.map(function (it, i) {
      return ['CAT' + (agora + i), it[0], it[1], it[2], agora];
    });
    s.getRange(2, 1, linhas.length, 5).setValues(linhas);
    return { ok: true, adicionados: linhas.length };
  } catch (err) {
    Logger.log('popularCatalogoInicial erro: ' + mensagem(err));
    return { ok: false, erro: mensagem(err) };
  }
}
/* =============================================================
   SINCRONIZAR CATALOGO
   Adiciona apenas as condicoes que ainda nao existem.
   Preserva tudo que ja foi cadastrado ou editado manualmente.
   Compara pelo texto do problema (sem diferenciar maiusculas).
   ============================================================= */
function sincronizarCatalogo() { vd4ExigirContextoInterno_();
  try {
    var s = abaCatalogo();
    var ult = s.getLastRow();
    var existentes = {};

    if (ult >= 2) {
      var dados = s.getRange(2, 1, ult - 1, 3).getValues();
      for (var i = 0; i < dados.length; i++) {
        var p = texto(dados[i][2]);
        if (p) existentes[p.toLowerCase().trim()] = true;
      }
    }

    var base = CATALOGO_BASE();
    var agora = new Date().getTime();
    var novos = [];

    for (var j = 0; j < base.length; j++) {
      var chave = base[j][1].toLowerCase().trim();
      if (!existentes[chave]) {
        novos.push(['CAT' + (agora + j), base[j][0], base[j][1], base[j][2], agora]);
      }
    }

    if (!novos.length) {
      return {
        ok: true,
        adicionados: 0,
        jaTinha: Object.keys(existentes).length,
        mensagem: 'Catalogo ja estava completo. Nada foi adicionado.'
      };
    }

    var linhaInicio = Math.max(s.getLastRow() + 1, 2);
    s.getRange(linhaInicio, 1, novos.length, 5).setValues(novos);

    return {
      ok: true,
      adicionados: novos.length,
      jaTinha: Object.keys(existentes).length,
      mensagem: novos.length + ' condicoes adicionadas.'
    };
  } catch (err) {
    Logger.log('sincronizarCatalogo erro: ' + mensagem(err));
    return { ok: false, erro: mensagem(err) };
  }
}

function CATALOGO_BASE() { vd4ExigirContextoInterno_();
  return [
    ['Musculação', 'Sarcopenia e perda de massa muscular após os 40 anos', 'Treino resistido progressivo 2-3x/sem, 8-12 reps, 60-75% 1RM, 3-4 séries por grupo muscular. Priorizar agachamento, terra, supino e remada. Progressão de carga a cada 2 semanas. Proteína 1,6 g/kg/dia.'],
    ['Musculação', 'Osteoporose e osteopenia em mulheres pós-menopausa', 'Treino resistido progressivo com cargas altas (70-85% 1RM), 2-3x/sem. Incluir exercícios de impacto (saltos leves, step) e carga axial (agachamento, terra, desenvolvimento). Evitar flexão de coluna com carga em casos graves.'],
    ['Musculação', 'Obesidade sarcopênica', 'Treino resistido 3x/sem em circuito (8-10 exercícios, 2-3 séries, 12-15 reps, 60s descanso) + 150 min/semana de aeróbio moderado. Déficit calórico moderado com proteína alta (1,6-2,0 g/kg).'],
    ['Musculação', 'Diabetes tipo 2 e resistência à insulina', 'Treino resistido 2-3x/sem, 8-12 reps, multiarticulares. Adicionar 3 min de caminhada leve após cada refeição. Evitar treino em jejum prolongado em usuários de insulina.'],
    ['Musculação', 'Hipertensão arterial controlada', 'Treino resistido moderado 2-3x/sem, 10-15 reps, 50-70% 1RM, sem apneia (evitar Valsalva). Aeróbio 150 min/sem. Monitorar PA antes e após. Evitar cargas máximas em hipertensão não controlada.'],
    ['Musculação', 'Dor lombar crônica inespecífica', 'Treino resistido de tronco e quadril 2-3x/sem: prancha, ponte de glúteo, remada curvada, terra com técnica. Progressão gradual. Exercício é primeira linha; repouso é contraindicado.'],
    ['Funcional', 'Perda de equilíbrio e risco de queda em idosos', 'Treino funcional 3x/sem: agachamento para cadeira, step-up, marcha com obstáculos, apoio unipodal progressivo (olhos abertos → fechados → superfície instável). 3 séries de 30-45s.'],
    ['Funcional', 'Rigidez de quadril e tornozelo por sedentarismo', 'Mobilidade diária 10 min: mobilização de tornozelo na parede (3x10), agachamento profundo sustentado (3x30s), 90/90 de quadril (3x8 cada lado), alongamento de flexor de quadril (3x30s).'],
    ['Funcional', 'Desequilíbrio muscular por postura sentada prolongada', 'Treino corretivo 3x/sem: glúteo médio (monster walk 3x15), remada com elástico (3x15), face pull (3x15), alongamento de peitoral na porta (3x30s). Pausa ativa de 5 min a cada 60 min sentado.'],
    ['Funcional', 'Core fraco e instabilidade lombopélvica', 'Treino de core anti-movimento 3x/sem: prancha frontal (3x30-60s), prancha lateral (3x20-40s), dead bug (3x10), pallof press (3x12). Progressão por tempo e instabilidade.'],
    ['Funcional', 'Mobilidade torácica limitada e ombro rígido', 'Mobilidade torácica 3x/sem: rotação torácica em quatro apoios (3x8 cada lado), foam roller em extensão torácica (3x10), alongamento de peitoral em 90/90 (3x30s), rotação externa com elástico (3x15).'],
    ['Funcional', 'Sedentarismo com baixa capacidade cardiorrespiratória', 'Progressão de caminhada: semana 1-2 15 min/dia, semana 3-4 25 min/dia, semana 5-6 35 min/dia, semana 7+ 45 min/dia. Intensidade 5-6 de 10. Adicionar 2x/sem de força após semana 4.'],
    ['Preparação Física', 'Risco de lesão de LCA em esportes com salto e mudança de direção', 'Programa neuromuscular tipo FIFA 11+ 2-3x/sem, mínimo 20 min: controle de aterrissagem (drop jump 3x6), agachamento nórdico (3x5-8), equilíbrio unipodal, mudanças de direção controladas. Reduz lesão de LCA em 30-70%.'],
    ['Preparação Física', 'Entorse de tornozelo recorrente', 'Treino proprioceptivo 3x/sem: apoio unipodal em disco instável (3x30s), saltos unipodais com aterrissagem estável (3x8), hop test em Y (3x6 cada direção), fibulares com elástico (3x15). Reduz recidiva de 30-60%.'],
    ['Preparação Física', 'Tendinopatia patelar em saltadores', 'Fase 1: isométrico de extensora a 60° (5x45s a 70% CVM, 2x/dia). Fase 2: nórdico e extensora excêntrica (3x8, 3x/sem). Fase 3: HSR (4x6 a 80% 1RM, 3x/sem).'],
    ['Preparação Física', 'Baixo desempenho em potência e velocidade', 'Treino de potência 2x/sem: agachamento com salto (3x5 a 30-40% 1RM), arremesso de medicine ball (3x6), sprint 10-20 m (4-6 reps), pliometria progressiva (drop jump 3x5). Volume baixo, qualidade alta.'],
    ['Preparação Física', 'Lesão de isquiotibiais em corredores e futebolistas', 'Fortalecimento excêntrico 2x/sem: agachamento nórdico (3x5, progredir para 3x8), stiff unilateral (3x8), ponte de glúteo unilateral (3x10). Nórdico reduz lesão primária e recidiva.'],
    ['Preparação Física', 'Falta de base aeróbia em atletas amadores', 'Base aeróbia 3x/sem: corrida contínua 30-40 min em zona 2, 1x/sem intervalado 4x4 min com 3 min de recuperação. Progressão de volume de 10% por semana.'],
    ['Fisioterapêutico', 'Síndrome do impacto subacromial / manguito rotador', 'Fortalecimento do manguito e escápula 3x/sem: rotação externa com elástico (3x15), rotação interna (3x15), face pull (3x15), serrátil na parede (3x12), elevação no plano da escápula (3x12).'],
    ['Fisioterapêutico', 'Epicondilite lateral (cotovelo de tenista)', 'Protocolo de Tyler 3x/sem: extensão de punho excêntrica com peso (3x15, 2s subida e 4s descida), progressão semanal. Fortalecimento de supinadores e preensão. Carga é o tratamento.'],
    ['Fisioterapêutico', 'Fascite plantar', 'Protocolo de Rathleff 3x/sem: elevação de calcanhar em degrau com toalha sob dedos (3x12, progressão para carga em mochila), 3s subida e 3s descida. Alongamento para alívio sintomático.'],
    ['Fisioterapêutico', 'Síndrome da dor patelofemoral', 'Fortalecimento de quadril e quadríceps 3x/sem: agachamento em parede (3x30s), step-down controlado (3x8), abdução de quadril com elástico (3x15), leg press em amplitude parcial indolor (3x12).'],
    ['Fisioterapêutico', 'Osteoartrite de joelho', 'Exercício terapêutico 3x/sem: fortalecimento de quadríceps e glúteos (leg press, cadeira extensora em amplitude indolor, ponte), 2-3 séries de 10-15 reps. Combinar com controle de peso e caminhada.'],
    ['Fisioterapêutico', 'Cervicalgia e cefaleia tensional por uso de tela', 'Fortalecimento cervical profundo e escapular 3x/sem: retração cervical em decúbito (3x10 com 5s), elevação de ombro com elástico (3x15), remada baixa (3x12), alongamento de trapézio superior (3x30s).'],
    ['Fisioterapêutico', 'Escoliose idiopática do adolescente (curva 10° a 45°)', 'Exercícios específicos (PSSE/Schroth) 3-5x/sem, 30-45 min: respiração rotacional, alongamento ativo do lado côncavo, fortalecimento do lado convexo, correção tridimensional com espelho. Curvas >25°: colete + ortopedia. NÃO usar carga axial pesada ou torção forçada.'],
    ['Fisioterapêutico', 'Hérnia de disco cervical (C5-C6 e C6-C7)', 'Fase aguda: repouso relativo em neutro, isométricos cervicais neutros (3x10 com 5s). Reabilitação: retração em decúbito (3x10), remada baixa (3x12), face pull (3x15). Evitar agachamento barra alta, desenvolvimento e extensão com carga.'],
    ['Fisioterapêutico', 'Hérnia de disco torácico (T11-T12 mais comum)', 'Fase aguda: mobilização suave em extensão (foam roller 3x10 sem pressão focal), respiração diafragmática (3x10). Reabilitação: extensores torácicos em decúbito ventral (3x12), serrátil (3x12), pallof press (3x12). Cuidado com compressão medular.'],
    ['Fisioterapêutico', 'Hérnia de disco lombar (L4-L5 e L5-S1)', 'Fase aguda: evitar flexão com carga, caminhadas curtas, decúbito ventral com cotovelos (McKenzie). Reabilitação (McGill Big 3): curl-up modificado (3x8 com 8s), prancha lateral (3x20-40s), bird dog (3x8 cada lado). Evitar terra, agachamento profundo e remada curvada.'],
    ['Fisioterapêutico', 'Hérnia de disco sacral / síndrome da cauda equina', 'BANDEIRA VERMELHA ABSOLUTA: anestesia em sela, incontinência urinária/fecal, retenção, perda de força bilateral súbita. NENHUM exercício prescrito. Encaminhamento para PRONTO-SOCORRO IMEDIATO (janela 24-48h).'],
    ['Fisioterapêutico', 'Estenose de canal lombar', 'Exercício 3x/sem com foco em flexão: bike ergométrica (20-30 min), esteira inclinada com apoio, agachamento parcial, pontes e dead bug. Evitar extensão lombar forçada e caminhada plana prolongada sem pausa.']
  ];
}
/* =============================================================
   LISTAR EXERCICIOS CADASTRADOS
   Le a aba Exercicios e devolve nomes + video para autocomplete
   ============================================================= */

/* =============================================================
   CADASTRO SEGURO DE EXERCICIOS — V.DIAS
   ============================================================= */
function normalizarNomeGrupoVD_(valor) {
  return String(valor || '').trim().toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

function garantirGrupoMuscularNaLista(nomeGrupo) { vd4ExigirContextoInterno_();
  var nome = String(nomeGrupo || '').trim();
  if (!nome) throw new Error('Informe o grupo muscular.');
  var sh = planilha().getSheetByName('Exercicios');
  if (!sh) throw new Error('Aba Exercicios não encontrada.');
  var regra = sh.getRange('C3').getDataValidation();
  if (!regra || regra.getCriteriaType() !== SpreadsheetApp.DataValidationCriteria.VALUE_IN_LIST) {
    throw new Error('A lista suspensa da célula Exercicios!C3 precisa ser do tipo lista de opções.');
  }
  var valores = regra.getCriteriaValues();
  var opcoes = valores[0].slice();
  var chave = normalizarNomeGrupoVD_(nome);
  for (var i = 0; i < opcoes.length; i++) {
    if (normalizarNomeGrupoVD_(opcoes[i]) === chave) return String(opcoes[i]);
  }
  opcoes.push(nome);
  var novaRegra = SpreadsheetApp.newDataValidation()
    .requireValueInList(opcoes, valores[1] !== false)
    .setAllowInvalid(regra.getAllowInvalid())
    .build();
  var intervalo = sh.getRange(1, 3, sh.getMaxRows(), 1);
  var anteriores = intervalo.getDataValidations();
  var novas = anteriores.map(function (linha) { return [linha[0]]; });
  var alteradas = 0;
  for (var j = 0; j < anteriores.length; j++) {
    var atual = anteriores[j][0];
    if (!atual || atual.getCriteriaType() !== SpreadsheetApp.DataValidationCriteria.VALUE_IN_LIST) continue;
    var itens = atual.getCriteriaValues()[0];
    if (!Array.isArray(itens) || itens.length !== valores[0].length) continue;
    var igual = itens.every(function (item, indice) {
      return normalizarNomeGrupoVD_(item) === normalizarNomeGrupoVD_(valores[0][indice]);
    });
    if (igual) {
      novas[j][0] = novaRegra;
      alteradas++;
    }
  }
  if (!alteradas) throw new Error('Não foram encontradas células com a lista de grupos de C3.');
  try {
    intervalo.setDataValidations(novas);
  } catch (erro) {
    try { intervalo.setDataValidations(anteriores); } catch (restauracao) {
      Logger.log('Falha ao restaurar lista de grupos: ' + restauracao);
    }
    throw erro;
  }
  return nome;
}

function cadastrarNovoExercicio(d) { vd4ExigirContextoInterno_();
  var lock = LockService.getScriptLock();
  var bloqueado = false;
  try {
    exigirTreinador(d.pin);
    bloqueado = lock.tryLock(10000);
    if (!bloqueado) return { ok: false, erro: 'Outro cadastro está em andamento. Tente novamente.' };

    var nome = String(d.nome || '').trim();
    var grupo = String(d.grupo || '').trim();
    var grupoSec = String(d.grupoSec || '').trim();
    var video = String(d.video || '').trim();
    if (!nome || !grupo) return { ok: false, erro: 'Informe o nome e o grupo muscular principal.' };
    if (video && !/^https?:\/\/\S+$/i.test(video)) {
      return { ok: false, erro: 'Informe um link de vídeo válido.' };
    }
    var ss = planilha();
    var shEx = ss.getSheetByName('Exercicios');
    var shGr = ss.getSheetByName('GRUPOS');
    if (!shEx || !shGr) return { ok: false, erro: 'Abas Exercicios ou GRUPOS não encontradas.' };

    VD73_validarCabecalhos_(shEx);
    var biblioteca = VD73_bibliotecaCampos_(d);
    var chave = normalizarNomeGrupoVD_(nome);
    var ultimaEx = shEx.getLastRow();
    if (ultimaEx > 1) {
      var nomes = shEx.getRange(2, 1, ultimaEx - 1, 1).getValues();
      for (var i = 0; i < nomes.length; i++) {
        if (normalizarNomeGrupoVD_(nomes[i][0]) === chave) {
          return { ok: false, erro: 'Este exercício já está cadastrado.' };
        }
      }
    }
    var ultimaGr = shGr.getLastRow();
    if (ultimaGr > 1) {
      var nomesGr = shGr.getRange(2, 1, ultimaGr - 1, 1).getValues();
      for (var g = 0; g < nomesGr.length; g++) {
        if (normalizarNomeGrupoVD_(nomesGr[g][0]) === chave) {
          return { ok: false, erro: 'Este exercício já existe na aba GRUPOS. Confira antes de cadastrar.' };
        }
      }
    }

    var regraC3 = shEx.getRange('C3').getDataValidation();
    if (!regraC3 || regraC3.getCriteriaType() !== SpreadsheetApp.DataValidationCriteria.VALUE_IN_LIST) {
      return { ok: false, erro: 'Validação de grupos não encontrada em Exercicios!C3.' };
    }
    var opcoes = regraC3.getCriteriaValues()[0];
    var grupoPadronizado = grupo;
    var grupoNovo = true;
    opcoes.forEach(function (opcao) {
      if (normalizarNomeGrupoVD_(opcao) === normalizarNomeGrupoVD_(grupo)) {
        grupoPadronizado = String(opcao);
        grupoNovo = false;
      }
    });
    var grupos = listarGruposMusculares();
    if (!grupos.ok) throw new Error(grupos.erro || 'Falha ao consultar grupos.');
    var grupoSecPadronizado = grupoSec;
    (grupos.grupos || []).concat(opcoes).forEach(function (item) {
      if (grupoSec && normalizarNomeGrupoVD_(item) === normalizarNomeGrupoVD_(grupoSec)) {
        grupoSecPadronizado = String(item);
      }
    });

    var linhaEx = ultimaEx + 1;
    var linhaGr = ultimaGr + 1;
    // Expandir as abas antes de qualquer escrita, caso estejam sem linhas livres.
    if (linhaEx > shEx.getMaxRows()) shEx.insertRowsAfter(shEx.getMaxRows(), linhaEx - shEx.getMaxRows());
    if (linhaGr > shGr.getMaxRows()) shGr.insertRowsAfter(shGr.getMaxRows(), linhaGr - shGr.getMaxRows());

    var faixaEx = shEx.getRange(linhaEx, 1, 1, 9);
    var faixaGr = shGr.getRange(linhaGr, 1, 1, 3);
    var dadosExAntes = faixaEx.getValues();
    var dadosGrAntes = faixaGr.getValues();
    var intervaloValidacao = shEx.getRange(1, 3, shEx.getMaxRows(), 1);
    var validacoesAntes = grupoNovo ? intervaloValidacao.getDataValidations() : null;
    var tentativaEx = false;
    var tentativaGr = false;
    var tentativaGrupo = false;

    try {
      if (grupoNovo) {
        tentativaGrupo = true;
        grupoPadronizado = garantirGrupoMuscularNaLista(grupoPadronizado);
      }
      tentativaEx = true;
      faixaEx.setValues([[nome, video, grupoPadronizado, '', '', 'Ativo'].concat(biblioteca)]);
      tentativaGr = true;
      faixaGr.setValues([[nome, grupoPadronizado, grupoSecPadronizado]]);
      SpreadsheetApp.flush();
    } catch (falha) {
      var problemas = [];
      // Restaura apenas células cuja primeira coluna ainda contém o nome desta tentativa.
      if (tentativaEx) {
        try {
          if (String(shEx.getRange(linhaEx, 1).getValue()).trim() === nome) {
            faixaEx.setValues(dadosExAntes);
          }
        } catch (e1) { problemas.push('Exercicios: ' + e1); }
      }
      if (tentativaGr) {
        try {
          if (String(shGr.getRange(linhaGr, 1).getValue()).trim() === nome) {
            faixaGr.setValues(dadosGrAntes);
          }
        } catch (e2) { problemas.push('GRUPOS: ' + e2); }
      }
      if (tentativaGrupo && validacoesAntes) {
        try { intervaloValidacao.setDataValidations(validacoesAntes); }
        catch (e3) { problemas.push('Lista suspensa: ' + e3); }
      }
      try { SpreadsheetApp.flush(); } catch (e4) { problemas.push('Confirmação: ' + e4); }
      Logger.log('Cadastro de exercício falhou: ' + falha + '; recuperação: ' + problemas.join(' | '));
      throw new Error('Cadastro não concluído. ' + (problemas.length ?
        'A recuperação teve falhas; confira as abas Exercicios e GRUPOS antes de tentar novamente.' :
        'Verifique as abas Exercicios e GRUPOS antes de tentar novamente.'));
    }
    return { ok: true, mensagem: 'Exercício cadastrado com sucesso.' };
  } catch (erro) {
    return { ok: false, erro: String(erro.message || erro) };
  } finally {
    if (bloqueado) lock.releaseLock();
  }
}

// ===== GERENCIAMENTO DE EXERCICIOS — MISSAO 6.51 =====
function localizarExercicioVD_(sh, nome) {
  var ult = sh.getLastRow();
  if (ult < 2) return 0;
  var dados = sh.getRange(2, 1, ult - 1, 1).getValues();
  var chave = normalizarNomeGrupoVD_(nome);
  for (var i = 0; i < dados.length; i++) {
    if (normalizarNomeGrupoVD_(dados[i][0]) === chave) return i + 2;
  }
  return 0;
}

function exercicioTemHistoricoVD_(nome) {
  var ss = planilha();
  var chave = normalizarNomeGrupoVD_(nome);
  var fontes = [['Prescrição', 6], ['Registros', 5]];
  for (var i = 0; i < fontes.length; i++) {
    var sh = ss.getSheetByName(fontes[i][0]);
    if (!sh) throw new Error('Aba de histórico não encontrada: ' + fontes[i][0]);
    var ult = sh.getLastRow();
    if (ult < 2) continue;
    var nomes = sh.getRange(2, fontes[i][1], ult - 1, 1).getValues();
    for (var j = 0; j < nomes.length; j++) {
      if (normalizarNomeGrupoVD_(nomes[j][0]) === chave) return true;
    }
  }
  return false;
}

function listarGerenciamentoExerciciosVD_() {
  try {
    var ss = planilha(), sh = ss.getSheetByName('Exercicios');
    var gr = ss.getSheetByName('GRUPOS');
    if (!sh || !gr) throw new Error('Abas Exercicios ou GRUPOS não encontradas.');
    var ult = sh.getLastRow();
    if (ult < 2) return {ok:true, exercicios:[]};
    var dados = sh.getRange(2, 1, ult - 1, 9).getValues();
    var ultGr = gr.getLastRow();
    var grupos = ultGr >= 2 ? gr.getRange(2,1,ultGr-1,3).getValues() : [];
    var mapa = {};
    grupos.forEach(function(r) { var chave=normalizarNomeGrupoVD_(r[0]); if(chave && !mapa[chave]) mapa[chave]=r; });
    var lista = [];
    dados.forEach(function(r) {
      var nome = String(r[0]||'').trim(); if(!nome) return;
      var g = mapa[normalizarNomeGrupoVD_(nome)];
      lista.push({nome:nome, video:String(r[1]||'').trim(),
        grupo:String((g&&g[1])||r[2]||'').trim(),
        grupoSec:String((g&&g[2])||'').trim(),
        ilustracao:String(r[6]||''), execucao:String(r[7]||''), cuidados:String(r[8]||''),
        ativo:exercicioEstaAtivo(r[5])});
    });
    lista.sort(function(a,b){return a.nome.localeCompare(b.nome,'pt-BR');});
    return {ok:true,exercicios:lista};
  } catch(e) { return {ok:false,erro:String(e.message||e)}; }
}

function alterarStatusExercicioVD_(d) {
  var lock=LockService.getScriptLock(), bloqueado=false;
  try {
    exigirTreinador(d.pin);
    bloqueado=lock.tryLock(10000);
    if(!bloqueado) throw new Error('Outra alteração está em andamento.');
    var nome=String(d.nome||'').trim();
    if(!nome || typeof d.ativo !== 'boolean') throw new Error('Dados de status inválidos.');
    var sh=planilha().getSheetByName('Exercicios');
    if(!sh) throw new Error('Aba Exercicios não encontrada.');
    var linha=localizarExercicioVD_(sh,nome);
    if(!linha) throw new Error('Exercício não encontrado.');
    sh.getRange(linha,6).setValue(d.ativo?'Ativo':'Inativo');
    SpreadsheetApp.flush();
    return {ok:true};
  } catch(e) {return {ok:false,erro:String(e.message||e)};}
  finally {if(bloqueado) lock.releaseLock();}
}

function editarExercicioVD_(d) {
  var lock=LockService.getScriptLock(), bloqueado=false;
  try {
    exigirTreinador(d.pin);
    bloqueado=lock.tryLock(10000);
    if(!bloqueado) throw new Error('Outra alteração está em andamento.');
    var antigo=String(d.nomeOriginal||'').trim();
    var nome=String(d.nome||'').trim();
    var grupo=String(d.grupo||'').trim();
    var grupoSec=String(d.grupoSec||'').trim();
    var video=String(d.video||'').trim();
    if(!antigo||!nome||!grupo) throw new Error('Informe nome e grupo principal.');
    if(video && !/^https?:\/\/\S+$/i.test(video)) throw new Error('Link de vídeo inválido.');
    var ss=planilha(), ex=ss.getSheetByName('Exercicios'), gr=ss.getSheetByName('GRUPOS');
    if(!ex||!gr) throw new Error('Abas Exercicios ou GRUPOS não encontradas.');
    var linhaEx=localizarExercicioVD_(ex,antigo), linhaGr=localizarExercicioVD_(gr,antigo);
    if(!linhaEx||!linhaGr) throw new Error('Exercício não localizado nas duas abas. Nenhuma alteração realizada.');
    VD73_validarCabecalhos_(ex);
    var antesEx=ex.getRange(linhaEx,1,1,9).getValues();
    var biblioteca=VD73_bibliotecaCampos_(d,antesEx[0].slice(6,9));
    var antesGr=gr.getRange(linhaGr,1,1,3).getValues();
    var mudouNome=normalizarNomeGrupoVD_(nome)!==normalizarNomeGrupoVD_(antigo);
    var mudouGrupo=normalizarNomeGrupoVD_(grupo)!==normalizarNomeGrupoVD_(antesGr[0][1]) ||
      normalizarNomeGrupoVD_(grupoSec)!==normalizarNomeGrupoVD_(antesGr[0][2]);
    if(mudouNome && (localizarExercicioVD_(ex,nome)||localizarExercicioVD_(gr,nome)))
      throw new Error('Já existe um exercício com esse nome.');
    // Nomes e grupos usados em prescrições/registros não podem ser alterados,
    // pois isso modificaria a interpretação dos cálculos históricos.
    if((mudouNome||mudouGrupo) && exercicioTemHistoricoVD_(antigo))
      throw new Error('Este exercício já possui prescrições ou registros. Para preservar o histórico e o volume muscular, altere apenas o vídeo ou o status. Para outra classificação, cadastre um novo exercício.');
    var regra=ex.getRange('C3').getDataValidation();
    if(!regra || regra.getCriteriaType()!==SpreadsheetApp.DataValidationCriteria.VALUE_IN_LIST)
      throw new Error('Validação de grupos ausente em Exercicios!C3.');
    var opcoes=regra.getCriteriaValues()[0];
    var canonico=grupo, novo=true;
    opcoes.forEach(function(x){if(normalizarNomeGrupoVD_(x)===normalizarNomeGrupoVD_(grupo)){canonico=String(x);novo=false;}});
    var faixaVal=ex.getRange(1,3,ex.getMaxRows(),1);
    var antesVal=novo?faixaVal.getDataValidations():null;
    var tentativaVal=false, tentativaEx=false, tentativaGr=false;
    try {
      if(novo){tentativaVal=true;canonico=garantirGrupoMuscularNaLista(canonico);}
      tentativaEx=true;
      ex.getRange(linhaEx,1,1,9).setValues([[nome,video,canonico,antesEx[0][3],antesEx[0][4],antesEx[0][5]].concat(biblioteca)]);
      tentativaGr=true;
      gr.getRange(linhaGr,1,1,3).setValues([[nome,canonico,grupoSec]]);
      SpreadsheetApp.flush();
    } catch(e) {
      var falhas=[];
      if(tentativaEx) try {ex.getRange(linhaEx,1,1,9).setValues(antesEx);}catch(x){falhas.push('Exercicios: '+x);}
      if(tentativaGr) try {gr.getRange(linhaGr,1,1,3).setValues(antesGr);}catch(x){falhas.push('GRUPOS: '+x);}
      if(tentativaVal && antesVal) try {faixaVal.setDataValidations(antesVal);}catch(x){falhas.push('Validação: '+x);}
      try{SpreadsheetApp.flush();}catch(x){falhas.push('Flush: '+x);}
      Logger.log('Falha edição: '+e+' | recuperação: '+falhas.join('; '));
      throw new Error('Edição não concluída. Confira as duas abas antes de tentar novamente.'+(falhas.length?' A recuperação apresentou falhas.':''));
    }
    CacheService.getScriptCache().remove(VIDEO_CACHE_KEY);
    return {ok:true};
  } catch(e){return {ok:false,erro:String(e.message||e)};}
  finally{if(bloqueado)lock.releaseLock();}
}

function listarExerciciosCadastrados() { vd4ExigirContextoInterno_();
  try {
    var sh = planilha().getSheetByName('Exercicios');
    if (!sh) return { ok: true, exercicios: [] };
    var ult = sh.getLastRow();
    if (ult < 2) return { ok: true, exercicios: [] };
    
    var largura = Math.min(7, sh.getMaxColumns());
    var dados = sh.getRange(1, 1, ult, largura).getValues();
    var colunaIlustracao = largura === 7 && texto(dados[0][6]) === 'Ilustracao';

    var lista = [];
    for (var i = 1; i < dados.length; i++) {
      var nome = String(dados[i][0] || '').trim();
      if (!nome || !exercicioEstaAtivo(dados[i][5])) continue;

      var link = String(dados[i][1] || '').trim();
      lista.push({
        nome: nome, grupo:texto(dados[i][2]),
        temVideo: link.indexOf('http') === 0,
        ilustracao: colunaIlustracao ? texto(dados[i][6]) : ''
      });
    }
    lista.sort(function (a, b) {
      return a.nome.localeCompare(b.nome, 'pt-BR');
    });
    return { ok: true, exercicios: lista };
  } catch (err) {
    Logger.log('listarExerciciosCadastrados erro: ' + mensagem(err));
    return { ok: false, erro: mensagem(err) };
  }
}
// ==========================================
// CONTEXTOS WHATSAPP (v22)
// ==========================================
function contextosWhatsapp_(p) {
  var alunos = listarAlunos_();
  var out = {};
  var hojeMs = new Date().getTime();

  alunos.forEach(function (al) {
    if (String(al.status || '').toLowerCase().indexOf('ativo') !== 0) return;

    var diasSemTreinar = null;
    var diasSemAval = null;

    // Dias sem treinar
    try {
      var sh = aba(ABA_REG);
      var dados = sh.getDataRange().getValues();
      var ultimaMs = 0;
      for (var i = 1; i < dados.length; i++) {
        if (normCodigo(dados[i][1]) !== al.codigo) continue;
        var d = normData(dados[i][0]);
        if (!d) continue;
        var p2 = d.split('/');
        var ms = new Date(Number(p2[2]), Number(p2[1]) - 1, Number(p2[0])).getTime();
        if (ms > ultimaMs) ultimaMs = ms;
      }
      if (ultimaMs > 0) {
        diasSemTreinar = Math.floor((hojeMs - ultimaMs) / 86400000);
      }
    } catch (e) {}

    // Dias sem avaliação
    try {
      var res = listarAvaliacoes_(al.codigo);
      if (res && res.ok && res.avaliacoes && res.avaliacoes.length) {
        var ult = res.avaliacoes[0];
        var dd = String(ult.data || '').split('/');
        if (dd.length === 3) {
          var msA = new Date(Number(dd[2]), Number(dd[1]) - 1, Number(dd[0])).getTime();
          diasSemAval = Math.floor((hojeMs - msA) / 86400000);
        }
      }
    } catch (e) {}

    // Define o contexto sugerido
    var contexto = 'neutro';
    if (diasSemTreinar === null || diasSemTreinar >= 10) {
      contexto = 'cobranca';
    } else if (diasSemAval === null || diasSemAval >= 90) {
      contexto = 'avaliacao';
    } else if (diasSemTreinar !== null && diasSemTreinar <= 3) {
      contexto = 'parabens';
    }

    out[al.codigo] = {
      contexto: contexto,
      diasSemTreinar: diasSemTreinar,
      diasSemAval: diasSemAval
    };
  });

  return { ok: true, contextos: out };
}

/* =============================================================
   TESTES
   ============================================================= */
function TESTE_VOLUME() { vd4ExigirContextoInterno_();
  var r = calcularVolume({ codigo: 'VD-TVUJ' });
  Logger.log(JSON.stringify(r, null, 2));
}

function TESTE_COMPARAR() { vd4ExigirContextoInterno_();
  var r = compararSemanas({ codigo: 'VD-TVUJ', semanaA: 1, semanaB: 4, base: 'executado' });
  Logger.log(JSON.stringify(r, null, 2));
}

function TESTE_PIRAMIDE() { vd4ExigirContextoInterno_();
  var r = volumeDoExercicio(4, 10, 0, '80/85/90/95', '10/10/10/10');
  Logger.log('Piramide 80/85/90/95 x 10 reps:');
  Logger.log(JSON.stringify(r, null, 2));
  var r2 = volumeDoExercicio(5, 10, 70, '', '');
  Logger.log('Modo antigo 5x10x70:');
  Logger.log(JSON.stringify(r2, null, 2));
}

function TESTE_DICAS() { vd4ExigirContextoInterno_();
  Logger.log('Agachamento livre: ' + dicaExecucao('Agachamento livre'));
  Logger.log('Supino reto: ' + dicaExecucao('Supino reto'));
  Logger.log('Exercicio desconhecido: ' + dicaExecucao('Exercicio XYZ'));
}

function TESTE_MENSAGEM() { vd4ExigirContextoInterno_();
  var codigo = 'VD-TVUJ';
  var treinos = contarTreinosConcluidos(codigo);
  var bruto = (treinos - 1) % 366;
  var final = bruto < 0 ? 0 : bruto;
  Logger.log('Aluno: ' + codigo);
  Logger.log('Treinos concluidos: ' + treinos);
  Logger.log('Indice bruto: ' + bruto);
  Logger.log('Indice final: ' + final);
  Logger.log('Mensagem: ' + mensagemDoDia(codigo));
}

function TESTE_ULTIMAS_CARGAS() { vd4ExigirContextoInterno_();
  var r = ultimasCargas({ codigo: 'VD-TVUJ' });
  Logger.log(JSON.stringify(r, null, 2));
}

function TESTE_LINK_ANAMNESE() { vd4ExigirContextoInterno_();
  var r = gerarLinkAnamnese('VD-TVUJ');
  Logger.log(JSON.stringify(r, null, 2));
}

function DIAGNOSTICAR_MENSAGENS() { vd4ExigirContextoInterno_();
  var ss = planilha();
  var abas = ss.getSheets().map(function (s) { return s.getName(); });
  Logger.log('Abas existentes: ' + JSON.stringify(abas));
  var sh = ss.getSheetByName('Mensagens');
  if (!sh) {
    Logger.log('ERRO: aba "Mensagens" NAO encontrada');
    return;
  }
  Logger.log('Aba encontrada. Ultima linha: ' + sh.getLastRow());
  if (sh.getLastRow() < 2) {
    Logger.log('ERRO: aba vazia (sem dados abaixo do cabecalho)');
    return;
  }
  var dados = sh.getRange(1, 1, Math.min(5, sh.getLastRow()), 2).getValues();
  Logger.log('Primeiras linhas: ' + JSON.stringify(dados));
}

function DIAGNOSTICO_COMPLETO() { vd4ExigirContextoInterno_();
  var ss = planilha();
  Logger.log('=== PLANILHA ===');
  Logger.log('Nome: ' + ss.getName());
  Logger.log('ID: ' + ss.getId());
  Logger.log('URL: ' + ss.getUrl());
  Logger.log('');
  Logger.log('=== ABAS ===');
  var abas = ss.getSheets();
  for (var i = 0; i < abas.length; i++) {
    Logger.log((i + 1) + ') "' + abas[i].getName() + '" — ' + abas[i].getLastRow() + ' linhas');
  }
  Logger.log('');
  Logger.log('=== ABA MENSAGENS ===');
  var sh = ss.getSheetByName('Mensagens');
  if (!sh) {
    Logger.log('NAO ENCONTRADA');
    return;
  }
  Logger.log('Ultima linha: ' + sh.getLastRow());
  Logger.log('Ultima coluna: ' + sh.getLastColumn());
  var n = Math.min(5, sh.getLastRow());
  var dados = sh.getRange(1, 1, n, 2).getValues();
  for (var j = 0; j < dados.length; j++) {
    Logger.log('Linha ' + (j + 1) + ': A="' + dados[j][0] + '" | B="' + dados[j][1] + '"');
  }
  Logger.log('');
  Logger.log('=== TOTAL DE FRASES NA COLUNA B ===');
  var todas = sh.getRange(2, 2, Math.max(1, sh.getLastRow() - 1), 1).getValues();
  var cont = 0;
  for (var k = 0; k < todas.length; k++) {
    if (String(todas[k][0] || '').trim()) cont++;
  }
  Logger.log('Frases nao vazias na coluna B: ' + cont);
}

function VERIFICAR_FRASES() { vd4ExigirContextoInterno_();
  var sh = planilha().getSheetByName('Mensagens');
  Logger.log('Total de linhas: ' + sh.getLastRow());
  var dados = sh.getRange(2, 2, 5, 1).getValues();
  for (var i = 0; i < dados.length; i++) {
    Logger.log('Dia ' + (i + 1) + ': "' + dados[i][0] + '"');
  }
  Logger.log('---');
  Logger.log('Dia 366: "' + sh.getRange(367, 2).getValue() + '"');
}

function VERIFICAR_EMAILS_ALUNOS() { vd4ExigirContextoInterno_();
  var lista = listarAlunos_();
  var comEmail = 0;
  var semEmail = [];
  for (var i = 0; i < lista.length; i++) {
    if (lista[i].email) {
      comEmail++;
    } else {
      semEmail.push(lista[i].codigo + ' - ' + lista[i].nome);
    }
  }
  Logger.log('Total de alunos: ' + lista.length);
  Logger.log('Com e-mail: ' + comEmail);
  Logger.log('Sem e-mail: ' + semEmail.length);
  if (semEmail.length) {
    Logger.log('--- SEM E-MAIL ---');
    Logger.log(semEmail.join('\n'));
  }
}function TESTE_LISTAR_NOTIF() { vd4ExigirContextoInterno_();
  var r = listarNotificacoes();
  Logger.log('Tipo: ' + typeof r);
  Logger.log('ok: ' + r.ok);
  Logger.log('naoLidas: ' + r.naoLidas);
  Logger.log('Primeira notif: ' + JSON.stringify(r.notificacoes[0]));
}
function TESTE_OBTER_ANAMNESE() { vd4ExigirContextoInterno_();
  var r = obterAnamnese_('VD-DIAS');
  Logger.log('Anamnese localizada: ' + !!r.anamnese);
}
function RASTREAR_CRIACAO_DE_ABAS() { vd4ExigirContextoInterno_();
  var ss = planilha();
  var abas = ss.getSheets();
  Logger.log('=== ABAS ATUAIS ===');
  for (var i = 0; i < abas.length; i++) {
    Logger.log((i + 1) + ') "' + abas[i].getName() + '"');
  }
  Logger.log('');
  Logger.log('=== TRIGGERS INSTALADOS ===');
  var tr = ScriptApp.getProjectTriggers();
  for (var j = 0; j < tr.length; j++) {
    Logger.log((j + 1) + ') ' + tr[j].getHandlerFunction()
      + ' | tipo: ' + tr[j].getEventType());
  }
}function LISTAR_ARQUIVOS_DO_PROJETO() { vd4ExigirContextoInterno_();
  var arquivos = DriveApp.getFileById(ScriptApp.getScriptId());
  Logger.log('Projeto: ' + arquivos.getName());
  Logger.log('ID: ' + arquivos.getId());
  Logger.log('');
  Logger.log('=== VERSÕES PUBLICADAS ===');
  try {
    var versoes = DriveApp.getFileById(ScriptApp.getScriptId()).getParents();
    Logger.log('Verifique manualmente em: Implantar > Gerenciar implantações');
  } catch (e) {
    Logger.log('Erro: ' + e.message);
  }
}function TESTE_DASHBOARD() { vd4ExigirContextoInterno_();
  var r = dashboardTreinador();
  Logger.log(JSON.stringify(r, null, 2));
}function TESTE_ANIVERSARIOS() { vd4ExigirContextoInterno_();
  var r = verificarAniversarios();
  Logger.log(JSON.stringify(r, null, 2));
  var sh = planilha().getSheetByName('Anamnese');
  if (sh && sh.getLastRow() >= 2) {
    var dados = sh.getRange(2, 1, Math.min(10, sh.getLastRow() - 1), 6).getValues();
    Logger.log('=== NASCIMENTOS NA ANAMNESE ===');
    for (var i = 0; i < dados.length; i++) {
      Logger.log(dados[i][0] + ' | bruto: "' + dados[i][5] + '" | normalizado: "' + normDataNascimento(dados[i][5]) + '"');
    }
  }
}

function testarPrescricaoLote() { vd4ExigirContextoInterno_();
  var resultado = prescreverLote({
    codigo: 'VD-TVUJ',
    itens: [
      {
        semana: 1,
        sessao: 'A',
        exercicio: 'Agachamento livre',
        series: 3,
        reps: '10-12',
        carga: 20,
        rpe: 8,
        descanso: '90',
        obs: 'Teste de prescrição'
      },
      {
        semana: 1,
        sessao: 'A',
        exercicio: 'Leg press',
        series: 4,
        reps: '12',
        carga: 80,
        rpe: 8,
        descanso: '60',
        obs: 'Teste de prescrição'
      }
    ]
  });

  Logger.log(JSON.stringify(resultado));
}

function testarBibliotecaTemplates() { vd4ExigirContextoInterno_();
  var resultado = salvarTemplate({
    nome: 'TESTE - Treino Inferiores',
    tipo: 'sessao',
    descricao: 'Modelo temporário para validar a biblioteca',
    itens: [
      {
        semana: 1,
        sessao: 'A',
        exercicio: 'Agachamento livre',
        series: 4,
        reps: '8-12',
        carga: 40,
        rpe: 8,
        descanso: '90',
        obs: 'Controle de movimento'
      },
      {
        semana: 1,
        sessao: 'A',
        exercicio: 'Leg press',
        series: 3,
        reps: '12',
        carga: 80,
        rpe: 8,
        descanso: '60',
        obs: ''
      }
    ]
  });

  Logger.log('TEMPLATE SALVO: ' + JSON.stringify(resultado));

  var biblioteca = listarTemplates();

  Logger.log('BIBLIOTECA: ' + JSON.stringify(biblioteca));
}

function testarAplicacaoTemplate() { vd4ExigirContextoInterno_();
  var resultado = aplicarTemplate({
    id: 'TPL1795567030566500',
    codigo: 'VD-TVUJ',
    semana: 3,
    sessao: 'B'
  });

  Logger.log('TEMPLATE APLICADO: ' + JSON.stringify(resultado));
}

// Biblioteca dinâmica V.DIAS — G:I. Não modifica prescrições nem históricos.
function VD73_bibliotecaCampos_(d, anteriores) {
  anteriores = anteriores || ['', '', ''];
  return ['ilustracao','execucao','cuidados'].map(function(k,i){
    var v = Object.prototype.hasOwnProperty.call(d,k) ? String(d[k] == null ? '' : d[k]).trim() : String(anteriores[i] || '');
    if(v.length > (i===0 ? 2048 : 10000)) throw new Error('Campo de biblioteca muito longo: '+k);
    if(i===0 && v && !/^https:\/\/[^\s<>"']+$/i.test(v)) throw new Error('Informe uma URL HTTPS de ilustração.');
    if(/^=/.test(v)) throw new Error('Fórmulas não são permitidas na biblioteca.');
    return v;
  });
}
function VD73_validarCabecalhos_(sh) {
  if(sh.getRange(1,7,1,3).getDisplayValues()[0].join('|') !== 'Ilustracao|Execucao|Cuidados') throw new Error('Cabeçalhos G:I da biblioteca incorretos.');
}
function VD73_anexarBiblioteca_(lista) {
  if(!lista.length) return;
  var sh=planilha().getSheetByName('Exercicios');
  if(!sh) return;
  var ultimaLinha = sh.getLastRow();
  if(ultimaLinha<2) return;
  var linhas = sh.getRange(1,1,ultimaLinha,9).getDisplayValues();
  if(linhas[0].slice(6,9).join('|') !== 'Ilustracao|Execucao|Cuidados') throw new Error('Cabeçalhos G:I da biblioteca incorretos.');
  var mapa=Object.create(null);
  linhas.slice(1).forEach(function(r){
    var k=normalizarNomeGrupoVD_(r[0]);
    if(!k || /^removido\s*-/.test(k)) return;
    if(Object.prototype.hasOwnProperty.call(mapa,k)) {mapa[k]=null;return;}
    mapa[k]={ilustracao:r[6],execucao:r[7],cuidados:r[8]};
  });
  lista.forEach(function(item){var b=mapa[normalizarNomeGrupoVD_(item.exercicio)]; if(b) item.biblioteca=b;});
}
function VD73_testarBiblioteca() { vd4ExigirContextoInterno_();
  var sh=planilha().getSheetByName('Exercicios');
  VD73_validarCabecalhos_(sh);
  var nomes=sh.getRange(2,1,sh.getLastRow()-1,1).getDisplayValues().map(function(r){return {exercicio:r[0]};});
  VD73_anexarBiblioteca_(nomes);
  var out={associados:0,ilustracoes:0,execucoes:0,cuidados:0};
  nomes.forEach(function(n){var b=n.biblioteca;if(!b)return;out.associados++;if(b.ilustracao)out.ilustracoes++;if(b.execucao)out.execucoes++;if(b.cuidados)out.cuidados++;});
  Logger.log(JSON.stringify(out));
}

function avaliacoesAlunoVD832_(codigo,token) {
  var alvo=normCodigo(codigo), aluno=acharAluno_(alvo);
  var dono=String(aluno&&aluno.email||'').trim().toLowerCase();
  var email=String(emailLogado()||'').trim().toLowerCase();
  if(!dono || (email!==dono && !vd108Valido_(alvo,dono,token))) return {ok:false,confirmar:true,erro:'Confirme sua identidade para consultar avaliações.'};
  var res = listarAvaliacoes_(alvo);
  if (!res.ok) return {ok:false, erro:'Não foi possível consultar as avaliações.'};
  var campos = ["massa_muscular_pct", "porte_muscular", "nivel_atividade", "projecao_abdominal", "postura", "sexo", "circ_antebraco_dir", "circ_antebraco_esq", "dobra_peitoral", "dobra_axilar", "dobra_triceps", "dobra_subescapular", "dobra_abdominal", "dobra_suprailiaca", "dobra_coxa", "data", "metodo", "peso", "altura", "percentual_gordura", "massa_magra", "imc", "circ_pescoco", "circ_ombros", "circ_torax", "circ_braco_esq", "circ_braco_dir", "circ_cintura", "circ_abdomen", "circ_quadril", "circ_coxa_esq", "circ_coxa_dir", "circ_panturrilha_esq", "circ_panturrilha_dir"];
  return {ok:true, avaliacoes:res.avaliacoes.map(function(a){
    var item = {}; campos.forEach(function(k){ if (a[k] !== undefined && a[k] !== '') item[k] = a[k]; }); return item;
  })};
}

// Missão 8.3.3 — orientações, aba independente. Somente dados fictícios até revisão de autenticação.
function VD833_aba_(criar) {
  var ss=planilha(), sh=ss.getSheetByName('Orientacoes_VD');
  if(!sh && criar){sh=ss.insertSheet('Orientacoes_VD');sh.appendRow(['ID','Codigo','Categoria','Titulo','Texto','Data']);}
  if(sh && sh.getRange(1,1,1,6).getDisplayValues()[0].join('|')!=='ID|Codigo|Categoria|Titulo|Texto|Data') throw new Error('Cabeçalho de orientações incompatível.');
  return sh;
}
function VD833_listar_(codigo,todos){
  var sh=VD833_aba_(false); if(!sh || sh.getLastRow()<2)return [];
  return sh.getRange(2,1,sh.getLastRow()-1,6).getDisplayValues().filter(function(r){return r[0]&&(todos||r[1]==='GERAL'||normCodigo(r[1])===normCodigo(codigo));}).map(function(r){return {id:r[0],codigo:r[1],categoria:r[2],titulo:r[3],texto:r[4],data:r[5]};}).reverse();
}
function VD833_salvar_(d){
  var codigo=String(d.codigo||'').trim(), categoria=String(d.categoria||''), titulo=texto(d.titulo), conteudo=texto(d.texto);
  if(codigo!=='GERAL'){var a=acharAluno_(codigo);if(!a)throw new Error('Aluno inválido.');codigo=a.codigo;}
  if(['Treinamento','Recuperação','Sono','Hidratação','Comunicado','Outros'].indexOf(categoria)<0||!titulo||titulo.length>120||!conteudo||conteudo.length>5000||[titulo,conteudo,codigo].some(function(v){return /^[=+@-]/.test(v);}))throw new Error('Revise os campos da orientação.');
  var lock=LockService.getScriptLock();lock.waitLock(10000);
  try{var sh=VD833_aba_(true), id=texto(d.id), row=[id||Utilities.getUuid(),codigo,categoria,titulo,conteudo,hoje()];
    if(id){var ids=sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,1).getDisplayValues():[];var i=ids.findIndex(function(r){return r[0]===id;});if(i<0)throw new Error('Orientação não encontrada.');sh.getRange(i+2,1,1,6).setValues([row]);}else sh.appendRow(row);
    SpreadsheetApp.flush();return {ok:true};
  }finally{lock.releaseLock();}
}
function VD833_excluir_(d){var lock=LockService.getScriptLock();lock.waitLock(10000);try{var sh=VD833_aba_(false);if(!sh||sh.getLastRow()<2)throw new Error('Orientação não encontrada.');var ids=sh.getRange(2,1,sh.getLastRow()-1,1).getDisplayValues();var i=ids.findIndex(function(r){return r[0]===String(d.id);});if(i<0)throw new Error('Orientação não encontrada.');sh.deleteRow(i+2);SpreadsheetApp.flush();return {ok:true};}finally{lock.releaseLock();}}

// 8.3.4 — controle manual, exclusivamente para testes fictícios até revisão de acesso.
function VD834_aba_(criar){
 var ss=planilha(),s=ss.getSheetByName('Pagamentos_VD'), cab=['ID','Codigo','Descricao','Centavos','Vencimento','Recebimento','Forma','Link'];
 if(!s&&criar){s=ss.insertSheet('Pagamentos_VD');s.appendRow(cab);s.getRange('E:F').setNumberFormat('@');}
 if(s&&s.getRange(1,1,1,8).getDisplayValues()[0].join('|')!==cab.join('|'))throw Error('Cabeçalho financeiro incompatível.');return s;
}
function VD834_lista_(codigo){var s=VD834_aba_(false);if(!s||s.getLastRow()<2)return [];var hojeISO=Utilities.formatDate(new Date(),'America/Sao_Paulo','yyyy-MM-dd');return s.getRange(2,1,s.getLastRow()-1,8).getDisplayValues().filter(function(r){return r[0]&&(!codigo||normCodigo(r[1])===normCodigo(codigo));}).map(function(r){return {id:r[0],codigo:r[1],descricao:r[2],centavos:Number(r[3]),vencimento:r[4],recebimento:r[5],forma:r[6],link:r[7],status:r[5]?'Pago':r[4]<hojeISO?'Vencido':'Pendente'};}).sort(function(a,b){return a.vencimento.localeCompare(b.vencimento);});}
function VD834_data_(v){if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;var dt=new Date(v+'T00:00:00Z');return !isNaN(dt)&&dt.toISOString().slice(0,10)===v;}
function VD834_gravar_(d,excluir){var lock=LockService.getScriptLock();lock.waitLock(10000);try{var s=VD834_aba_(!excluir),id=texto(d.id),idx=-1;if(s&&id&&s.getLastRow()>1)idx=s.getRange(2,1,s.getLastRow()-1,1).getDisplayValues().findIndex(function(r){return r[0]===id;});if(id&&idx<0||excluir&&idx<0)throw Error('Pagamento não encontrado.');if(id){var ps=PropertiesService.getScriptProperties().getProperties();if(Object.keys(ps).filter(function(k){return /^VD142(?:H)?:/.test(k);}).some(function(k){var c=JSON.parse(ps[k]);return c.regularizacao&&c.regularizacao.pagamentos.some(function(p){return p.id===id;});}))throw Error('Recebimento vinculado a regularização: edição ou exclusão bloqueada.');}if(id.indexOf('VD144-')===0){if(excluir)throw Error('Cobrança automática não pode ser excluída.');var original=s.getRange(idx+2,1,1,8).getDisplayValues()[0];if(normCodigo(d.codigo)!==normCodigo(original[1])||texto(d.descricao)!==original[2]||Number(d.centavos)!==Number(original[3])||texto(d.vencimento)!==original[4])throw Error('Altere apenas os dados de recebimento da cobrança automática.');}if(excluir){s.deleteRow(idx+2);SpreadsheetApp.flush();return {ok:true};}var a=acharAluno_(d.codigo),desc=texto(d.descricao),c=Number(d.centavos),v=texto(d.vencimento),r=texto(d.recebimento),f=texto(d.forma),l=texto(d.link);if(!a||!desc||desc.length>120||/^[=+@-]/.test(desc)||/^[=+@-]/.test(a.codigo)||!Number.isInteger(c)||c<1||c>100000000||!VD834_data_(v)||(r&&!VD834_data_(r))||(r&&r>Utilities.formatDate(new Date(),'America/Sao_Paulo','yyyy-MM-dd'))||['','Pix','Dinheiro','Cartão','Transferência','Outro'].indexOf(f)<0||(r&&!f)||(!r&&f)||l.length>2048||(l&&!/^https:\/\/[^\s<>"']+$/i.test(l)))throw Error('Revise os dados do pagamento.');var row=[id||Utilities.getUuid(),a.codigo,desc,c,v,r,f,l];if(idx>=0)s.getRange(idx+2,1,1,8).setValues([row]);else s.appendRow(row);SpreadsheetApp.flush();return {ok:true};}finally{lock.releaseLock();}}
function testarEstruturaHorariosVD() { vd4ExigirContextoInterno_();
  var sh = aba(ABA_HORARIOS);

  var esperados = [
    'ID_Horario',
    'Codigo_Aluno',
    'Dia_Semana',
    'Hora_Inicio',
    'Duracao_Min',
    'Academia',
    'Status',
    'Inicio_Vigencia',
    'Fim_Vigencia',
    'ID_Evento_Google'
  ];

  var encontrados = sh
    .getRange(1, 1, 1, 10)
    .getDisplayValues()[0];

  var estruturaCorreta = esperados.every(
    function(campo, i) {
      return campo === encontrados[i];
    }
  );

  var resultado = {
    ok: estruturaCorreta,
    aba: sh.getName(),
    cabecalhosCorretos: estruturaCorreta,
    totalHorarios: Math.max(0, sh.getLastRow() - 1),
    cabecalhos: encontrados
  };

  Logger.log(JSON.stringify(resultado));

  return resultado;
}/* =============================================================
   V.DIAS - HORARIOS CONTRATADOS
   MISSÃO 9.1
   ============================================================= */

function listarHorariosContratadosVD_(codigo) {
  var alvo = normCodigo(codigo);

  if (!alvo) {
    return {
      ok: false,
      erro: 'Informe o código do aluno.'
    };
  }

  var aluno = acharAluno_(codigo);

  if (!aluno) {
    return {
      ok: false,
      erro: 'Aluno não encontrado.'
    };
  }

  var sh = aba(ABA_HORARIOS);
  var ultima = sh.getLastRow();
  var horarios = [];

  if (ultima >= 2) {
    var dados = lerLinhasHorariosVD_(sh, ultima - 1);

    dados.forEach(function(r) {
      if (normCodigo(r[1]) !== alvo) return;
      if (!texto(r[0])) return;

      horarios.push({
        id: texto(r[0]),
        codigo: texto(r[1]),
        dia: texto(r[2]),
        hora: texto(r[3]),
        duracao: Number(r[4]) || 0,
        academia: texto(r[5]),
        status: texto(r[6]),
        inicioVigencia: texto(r[7]),
        fimVigencia: texto(r[8]),
        idEventoGoogle: texto(r[9])
      });
    });
  }

  return {
    ok: true,
    codigo: aluno.codigo,
    total: horarios.length,
    horarios: horarios
  };
}function testarListagemHorariosVD() { vd4ExigirContextoInterno_();
  var resultado = listarHorariosContratadosVD_(
    'VD-TVUJ'
  );

  Logger.log(JSON.stringify(resultado));
}function validarHorarioContratadoVD(d) { vd4ExigirContextoInterno_();
  d = d || {};

  var dias = [
    'Segunda-feira',
    'Terça-feira',
    'Quarta-feira',
    'Quinta-feira',
    'Sexta-feira',
    'Sábado',
    'Domingo'
  ];

  var dia = texto(d.dia);
  var hora = texto(d.hora);
  var duracao = Number(d.duracao);
  var academia = texto(d.academia);
  var status = texto(d.status) || 'Ativo';

  var inicio = texto(d.inicioVigencia) ||
    Utilities.formatDate(
      new Date(),
      'America/Sao_Paulo',
      'yyyy-MM-dd'
    );

  var fim = texto(d.fimVigencia);

  if (dias.indexOf(dia) === -1) {
    return {
      ok: false,
      erro: 'Dia da semana inválido.'
    };
  }

  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(hora)) {
    return {
      ok: false,
      erro: 'Horário inválido.'
    };
  }

  if (!Number.isInteger(duracao) ||
      duracao < 15 || duracao > 180) {
    return {
      ok: false,
      erro: 'A duração deve ser entre 15 e 180 minutos.'
    };
  }

  var partes = hora.split(':');
  var minutosInicio =
    Number(partes[0]) * 60 + Number(partes[1]);

  if (minutosInicio + duracao > 1440) {
    return {
      ok: false,
      erro: 'O atendimento não pode ultrapassar a meia-noite.'
    };
  }

  if (!academia || academia.length > 120) {
    return {
      ok: false,
      erro: 'Informe um local de atendimento válido.'
    };
  }

  if (['Ativo', 'Inativo'].indexOf(status) === -1) {
    return {
      ok: false,
      erro: 'Status inválido.'
    };
  }

  function dataValida(valor) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
      return false;
    }

    var data = new Date(valor + 'T00:00:00Z');

    return !isNaN(data.getTime()) &&
      data.toISOString().slice(0, 10) === valor;
  }

  if (!dataValida(inicio)) {
    return {
      ok: false,
      erro: 'Data inicial inválida.'
    };
  }

  if (fim && !dataValida(fim)) {
    return {
      ok: false,
      erro: 'Data final inválida.'
    };
  }

  if (fim && fim < inicio) {
    return {
      ok: false,
      erro: 'A data final não pode ser anterior à inicial.'
    };
  }

  return {
    ok: true,
    horario: {
      dia: dia,
      hora: hora,
      duracao: duracao,
      academia: academia,
      status: status,
      inicioVigencia: inicio,
      fimVigencia: fim
    }
  };
}function testarValidacaoHorarioVD() { vd4ExigirContextoInterno_();

  var base = {
    dia: 'Segunda-feira',
    hora: '07:00',
    duracao: 60,
    academia: 'Power Fitness',
    status: 'Ativo',
    inicioVigencia: '2026-12-01',
    fimVigencia: ''
  };

  var testes = [
    { nome: 'Cadastro válido', dados: {}, esperado: true },
    { nome: 'Dia inválido', dados: { dia: 'Outro' }, esperado: false },
    { nome: 'Hora inválida', dados: { hora: '25:00' }, esperado: false },
    { nome: 'Duração inválida', dados: { duracao: 0 }, esperado: false },
    { nome: 'Sem academia', dados: { academia: '' }, esperado: false },
    { nome: 'Status inválido', dados: { status: 'Outro' }, esperado: false },
    { nome: 'Data inexistente', dados: { inicioVigencia: '2026-02-30' }, esperado: false },
    { nome: 'Vigência inválida', dados: { fimVigencia: '2026-11-01' }, esperado: false },
    { nome: 'Ultrapassa meia-noite', dados: { hora: '23:30' }, esperado: false }
  ];

  var aprovados = 0;

  testes.forEach(function(t) {
    var dados = Object.assign({}, base, t.dados);
    var resultado = validarHorarioContratadoVD(dados);
    var passou = resultado.ok === t.esperado;

    if (passou) aprovados++;

    Logger.log(
      t.nome + ': ' +
      (passou ? 'APROVADO' : 'FALHOU') +
      ' | ' + JSON.stringify(resultado)
    );
  });

  Logger.log(
    'RESULTADO FINAL: ' +
    aprovados + '/' + testes.length +
    ' testes aprovados.'
  );
}function horarioEmMinutosVD(hora) { vd4ExigirContextoInterno_();
  var partes = String(hora).split(':');

  return Number(partes[0]) * 60 +
    Number(partes[1]);
}


function horariosConflitamVD(a, b) { vd4ExigirContextoInterno_();

  if (a.status !== 'Ativo' ||
      b.status !== 'Ativo') {
    return false;
  }

  if (a.dia !== b.dia) {
    return false;
  }

  var inicioVigencia =
    a.inicioVigencia > b.inicioVigencia
      ? a.inicioVigencia
      : b.inicioVigencia;

  var fimA = a.fimVigencia || '9999-12-31';
  var fimB = b.fimVigencia || '9999-12-31';

  var fimVigencia = fimA < fimB
    ? fimA
    : fimB;

  if (inicioVigencia > fimVigencia) {
    return false;
  }

  var dias = [
    'Domingo',
    'Segunda-feira',
    'Terça-feira',
    'Quarta-feira',
    'Quinta-feira',
    'Sexta-feira',
    'Sábado'
  ];

  var data = new Date(
    inicioVigencia + 'T00:00:00Z'
  );

  var diaAlvo = dias.indexOf(a.dia);

  var deslocamento =
    (diaAlvo - data.getUTCDay() + 7) % 7;

  data.setUTCDate(
    data.getUTCDate() + deslocamento
  );

  var primeiraOcorrencia =
    data.toISOString().slice(0, 10);

  if (primeiraOcorrencia > fimVigencia) {
    return false;
  }

  var inicioA = horarioEmMinutosVD(a.hora);
  var fimHorarioA = inicioA + Number(a.duracao);

  var inicioB = horarioEmMinutosVD(b.hora);
  var fimHorarioB = inicioB + Number(b.duracao);

  return inicioA < fimHorarioB &&
    inicioB < fimHorarioA;
}function testarConflitosHorariosVD() { vd4ExigirContextoInterno_();

  var base = {
    dia: 'Segunda-feira',
    hora: '07:00',
    duracao: 60,
    academia: 'Power Fitness',
    status: 'Ativo',
    inicioVigencia: '2026-12-01',
    fimVigencia: ''
  };

  var testes = [
    {
      nome: 'Mesmo horário',
      dados: {},
      esperado: true
    },
    {
      nome: 'Sobreposição parcial',
      dados: { hora: '07:30' },
      esperado: true
    },
    {
      nome: 'Sobreposição anterior',
      dados: { hora: '06:30' },
      esperado: true
    },
    {
      nome: 'Horário consecutivo',
      dados: { hora: '08:00' },
      esperado: false
    },
    {
      nome: 'Horário anterior livre',
      dados: { hora: '06:00' },
      esperado: false
    },
    {
      nome: 'Dia diferente',
      dados: { dia: 'Terça-feira' },
      esperado: false
    },
    {
      nome: 'Academia diferente',
      dados: { academia: 'Outra academia' },
      esperado: true
    },
    {
      nome: 'Horário inativo',
      dados: { status: 'Inativo' },
      esperado: false
    },
    {
      nome: 'Vigência encerrada',
      dados: {
        inicioVigencia: '2026-11-01',
        fimVigencia: '2026-11-30'
      },
      esperado: false
    },
    {
      nome: 'Vigência futura coincidente',
      dados: {
        inicioVigencia: '2027-01-01'
      },
      esperado: true
    },
    {
      nome: 'Vigência sem segunda-feira',
      dados: {
        inicioVigencia: '2026-12-01',
        fimVigencia: '2026-12-03'
      },
      esperado: false
    }
  ];

  var aprovados = 0;

  testes.forEach(function(t) {

    var comparado = Object.assign(
      {}, base, t.dados
    );

    var conflito = horariosConflitamVD(
      base, comparado
    );

    var passou = conflito === t.esperado;

    if (passou) aprovados++;

    Logger.log(
      t.nome + ': ' +
      (passou ? 'APROVADO' : 'FALHOU') +
      ' | Conflito: ' + conflito
    );
  });

  Logger.log(
    'RESULTADO FINAL: ' +
    aprovados + '/' + testes.length +
    ' testes aprovados.'
  );
}

/* MISSÃO 9.1 — persistência de horários */
function lerLinhasHorariosVD_(sh,n) {
  var range=sh.getRange(2,1,n,10);
  var dados=range.getDisplayValues(), valores=range.getValues();
  dados.forEach(function(r,i){r[4]=valores[i][4];});
  return dados;
}

function lerHorariosVD_(sh) {
  var n = sh.getLastRow();
  if (n < 2) return [];
  return lerLinhasHorariosVD_(sh,n-1).map(function(r, i) {
    return {linha:i+2, id:texto(r[0]), codigo:texto(r[1]), dia:texto(r[2]), hora:texto(r[3]), duracao:Number(r[4]), academia:texto(r[5]), status:texto(r[6]), inicioVigencia:texto(r[7]), fimVigencia:texto(r[8]), idEventoGoogle:texto(r[9]), preenchido:r.some(function(v){return !!texto(v);})};
  }).filter(function(r){return r.preenchido;});
}

function conflitosRegistrosVD_(novo, registros, idIgnorar) {
  var conflitos = [];
  registros.forEach(function(r) {
    if (!r.id || !r.codigo || ['Ativo','Inativo'].indexOf(r.status) < 0) throw new Error('Registro de horário inválido na linha ' + r.linha);
    if (r.id === idIgnorar || r.status === 'Inativo') return;
    if (!r.inicioVigencia || !validarHorarioContratadoVD(r).ok) throw new Error('Horário ativo inválido na linha ' + r.linha);
    if (horariosConflitamVD(novo,r)) conflitos.push({id:r.id,codigo:r.codigo,dia:r.dia,hora:r.hora,duracao:r.duracao,academia:r.academia});
  });
    return {ok:true,disponivel:!conflitos.length,totalConflitos:conflitos.length,conflitos:conflitos};
}

function verificarConflitosPlanilhaVD_(horario, idIgnorar) {
  var v = validarHorarioContratadoVD(horario);
  if (!v.ok) return v;
  var c=conflitosRegistrosVD_(v.horario,lerHorariosVD_(aba(ABA_HORARIOS)),idIgnorar); c.conflitos=c.conflitos.concat(conflitosAgenda933_(v.horario,idIgnorar));c.totalConflitos=c.conflitos.length;c.disponivel=!c.totalConflitos;return c;
}

function gravarHorarioVD_(d, inativar) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = aba(ABA_HORARIOS);
    if (inativar) {
      var alvo=normCodigo(d.codigo), chave=texto(d.id), n=sh.getLastRow();
      if (!alvo || !chave || n<2) return {ok:false,erro:'Horário não encontrado.'};
      var rows=sh.getRange(2,1,n-1,2).getDisplayValues(), matches=[];
      rows.forEach(function(r,i){if(texto(r[0])===chave)matches.push({linha:i+2,codigo:normCodigo(r[1])});});
      if(matches.length!==1 || matches[0].codigo!==alvo) return {ok:false,erro:'Horário não encontrado para este aluno.'};
      sh.getRange(matches[0].linha,7).setValue('Inativo');
      SpreadsheetApp.flush();
      return {ok:true,id:chave,status:'Inativo'};
    }
    var aluno = acharAluno_(d.codigo);
    if (!aluno) return {ok:false,erro:'Aluno não encontrado.'};
    var registros = lerHorariosVD_(sh);
    var id = texto(d.id);
    var encontrados = registros.filter(function(r){return r.id === id;});
    var anterior = id ? encontrados[0] : null;
    if (id && (encontrados.length !== 1 || normCodigo(anterior.codigo) !== normCodigo(aluno.codigo))) return {ok:false,erro:'Horário não encontrado para este aluno.'};
    var entrada = Object.assign({}, anterior || {});
    ['dia','hora','duracao','academia','status','inicioVigencia','fimVigencia'].forEach(function(k){if(d[k] !== undefined) entrada[k]=d[k];});
    if (!anterior) entrada.duracao = 60;
    var v = validarHorarioContratadoVD(entrada);
    if (!v.ok) return v;
    var h = v.horario;
    if (/^[=+@-]/.test(h.academia)) return {ok:false,erro:'Local de atendimento inválido.'};
    var c = conflitosRegistrosVD_(h,registros,id);
    if(c.disponivel){var extra=conflitosAgenda933_(h,id);if(extra.length){c.disponivel=false;c.conflitos=extra;}}
    if (!c.disponivel) return {ok:false,erro:'Conflito de horários.',conflitos:c.conflitos};
    id = id || 'HOR-' + Utilities.getUuid();
    var linha = anterior ? anterior.linha : sh.getLastRow()+1;
    sh.getRange(linha,1,1,10).setValues([[id,aluno.codigo,h.dia,h.hora,h.duracao,h.academia,h.status,h.inicioVigencia,h.fimVigencia,anterior ? anterior.idEventoGoogle : '']]);
    SpreadsheetApp.flush();
    return {ok:true,id:id,codigo:aluno.codigo,atualizado:!!anterior,horario:h};
  } finally {lock.releaseLock();}
}

// Teste de leitura e conflitos simulados, sem gravar dados reais.
function testarModuloHorariosVD() { vd4ExigirContextoInterno_();
  var estrutura = testarEstruturaHorariosVD();
  var lista = listarHorariosContratadosVD_('VD-TVUJ');
  var h = {dia:'Segunda-feira',hora:'07:00',duracao:60,academia:'Teste',status:'Ativo',inicioVigencia:'2026-12-01',fimVigencia:''};
  var r = Object.assign({id:'TESTE',codigo:'VD-TVUJ',linha:2},h);
  var testes = [estrutura.ok,lista.ok,validarHorarioContratadoVD(h).ok,conflitosRegistrosVD_(h,[r],'').totalConflitos===1,conflitosRegistrosVD_(h,[r],'TESTE').disponivel,conflitosRegistrosVD_(Object.assign({},h,{hora:'08:00'}),[r],'').disponivel,verificarConflitosPlanilhaVD_(h,'').ok];
  var total = testes.filter(Boolean).length;
  Logger.log('RESULTADO FINAL: '+total+'/'+testes.length+' testes aprovados.');
  return {ok:total===testes.length,total:total,esperado:testes.length};
}

// MISSÃO 9.2.1 — validação integral antes de gravar o lote.
function salvarHorariosLoteVD_(d) {
  if (!Array.isArray(d.horarios) || !d.horarios.length || d.horarios.length > 7) return {ok:false,erro:'Selecione de 1 a 7 dias.'};
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var aluno = acharAluno_(d.codigo);
    if (!aluno || !vd4Ativo_(aluno)) return {ok:false,erro:'Aluno não encontrado.'};
    var sh = aba(ABA_HORARIOS), registros = lerHorariosVD_(sh), linhas = [], dias = [];
    for (var i=0;i<d.horarios.length;i++) {
      var v = validarHorarioContratadoVD(Object.assign({duracao:60},d.horarios[i]));
      if (!v.ok) return {ok:false,erro:'Item '+(i+1)+': '+v.erro};
      var h=v.horario;
      if (dias.indexOf(h.dia)>=0) return {ok:false,erro:'Dia repetido no lote.'};
      dias.push(h.dia);
      if (/^[=+@-]/.test(h.academia)) return {ok:false,erro:'Local inválido: '+h.dia};
      var c=conflitosRegistrosVD_(h,registros,'');
      if(c.disponivel){var extra=conflitosAgenda933_(h,'');if(extra.length){c.disponivel=false;c.conflitos=extra;}}
      if (!c.disponivel) return {ok:false,erro:'Conflito em '+h.dia+'. Nenhum horário do lote foi gravado.',conflitos:c.conflitos};
      var id='HOR-'+Utilities.getUuid();
      linhas.push([id,aluno.codigo,h.dia,h.hora,h.duracao,h.academia,h.status,h.inicioVigencia,h.fimVigencia,'']);
    }
    var inicio=linhas.map(function(x){return x[7];}).sort()[0],fim=linhas.map(function(x){return x[8];}).sort().pop();
    if(d.horarios.every(function(x){return x.fimVigencia;})&&fim&&Date.parse(fim)-Date.parse(inicio)<=366*86400000){var externos=vd419Lista_(vd419Cal_(),inicio,fim,false).filter(function(e){return !vd419Legado_(e)&&e.transparency!=='transparent';});var nomes=['Domingo','Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado'];for(var t=inicio;t<=fim;t=deslocarVD95_(t,1)){for(var j=0;j<linhas.length;j++){var l=linhas[j];if(t<l[7]||t>l[8]||nomes[new Date(t+'T00:00:00Z').getUTCDay()]!==l[2])continue;var ini=Utilities.parseDate(t+' '+l[3],VD419_TZ,'yyyy-MM-dd HH:mm').getTime(),end=ini+Number(l[4])*60000;if(externos.some(function(e){return ini<Date.parse(e.end.dateTime||vd419Meia_(e.end.date))&&end>Date.parse(e.start.dateTime||vd419Meia_(e.start.date));}))return {ok:false,erro:'Conflito Google em '+t+' '+l[3]};}}}
    if(d.previa422===true)return {ok:true,total:linhas.length};
    sh.getRange(sh.getLastRow()+1,1,linhas.length,10).setValues(linhas);
    SpreadsheetApp.flush();
    return {ok:true,total:linhas.length};
  } finally {lock.releaseLock();}
}

// Missão 9.3.1 — agenda interna, somente leitura
function agendaVD93_(d,periodos488) {
  var inicio=texto(d.inicio), fim=texto(d.fim);
  function parse(v){var x=new Date(v+'T00:00:00Z');return /^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(x.getTime())&&x.toISOString().slice(0,10)===v?x:null;}
  var a=parse(inicio), b=parse(fim);
  if(!a||!b||b<a||b-a>30*86400000)return {ok:false,erro:'Período inválido (máximo 31 dias).'};
  var alunos=Object.create(null), avisos=0, eventos=[];
  listarAlunos_().forEach(function(x){alunos[normCodigo(x.codigo)]=x;});
  var dias=['Domingo','Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado'];
  var horarios=lerHorariosVD_(aba(ABA_HORARIOS)).filter(function(h){
    if(h.status!=='Ativo')return false;
    var aluno=alunos[normCodigo(h.codigo)];
    if(!aluno||!h.id||!h.inicioVigencia||!validarHorarioContratadoVD(h).ok){avisos++;return false;}
    return aluno.status==='Ativo';
  });
  for(var t=a.getTime();t<=b.getTime();t+=86400000){
    var data=new Date(t), iso=data.toISOString().slice(0,10);
    horarios.forEach(function(h){if(h.dia!==dias[data.getUTCDay()]||iso<h.inicioVigencia||(h.fimVigencia&&iso>h.fimVigencia))return;
      var min=horarioEmMinutosVD(h.hora)+h.duracao;
      eventos.push({id:h.id,data:iso,codigo:h.codigo,nome:alunos[normCodigo(h.codigo)].nome,hora:h.hora,fim:('0'+Math.floor(min/60)).slice(-2)+':'+('0'+min%60).slice(-2),duracao:h.duracao,academia:h.academia});
    });
  }
  var ajustes=lerAjustesVD93_();
  var chaves=Object.create(null); ajustes.forEach(function(x){chaves[x.chave]=x;});
  var pausas=periodos488||ferias488_();
  eventos=eventos.filter(function(x){
    var k=x.id+'|'+x.data;
    if(chaves[k])return false;

    return !pausas.some(function(e){return e.inicio<=x.data&&e.fim>=x.data&&x.data+' '+x.hora>=e.desde&&!e.mantidos.includes(k);});
  });
  Object.keys(chaves).forEach(function(k){var x=chaves[k];if(x.data>=inicio&&x.data<=fim&&x.status!=='Excluído')eventos.push(x);});
  // Também protege horários fixos antes de existir uma ocorrência gravada.
  eventos.forEach(function(e){
    if(e.codigo&&!e.rev485)e.rev485=JSON.stringify([e.id,e.codigo,e.data,e.hora,e.fim,e.duracao,e.academia,e.status||'Agendado']);
  });
  eventos.sort(function(x,y){return (x.data+x.hora).localeCompare(y.data+y.hora);});
  return {ok:true,eventos:eventos,avisos:avisos};
}

// 9.3.2 — ocorrências independentes dos contratos
function lerAjustesVD93_(){
 var sh=planilha().getSheetByName('AgendaOcorrencias'); if(!sh)return [];
 var rows=sh.getRange(1,1,Math.max(1,sh.getLastRow()),2).getValues();
 if(rows[0][0]!=='Chave'||rows[0][1]!=='Registro_JSON')throw Error('Confira o cabeçalho de AgendaOcorrencias.');
 var vistos=new Map(),lista=[];
 for(var i=1;i<rows.length;i++){
   var k=rows[i][0],raw=rows[i][1],x=null;
   if(k===''&&raw==='')continue;
   try{x=JSON.parse(raw);}catch(e){}
   var linha=i+1;
   if(!x||!k||x.chave!==k||!x.id||typeof k!=='string'||k.indexOf(x.id+'|')!==0||
      !VD834_data_(k.slice(String(x.id).length+1))||!VD834_data_(x.data)||
      !['Avulso','Reagendado','Realizado','Cancelado','Falta','Excluído','Agendado'].includes(x.status)||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(x.hora)||!/^(([01]\d|2[0-3]):[0-5]\d|24:00)$/.test(x.fim)||
      !Number.isFinite(Number(x.duracao))||Number(x.duracao)<=0||
      horarioEmMinutosVD(x.fim)-horarioEmMinutosVD(x.hora)!==Number(x.duracao))
     throw Error('Confira AgendaOcorrencias, linha '+linha+'. Registro inconsistente.');
   if(vistos.has(k))throw Error('Confira AgendaOcorrencias, linhas '+vistos.get(k)+' e '+linha+'. Chave repetida.');
   vistos.set(k,linha);lista.push(x);
 }
 return lista;
}
function salvarAjusteVD93_(x){
 var sh=planilha().getSheetByName('AgendaOcorrencias');if(!sh){sh=planilha().insertSheet('AgendaOcorrencias');sh.appendRow(['Chave','Registro_JSON']);sh.setFrozenRows(1);}
 var n=sh.getLastRow(), row=0;if(n>1)sh.getRange(2,1,n-1,1).getValues().forEach(function(r,i){if(r[0]===x.chave)row=i+2;});
 sh.getRange(row||n+1,1,1,2).setValues([[x.chave,JSON.stringify(x)]]);
}
function vd485Aviso_(a,data) {
 if(!a || a.publico==='privado')return null;
 if(!['todos','presencial','consultoria','especificos'].includes(a.publico))throw Error('Selecione quem pode ver o aviso.');
 var inicio=texto(a.inicio),mensagem485=texto(a.texto);
 if(!VD834_data_(inicio)||inicio>data)throw Error('Escolha uma data de exibição até o dia do compromisso.');
 if(!mensagem485||mensagem485.length>220)throw Error('Escreva o aviso aos alunos em até 220 caracteres.');
 var ids=[];
 if(a.publico==='especificos'){
   if(!Array.isArray(a.alunos)||!a.alunos.length)throw Error('Escolha pelo menos um aluno.');
   var ativos=new Set(listarAlunos_().filter(vd4Ativo_).map(function(x){return normCodigo(x.codigo);}));
   ids=Array.from(new Set(a.alunos.map(function(id){return normCodigo(id);})));
   if(ids.some(function(id){return !id||!ativos.has(id);}))throw Error('Revise os alunos selecionados e atualize a agenda.');
 }
 return {publico:a.publico,inicio:inicio,texto:mensagem485,alunos:ids};
}
function vd485Calendario_(aluno,ano){
 // R4.8.21: avisos históricos permanecem armazenados, mas não são fonte de publicação.
 return [];
}

function operarAgendaVD93_(d,acao){
 var lock=LockService.getScriptLock();if(!lock.tryLock(20000))return {ok:false,erro:'Outra operação em andamento.'};
 try{
 if(acao==='excluirHorarioVD'){
 var sh=aba(ABA_HORARIOS), rows=lerHorariosVD_(sh).filter(function(x){return x.id===texto(d.id)&&normCodigo(x.codigo)===normCodigo(d.codigo);});
 if(rows.length!==1)return {ok:false,erro:'Horário não encontrado.'};
 if(rows[0].idEventoGoogle)return {ok:false,erro:'Horário vinculado ao Google Agenda.'};
 sh.deleteRow(rows[0].linha);SpreadsheetApp.flush();return {ok:true,id:d.id};
 }
 var op=texto(d.op), data=texto(d.data), origem=texto(d.origem), x;
 if(op==='novo'){x={id:Utilities.getUuid(),codigo:'',nome:texto(d.nome),academia:texto(d.academia),status:'Avulso'};x.chave=x.id+'|'+data;}
 else {var r=agendaVD93_({inicio:origem,fim:origem});if(!r.ok)return r;x=r.eventos.filter(function(e){return e.id===d.id&&(e.chave||e.id+'|'+e.data)===(d.chave||d.id+'|'+origem);})[0];if(!x)return {ok:false,erro:'Atendimento não encontrado. Atualize a agenda.'};x.chave=x.chave||x.id+'|'+x.data;}
 if(op!=='novo'){
   if((x.rev485||'')!==(d.rev485||''))throw Error('O compromisso mudou. Atualize a agenda.');
   if(op==='aviso485')throw Error('Avisos antigos desativados. Publique pelo compromisso da Agenda Google profissional.');
 }
 if(op==='novo'||op==='reagendar'){
 var hora=texto(d.hora), dur=Number(d.duracao), dt=new Date(data+'T00:00:00Z');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(data)||isNaN(dt.getTime())||dt.toISOString().slice(0,10)!==data||!/^([01]\d|2[0-3]):[0-5]\d$/.test(hora)||!Number.isInteger(dur)||dur<15||dur>180||!x.nome||!x.academia)return {ok:false,erro:'Dados inválidos.'};
 var ini=horarioEmMinutosVD(hora), fim=ini+dur;if(fim>=1440)return {ok:false,erro:'Horário ultrapassa o dia.'};
 var consulta=agendaVD93_({inicio:data,fim:data});if(!consulta.ok)return consulta;
 if(consulta.eventos.some(function(e){return (e.chave||e.id+'|'+e.data)!==x.chave&&['Cancelado','Falta'].indexOf(e.status)<0&&ini<horarioEmMinutosVD(e.hora)+e.duracao&&fim>horarioEmMinutosVD(e.hora);}))return {ok:false,erro:'Conflito com outro atendimento.'};
 x.data=data;x.hora=hora;x.duracao=dur;x.fim=('0'+Math.floor(fim/60)).slice(-2)+':'+('0'+fim%60).slice(-2);if(op==='reagendar')x.status='Reagendado';
 }else if(['Realizado','Falta','Cancelado'].indexOf(op)>=0){
   if(op==='Realizado'&&['Cancelado','Falta'].includes(x.status)){
     var comeco=horarioEmMinutosVD(x.hora),termino=comeco+Number(x.duracao);
     if(r.eventos.some(function(e){
       var outro=horarioEmMinutosVD(e.hora);
       return e!==x&&['Cancelado','Falta'].indexOf(e.status)<0&&comeco<outro+Number(e.duracao)&&termino>outro;
     }))return {ok:false,erro:'Outro atendimento ocupa esse horário. Confira a agenda antes de registrar como realizado.'};
   }
   x.status=op;
 }
 else if(op==='ocultarCancelado420'&&x.codigo&&x.status==='Cancelado')x.ocultoAgenda420=true;
 else if(op==='restaurarCancelado420'&&x.codigo&&x.status==='Cancelado')delete x.ocultoAgenda420;
 else if(op==='excluir'&&!x.codigo)x.status='Excluído';else if(op!=='aviso485')return {ok:false,erro:'Operação inválida.'};
 if(op!=='ocultarCancelado420'&&x.status!=='Cancelado')delete x.ocultoAgenda420;
 if(!x.codigo){
   if(['novo','reagendar','aviso485'].includes(op)){
     // Não publicar novos avisos pela agenda antiga. Metadados históricos não são enviados aos alunos.
     if(op==='novo')delete x.aviso485;
   }else delete x.aviso485;
 }
 x.rev485=Utilities.getUuid();
 if(JSON.stringify(x).length>45000)throw Error('Lista extensa demais. Selecione um grupo menor.');
 salvarAjusteVD93_(x);SpreadsheetApp.flush();
 if(op==='excluir'&&!x.codigo){
   try{vd420RemoverEspelhoAvulso_(x);}
   catch(err){return {ok:true,aviso:'Registro excluído do V.DIAS; não foi possível retirar a cópia Google: '+mensagem(err)+'. Confira a agenda profissional.'};}
 }
 return {ok:true};
 }finally{lock.releaseLock();}
}

function conflitosAgenda933_(novo,idIgnorar){var conflitos=[];
if(novo.status==='Ativo') lerAjustesVD93_().forEach(function(e){
    if(['Cancelado','Falta','Excluído'].indexOf(e.status)>=0 || !e.data || e.data<novo.inicioVigencia || (novo.fimVigencia&&e.data>novo.fimVigencia))return;
    var dias=['Domingo','Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado'];
    if(dias[new Date(e.data+'T00:00:00Z').getUTCDay()]!==novo.dia)return;
    if(e.id===idIgnorar && e.chave===e.id+'|'+e.data)return;
    var a=horarioEmMinutosVD(novo.hora), b=horarioEmMinutosVD(e.hora);
    if(a<b+Number(e.duracao)&&b<a+novo.duracao)conflitos.push({id:e.id,codigo:e.codigo,dia:novo.dia,data:e.data,hora:e.hora,duracao:e.duracao,academia:e.academia});
  });
return conflitos;}

function jornadaVD934_(d) {
 var props=PropertiesService.getScriptProperties(), key='VDIAS_JORNADA_934';
 if(d.salvar!==true) return {ok:true,jornada:JSON.parse(props.getProperty(key)||'null')||{jinicio:'07:00',jfim:'19:00',pinicio:'12:00',pfim:'14:00'}};
 var j={}, ks=['jinicio','jfim','pinicio','pfim'];
 for(var i=0;i<ks.length;i++){var k=ks[i],v=String(d[k]||'');if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(v))return {ok:false,erro:'Horário inválido.'};j[k]=v;}
 if(!(j.jinicio<j.jfim&&j.pinicio<=j.pfim&&(j.pinicio===j.pfim||(j.jinicio<=j.pinicio&&j.pfim<=j.jfim))))return {ok:false,erro:'Revise a jornada e a pausa.'};
 props.setProperty(key,JSON.stringify(j));return {ok:true,jornada:j};
}

// MISSÃO 9.4.2 — teste manual de conexão, sem rotas públicas.
function calendarioProfissionalVD_() {
  var id = '04d6d242bec8337d0cce3dcc0e5ace4ca3694a921cea295c3964d078cb3330fe@group.calendar.google.com';
  var cal = CalendarApp.getCalendarById(id);
  if (!cal) throw new Error('Agenda não encontrada ou sem permissão de acesso.');
  return cal;
}
function testarConexaoGoogleAgendaVD() { vd4ExigirContextoInterno_();
  var cal = calendarioProfissionalVD_();
  var r = {ok:true,nome:cal.getName(),fuso:cal.getTimeZone()};
  Logger.log(JSON.stringify(r)); return r;
}
function criarEventoTesteGoogleAgendaVD() { vd4ExigirContextoInterno_();
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var cal = calendarioProfissionalVD_(), props = PropertiesService.getScriptProperties();
    var key = 'VDIAS_CAL_TESTE_942', id = props.getProperty(key);
    var existente = id ? cal.getEventById(id) : null;
    if (existente) { var r = {ok:true,reutilizado:true,inicio:existente.getStartTime().toISOString()}; Logger.log(JSON.stringify(r)); return r; }
    var inicio = new Date(Date.now()+30*60000), fim = new Date(inicio.getTime()+15*60000);
    var titulo = '[VDIAS TESTE 9.4.2] Conexão';
    var evento = cal.createEvent(titulo,inicio,fim,{description:'Evento técnico de teste. Nenhum aluno convidado.'});
    props.setProperty(key,evento.getId());
    var r = {ok:true,reutilizado:false,inicio:Utilities.formatDate(inicio,'America/Sao_Paulo','dd/MM/yyyy HH:mm')}; Logger.log(JSON.stringify(r)); return r;
  } finally {lock.releaseLock();}
}
function excluirEventoTesteGoogleAgendaVD() { vd4ExigirContextoInterno_();
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var cal = calendarioProfissionalVD_(), props = PropertiesService.getScriptProperties(), key = 'VDIAS_CAL_TESTE_942';
    var id = props.getProperty(key), evento = id ? cal.getEventById(id) : null;
    if (evento) {if(evento.getTitle() !== '[VDIAS TESTE 9.4.2] Conexão') throw new Error('Evento de teste não identificado.'); evento.deleteEvent();}
    props.deleteProperty(key); var r = {ok:true,excluido:!!evento}; Logger.log(JSON.stringify(r)); return r;
  } finally {lock.releaseLock();}
}

// MISSÃO 9.4.5 — sincronização unidirecional, sem trabalho no login.
// Apenas eventos de dia inteiro identificados pelo próprio V.DIAS.
function vd483DiasGoogle_(cal,inicio,fim,instante,tz,r){
 var dias=Object.create(null),existem=Object.create(null),prefixo='VDIAS_DIA_483:';
 vd1462AgendaCalendario_(inicio,fim).forEach(function(e){
   if(e.tipo!=='Nacional'&&!(e.publicado483&&(e.pausa483||['Estadual MG','Municipal Itabirito'].includes(e.tipo))))return;
   var titulo=e.pausa483?(e.tipo==='Férias do treinador'?e.tipo:'Descanso do treinador'):e.descricao;
   for(var dt=e.inicio<inicio?inicio:e.inicio;dt<=fim&&dt<=e.fim;dt=deslocarVD95_(dt,1)){
     if(!dias[dt])dias[dt]=new Set();
     dias[dt].add(titulo);
   }
 });
 var remover=[];
 cal.getEvents(instante(inicio,'00:00'),instante(deslocarVD95_(fim,1),'00:00')).forEach(function(ev){
   if(!ev.isAllDayEvent()||ev.isRecurringEvent())return;
   var m=/^VDIAS_DIA_483:(\d{4}-\d{2}-\d{2})$/.exec(ev.getDescription()||'');
   if(!m||m[1]<inicio||m[1]>fim||!/^V\.DIAS — /.test(String(ev.getTitle()||''))||ev.getStartTime().getTime()!==instante(m[1],'00:00').getTime()||ev.getEndTime().getTime()!==instante(deslocarVD95_(m[1],1),'00:00').getTime())return;
   if(existem[m[1]]||!dias[m[1]])remover.push(ev);else existem[m[1]]=ev;
 });
 r.dias483=Object.keys(dias).length;
 Object.keys(dias).forEach(function(dt){
   var titulo='V.DIAS — '+Array.from(dias[dt]).join(' · '),ev=existem[dt];
   if(!ev){ev=cal.createAllDayEvent(titulo,instante(dt,'12:00'),{description:prefixo+dt});r.criados++;}
   else if(ev.getTitle()!==titulo){ev.setTitle(titulo);r.atualizados++;}
   else r.inalterados++;
   if(!existem[dt]||ev.getEmailReminders().length||ev.getPopupReminders().length)ev.removeAllReminders();
 });
 remover.forEach(function(ev){ev.deleteEvent();r.excluidos++;});
}

// R4.8.8. Somente datas, sem conteúdo privado do Calendar.
function resumo488_(lista,hoje){
 return lista.filter(function(e){return e.fim>=hoje;}).map(function(e){return {inicio:e.inicio,fim:e.fim,publicado:e.publicado};});
}
function ferias488_(){
 var itens=JSON.parse(PropertiesService.getScriptProperties().getProperty('VD_FERIAS488')||'[]');
 if(!Array.isArray(itens)||itens.some(function(x){return !x||!VD834_data_(x.inicio)||!VD834_data_(x.fim)||x.fim<x.inicio||!Array.isArray(x.mantidos);}))throw Error('Confira a configuração das férias.');
 return itens;
}
function gravar488_(itens){
 var p=PropertiesService.getScriptProperties(),json=JSON.stringify(itens);
 if(encodeURIComponent(json).replace(/%../g,'x').length>8500)throw Error('Limite de períodos de férias excedido. Sincronização interrompida.');
 if(p.getProperty('VD_FERIAS488')!==json)p.setProperty('VD_FERIAS488',json);
}
function publicarFerias488_(d){
 var lock=LockService.getScriptLock();
 if(!lock.tryLock(500))return {ok:false,erro:'Agenda ocupada. Tente novamente.'};
 try{
   var lista=ferias488_(),x=lista.find(function(e){return e.inicio===d.inicio&&e.fim===d.fim;});
   if(!x||typeof d.publicar488!=='boolean'||x.fim<vd1462Hoje_())throw Error('Atualize a agenda e confira o período.');
   x.publicado=d.publicar488;gravar488_(lista);
   return estadoGoogleAgendaVD945_();
 }finally{lock.releaseLock();}
}
function juntar488_(itens,inicio,fim,aluno){
 ferias488_().forEach(function(x){
   if(x.inicio>fim||x.fim<inicio||(aluno&&x.publicado!==true))return;
   var outro=itens.find(function(e){return e.tipo==='Férias do treinador'&&e.inicio===x.inicio&&e.fim===x.fim;});
   if(outro){if(x.publicado&&!aluno)outro.publicado483=true;return;}
   itens.push({inicio:x.inicio,fim:x.fim,tipo:'Férias do treinador',descricao:'Google Agenda',pausa483:true,publicado483:x.publicado===true});
 });
 return itens.sort(function(a,b){return a.inicio.localeCompare(b.inicio);});
}
function conferirFerias488_(){
 var cal=calendarioProfissionalVD_(),tz='America/Sao_Paulo',hoje=vd1462Hoje_();
 if(cal.getTimeZone()!==tz)throw Error('Confira o fuso da agenda profissional.');
 function meia(n){return Utilities.parseDate(deslocarVD95_(hoje,n)+' 00:00',tz,'yyyy-MM-dd HH:mm');}
 var lista=importar488_(cal.getEvents(meia(0),meia(60)),tz,hoje,deslocarVD95_(hoje,59));
 return {ok:true,nome:cal.getName(),periodos:resumo488_(lista,hoje)};
}
function importar488_(eventos,tz,hoje,limite){
 var antes=ferias488_(),lista=antes.filter(function(e){return e.fim<hoje&&e.fim>=hoje.slice(0,4)+'-01-01';});
 var marcados=new Set();
 eventos.forEach(function(ev){
   var desc=ev.getDescription()||'';
   if(!ev.isAllDayEvent()){if(desc.indexOf('VDIAS_SYNC_945:')===0)marcados.add(desc.slice('VDIAS_SYNC_945:'.length));return;}
   if(!ev.getTitle)return;
   if(/^VDIAS_DIA_483:/.test(desc)&&/^V\.DIAS — /.test(String(ev.getTitle()||'')))return;
   var nome=String(ev.getTitle()).normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/\s+/g,' ');
   if(!/^(ferias|ferias do treinador)$/.test(nome))return;
   var inicio=Utilities.formatDate(ev.getStartTime(),tz,'yyyy-MM-dd'),fim=Utilities.formatDate(new Date(ev.getEndTime().getTime()-1),tz,'yyyy-MM-dd');
   if(!VD834_data_(inicio)||!VD834_data_(fim)||fim<inicio)throw Error('Período de férias inválido.');
   if(fim<hoje||inicio>limite||lista.some(function(e){return e.inicio===inicio&&e.fim===fim;}))return;
   var antigo=antes.find(function(e){return e.inicio===inicio&&e.fim===fim;});
   lista.push({inicio:inicio,fim:fim,publicado:!!antigo&&antigo.publicado===true,
    desde:antigo?antigo.desde:Utilities.formatDate(new Date(),tz,'yyyy-MM-dd HH:mm'),
    mantidos:antigo?antigo.mantidos.filter(function(k){return k.slice(-10)<hoje;}):[]});
 });
 lista.forEach(function(x){if(x.fim>=hoje)marcados.forEach(function(k){var dt=k.slice(-10);if(dt>=hoje&&dt>=x.inicio&&dt<=x.fim)x.mantidos.push(k);});});
 return lista;
}
function estadoGoogleAgendaVD945_(){
 var p=PropertiesService.getScriptProperties();
 return {ok:true,estado:JSON.parse(p.getProperty('VDIAS_SYNC_945')||'null'),ferias488:resumo488_(ferias488_(),vd1462Hoje_())};
}
function sincronizarGoogleAgendaVD945_(eventoTrigger){
  if (!vd4DentroServidor_) {
    vd4ExigirGatilho_("sincronizarGoogleAgendaVD945_",eventoTrigger);
    return vd4Interno_(function () { return sincronizarGoogleAgendaVD945_(eventoTrigger); });
  }
 var ajustesVD=[];
 var lock=LockService.getScriptLock();
 if(!lock.tryLock(100))return {ok:false,erro:'Outra operação em andamento. Tente novamente.'};
 var p=PropertiesService.getScriptProperties(), r={ok:true,criados:0,atualizados:0,excluidos:0,inalterados:0};
 try{
  var agora=new Date(), tz='America/Sao_Paulo', hoje=Utilities.formatDate(agora,tz,'yyyy-MM-dd');
  var base=new Date(hoje+'T00:00:00Z');
  function dia(n){return new Date(base.getTime()+n*86400000).toISOString().slice(0,10);}
  function instante(d,h){return Utilities.parseDate(d+' '+h,tz,'yyyy-MM-dd HH:mm');}
  var a=agendaVD93_({inicio:dia(0),fim:dia(30)},[]), b=agendaVD93_({inicio:dia(31),fim:dia(61)},[]), c=agendaVD93_({inicio:dia(62),fim:dia(92)},[]);
  if(!a.ok||!b.ok||!c.ok||a.avisos||b.avisos||c.avisos)throw Error('Agenda com dados inválidos. Nenhuma sincronização executada.');
  var cal=calendarioProfissionalVD_();
  if(cal.getTimeZone()!==tz)throw Error('Fuso da agenda diferente de America/Sao_Paulo.');
  r.agenda488=cal.getName?cal.getName():'Agenda profissional';
  var eventos488=cal.getEvents(instante(dia(0),'00:00'),instante(dia(93),'00:00'));
  var periodos488=importar488_(eventos488,tz,hoje,dia(92));
  var desejados=Object.create(null), prefixo='VDIAS_SYNC_945:';
  a.eventos.concat(b.eventos,c.eventos).forEach(function(x){
   if(x.status==='Cancelado'||x.status==='Excluído')return;
   var ini=instante(x.data,x.hora), fim=new Date(ini.getTime()+Number(x.duracao)*60000);
   if(ini<agora)return;
   if(!x.id||!x.nome||!isFinite(fim.getTime())||fim<=ini)throw Error('Compromisso inválido.');
   var k=String(x.chave||x.id+'|'+x.data);
   if(!x.chave&&periodos488.some(function(v){return v.inicio<=x.data&&x.data<=v.fim&&!v.mantidos.includes(k);}))return;
   if(desejados[k])throw Error('Chave duplicada na agenda interna.');
   desejados[k]={ini:ini,fim:fim,titulo:'V.DIAS — '+x.nome,local:String(x.academia||''),desc:prefixo+k};
  });
  var existentes=Object.create(null), remover=[];
  gravar488_(periodos488);
  eventos488.forEach(function(e){
   if(e.getStartTime()<agora||e.isRecurringEvent()||e.isAllDayEvent())return;
   var desc=e.getDescription()||'';
   if(desc.indexOf(prefixo)!==0||!/^VDIAS_SYNC_945:[^\r\n]+\|\d{4}-\d{2}-\d{2}$/.test(desc)||!VD834_data_(desc.slice(-10)))return;
   var k=desc.slice(prefixo.length);
   if(existentes[k])remover.push(e);else existentes[k]=e;
  });
  Object.keys(desejados).forEach(function(k){
   var x=desejados[k], e=existentes[k];
   if(!e){e=cal.createEvent(x.titulo,x.ini,x.fim,{location:x.local,description:x.desc});r.criados++;}
   else{
    var mudou=false;

    if(e.getStartTime().getTime()!==x.ini.getTime()||e.getEndTime().getTime()!==x.fim.getTime()){e.setTime(x.ini,x.fim);mudou=true;}
    if(e.getTitle()!==x.titulo){e.setTitle(x.titulo);mudou=true;}
    if(e.getLocation()!==x.local){e.setLocation(x.local);mudou=true;}
    if(mudou)r.atualizados++;else r.inalterados++;
   }
   ajustesVD.push(e);
  });
  Object.keys(existentes).forEach(function(k){if(!desejados[k])remover.push(existentes[k]);});
  remover.forEach(function(e){e.deleteEvent();r.excluidos++;});
  vd483DiasGoogle_(cal,dia(0),dia(92),instante,tz,r);
 }catch(err){r.ok=false;r.erro='Sincronização incompleta: '+mensagem(err);}
 finally{lock.releaseLock();}
 // Ajustes fora do bloqueio compartilhado com salvamentos.
 var falhas=0;
 ajustesVD.forEach(function(e){try{vdAlertaAgenda_(e);}catch(err){falhas++;console.warn('Lembrete V.DIAS: '+mensagem(err));}});
 if(falhas){r.ok=false;r.erro=(r.erro||'')+' Lembretes pendentes: '+falhas+'. Sincronize novamente.';}
 r.data=new Date().toISOString();p.setProperty('VDIAS_SYNC_945',JSON.stringify(r));
 r.ferias488=resumo488_(ferias488_(),hoje);
 return r;
}
// Executar somente no editor, após validar a sincronização manual.
function instalarSincronizacaoVD945_(){
 var lock=LockService.getScriptLock();lock.waitLock(10000);
 try{var ts=ScriptApp.getProjectTriggers().filter(function(t){return t.getHandlerFunction()==='sincronizarGoogleAgendaVD945_';});
 if(!ts.length)ScriptApp.newTrigger('sincronizarGoogleAgendaVD945_').timeBased().everyMinutes(5).create();
 ts.slice(1).forEach(function(t){ScriptApp.deleteTrigger(t);});
 Logger.log('Sincronização automática configurada.');}finally{lock.releaseLock();}
}
function pausarSincronizacaoVD945_(){ScriptApp.getProjectTriggers().forEach(function(t){if(t.getHandlerFunction()==='sincronizarGoogleAgendaVD945_')ScriptApp.deleteTrigger(t);});}

function vdAlertaAgenda_(evento){
 var popup=evento.getPopupReminders();
 if(popup.length===1 && popup[0]===30 && evento.getEmailReminders().length===0)return;
 evento.removeAllReminders();
 evento.addPopupReminder(30);
}
function ATIVAR_SINCRONIZACAO_VDIAS(){ vd4ExigirContextoInterno_();
 if(!ehTreinador(emailLogado()))throw Error('Acesso restrito.');
 instalarSincronizacaoVD945_();
}

// MISSÃO 9.5.1 — metas independentes, vigência por semana civil.
function metaSemanaVD951_(){
 var iso=Utilities.formatDate(new Date(),'America/Sao_Paulo','yyyy-MM-dd');
 var d=new Date(iso+'T12:00:00Z'); d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));
 return d.toISOString().slice(0,10);
}
function vd1463GravarMeta_(props,chave,h,semana,meta,modo) {
  var ultimo=h.length?h[h.length-1]:null;
  if (ultimo && ultimo.semana>semana) throw Error('Existe uma meta futura. Confira o histórico.');
  if (ultimo && ultimo.meta===meta && (ultimo.modo||'personalizada')===modo) return;
  var item={semana:semana,meta:meta,modo:modo};
  if (ultimo && ultimo.semana===semana) h[h.length-1]=item;
  else h.push(item);
  props.setProperty(chave,JSON.stringify(h));
}

function vd1463AtualizarAuto_(codigo,frequencia) {
  var p=PropertiesService.getScriptProperties(), chave='VDIAS_META_951_'+codigo;
  var h=JSON.parse(p.getProperty(chave)||'[]'), semana=metaSemanaVD951_();
  var atual=h.filter(function(x){return x.semana<=semana;}).pop();
  if (atual && atual.modo==='automatica') vd1463GravarMeta_(p,chave,h,semana,frequencia,'automatica');
}

function metaVD951_(d){
 var lock=LockService.getScriptLock(); lock.waitLock(10000);
 try {
  var aluno=acharAluno_(d.codigo); if(!aluno) throw Error('Aluno não encontrado.');
  var chave='VDIAS_META_951_'+normCodigo(aluno.codigo), p=PropertiesService.getScriptProperties();
  var h=JSON.parse(p.getProperty(chave)||'[]'), semana=metaSemanaVD951_();
  if(d.salvar===true){
   var modo=d.modo==='automatica'?'automatica':'personalizada';
   var m=Number(modo==='automatica'?aluno.freq:d.meta);
   if(!Number.isInteger(m)||m<1||m>7) throw Error('Informe uma frequência ou meta de 1 a 7 sessões.');
   vd1463GravarMeta_(p,chave,h,semana,m,modo);
  }
  var atual=h.filter(function(x){return x.semana<=semana;}).pop();
  return {ok:true,meta:atual?atual.meta:null,modo:atual?(atual.modo||'personalizada'):null,semana:semana,historico:h};
 }finally{lock.releaseLock();}
}


/* MISSÃO 9.5 — conclusão confirmada, histórico independente da prescrição atual */
function isoDataVD95_(v){
 var s=normData(fmtData(v)), m=s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
 if(m)s=m[3]+'-'+m[2]+'-'+m[1];
 if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return '';
 var d=new Date(s+'T12:00:00Z');return !isNaN(d)&&d.toISOString().slice(0,10)===s?s:'';
}
function deslocarVD95_(iso,n){var d=new Date(iso+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
function semanaDataVD95_(iso){var d=new Date(iso+'T12:00:00Z');return deslocarVD95_(iso,-((d.getUTCDay()+6)%7));}
function chaveSessaoVD95_(sem,ses){return String(Number(sem))+'|'+texto(ses).toUpperCase();}
function nomeExVD95_(s){return texto(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ');}
function progressoMetasVD95_(codigos){
 var props=PropertiesService.getScriptProperties(), atual=metaSemanaVD951_(), hojeISO=isoDataVD95_(hoje()), out={}, hs={}, grupos={}, registros={}, ledger={};
 codigos.forEach(function(c){c=normCodigo(c);hs[c]=JSON.parse(props.getProperty('VDIAS_META_951_'+c)||'[]');out[c]={meta:null,realizados:0,percentual:null,faltam:null,sequencia:0,historico:[],semana:atual,status:'Sem meta'};});
 if(!Object.keys(hs).some(function(c){return hs[c].length;}))return out;
 var lock=LockService.getScriptLock();lock.waitLock(10000);
 try{
 var ss=planilha(), sh=ss.getSheetByName('MetasSessoesVD95');
 if(!sh){sh=ss.insertSheet('MetasSessoesVD95');sh.getRange(1,1,1,4).setValues([['Codigo','Sessao_Prescrita','Data_Conclusao','Semana_Civil']]);sh.setFrozenRows(1);sh.getRange('A:D').setNumberFormat('@');}
 function linhas(s,n){return s.getLastRow()>1?s.getRange(2,1,s.getLastRow()-1,n).getValues():[];}
 linhas(sh,4).forEach(function(r){var c=normCodigo(r[0]);if(hs[c]){if(!ledger[c])ledger[c]={};ledger[c][String(r[1])]=isoDataVD95_(r[2]);}});
 vd4LinhasPresc_(aba(ABA_PRESC)).forEach(function(r){var c=normCodigo(r[0]);if(!hs[c]||!hs[c].length||!texto(r[3])||!texto(r[5]))return;var k=chaveSessaoVD95_(r[2],r[3]);if(!grupos[c])grupos[c]={};if(!grupos[c][k])grupos[c][k]=[];grupos[c][k].push({id:vd4MetaPresc_(r).id,nome:nomeExVD95_(r[5])});});
 vd4LinhasReg_(aba(ABA_REG)).forEach(function(r){var c=normCodigo(r[1]),dt=isoDataVD95_(r[0]);if(!grupos[c]||!dt||dt>hojeISO)return;var k=chaveSessaoVD95_(r[9],r[3]), meta=vd4MetaRegistro_(r), ex=meta.posicao || nomeExVD95_(r[4]);if(!grupos[c][k]||!ex)return;if(!registros[c])registros[c]={};if(!registros[c][k])registros[c][k]={};var m=registros[c][k];if(!m[ex]||dt<m[ex])m[ex]=dt;});
 var novas=[];
 Object.keys(grupos).forEach(function(c){if(!ledger[c])ledger[c]={};Object.keys(grupos[c]).forEach(function(k){if(ledger[c][k])return;var m=(registros[c]||{})[k]||{}, exs=grupos[c][k];var nomes=exs.map(function(e){return e.nome;});var datas=exs.map(function(e){return m[e.id] || (nomes.indexOf(e.nome)===nomes.lastIndexOf(e.nome) && m[e.nome]);});if(datas.some(function(dt){return !dt;}))return;var dt=datas.sort().pop();if(dt<atual||dt<hs[c][0].semana)return;ledger[c][k]=dt;novas.push([c,k,dt,semanaDataVD95_(dt)]);});});
 if(novas.length)sh.getRange(sh.getLastRow()+1,1,novas.length,4).setValues(novas);
 Object.keys(hs).forEach(function(c){var h=hs[c], o=out[c];if(!h.length)return;var cont={};Object.keys(ledger[c]||{}).forEach(function(k){var dt=ledger[c][k];if(dt){var w=semanaDataVD95_(dt);cont[w]=(cont[w]||0)+1;}});
 var w=atual, seq=0, aberta=true;for(var n=0;n<520&&w>=h[0].semana;n++,w=deslocarVD95_(w,-7)){var m=h.filter(function(x){return x.semana<=w;}).pop();if(!m)continue;var f=cont[w]||0, item={semana:w,meta:m.meta,realizados:f,percentual:Math.round(100*f/m.meta),faltam:Math.max(0,m.meta-f)};if(n===0){Object.keys(item).forEach(function(k){o[k]=item[k];});o.status=f>=m.meta?'Meta alcançada':'Em progresso';}else if(n===1&&f<m.meta&&o.realizados<o.meta)o.status='Baixa frequência na semana anterior';if(n<12)o.historico.push(item);if(aberta){if(f>=m.meta)seq++;else if(n!==0)aberta=false;}}
 o.sequencia=seq;});
 return out;
 }finally{lock.releaseLock();}
}

function vd10Data_(v){var s=String(v||'').trim();return /^\d{4}-\d{2}-\d{2}$/.test(s)?s.split('-').reverse().join('/'):s;}
function vd10Salvar_(d){var lock=LockService.getScriptLock();lock.waitLock(10000);try{if(!acharAluno_(d.codigo))throw new Error('Aluno inexistente.');if(!/^\d{4}-\d{2}-\d{2}$/.test(d.data)||!isFinite(Date.parse(d.data))||new Date(d.data).toISOString().slice(0,10)!==d.data)throw new Error('Data inválida.');if(!(Number(d.peso)>0&&Number(d.altura)>0&&d.percentual_gordura!==''&&Number(d.percentual_gordura)>0&&Number(d.percentual_gordura)<100))throw new Error('Confira peso, altura e gordura.');var r=listarAvaliacoes_(d.codigo);if(!r.ok)return r;if(r.avaliacoes.some(function(a){return vd10Data_(a.data)===vd10Data_(d.data)&&Number(a.peso)===Number(d.peso)&&Number(a.percentual_gordura)===Number(d.percentual_gordura);}))return {ok:false,erro:'Possível avaliação duplicada: mesma data, peso e gordura.'};return salvarAvaliacao_(d);}finally{lock.releaseLock();}}

function vd104Colunas_(sh,d){
 var keys=['circ_antebraco_esq','circ_antebraco_dir','massa_muscular_pct','porte_muscular','nivel_atividade','projecao_abdominal'];
 var vals=keys.map(function(k,i){var v=d[k];if(v===''||v==null)return '';v=Number(v);if(!isFinite(v)||v<=0||v>(i<3?100:5)||(i>=3&&!Number.isInteger(v)))throw new Error('Confira os campos de composição e medidas.');return v;});
 if(sh.getMaxColumns()<39)sh.insertColumnsAfter(sh.getMaxColumns(),39-sh.getMaxColumns());
 var head=sh.getRange(1,34,1,6).getValues()[0];
 keys.forEach(function(k,i){if(head[i]&&head[i]!==k)throw new Error('Coluna adicional ocupada: '+(34+i));});
 sh.getRange(1,34,1,6).setValues([keys]);return vals;
}

// 10.5 — fotos privadas, exclusivamente treinador.
function vd105Chave_(codigo, ts, vista){return 'VD105_'+Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,JSON.stringify([normCodigo(codigo),String(ts),vista])));}
function vd105Pasta_(){var p=PropertiesService.getScriptProperties(), id=p.getProperty('VD105_FOLDER');if(id)return DriveApp.getFolderById(id);var f=DriveApp.createFolder('VDIAS - Avaliacoes privadas');f.setSharing(DriveApp.Access.PRIVATE,DriveApp.Permission.NONE);p.setProperty('VD105_FOLDER',f.getId());return f;}
function vd105Fotos_(d){var codigo=normCodigo(d.codigo),ts=String(d.timestamp||''),vista=String(d.vista||'');if(!['frente','lado','costas'].includes(vista)||!ts)throw Error('Identificação inválida.');var lock=LockService.getScriptLock();lock.waitLock(10000);try{var r=listarAvaliacoes_(codigo);if(!r.ok||!r.avaliacoes.some(function(a){return String(a.timestamp)===ts;}))throw Error('Avaliação não encontrada.');var p=PropertiesService.getScriptProperties(),k=vd105Chave_(codigo,ts,vista),id=p.getProperty(k);if(d.operacao==='ler'){if(!id)return {ok:true,foto:''};var b=DriveApp.getFileById(id).getBlob();return {ok:true,foto:'data:image/jpeg;base64,'+Utilities.base64Encode(b.getBytes())};}if(d.operacao==='excluir'){if(id){DriveApp.getFileById(id).setTrashed(true);p.deleteProperty(k);}return {ok:true};}if(d.operacao!=='salvar'||d.consentimento!==true)throw Error('Confirme a autorização do aluno.');var s=String(d.foto||'');if(s.length>800000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s))throw Error('Imagem inválida ou muito grande.');var bytes=Utilities.base64Decode(s.split(',')[1]);if(bytes.length<4||(bytes[0]&255)!==255||(bytes[1]&255)!==216)throw Error('JPEG inválido.');var f=vd105Pasta_().createFile(Utilities.newBlob(bytes,'image/jpeg',Utilities.getUuid()+'.jpg'));try{f.setSharing(DriveApp.Access.PRIVATE,DriveApp.Permission.NONE);p.setProperty(k,f.getId());}catch(e){f.setTrashed(true);throw e;}if(id){try{DriveApp.getFileById(id).setTrashed(true);}catch(e){return {ok:true,aviso:'Foto anterior não removida do Drive; revise a pasta privada.'};}}return {ok:true};}finally{lock.releaseLock();}}
function vd105ExcluirAvaliacao_(d){var lock=LockService.getScriptLock();lock.waitLock(10000);try{var p=PropertiesService.getScriptProperties();['frente','lado','costas'].forEach(function(v){var k=vd105Chave_(d.codigo,d.timestamp,v),id=p.getProperty(k);if(id){DriveApp.getFileById(id).setTrashed(true);p.deleteProperty(k);}});return excluirAvaliacao_(d);}finally{lock.releaseLock();}}

// VD108 — autenticação adicional somente para avaliações.
function vd108Hash_(s){return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,String(s)));}
function vd108Valido_(codigo,email,token){if(!/^[a-f0-9]{64}$/.test(String(token||'')))return false;return cache().get('VD108S:'+vd108Hash_(token))===vd108Hash_(codigo+'|'+email);}
function vd108Operar_(acao,d){
 var codigo=normCodigo(d.codigo), aluno=acharAluno_(codigo), email=String(aluno&&aluno.email||'').trim().toLowerCase();
 var c=cache(), lock=LockService.getScriptLock(); lock.waitLock(10000);
 try{
  if(acao==='vd108Sair'){if(/^[a-f0-9]{64}$/.test(String(d.avToken||'')))c.remove('VD108S:'+vd108Hash_(d.avToken));return {ok:true};}
  var k='VD108:'+vd108Hash_(codigo), now=Date.now();
  if(acao==='vd108Enviar'){
   if(c.get(k+':wait'))return {ok:false,erro:'Aguarde 60 segundos antes de reenviar.'};
   var count=Number(c.get(k+':hour')||0), total=Number(c.get('VD108:global')||0);
   if(count>=5||total>=30)return {ok:false,erro:'Limite temporário de envios. Tente mais tarde.'};
   c.put(k+':wait','1',60);c.put(k+':hour',String(count+1),3600);c.put('VD108:global',String(total+1),3600);
   if(aluno&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){
    var salt=Utilities.getUuid(), n=parseInt(Utilities.getUuid().replace(/-/g,'').slice(0,12),16)%1000000, otp=('000000'+n).slice(-6);
    c.put(k,JSON.stringify({salt:salt,hash:vd108Hash_(salt+'|'+otp),email:email,exp:now+300000,tries:0}),300);
    try{MailApp.sendEmail(email,'V.DIAS — Código de confirmação','Seu código de confirmação é '+otp+'. Válido por 5 minutos. Não compartilhe. Se não solicitou, ignore.');}catch(e){c.remove(k);return {ok:false,erro:'Não foi possível enviar. Tente mais tarde.'};}
   }
   return {ok:true};
  }
  var raw=c.get(k), q=raw?JSON.parse(raw):null;
  if(!q||q.exp<=now||q.tries>=5||!email||q.email!==email)return {ok:false,erro:'Código inválido ou expirado. Solicite outro.'};
  q.tries++; if(!/^\d{6}$/.test(String(d.otp||''))||vd108Hash_(q.salt+'|'+d.otp)!==q.hash){if(q.tries>=5)c.remove(k);else c.put(k,JSON.stringify(q),Math.max(1,Math.ceil((q.exp-now)/1000)));return {ok:false,erro:'Código inválido ou expirado.'};}
  c.remove(k);PropertiesService.getScriptProperties().setProperty(vd109EmailKey_(codigo),vd108Hash_(email));var token=(Utilities.getUuid()+Utilities.getUuid()).replace(/-/g,'');c.put('VD108S:'+vd108Hash_(token),vd108Hash_(codigo+'|'+email),7200);return {ok:true,avToken:token};
 }finally{lock.releaseLock();}
}

function vd109EmailKey_(codigo){return "VD109EMAIL:"+vd108Hash_(normCodigo(codigo));}

// VD11: somente imagens genericas, sem acesso a planilhas ou dados de alunos.
function obterModelosAnatomicosVD11(){return ["data:image/webp;base64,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","data:image/webp;base64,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","data:image/webp;base64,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","data:image/webp;base64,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","data:image/webp;base64,UklGRuIWAABXRUJQVlA4INYWAAAwlQCdASqwAIoCPjEYikQiIaEkoHM6yJAGCWlu4XVRFxya/QeKvoP+Ve5fOiia/Kfwh+t/vmkKfj39QyxrrI8L7+u9LPrn/yvcA/mv9A/1/Iu/Wv+h7A/8g/qP/O/u/sN/9v+q9K/0p/7/898Df68+lx7SvSA/a8cg/LlypZviWbUR+JsXZGflrzPUumg9ldpKzVKMpWYZQNpKGWyaHZx+ItXfSV6O6+gVmKExy6jXvqTQquVcSVyIE3K0trho2ItDXtO71iuUV0NjMNehnhqi73ijoCTdP47ku96IviU5p4uyNluAGfz5QvNqvEc8VLkRjRweoxiDcsBggtThYp2JCDD9mdxMZ6LGgd7pZflz8SHiSdXReCdE61dXLnYT9q6Rj82hbM1KvMEY3aast5upthgTe7SMDGgj+A3BMWZG9C+UtcAcQZwA0w0fuLZy2vpjHulEWlOGoh7sglseDrEhPhZMFEVyl+tW/v7TvlPhi0QDZpkn2GjweAou1djgA8x/0/2+3xynbh7d/jfmVtCV8Vht+C05zxBwlpOjKinIPe4PTyaP0qc4UJye+GE1339Jq0utZYUpAyg3SI2iaHsg7eOKnhYOX4eh0ndXtGmsbXgjd6hkWlMYUnmgIhxRhNLKZEO3ztfAPL/mNui0J3metjpUhjIoKcpatw1V4SbG/kfxkbG5xg2D79Hs4YwuAQHIS9uhkrCzKkn7pbypkbQrG/aZsKqphimW/NkTx8jbTwRvZrdZpN/CImbxeI4RWHAHQCQFmz3EpqPxouitc38VjBbjoO6HFEL1HtIK7jD50Aio+YnlaGrgamkCZDT5IODsx8wyPzXfUU1GSv5l5yld5FULMbrVX6SjzpSPQQenCt6ZIqq7Sw6SGkPP+N9Gc6xiglRWxiexTujW5GnSsZpgYu8L/I9342GDR7XyV63MiResLCRrq9d5c4n4ukbRwXcgGSf1DpGjR/ERA/V17l9v/1X9CfcgpeJhx77mh881f/7cz1Vu63yYO1ciclVT7bubTdv0QvfQwCDKJp3t/UCxx7aCP+B5a1/6iSuYA62gNrldANUo2GUfagiLnl4dJi+bVY3Ndty59ppiGFkZ/v89Der3JN7efbldTczzDGe5gFI8m7jDE5vS9eqPe7Hzr5eWPdKzt5/MLkb/NDnWEBtykuKMejoFJ3CIpmDo9/+X38uEelM7IWO9iy4jsMSme45uhsfKLA0WM9tav1iCsYSNKKTyHcOr+ApEzqAkMYN4cRSFL+PHVb4R20sUfJ0UebEL9JSBkwEg7qIuGbGGxlwIy6jOe0onnaIR8ADI2+ZZJg8btuY4S8yRdQdolmFY90jKo8yvBC5pRpT6rnTc0Haqewsg05ebV32v+jgtZqIOSNoYqmw+aqnH4iCQxnvSTbcsTNjcxErwzTEefYJsN+j3gHFyhuitRNHCY0Dfo+AEO7PbwNamzNI1v0fAB43u+0T0/oeZoxPra082rzPUIjlv8UBEznGdK5v/cii8X/aLGgj+phTWApgIihLcVrnIPUiRNSBexD2U2ggOfIpYZtiaYyKya9SQ7rnJnrGMGwItwx1tOmkpjZvhxHAWNBIqO+kxAAD+/+aXDT96+Zf7+E/xoAA4SO7IVZ/3O3hcT82nVRed+Sawb7Y++cZ8zkjEpKgXbp0ryo4duMA8ZtZZlbYn5exMY+6eAeUdTcXVy/gtQs1A/CbymoQB9k4MZRWi+lVMkeoPn4JdEiBFzLuqxEvqlOF4FvAd+s4TTyfAr+Oc7ivU9eJ1Aqva8/5E0p4fXRl+ib8maNHmKl5u+5msE0jOcKzqSSQzQGQ3imkb7woCabCxBhwQlefprsDLrYQBgkP4+7RTrWRkKdCtKHwCeVWRmDRSxIoWVOlvEvDWUHs/j2kwUHxFxU8jFXjd4eA9TjNs5eaC37PugfjaUzWvbLUsATpC0eXDjZIDJIKphTP9UeCDVz9gKg0rEWkeK2L7yO8EQnIS3wLoPTYpZ5J6OgAoSgG0UeQc1Qps5THmsUGurMC+FRpRgOzeX7D8HDxYPgk6gcfHx8PLFMxPBFxG2opE5Orh9ndFaayObSK3Ttq0AuWuWkv4XtT/dlp5evtLvKH8SjsXkUTBxmTS/bixGEdh/GxreH/9l2GYdo+PHXGMh1DW91ZiDIM1NJdtFnkViBDqThiG7nn7p3gY/Av+LL5DmVi2JEH75R8+PFsG9BBRDgVBenRNiO1x5xv8iDjgc1MEOyvyUCGRX13PIbznRl/e2XPetmnnLPChprBOpSq4gtCN2iAd9aXuhleOrJ2GCVdQE68B6zvpNgQIPFfc4Wqc4uAoAuIC9TmL3mvHs9LfhT7iPluSFTjqkag+h4kHKj5myWDRUg76Ke7/ygcd5qdzvOBroiZJLSpTQ7SxuoUfpW1UaKHB8qTHobSOaQ/W1pafi05ovsNWJH0OPmBly225Sm+5P+43tjtELgTLaX8pF+vicEasLxNWm1BBr81vMdq32275QOzQEAtcPEI9zaN1dXCMwUQWV0OnP+rYgvBBwNTY37WidryzFEjoZ56L0lq+Ux2Tz+cPcC8q5iJaaUMbEfYjT5Jl3s7TwDGn1bF8B218CGV53EIGt4IfNFcK4xHXtqv6qoZneY3ZgV8UveT4BtHlJ0rmdvVzQQTExNWUCGfon6xhL42rxjIcYTnrlTD3bGxKXYoxrS2HRRLOd6KEU8fXzWMWwu34fxl4R5pOR7Z3bAaGaknWkdxjGZ9yS/m0yhChk6hwuUpLbEM7DG9tYIkcSGv5xHih4OGYG/JvwlDGZcv5dgPrO4RXjEW+rsfK32t7s4PPgITjzNV6SK+RNlKehV0UZ+S/y635tzI1zzLgbQbYb1BYzs+wrI/dm1+qvdd5VpeOQVp0KOjSYbYZDKK46CbCS4aFyAJK70b2SHjyRSEsvLyQW4nI+aiAxCJmJZ7TjJgxNilKq90cWnB68vBcACpT9RTTR22ble5wkCG7m64yrTjADDIIadx/7SegerHZksCfZ85G/kboPxfGdMJ9wdKiLG0Dn6ex4iKwFTHdRM0b9zFqFnHXuDNFsHXodGlnBvNb5JUqe22NDPfdz8/NnLN2JomrBNWu9zWJVoHBDEVhmpvHLps8Gfp80qBYXEeJ9urRVkucb80c4kTq/FyWflzKAW9EIBapum1tFmcNPxRYzJQHEv6tMsDVmcGB7i4k0iZGRbOZ4SnYxoNYkp50zdeJRLmM+uq5/HO+b5Uz7vsvZHj+5IKASJ1sQhrZgV7/aH7ZEmLByIrFDaca7UHOfTIPqlZPEMfsqfb/fO2yOeqihTOZ0+wwwym7ubrjK0p9d6HEtM4XLJ58GszsG9mIWshAgFUEeP69ig1xO5mrdReteLqkNwDpVwb7mO3VcvxUsJzmFSmlPHKiltaffspFa7IjLyWEOvQQZ4CgJZgnIiDSHuA//QjBvND2frNptR4YoZORBTiDh+rKvBRAPSSUy8lAw6w/bB2orHjg4dtQOzSA3D4xsEHELZiXpREpIWty5EKSR9JnpaNnZ518FjVrsbjJTx5G1aXm13td7fpbwWTIq80npyqROw2tRKwRPYBdgiOt0zBquwJjw3hPKTb61EBwhIUc9XCcyg0ltM6v3hFK5J9uIaxBojWJf0JoovS1lsV3+FzolnWxivVmfV2TudGqL4ItS7F5vwPt6tU5ceT9ytS2vv+FQJJ2GsXVvTBw09snMVcGnEwwcFdG51ofr08MjvIf6IC615xPe6yjxUL/vN1nRRcQohhTsnKVshLzLPrLmg/FjwoggG6vt4DF0omttp4il4arI/yzniDI6CrRcWuqOeB5KXuQgLd73sEs9gu07TEnGGHonZTzpQLFEKCCaWdaRbuZNR/gEY9AOT92af5G6QoKnJUx3NZQGFubjs2/7AVAHod3v7ok+dz1/ljiT6LLe0D9nKDl5XlGJfHK60vTUkKW1Xzd+yQZQOtBpjMQXK1Cfe1KjJAqLrfFL+/ai9zZKi8QlUZFLryzpY4SZEh5dl+nUi4B3WVl3U2GajmMBNN0nv10qx94hjBC+DII8ikO3ELg7LQIQKZFn+MhH84q9NoCwzuymLkyEOlxeNUPJNu173VKHE6g6lbXhJxKkxcF/tlqaRe1q8gdwY/gnXLjUXbtQgz5nFhRB9tFI/ngSn9mEWz3bZxKImMHxjEJjrUr8YZ68i/CTz5jSbvn5izQ35F8I//TPA7a+/OzUwT76tURYlPERwZ3201nGDarG/o0BexzV10qyMpRRpMIsmekA0qwo5m/RHxc2gy/BehNtyIWANw/njLkXaDB9lP2uhznZVS0icrdewHfzLt9U/iwZop/PRtDlgfulYdxV0Y2ZdkLsz85t3xjU5SNmMxVz0qUiQEbgieU431dqILoLiW7KmuFChv1EF/hAtzQ1iXim3vyrx8RJgcDTEa8Ds38pE4LZQ82kyseaHkafhT7E25sQPVV1zfq6z6i3I+J9Vf5odeJ/x+Yn155eMrKXWbj8gyiBVZVbHDiTNb3/KbVnNzR4SfKXVnHWipzxSftGRUJuU3rWNi2RdQ+knKHvMse+gALnRFCfqNnkUtO4itV1NqFmKsbILEo10bKHIiUeocALZje7sAcXScdlLZkxm5X8sfG5upR8wMTniu/gjt4aav5lrFq9qEl5d7b7wFiF3SEYNoPGscLPmAwmEo/hCZ322orBQfmlPDRsD5ssnzofHPZO0pXwuvb7O15etsAofoFGqMivrZvBuV/b5LJXht4IlYILEzK5T08MoqvB7mhmLd5tP7OXVrdBnFlPTvhxePmOxzJyQccyQqhcXpbxle/n4AzK8zrRBhU23T5X1efefaV/XXmTWTvpUQ7HUXC4820jvtNUJSwzYbfDOppmpKoUiT7rhTFJ+Jnvazn0KdOQth/RJQLcOvF8vfjeiclsmKb57+dvu/rEmvi2fG3Upti4dwWdVYNMZCi/yABFyxeD/tVFAfknczQR1ydj94g9krz1SLlukFWY+Jao8iIpEOFha+84CJdJBD3a1Qe1Onp1HBNv0BhAwsE/igwG74YrV74zCxsFTuzwo2bl2oAxhZzvdwcbmU1Hiyri28YVBopH3DrPtq6RutBYI4c1ue1onEanlDcTIKtqhs415N6/nmCTIwlh9j+bHOa/d9OqH2xSxW5qXeMabYl2cO4LeSeHjTdf14xJdM77GrdahTGBLWAr1WIaKFwhjS2xNYfGsye6O/IOtgG92PipWotzjA/mMOu+GVxw9IBBdHhR+5/RZqOO8PhwcT4F0WmncQxK6OK3ajt7aUvx8ID4tZPxeSDFSZSGMomwBZ2nOilnnXunX4YS1yvmBrr6l7SEh4Rvxr3PFca/XxPg43mKM2qaJhMYN3iR0z+jUT0XxDFG4Veixh/PJ19OlkLn2eO+UDjsoioAHpgj3h0kHFDxrUTAbiNBCgnQ3LkyD+nLknSGzdZENylF34BIy1/0Fi8YjvVHleA+skWR0wZ/0J35NSm+Qb0Ls9W0B182JsFIe2Sfz8DEAEgkGt0z84AHq+Oe+jQPada7NNem1EQxZUrNqtFP2PFww8IOT1cewDSVYAzVWACTIqetnpOKhhuYgZfbr1MJuPyH2vbLvWWMX+rOd9pvzLny+/7RIsI636iFpF74tgPr1w53gkNDCducBuiyyEGmRud6dJ3HTmXxZccv+UbZZI3Kyq1dVhdXiF6KhZz6qVCLAixoNQXN6fnBup3+liYMv5YvQfLmD0PnNVQnLJwhIkOiBIPJTJmmJfC7ouHVm8bd67ooNbasOkXirkfkI8cGs4Zgq8P0Jlu2/0IcMBS0PcHlohlddTIbG6gP5a13XzOGJG7vkdO0BP+E1MwUE8e4WXC5Lo2Hn/YxK08E/JNeMcq6uJq8ezRFDf1w3Wcp4NofnI5CAJ+8EGQK3hj96DVJlzkoWgGSPEBNxngUkxvMXuMIej9cWIvHJFtc2T5iYD7vnD1q0msKJJRsFzAKz96KQRPxpDNXFFPZ+Fifzk+WeycDU86nQBMbU0CkMyZFm13o6uOkLTgGFlV22pR+REaRulEsUGHv/IbRlSWKdTH0hLIjAJXbzNI6PMXt5oegn4lelkfgyPmqKoGgAD3H8ZSvIc6hVcQV+69Y5kZtOwCN3+DitYpxx6W7IW2GUdEFiEqPASkzY+noH3Ha0TtafUMsbMkyeTXWWC8y4SUY3PG7Huu/MAlSb2Rs/7J5nrd/h/6SSF0X0USTrdfMIVYkpFltgk1n/ALuLPoLPgQqgMJpY8+JXEJPV1bRT/AKHIstLJ5QGhz7hTQ6i5he6exvo8T52ohUvB5E7llyCXHBroa43PXEIYV9EAylfuLywjFbo2y2veUiOByThOc5plrZvw0jHG/QkZhIDFXAeAVkMCDxNaLt92QkvVLb5f0xWQDl2X0Rfwf72nBVi1X2voeLdG2p4KYjYuNgjq9knYuWASzNRHsYl84bUNmKLUdYaSIri7XF97iF9zgKximeZZ2DOl+rbomiIrMWWzpfnOxUIgoCMAXctrZ5A5VIifdIo724uSj2rRXrhpE/ILQBlE36pqmlBRDtx3IZ7i425EqjAaGxhtuB28rbzIzLaq1fXIczE6RnBCcl1uR2zc7/5C3wF45DuFhY+Lt/7voSi0dwsKbQVpTPy5THaGX0vX7ZF92Kp6JhJN0NqxdBWw0YtyDC6GAfVCb4IEHD4Ppkpf21bqfGdJjgxbPHSL7aHPqVpZWB82CYdhXOMYgFZwvjoI6qLpFJ8SE3AikIRs6188dzUyzSceQPMlCQfBYdGhcf88ErK4iMhRrz9WhPljiUxvokex8LXFkqjTQVTJ1Ze6R9bfF6Mk4pds23PxVx6yf1qM8+tKdDcywLSCzVq1RU5KQRTBVhIrV+jBqZxITeOVSJZBPsN1TLMzQz/bwJcFJVY2e4/Ab51+6jbVuoikpX5xnOdUsU/fALNpEhmg0Nf3eikhR0etYWsljyU6YQq4X1uzIca9wlfGVjjhFKUPVw1K1c/ZsuZJ/Uqdrw+qssZYLOjrAlhQQ88aoR7FOCo920cQkdq6D72exyDqfgVlulc4fUz3t4OGE6rkKlPBn/DOMI8c6/izZ5naHTat3u0IBU3+H1nKpWusJ8xE8b6XcDo2X9UkmDF6Ww30jQQywsSJLabF2e4V7R/CIcEMyinVSfr/WIxgX0wP6CpNfbPIa9rglYrHK99UCXibS/NQ3tJIzquoSJHVOs0Ud85RYFBe2/6HawRMBlJxLQwzTCX1VN545j+P7HJPVCDZip+m/I2HXwN11dfIhOuYwxaJZYmuZ6akKBVgJxQNgM2/dIQaw6w0NT++zfJvBcvF5C8I4bU1tpcA68CeTqGDM35OZykxcPzl1yKoRpeBwg3JSk9i+waNVOlxMChL033zLVoUF+luSCASSGmyFrp77mGUqQp3zEIwgtO1O8bce9+Eoez6PjifAnQHxgzUMUDYTpYkwzn5Py/Yf34SrAW2VWJphq/la7zlMtyjL3ETwsfiRB1JY7EBo/JbT1pTLGBaC7NBZ+vDZ/jAk0FMhkA28ZxSt8UxLonai1QEzfr71H4VV7G6wG4t7tinHgUJ/dpqhVgthMAeF1n+YCsi4h9eClU5s4mO2rxjtLPHs5D4leNpIkTkfoum90SlY2eO/csymPVjf8ewNXgOzIkZZsRIZI3RWgfp7u3nBCsU3hOxtNHHsT1jsTYMPYJymJyler3/i8nVrqvkDYkMy3oLfRumMxYhisH+LrP5RBK0Aei33ZxUACuzLDrHfeKIAAAAAAA==","data:image/webp;base64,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"];}

function vd13Pix_(){var raw=PropertiesService.getScriptProperties().getProperty('VD13_PIX');return raw?JSON.parse(raw):{chave:'',titular:'',banco:''};}
function vd13SalvarPix_(d){var p={chave:String(d.chave||'').trim(),titular:String(d.titular||'').trim(),banco:String(d.banco||'').trim()};if(p.chave.length>77||p.titular.length>120||p.banco.length>100||/[\r\n]/.test(p.chave))throw Error('Dados PIX inválidos.');if(p.chave&&(!p.titular||!p.banco))throw Error('Informe titular e banco.');if(!p.chave)p={chave:'',titular:'',banco:''};var lock=LockService.getScriptLock();lock.waitLock(10000);try{PropertiesService.getScriptProperties().setProperty('VD13_PIX',JSON.stringify(p));return {ok:true,pix:p};}finally{lock.releaseLock();}}

// Edicao pontual da prescricao; preserva coluna M e registros de execucao.
function editarItemPrescVD_(d) {
  var lock=LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh=aba(ABA_PRESC), alvo=normCodigo(d.codigo), old=d.original||{}, novo=d.novo||{};
    if(!alvo || !acharAluno_(alvo)) throw new Error('Aluno invalido.');
    var n=sh.getLastRow(), rows=n>1?vd4LinhasPresc_(sh):[], matches=[];
    var keys=['ordem','exercicio','series','reps','carga','rpe','descanso','obs'];
    rows.forEach(function(r,i){if(normCodigo(r[0])===alvo && numero(r[2])===numero(d.semana) && texto(r[3]).toUpperCase()===texto(d.sessao).toUpperCase() && keys.every(function(k,j){return texto(r[j+4])===texto(old[k]);})) matches.push(i);});
    if(matches.length!==1) throw new Error('Item alterado ou duplicado. Recarregue a prescricao.');
    function num(k,min,max,optional,integer){var v=texto(novo[k]);if(!v&&optional)return '';var x=Number(v.replace(',','.'));if(!v||!Number.isFinite(x)||x<min||x>max||(integer&&x%1))throw new Error('Valor invalido: '+k);return x;}
    function txt(k,max,required){var v=texto(novo[k]);if((required&&!v)||v.length>max||/^=/.test(v))throw new Error('Valor invalido: '+k);return v;}
    var idx=matches[0], r=rows[idx], ordem=num('ordem',1,999,false,true), ex=txt('exercicio',120,true);
    if(rows.some(function(a,i){return i!==idx&&normCodigo(a[0])===alvo&&numero(a[2])===numero(d.semana)&&texto(a[3]).toUpperCase()===texto(d.sessao).toUpperCase()&&texto(a[5]).toLowerCase()===ex.toLowerCase();}))throw new Error('Exercicio ja existe nesta sessao.');
    if(ex!==texto(r[5])) {var reg=aba(ABA_REG), nr=reg.getLastRow();if(nr>1&&reg.getRange(2,1,nr-1,10).getValues().some(function(a){return normCodigo(a[1])===alvo&&texto(a[3]).toUpperCase()===texto(d.sessao).toUpperCase()&&numero(a[9])===numero(d.semana)&&texto(a[4]).toLowerCase()===texto(r[5]).toLowerCase();}))throw new Error('Exercicio ja executado: mantenha o nome para preservar o vinculo do historico.');}
    var vals=[ordem,ex,num('series',1,100,false,true),vdRepsTexto_(txt('reps',100,true)),num('carga',0,10000,true,false),num('rpe',0,10,true,false),txt('descanso',100,false),txt('obs',10000,false)];
    var meta = vd4MetaPresc_(r);
    if (novo.alternativas !== undefined) meta.alternativas = vd4ValidarAlternativas_(novo.alternativas,ex,null,meta.alternativas);
    if(meta.plano14&&(ex!==texto(r[5])||vals[2]!==numero(r[6])||vdSomenteTecnica_(vals[7])!==vdSomenteTecnica_(r[11])))throw Error('Remova primeiro a personalização em Séries.');
    vals.push(r[12] || '',JSON.stringify(meta));
    vd4Coluna_(sh,14,'VDIAS_R4_Posicao',true);
    salvarVersaoPrescVD_(alvo,'Antes de editar exercicio');
    sh.getRange(idx+2,8).setNumberFormat("@");sh.getRange(idx+2,5,1,10).setValues([vals]);SpreadsheetApp.flush();return {ok:true};
  } finally {lock.releaseLock();}
}

function vd483PlanoLote_(meta,old,novo,qtd,obs){
 if((old.revisao14||'')!==(meta.revisao14||''))throw Error('As séries mudaram. Reabra a prescrição.');
 if(novo.alterarPlano483!==true)return;
 var plano=novo.plano14===null?null:vd141Plano_(novo.plano14,qtd,obs);
 if(JSON.stringify(meta.plano14||null)===JSON.stringify(plano))return;
 if(plano)meta.plano14=plano;else delete meta.plano14;
 meta.revisao14=Utilities.getUuid();
 if(JSON.stringify(meta).length>45000)throw Error('Modelo de séries muito extenso.');
}
function editarPrescLoteVD_(d) {
  var lock=LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh=aba(ABA_PRESC), alvo=normCodigo(d.codigo), old={}, novo={};
    if(!alvo || !acharAluno_(alvo)) throw new Error('Aluno invalido.');
    var n=sh.getLastRow(), rows=n>1?vd4LinhasPresc_(sh):[], matches=[], changes=[], inserts=[];
    var catalogo;
    var keys=['ordem','exercicio','series','reps','carga','rpe','descanso','obs'];
    function num(k,min,max,optional,integer){var v=texto(novo[k]);if(!v&&optional)return '';var x=Number(v.replace(',','.'));if(!v||!Number.isFinite(x)||x<min||x>max||(integer&&x%1))throw new Error('Valor invalido: '+k);return x;}
    function txt(k,max,required){var v=texto(novo[k]);if((required&&!v)||v.length>max||/^=/.test(v))throw new Error('Valor invalido: '+k);return v;}
    if(!Array.isArray(d.itens)||!d.itens.length||d.itens.length>500) throw Error('Lote inválido.');
    var seen=new Set();
    d.itens.forEach(function(it){
      old=it.original||{}; novo=it.novo||{}; matches=[];
      var semana=Number(it.semana), sessao=texto(d.sessao).toUpperCase();
      if(!Number.isInteger(semana)||semana<1||semana>9||! /^[A-G]$/.test(sessao))throw Error('Semana ou sessão inválida.');
    if(it.incluir===true){
      var origem=Number(it.origemSemana);
      var base=rows.filter(function(r){return normCodigo(r[0])===alvo&&numero(r[2])===origem&&texto(r[3]).toUpperCase()===sessao&&keys.every(function(k,j){return texto(r[j+4])===texto(old[k]);});});
      if(base.length!==1)throw Error('Origem alterada ou ambígua. Recarregue.');
      if(rows.some(function(r){return normCodigo(r[0])===alvo&&numero(r[2])===semana&&texto(r[3]).toUpperCase()===sessao&&texto(r[5]).toLowerCase()===texto(old.exercicio).toLowerCase();}))throw Error('Destino mudou. Recarregue.');
      var nr=base[0].slice();nr[2]=semana;nr[12]='';
      var origemMeta=vd4MetaPresc_(base[0]);
      if(old.posicao&&old.posicao!==origemMeta.id)throw Error('Origem alterada. Recarregue.');
      if(old.alternativas&&JSON.stringify(old.alternativas)!==JSON.stringify(origemMeta.alternativas))throw Error('Alternativas alteradas. Recarregue.');
      vd483PlanoLote_(origemMeta,old,novo,num('series',1,100,false,true),txt('obs',10000,false));
      if (novo.alternativas && novo.alternativas.length) catalogo = catalogo || vd4Catalogo_();
      nr[13]=vd4NovaPosicao_(novo.alternativas === undefined ? origemMeta.alternativas : vd4ValidarAlternativas_(novo.alternativas,novo.exercicio,catalogo,origemMeta.alternativas),origemMeta.plano14);
      var ordemMax=rows.concat(inserts).reduce(function(m,r){return normCodigo(r[0])===alvo&&numero(r[2])===semana&&texto(r[3]).toUpperCase()===sessao?Math.max(m,Number(r[4])||0):m;},0);
      var v=[ordemMax+1,txt('exercicio',120,true),num('series',1,100,false,true),vdRepsTexto_(txt('reps',100,true)),num('carga',0,10000,true,false),num('rpe',0,10,true,false),txt('descanso',100,false),txt('obs',10000,false)];
      if(novo.alterarPlano483!==true&&origemMeta.plano14&&(v[1]!==texto(nr[5])||v[2]!==numero(nr[6])||vdSomenteTecnica_(v[7])!==vdSomenteTecnica_(nr[11])))throw Error("Confira as séries personalizadas.");v.forEach(function(x,j){nr[j+4]=x;});inserts.push(nr);return;
    }
    rows.forEach(function(r,i){if(normCodigo(r[0])===alvo && numero(r[2])===semana && texto(r[3]).toUpperCase()===sessao && keys.every(function(k,j){return texto(r[j+4])===texto(old[k]);})) matches.push(i);});
    if(matches.length!==1) throw new Error('Item alterado ou duplicado. Recarregue a prescricao.');
    var idx=matches[0], r=rows[idx], meta=vd4MetaPresc_(r);
    if (old.posicao && old.posicao !== meta.id) throw Error('Posição alterada. Recarregue.');
    if (old.alternativas && JSON.stringify(old.alternativas) !== JSON.stringify(meta.alternativas)) throw Error('Alternativas alteradas. Recarregue.');
    var ordem=num('ordem',1,999,false,true), ex=txt('exercicio',120,true);
    
    if(ex!==texto(r[5])) {var reg=aba(ABA_REG), nr=reg.getLastRow();if(nr>1&&reg.getRange(2,1,nr-1,10).getValues().some(function(a){return normCodigo(a[1])===alvo&&texto(a[3]).toUpperCase()===sessao&&numero(a[9])===semana&&texto(a[4]).toLowerCase()===texto(r[5]).toLowerCase();}))throw new Error('Exercicio ja executado: mantenha o nome para preservar o vinculo do historico.');}
    var vals=[ordem,ex,num('series',1,100,false,true),vdRepsTexto_(txt('reps',100,true)),num('carga',0,10000,true,false),num('rpe',0,10,true,false),txt('descanso',100,false),txt('obs',10000,false)];
      if (novo.alternativas && novo.alternativas.length) catalogo = catalogo || vd4Catalogo_();
      var alternativas = novo.alternativas === undefined ? meta.alternativas :
        vd4ValidarAlternativas_(novo.alternativas,ex,catalogo,meta.alternativas);
      meta.alternativas=alternativas;
      vd483PlanoLote_(meta,old,novo,vals[2],vals[7]);
      if(novo.alterarPlano483!==true&&meta.plano14&&(ex!==texto(r[5])||vals[2]!==numero(r[6])||vdSomenteTecnica_(vals[7])!==vdSomenteTecnica_(r[11])))throw Error('Remova primeiro a personalização em Séries.');
    vals.push(r[12] || '',JSON.stringify(meta));
      if(seen.has(idx))throw Error('Item repetido no lote.'); seen.add(idx); changes.push({idx:idx,vals:vals});
    });
    var finalRows=rows.map(function(r){return r.slice();});
    changes.forEach(function(c){c.vals.forEach(function(v,j){finalRows[c.idx][j+4]=v;});});
    changes.forEach(function(c){var r=finalRows[c.idx];if(finalRows.some(function(a,i){return i!==c.idx&&normCodigo(a[0])===alvo&&numero(a[2])===numero(r[2])&&texto(a[3]).toUpperCase()===texto(r[3]).toUpperCase()&&texto(a[5]).toLowerCase()===texto(r[5]).toLowerCase();}))throw Error('Exercício duplicado na sessão: '+r[5]);});
    inserts.forEach(function(r,i){if(finalRows.concat(inserts.slice(0,i)).some(function(a){return normCodigo(a[0])===alvo&&numero(a[2])===numero(r[2])&&texto(a[3]).toUpperCase()===texto(r[3]).toUpperCase()&&texto(a[5]).toLowerCase()===texto(r[5]).toLowerCase();}))throw Error('Exercício duplicado: '+r[5]);});
    vd4Coluna_(sh,14,'VDIAS_R4_Posicao',true);
    salvarVersaoPrescVD_(alvo,'Antes de editar prescrição em lote');
    changes.sort(function(a,b){return a.idx-b.idx;});
    for(var i=0;i<changes.length;){var first=changes[i].idx, vals=[changes[i++].vals];while(i<changes.length&&changes[i].idx===first+vals.length)vals.push(changes[i++].vals);sh.getRange(first+2,8,vals.length,1).setNumberFormat('@');sh.getRange(first+2,5,vals.length,10).setValues(vals);}
    if(inserts.length){sh.getRange(n+1,8,inserts.length,1).setNumberFormat('@');sh.getRange(n+1,1,inserts.length,14).setValues(inserts);} SpreadsheetApp.flush();return {ok:true,total:changes.length+inserts.length,atualizados:changes.length,incluidos:inserts.length};
  } finally {lock.releaseLock();}
}

function vd45CopiarOrdem_(origem,destino,pares,rows,sh,last,out) {
  var codigo=normCodigo(destino), mapa=vd44Ler_(codigo), antes=JSON.stringify(mapa);
  var fonte=normCodigo(origem)===codigo?JSON.parse(antes):vd44Ler_(origem);
  pares.forEach(function(par){
    var sem=par[1];
    if(rows.some(function(r){return normCodigo(r[0])===codigo && Number(r[2])===sem && texto(r[5]);}))return;
    var letras=out.filter(function(r){return Number(r[2])===sem;}).map(function(r){return texto(r[3]).toUpperCase();});
    if(!letras.length)return;
    if(fonte[par[0]])mapa[sem]=vd44Ordem_(letras,fonte[par[0]]);
    else delete mapa[sem];
  });
  var depois=JSON.stringify(mapa), store=PropertiesService.getScriptProperties(),key=vd44Key_(codigo);
  if(antes!==depois)store.setProperty(key,depois);
  try {
    sh.getRange(last+1,1,out.length,14).setValues(out);
    SpreadsheetApp.flush();
  }catch(e){
    if(antes!==depois && sh.getLastRow()===last)store.setProperty(key,antes);
    throw e;
  }
}
function vdDuplicarPresc_(d){
 var codigo=normCodigo(d.codigo), origem=Number(d.origem), semanas=d.semanas, sessao=texto(d.sessao).toUpperCase();
 if(!codigo||!Number.isInteger(origem)||origem<1||origem>9||!Array.isArray(semanas)||!semanas.length||semanas.length>8|| (sessao&&!/^[A-G]$/.test(sessao)))throw Error('Seleção inválida.');
 semanas=semanas.map(Number);if(semanas.some(function(w){return !Number.isInteger(w)||w<1||w>9||w===origem;})||new Set(semanas).size!==semanas.length)throw Error('Semanas inválidas.');
 var lock=LockService.getScriptLock();lock.waitLock(20000);
 try{var sh=aba(ABA_PRESC),last=sh.getLastRow();if(last<2)throw Error('Treino vazio.');
 if(!acharAluno_(codigo))throw Error('Aluno não encontrado.');
 var rows=vd4LinhasPresc_(sh).filter(function(r){return normCodigo(r[0])===codigo&&texto(r[5]);});
 var base=rows.filter(function(r){return Number(r[2])===origem&&(!sessao||texto(r[3]).toUpperCase()===sessao);});if(!base.length)throw Error('Origem vazia.');
 var sessions=new Set(base.map(function(r){return texto(r[3]).toUpperCase();}));
 var conflitos=Array.from(new Set(rows.filter(function(r){return semanas.indexOf(Number(r[2]))>=0&&sessions.has(texto(r[3]).toUpperCase());}).map(function(r){return 'Semana '+r[2]+' / sessão '+texto(r[3]).toUpperCase();})));
 var ocupados=new Set(rows.map(function(r){return Number(r[2])+'|'+texto(r[3]).toUpperCase();}));
 var substituir=false;if(d.modo==='substituir')throw Error('Substituição ainda não disponível.');
 if(substituir&&d.confirmarSubstituicao!==true)throw Error('Confirmação obrigatória.');
 base.forEach(vdValidarRepsSalvas_);
 var out=[];semanas.forEach(function(w){base.forEach(function(r){if(!substituir&&ocupados.has(w+'|'+texto(r[3]).toUpperCase()))return;var n=r.slice();n[2]=w;n[7]=texto(n[7]);n[12]='';n[13]=vd4NovaPosicao_(vd4MetaPresc_(r).alternativas,vd4MetaPresc_(r).plano14);out.push(n);});});
 if(!out.length)return {ok:true,total:0,ignorados:conflitos};
 vd4Coluna_(sh,14,'VDIAS_R4_Posicao',true);
 salvarVersaoPrescVD_(codigo,'Antes de duplicar semanas');
 var remover=[];if(substituir){vd4LinhasPresc_(sh).forEach(function(r,i){if(normCodigo(r[0])===codigo&&texto(r[5])&&semanas.indexOf(Number(r[2]))>=0&&sessions.has(texto(r[3]).toUpperCase()))remover.push(i+2);});}sh.getRange(last+1,8,out.length,1).setNumberFormat('@');vd45CopiarOrdem_(codigo,codigo,sessao?[]:semanas.map(function(w){return [origem,w];}),rows,sh,last,out);for(var i=remover.length-1;i>=0;i--)sh.deleteRow(remover[i]);SpreadsheetApp.flush();return {ok:true,total:out.length,ignorados:substituir?[]:conflitos,substituidos:substituir?conflitos:[]};
 }finally{lock.releaseLock();}
}

function vdRepsTexto_(v){var t=texto(v);if(v instanceof Date || /^=/.test(t)||/GMT[+-]|\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s|^\d{4}-\d{2}-\d{2}T/.test(t))throw Error('Repetições inválidas: informe o valor original, não uma data.');return t;}
function vdValidarRepsSalvas_(r){try{vdRepsTexto_(r[7]);}catch(e){throw Error('Corrija as repetições de '+texto(r[5])+' na semana '+r[2]+' antes de copiar.');}}
function vdSomenteTecnica_(obs){
 var m=/^\[Técnica: ([^\]\r\n]+)\](?:\r?\n|$)/.exec(String(obs||''));
 return m && ["Pirâmide crescente", "Pirâmide decrescente", "Drop-set", "Rest-pause", "Bi-set", "Tri-set", "Super-série", "Isometria", "Cadência controlada", "Pausa no movimento", "Cluster"].indexOf(m[1])>=0 ? '[Técnica: '+m[1]+']' : '';
}
function vdReusarTreino_(d){
 var completo=d.completo===true; var origem=acharAluno_(d.codigo), w=Number(d.semana), sessao=texto(d.sessao).toUpperCase();
 if(!origem||!Number.isInteger(w)||w<1||w>9||(sessao&&!/^[A-G]$/.test(sessao)))throw Error('Origem inválida.');
 var sh=aba(ABA_PRESC), lock=LockService.getScriptLock();lock.waitLock(20000);
 var base, itens;
 try{
 var last=sh.getLastRow(), rows=last>1?vd4LinhasPresc_(sh):[];
 base=rows.filter(function(r){return normCodigo(r[0])===normCodigo(origem.codigo)&&(completo||Number(r[2])===w)&&(!sessao||texto(r[3]).toUpperCase()===sessao);});
 if(!base.length)throw Error('Treino vazio.');base.forEach(vdValidarRepsSalvas_);base.sort(function(a,b){return Number(a[2])-Number(b[2])||texto(a[3]).localeCompare(texto(b[3]))||Number(a[4])-Number(b[4]);});
 var preview=base.map(function(r){return {semana:Number(r[2]),sessao:texto(r[3]),exercicio:texto(r[5]),series:r[6],reps:texto(r[7]),ordem:Number(r[4])};});
 var assinatura=Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,JSON.stringify(base)));
 if(d.previa===true)return {ok:true,origem:origem.nome,codigo:origem.codigo,itens:preview,assinatura:assinatura};
 if(d.assinatura!==assinatura)throw Error('Origem mudou ou falta confirmação da prévia.');
 if(d.modelo===true){itens=base.map(function(r){return {semana:completo?Number(r[2]):1,sessao:r[3],exercicio:r[5],series:r[6],reps:texto(r[7]),carga:d.copiarCarga===true?r[8]:'',rpe:r[9],descanso:r[10],obs:d.copiarObs===true?r[11]:vd47Obs_(r[11]),plano14:vd47CopiarPlano_(r,d.copiarCarga===true),alternativas:vd4CopiarAlternativas_(vd4MetaPresc_(r).alternativas,d.copiarCarga===true,d.copiarObs===true)};});}
 else {
 var destino=acharAluno_(d.destino), weeks=Array.isArray(d.semanas)?d.semanas.map(Number):[];
 if(completo)weeks=Array.from(new Set(base.map(function(r){return Number(r[2]);})));
 if(!destino||normCodigo(destino.codigo)===normCodigo(origem.codigo)||!weeks.length||new Set(weeks).size!==weeks.length||weeks.some(function(x){return !Number.isInteger(x)||x<1||x>9;}))throw Error('Destino inválido.');
 var pares=new Set(); weeks.forEach(function(x){base.forEach(function(r){if(!completo||Number(r[2])===x)pares.add(x+"|"+texto(r[3]).toUpperCase());});});
 if(rows.some(function(r){return normCodigo(r[0])===normCodigo(destino.codigo)&&pares.has(Number(r[2])+"|"+texto(r[3]).toUpperCase());}))throw Error('Destino já possui treino. Nada foi copiado.');
 var out=[];weeks.forEach(function(x){base.forEach(function(r){if(completo&&Number(r[2])!==x)return;var n=r.slice();n[0]=destino.codigo;n[1]=destino.nome;n[2]=x;n[7]=texto(n[7]);if(d.copiarCarga!==true)n[8]='';if(d.copiarObs!==true)n[11]=vd47Obs_(r[11]);n[12]='';n[13]=vd4NovaPosicao_(vd4CopiarAlternativas_(vd4MetaPresc_(r).alternativas,d.copiarCarga===true,d.copiarObs===true),vd47CopiarPlano_(r,d.copiarCarga===true));out.push(n);});});
 vd4Coluna_(sh,14,'VDIAS_R4_Posicao',true);
 salvarVersaoPrescVD_(destino.codigo,'Antes de copiar treino de outro aluno');sh.getRange(last+1,8,out.length,1).setNumberFormat('@');vd45CopiarOrdem_(origem.codigo,destino.codigo,sessao?[]:weeks.map(function(x){return [completo?x:w,x];}),rows,sh,last,out);var gravados=sh.getRange(last+1,1,out.length,12).getValues();
 if(gravados.some(function(r,i){return normCodigo(r[0])!==normCodigo(destino.codigo)||Number(r[2])!==Number(out[i][2])||texto(r[3])!==texto(out[i][3])||texto(r[5])!==texto(out[i][5])||texto(r[7])!==texto(out[i][7]);}))throw Error('Gravação divergente: confira a planilha antes de repetir.');
 return {ok:true,total:out.length,destino:destino.nome,codigo:destino.codigo};
 }
 }finally{lock.releaseLock();}
 return salvarTemplate({nome:texto(d.nome),tipo:!completo&&sessao?'sessao':'programa',itens:itens});
}

// Exclusao em lote, restrita a prescricao do aluno.
function vdExcluirBlocoPresc_(d) {
 var codigo=normCodigo(d.codigo), semana=Number(d.semana), modo=d.modo, sessao=texto(d.sessao).toUpperCase();
 if(!codigo || !Number.isInteger(semana) || semana<1 || semana>9 || (modo!=='semana' && modo!=='sessao') || (modo==='sessao' && !/^[A-G]$/.test(sessao)) || d.confirmado!==true) throw Error('Selecao invalida.');
 var lock=LockService.getScriptLock();lock.waitLock(20000);
 try {
 if(!acharAluno_(codigo)) throw Error('Aluno nao encontrado.');
 var sh=aba(ABA_PRESC), n=sh.getLastRow(), rows=n>1?sh.getRange(2,1,n-1,4).getValues():[], ids=[];
 rows.forEach(function(r,j){if(normCodigo(r[0])===codigo && Number(r[2])===semana && (modo==='semana'||texto(r[3]).toUpperCase()===sessao))ids.push(j+2);});
 if(!ids.length) return {ok:true,total:0};
 if(ids.length!==Number(d.totalEsperado)) throw Error('Prescricao mudou. Recarregue e confirme novamente.');
 salvarVersaoPrescVD_(codigo,'Antes de excluir '+modo+' '+semana+(modo==='sessao'?' / '+sessao:''));
 for(var k=ids.length-1;k>=0;){var end=ids[k],start=end;k--;while(k>=0&&ids[k]===start-1){start=ids[k];k--;}sh.deleteRows(start,end-start+1);}
 SpreadsheetApp.flush();return {ok:true,total:ids.length};
 } finally {lock.releaseLock();}
}

function vd141Padrao_(){return [{"id": "individual2", "modalidade": "individual", "nome": "Base", "frequencia": 2, "dias": 0, "valor": 400, "avaliacao": 200}, {"id": "individual3", "modalidade": "individual", "nome": "Evolução", "frequencia": 3, "dias": 0, "valor": 600, "avaliacao": 200}, {"id": "individual4", "modalidade": "individual", "nome": "Performance", "frequencia": 4, "dias": 0, "valor": 800, "avaliacao": 200}, {"id": "dupla2", "modalidade": "dupla", "nome": "Base", "frequencia": 2, "dias": 0, "valor": 300, "avaliacao": 200}, {"id": "dupla3", "modalidade": "dupla", "nome": "Evolução", "frequencia": 3, "dias": 0, "valor": 450, "avaliacao": 200}, {"id": "dupla4", "modalidade": "dupla", "nome": "Performance", "frequencia": 4, "dias": 0, "valor": 600, "avaliacao": 200}, {"id": "avulsa", "modalidade": "avulsa", "nome": "Aula avulsa", "frequencia": 0, "dias": 0, "valor": 100, "avaliacao": 200}, {"id": "online30", "modalidade": "online", "nome": "30 dias", "frequencia": 0, "dias": 30, "valor": 250, "avaliacao": 0}, {"id": "online60", "modalidade": "online", "nome": "Bimestral", "frequencia": 0, "dias": 60, "valor": 460, "avaliacao": 0}, {"id": "online90", "modalidade": "online", "nome": "Trimestral", "frequencia": 0, "dias": 90, "valor": 630, "avaliacao": 0}, {"id": "online120", "modalidade": "online", "nome": "Quadrimestral", "frequencia": 0, "dias": 120, "valor": 800, "avaliacao": 0}, {"id": "online180", "modalidade": "online", "nome": "Semestral", "frequencia": 0, "dias": 180, "valor": 1080, "avaliacao": 0}, {"id": "online365", "modalidade": "online", "nome": "Anual", "frequencia": 0, "dias": 365, "valor": 1920, "avaliacao": 0}];}
function vd141Planos_(d){
 var prop=PropertiesService.getScriptProperties(), key='VD141_PLANOS', lock=LockService.getScriptLock();
 lock.waitLock(10000);try{
 var raw=prop.getProperty(key), atual=raw?JSON.parse(raw):vd141Padrao_();
 if(d.operacao!=='salvar')return {ok:true,planos:atual,revisao:raw||''};
 if(d.revisao!==(raw||''))throw Error('Tabela alterada. Reabra e tente novamente.');
 if(!Array.isArray(d.planos)||d.planos.length!==atual.length)throw Error('Tabela inválida.');
 var novos=atual.map(function(a,i){var b=d.planos[i];if(!b||b.id!==a.id)throw Error('Plano inválido.');
 function val(v,min,max){if(typeof v!=='number'||!isFinite(v)||v<min||v>max||Math.round(v*100)!==v*100&&Math.abs(Math.round(v*100)-v*100)>0.000001)throw Error('Valor inválido.');return v;}
 a.valor=val(b.valor,0.01,100000);a.avaliacao=a.modalidade==='online'?0:val(b.avaliacao,0,100000);
 if(a.modalidade==='online'){if(!Number.isInteger(b.dias)||b.dias<1||b.dias>730)throw Error('Vigência inválida.');a.dias=b.dias;}return a;});
 var s=JSON.stringify(novos);prop.setProperty(key,s);return {ok:true,planos:novos,revisao:s};
 }finally{lock.releaseLock();}
}

function vd142Contrato_(d){
 var codigo=normCodigo(d.codigo), alunos=listarAlunos_();if(!alunos.some(function(a){return normCodigo(a.codigo)===codigo;}))throw Error('Aluno inválido.');
 var lock=LockService.getScriptLock();lock.waitLock(10000);try{
 var props=PropertiesService.getScriptProperties(),raw=props.getProperty('VD141_PLANOS')||'',planos=raw?JSON.parse(raw):vd141Padrao_(),key='VD142:'+codigo,old=props.getProperty(key),c=old?JSON.parse(old):null;
 if(d.operacao==='encerrar'||d.operacao==='renegociar'){
 if(!c||c.id!==d.anterior||c.status!=='Confirmado'||d.revisaoContrato!==old)throw Error('Reabra o acordo confirmado.');
 var agora=Utilities.formatDate(new Date(),'America/Sao_Paulo','yyyy-MM-dd');
 if(d.operacao==='encerrar'){c.status='Encerrado';c.encerradoEm=agora;}
 else {if(!['individual','dupla'].includes(c.plano.modalidade))throw Error('Renegociação mensal somente para planos recorrentes.');var novoValor=Number(d.valorNegociado);if(!isFinite(novoValor)||novoValor<0.01||novoValor>100000||Math.abs(novoValor*100-Math.round(novoValor*100))>0.000001)throw Error('Valor inválido.');c.alteracoes=c.alteracoes||[];if(c.alteracoes.length>=30)throw Error('Limite de alterações atingido.');c.alteracoes.push({data:agora,valorAnterior:c.plano.valor,valorNovo:novoValor});c.plano.valor=novoValor;}
 props.setProperty('VD142H:'+c.id+':'+Utilities.getUuid(),old);props.setProperty(key,JSON.stringify(c));return {ok:true,contrato:c};
 }
 if(d.operacao==='regularizar'){
 if(!c||c.id!==d.anterior||c.status!=='Rascunho'||d.revisaoContrato!==old)throw Error('Reabra o rascunho.');
 if(d.aceite!==true)throw Error('Confirme o aceite e os recebimentos.');
 var today=Utilities.formatDate(new Date(),'America/Sao_Paulo','yyyy-MM-dd'), pags=VD834_lista_(codigo), ids=d.pagamentos;
 var direto=d.registrarPago===true, idDireto='VD14513-P-'+c.id, novoPago=null;
 if(direto){if(!Array.isArray(ids)||ids.length)throw Error('Escolha registrar ou vincular, não ambos.');if(!VD834_data_(d.dataPagamento)||d.dataPagamento>today||!['Pix','Dinheiro','Cartão','Transferência','Outro'].includes(d.formaPagamento))throw Error('Informe data real e forma de pagamento.');if(pags.some(function(x){return x.id!==idDireto;}))throw Error('Já existem lançamentos para este aluno. Vincule o recebimento existente ou confira Recebimentos.');ids=[idDireto];var existente=pags.find(function(x){return x.id===idDireto;});var cent=Math.round(c.plano.valor*100)+(d.pagarAvaliacao===true?Math.round(Number(d.valorAvaliacao)*100):0);novoPago={id:idDireto,codigo:acharAluno_(codigo).codigo,descricao:'Pagamento inicial do plano'+(d.pagarAvaliacao===true?' e avaliação':''),centavos:cent,vencimento:d.dataPagamento,recebimento:d.dataPagamento,forma:d.formaPagamento,link:''};if(existente){if(existente.centavos!==cent||existente.recebimento!==d.dataPagamento||existente.forma!==d.formaPagamento)throw Error('Recebimento anterior divergente. Confira Recebimentos.');novoPago=null;}else pags.push(novoPago);}
 if(!Array.isArray(ids)||!ids.length)throw Error('Nenhum recebimento selecionado.');if(new Set(ids).size!==ids.length)throw Error('Selecione recebimentos distintos.');
 var escolhidos=ids.map(function(id){return pags.find(function(x){return x.id===id;});});
 if(escolhidos.some(function(x){return !x||!VD834_data_(x.recebimento)||x.recebimento>today||!Number.isInteger(x.centavos)||x.centavos<=0;}))throw Error('Selecione somente pagamentos recebidos.');
 var aval=d.valorAvaliacao;if(typeof aval!=='number'||!isFinite(aval)||aval<0||aval>100000||Math.abs(aval*100-Math.round(aval*100))>0.000001||(c.plano.modalidade==='online'&&aval!==0))throw Error('Valor da avaliação inválido.');
 var total=Math.round(c.plano.valor*100)+Math.round(aval*100), recebido=escolhidos.reduce(function(s,x){return s+x.centavos;},0), saldo=total-recebido;
 if(recebido<Math.round(c.plano.valor*100)||saldo<0)throw Error('Selecione ao menos o valor do plano, sem ultrapassar o total acordado.');
 var pendentes=pags.filter(function(x){return !x.recebimento&&x.id!=='VD14511-S-'+c.id;});
 if(pendentes.length)throw Error('Existem cobranças em aberto. Confira e resolva os lançamentos existentes antes de regularizar, para evitar duplicidade.');
 var all=props.getProperties();Object.keys(all).filter(function(k){return /^VD142(?:H)?:/.test(k);}).forEach(function(k){var z=JSON.parse(all[k]);if(z.regularizacao&&z.regularizacao.pagamentos.some(function(x){return ids.includes(x.id);}))throw Error('Recebimento já vinculado a outro acordo.');});
 var mensal=['individual','dupla'].includes(c.plano.modalidade), ref=String(d.referencia||''), prox=String(d.proximo||'');
 if(mensal&&ref){if(!VD834_data_(ref)||ref>today||!VD834_data_(prox)||prox<=today||prox<=ref)throw Error('Informe referência real e próximo vencimento futuro.');var day=Number(ref.slice(8)), y=Number(prox.slice(0,4)), m=Number(prox.slice(5,7))-1;if(Number(prox.slice(8))!==Math.min(day,new Date(Date.UTC(y,m+1,0)).getUTCDate()))throw Error('Próximo vencimento incompatível com a referência.');}
 else if(prox)throw Error('Informe a referência primeiro.');
 if(saldo>0&&(d.gerarSaldo!==true||!VD834_data_(d.vencimentoSaldo)))throw Error('Autorize e informe o vencimento do saldo pendente.');c.plano.avaliacaoTabela=c.plano.avaliacao;c.plano.avaliacao=aval;c.status='Confirmado';c.confirmadoEm=today;c.dataAvaliacao=mensal?ref:'';c.regularizacao={pagamentos:escolhidos,proximo:prox,saldoCentavos:saldo,registradoEm:new Date().toISOString()};var anteriorSaldo=pags.find(function(x){return x.id==='VD14511-S-'+c.id;});if(anteriorSaldo&&(anteriorSaldo.centavos!==saldo||anteriorSaldo.recebimento))throw Error('Saldo anterior divergente. Confira Recebimentos.');if(novoPago){VD834_aba_(true).appendRow([novoPago.id,novoPago.codigo,novoPago.descricao,novoPago.centavos,novoPago.vencimento,novoPago.recebimento,novoPago.forma,'']);SpreadsheetApp.flush();}if(saldo>0){if(d.gerarSaldo!==true||!VD834_data_(d.vencimentoSaldo))throw Error('Autorize e informe o vencimento do saldo da avaliação.');vd144Linha_('VD14511-S-'+c.id,c,'Saldo da avaliação física inicial',saldo/100,d.vencimentoSaldo,pags);SpreadsheetApp.flush();}props.setProperty(key,JSON.stringify(c));return {ok:true,contrato:c};
 }
 if(d.operacao==='confirmar'){
 if(!c||c.id!==d.anterior||c.status!=='Rascunho')throw Error('Reabra o acordo antes de confirmar.');
 var today=Utilities.formatDate(new Date(),'America/Sao_Paulo','yyyy-MM-dd');
 if(VD834_lista_(codigo).some(function(x){return x.id!=='VD144-I-'+c.id&&x.id!=='VD144-A-'+c.id;}))throw Error('Aluno com histórico financeiro: confirme a migração manualmente antes de ativar cobranças automáticas.');
 c.status='Confirmado';c.confirmadoEm=today;c.dataAvaliacao='';
 vd144Inicial_(c,today);props.setProperty(key,JSON.stringify(c));return {ok:true,contrato:c};
 }
 if(d.operacao!=='salvar')return {ok:true,contrato:c,planos:planos,revisao:raw,revisaoContrato:old||'',recebimentos:VD834_lista_(codigo).filter(function(x){return !!x.recebimento;})};
 if(c&&c.status==='Confirmado')throw Error('Acordo confirmado: alteração contratual será disponibilizada em etapa posterior.');
 if(d.revisao!==raw||d.anterior!==(c?c.id:''))throw Error('Dados alterados. Reabra o cadastro.');
 var p=planos.find(function(x){return x.id===d.planoId;});if(!p)throw Error('Plano inválido.');
 var parceiro=p.modalidade==='dupla'?normCodigo(d.parceiro):'';if(p.modalidade==='dupla'&&(!parceiro||parceiro===codigo||!alunos.some(function(a){return normCodigo(a.codigo)===parceiro;})))throw Error('Selecione outro aluno como parceiro.');
 var v=d.valorNegociado;if(typeof v!=='number'||!isFinite(v)||v<0.01||v>100000||Math.abs(v*100-Math.round(v*100))>0.000001)throw Error('Valor negociado inválido.');
 var snapshot=Object.assign({},p,{valorTabela:p.valor,valor:Math.round(v*100)/100});
 var mensal=['individual','dupla'].indexOf(p.modalidade)>=0; var ref=mensal?String(d.dataAvaliacao||''):''; if(ref&&!VD834_data_(ref))throw Error('Data de avaliação inválida.'); var aviso=Number(d.avisoDias||3);if(![1,3,5,7].includes(aviso))throw Error('Antecedência inválida.'); var novo={dataAvaliacao:ref,avisoDias:aviso,id:Utilities.getUuid(),codigo:codigo,plano:snapshot,parceiro:parceiro,data:new Date().toISOString(),status:'Rascunho'};
 if(c)props.setProperty('VD142H:'+c.id,old);props.setProperty(key,JSON.stringify(novo));return {ok:true,contrato:novo};
 }finally{lock.releaseLock();}
}

// VD144: usa exclusivamente o acionador verificarLembretes existente.
function vd144Linha_(id,c,desc,valor,due,pags){
 if(valor<=0||pags.some(function(x){return x.id===id;}))return;
 var a=acharAluno_(c.codigo);if(!a)throw Error('Aluno inexistente.');
 VD834_aba_(true).appendRow([id,a.codigo,desc,Math.round(valor*100),due,'','','']);
 pags.push({id:id,codigo:a.codigo,descricao:desc,centavos:Math.round(valor*100),vencimento:due,recebimento:''});
}
function vd144Inicial_(c,today){var pags=VD834_lista_(c.codigo);vd144Linha_('VD144-I-'+c.id,c,['individual','dupla'].includes(c.plano.modalidade)?'Mensalidade inicial':'Plano contratado',c.plano.valor,today,pags);vd144Linha_('VD144-A-'+c.id,c,'Avaliação física inicial',c.plano.avaliacao,today,pags);SpreadsheetApp.flush();}
function vd144Sincronizar_(props,today){
 var pags=VD834_lista_(''), sh=planilha().getSheetByName('Avaliacoes'), rows=sh&&sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,2).getValues():[];
 listarAlunos_().forEach(function(al){
 if(String(al.status).toLowerCase()!=='ativo')return;
 var key='VD142:'+normCodigo(al.codigo),raw=props.getProperty(key);if(!raw)return;var c=JSON.parse(raw);
 if(c.status!=='Confirmado'||!['individual','dupla'].includes(c.plano.modalidade))return;
 var initial=pags.find(function(x){return x.id==='VD144-I-'+c.id;}), av=pags.find(function(x){return x.id==='VD144-A-'+c.id;});
 if(c.regularizacao){if(c.regularizacao.saldoCentavos>0){var saldoPago=pags.find(function(x){return x.id==='VD14511-S-'+c.id;});if(!saldoPago||!saldoPago.recebimento||saldoPago.centavos!==c.regularizacao.saldoCentavos)return;}if(!c.regularizacao.pagamentos.every(function(p){return pags.some(function(x){return x.id===p.id&&x.recebimento===p.recebimento&&x.centavos===p.centavos&&normCodigo(x.codigo)===normCodigo(al.codigo);});}))return;}else if(!initial||!initial.recebimento||(c.plano.avaliacao>0&&(!av||!av.recebimento)))return;
 if(!c.dataAvaliacao){var dates=rows.filter(function(r){return normCodigo(r[0])===normCodigo(al.codigo);}).map(function(r){var s=fmtData(r[1]);return /^\d{4}-\d{2}-\d{2}$/.test(s)?s:normData(s).split('/').reverse().join('-');}).filter(function(s){return VD834_data_(s)&&s>=c.confirmadoEm&&s<=today;}).sort();if(!dates.length)return;c.dataAvaliacao=dates[0];props.setProperty(key,JSON.stringify(c));}
 var ref=c.dataAvaliacao, day=Number(ref.slice(8)), y=Number(ref.slice(0,4)), m=Number(ref.slice(5,7))-1;
 var horizon=new Date(Date.parse(today)+7*86400000).toISOString().slice(0,10);
 for(var i=1;i<=1200;i++){var dt=new Date(Date.UTC(y,m+i,1)),yy=dt.getUTCFullYear(),mm=dt.getUTCMonth(),due=new Date(Date.UTC(yy,mm,Math.min(day,new Date(Date.UTC(yy,mm+1,0)).getUTCDate()))).toISOString().slice(0,10);if(due>horizon)break;if(c.regularizacao&&due<(c.regularizacao.proximo||c.confirmadoEm))continue;if(!pags.some(function(x){return normCodigo(x.codigo)===normCodigo(al.codigo)&&x.vencimento===due&&/^mensalidade\b/i.test(x.descricao);}))vd144Linha_('VD144-M-'+c.id+'-'+due,c,'Mensalidade',vd145Valor_(c,due),due,pags);}
 });SpreadsheetApp.flush();return pags;
}

function vd145Valor_(c,due){var v=c.plano.valor;var a=c.alteracoes||[];for(var i=a.length-1;i>=0;i--){if(due<=a[i].data)v=a[i].valorAnterior;}return v;}

// 14.5.2: documentos independentes do financeiro; nenhuma alteração de gatilhos.



function vdRemoverLote_(d) {
 var codigo=normCodigo(d.codigo), semana=Number(d.semana), sessao=texto(d.sessao).toUpperCase();
 if(!codigo || !Number.isInteger(semana)||semana<1||semana>9||!/^[A-G]$/.test(sessao)||d.confirmado!==true||!Array.isArray(d.itens)||!d.itens.length) throw Error('Seleção inválida.');
 var lock=LockService.getScriptLock();lock.waitLock(20000);
 try {
 var sh=aba(ABA_PRESC), n=sh.getLastRow(), rows=n>1?sh.getRange(2,1,n-1,12).getValues():[], ids=[];
 var keys=['ordem','exercicio','series','reps','carga','rpe','descanso','obs'];
 var wanted=d.itens.map(function(x){return JSON.stringify(keys.map(function(k){return texto(x[k]);}));});
 if(new Set(wanted).size!==wanted.length)throw Error('Itens idênticos: use a exclusão individual.');
 wanted.forEach(function(key){var matches=[];rows.forEach(function(r,i){if(normCodigo(r[0])===codigo&&Number(r[2])===semana&&texto(r[3]).toUpperCase()===sessao&&JSON.stringify([numero(r[4]),texto(r[5]),numero(r[6]),texto(r[7]),numero(r[8]),numero(r[9]),texto(r[10]),texto(r[11])].map(texto))===key)matches.push(i+2);});if(matches.length!==1)throw Error('Prescrição alterada ou item duplicado. Recarregue a lista.');ids.push(matches[0]);});
 salvarVersaoPrescVD_(codigo,'Antes de excluir exercícios em lote');
 ids.sort(function(a,b){return a-b;});
 for(var k=ids.length-1;k>=0;){var end=ids[k],start=end;k--;while(k>=0&&ids[k]===start-1){start=ids[k];k--;}sh.deleteRows(start,end-start+1);}
 SpreadsheetApp.flush();return {ok:true,total:ids.length};
 }finally{lock.releaseLock();}
}

function vdCapacidade_(){
 var r={ok:true,emailRestante:null,driveUsado:null,driveLimite:null};
 try{r.emailRestante=MailApp.getRemainingDailyQuota();}catch(e){}
 try{r.driveUsado=DriveApp.getStorageUsed();r.driveLimite=DriveApp.getStorageLimit();}catch(e){}
 return r;
}

/* Missão 14.6.2 — perfil pessoal restrito ao treinador. */
var VD1462_PERFIL_ = 'Perfil_Contratual_VD1462';
var VD1462_CAMPOS_ = ['cpf','nascimento','responsavel','cpfResponsavel','cep','logradouro','numero','complemento','bairro','cidade','estado','enderecoLegado'];

function vd1462Hoje_() {
  return Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'yyyy-MM-dd');
}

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
function vd1462Feriados_(ano) {
  var fixos = {'01-01':'Confraternização Universal','04-21':'Tiradentes','05-01':'Dia do Trabalho',
    '09-07':'Independência','10-12':'Nossa Senhora Aparecida','11-02':'Finados',
    '11-15':'Proclamação da República','11-20':'Consciência Negra','12-25':'Natal'};
  return Object.keys(fixos).map(function(d){return {tipo:'Nacional',inicio:ano+'-'+d,fim:ano+'-'+d,descricao:fixos[d]};});
}

function vd1462Calendario_(d) {
  var ano = Number(d.ano);
  if (!Number.isInteger(ano) || ano < 2000 || ano > 2199) throw Error('Ano inválido.');
  var props = PropertiesService.getScriptProperties(), chave = 'VD1462:CAL:'+ano;
  if (d.salvar !== true) return vd1462LerCalendario_(ano,props);
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var anterior = vd1462LerCalendario_(ano,props);
    if (d.revisao !== anterior.revisao) throw Error('Calendário alterado. Recarregue antes de salvar.');
    var itens = vd1462ValidarCalendario_(ano,d.itens,anterior.itens,vd1462Hoje_());
    var registro = {itens:itens,publicado:d.publicado===true,revisao:Utilities.getUuid()};
    var serial = JSON.stringify(registro);
    if (Utilities.newBlob(serial).getBytes().length > 8000) throw Error('Reduza o tamanho do calendário anual.');
    props.setProperty(chave,serial);
    return Object.assign({ok:true,nacionais:vd1462Feriados_(ano),sugestoes:vd1463SugestoesLocais_(ano)},registro);
  } finally {lock.releaseLock();}
}

function vd1462LerCalendario_(ano,props) {
  var raw = props.getProperty('VD1462:CAL:'+ano);
  return Object.assign({ok:true,itens:vd1463SugestoesLocais_(ano),publicado:false,revisao:'',nacionais:vd1462Feriados_(ano),sugestoes:vd1463SugestoesLocais_(ano)},raw ? JSON.parse(raw) : {});
}

function vd1462ValidarCalendario_(ano,itens,anteriores,hoje) {
  if (!Array.isArray(itens) || itens.length > 40) throw Error('Informe até 40 entradas por ano.');
  var tipos = ['Estadual MG','Municipal Itabirito','Ponto facultativo','Descanso meio do ano','Descanso após o Natal','Férias do treinador','Interrupção'];
  var descansos = {}, chaves = new Set();
  return itens.map(function(e){
    if (!e || !tipos.includes(e.tipo)) throw Error('Categoria de calendário inválida.');
    var inicio = texto(e.inicio), fim = texto(e.fim)||inicio, descricao = texto(e.descricao), fonte = texto(e.fonte);
    var natal = e.tipo === 'Descanso após o Natal', meio = e.tipo === 'Descanso meio do ano';
    var fimAno = e.tipo==='Férias do treinador' ? (ano+1)+'-12-31' : natal ? (ano+1)+'-01-15' : ano+'-12-31';
    if (!VD834_data_(inicio)||!VD834_data_(fim)||inicio.slice(0,4)!==String(ano)||fim<inicio||fim>fimAno||!descricao||descricao.length>130||fonte.length>220) throw Error('Confira datas e descrição do calendário.');
    if (['Estadual MG','Municipal Itabirito','Ponto facultativo'].includes(e.tipo) && !/^https:\/\/[^\s]+$/i.test(fonte)) throw Error('Informe a fonte oficial do feriado ou ponto facultativo.');
    if(e.tipo==='Férias do treinador'&&deslocarVD95_(inicio,365)<fim)throw Error('Confira o período de férias.');
    var chave = [e.tipo,inicio,fim,descricao.toLowerCase()].join('|');
    if (chaves.has(chave)) throw Error('Entrada duplicada no calendário.');
    chaves.add(chave);
    var item = {tipo:e.tipo,inicio:inicio,fim:fim,descricao:descricao,fonte:fonte};
    if (natal || meio) {
      if (natal && inicio < ano+'-12-26') throw Error('O descanso de Natal começa após 25/12.');
      if (meio && (inicio < ano+'-06-01'||fim > ano+'-08-31')) throw Error('O descanso de meio de ano deve ocorrer entre junho e agosto.');
      var preservado = anteriores.find(function(a){return a.tipo===item.tipo&&a.inicio===inicio&&a.fim===fim;});
      var comunicacao = texto(e.comunicacao);
      if (preservado && preservado.comunicacao===comunicacao) item.comunicacao = preservado.comunicacao;
      else {
        if (!VD834_data_(comunicacao)||comunicacao>hoje||deslocarVD95_(comunicacao,30)>inicio) throw Error('Informe a data real de comunicação, com pelo menos 30 dias de antecedência.');
        item.comunicacao = comunicacao;
      }
      var dias = descansos[e.tipo] || (descansos[e.tipo] = new Set());
      for (var dt = inicio; dt <= fim; dt = deslocarVD95_(dt,1)) {
        var semana = new Date(dt+'T12:00:00Z').getUTCDay();
        if (semana && semana<6 && !vd1462Feriados_(Number(dt.slice(0,4))).some(function(f){return f.inicio===dt;}) &&
            !itens.some(function(f){return f && ['Estadual MG','Municipal Itabirito'].includes(f.tipo)&&f.inicio<=dt&&(f.fim||f.inicio)>=dt;})) dias.add(dt);
      }
      if (!dias.size || dias.size>5) throw Error('Cada período de descanso admite até cinco dias úteis.');
    }
    return item;
  });
}

function vd1462AgendaCalendario_(inicio,fim,gestao483) {
  if (!VD834_data_(inicio)||!VD834_data_(fim)||fim<inicio||Number(fim.slice(0,4))-Number(inicio.slice(0,4))>1) throw Error('Intervalo inválido.');
  var props = PropertiesService.getScriptProperties(), itens = [];
  for (var ano=Number(inicio.slice(0,4))-1;ano<=Number(fim.slice(0,4));ano++) {
    var c = vd1462LerCalendario_(ano,props);
    itens = itens.concat(c.nacionais,c.revisao?c.itens.map(function(e){
      if(!gestao483 && e.tipo==='Férias do treinador')return c.publicado?{tipo:e.tipo,inicio:e.inicio,fim:e.fim,descricao:e.tipo,pausa483:true,publicado483:true}:null;
      return Object.assign({},e,{pausa483:vd483Pausa_(e),publicado483:c.publicado===true});
    }):[]);
  }
  return itens.filter(function(e){return e&&e.inicio<=fim&&e.fim>=inicio;})
    .sort(function(a,b){return a.inicio.localeCompare(b.inicio)||a.tipo.localeCompare(b.tipo)||a.descricao.localeCompare(b.descricao);});
}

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
function vd1463SugestoesLocais_(ano) {
  if (ano<2026) return [];
  var a=ano%19,b=Math.floor(ano/100),d=Math.floor(b/4),h=(19*a+b-d-Math.floor((b-Math.floor((b+8)/25)+1)/3)+15)%30;
  var k=ano%100,l=(32+2*(b%4)+2*Math.floor(k/4)-h-k%4)%7,m=Math.floor((a+11*h+22*l)/451);
  var mes=Math.floor((h+l-7*m+114)/31),dia=(h+l-7*m+114)%31+1;
  var pascoa=ano+'-'+String(mes).padStart(2,'0')+'-'+String(dia).padStart(2,'0');
  var fonte='https://www8.tjmg.jus.br/institucional/at/pdf/pc18142026.pdf#page=14';
  return [[deslocarVD95_(pascoa,-2),'Paixão de Cristo'],[deslocarVD95_(pascoa,60),'Corpus Christi'],
    [ano+'-08-15','Nossa Senhora da Boa Viagem'],[ano+'-12-08','Imaculada Conceição']].map(function(x){
    return {tipo:'Municipal Itabirito',inicio:x[0],fim:x[0],descricao:x[1],fonte:fonte};
  });
}

function vd483Pausa_(e){return ['Descanso após o Natal','Descanso meio do ano','Férias do treinador'].includes(e.tipo);}
function vd1463CalendarioAluno_(ano) {
  var atual=Number(vd1462Hoje_().slice(0,4));
  ano=Number(ano||atual);
  if (!Number.isInteger(ano)||ano<atual-1||ano>atual+1) throw Error('Ano indisponível.');
  var props=PropertiesService.getScriptProperties();
  var c=vd1462LerCalendario_(ano,props);
  // Feriados oficiais são independentes. Descansos/férias antigos não podem reaparecer
  // como avisos quando o evento profissional foi excluído ou tornado privado.
  var itens=c.nacionais.concat(c.publicado?c.itens:[]);
  var feriados=['Nacional','Estadual MG','Municipal Itabirito'];
  return {ok:true,itens:itens.filter(function(e){return feriados.includes(e.tipo);})
    .sort(function(a,b){return a.inicio.localeCompare(b.inicio);}).map(function(e){
      return {inicio:e.inicio,fim:e.fim,titulo:e.descricao};
    })};
}

// Cadastro em lote: reutiliza as validações, bloqueio e recuperação do cadastro individual.
function cadastrarExerciciosLoteVD_(d) {
  exigirTreinador(d.pin);
  if (!Array.isArray(d.itens) || !d.itens.length || d.itens.length > 10) return {ok:false,erro:'Envie de 1 a 10 itens por chamada.'};
  var resultados=[];
  for (var i=0;i<d.itens.length;i++) {
    var x=d.itens[i] || {}, nome=String(x.nome||'').trim(), grupo=String(x.grupo||'').trim(), grupoSec=String(x.grupoSec||'').trim(), video=String(x.video||'').trim();
    if (!nome || !grupo || [nome,grupo,grupoSec].some(function(v){return /^[=+@-]/.test(v)||v.length>200;}) || (video && !/^https?:\/\/[^\s<>"']+$/i.test(video))) {
      resultados.push({ok:false,erro:'Nome, grupo ou link inválido.'}); continue;
    }
    var r=cadastrarNovoExercicio({pin:d.pin,nome:nome,grupo:grupo,grupoSec:grupoSec,video:video});
    resultados.push({ok:r.ok===true,erro:r.erro||''});
    if (!r.ok && /recuperação teve falhas|Cadastro não concluído/i.test(r.erro||'')) break;
  }
  return {ok:true,resultados:resultados};
}

// R4: sessões do aluno e autorização do Google.
var vd4DentroServidor_ = false;
var vd4SessaoAtual_ = null;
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

function vd4LinhasPresc_(sh) {
  var n = sh.getLastRow() - 1;
  return n > 0 ? sh.getRange(2,1,n,vd4Coluna_(sh,14,'VDIAS_R4_Posicao',false) ? 14 : 13).getValues() : [];
}

function vd4LinhasReg_(sh) {
  var n = sh.getLastRow() - 1;
  return n > 0 ? sh.getRange(2,1,n,vd4Coluna_(sh,13,'VDIAS_R4_Execucao',false) ? 13 : 12).getValues() : [];
}

function vd4MetaPresc_(r) {
  if (r[13]) return JSON.parse(r[13]);
  // Identidade determinística das linhas legadas até a primeira edição.
  return {id:'p_' + vd4Digest_(JSON.stringify([normCodigo(r[0]),numero(r[2]),texto(r[3]).toUpperCase(),numero(r[4]),texto(r[5])])), alternativas:[]};
}

function vd4MetaRegistro_(r) {
  return r[12] ? JSON.parse(r[12]) : {};
}

function vd4Catalogo_() {
  var sh = planilha().getSheetByName('Exercicios'), out = new Map();
  if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2,1,sh.getLastRow()-1,6).getValues().forEach(function (r) {
    var k = normalizarNome(r[0]);
    if (!k) return;
    if (out.has(k)) { out.set(k,null); return; }
    out.set(k,{nome:texto(r[0]),video:/^https:\/\//i.test(texto(r[1])) ? texto(r[1]) : '',
      grupo:texto(r[2]), ativo:exercicioEstaAtivo(r[5])});
  });
  return out;
}

function vd4ValidarAlternativas_(entrada, principal, catalogo, anteriores) {
  if (entrada === undefined) return [];
  if (!Array.isArray(entrada) || entrada.length > 5) throw Error('Use até cinco alternativas por exercício.');
  if (!entrada.length) return [];
  catalogo = catalogo || vd4Catalogo_();
  var usados = new Set([normalizarNome(principal)]);
  function campo(v, max) {
    var t = texto(v);
    if (t.length > max || /^=/.test(t)) throw Error('Campo inválido na alternativa.');
    return t;
  }
  function num(v,min,max,inteiro) {
    if (v == null || texto(v) === '') return '';
    var n = Number(String(v).replace(',','.'));
    if (!Number.isFinite(n) || n < min || n > max || (inteiro && n % 1)) throw Error('Parâmetro numérico inválido na alternativa.');
    return n;
  }
  return entrada.map(function (a) {
    var k = normalizarNome(a.exercicio);
    var ex = catalogo.get(k);
    var original = (anteriores || []).find(function (x) { return x.id === a.id && normalizarNome(x.exercicio) === k; });
    if ((!ex || !ex.ativo) && !original) throw Error('Escolha um exercício ativo e único do catálogo para a alternativa.');
    if (usados.has(k)) throw Error('Cada alternativa deve ter um exercício diferente.');
    usados.add(k);
    return {id:original ? original.id : Utilities.getUuid(), exercicio:ex ? ex.nome : original.exercicio,
      series:num(a.series,1,100,true), reps:vdRepsTexto_(campo(a.reps,100)),
      carga:num(a.carga,0,10000,false), rpe:num(a.rpe,1,10,false), descanso:campo(a.descanso,100),
      obs:campo(a.obs,1000), metodo:campo(a.metodo,120)};
  });
}

function vd4CopiarAlternativas_(alternativas, carga, obs) {
  return (alternativas || []).map(function (a) {
    return Object.assign({},a,{carga:carga ? a.carga : '',obs:obs ? a.obs : ''});
  });
}

function vd4NovaPosicao_(alternativas,p14) {
  if(p14)return JSON.stringify({id:Utilities.getUuid(),alternativas:alternativas||[],plano14:p14,revisao14:Utilities.getUuid()});
  return JSON.stringify({id:Utilities.getUuid(),alternativas:alternativas || []});
}

function vd4ExpandirAlternativas_(item, catalogo) {
  var principal = catalogo.get(normalizarNome(item.exercicio));
  return item.alternativas.map(function (a) {
    var ex = catalogo.get(normalizarNome(a.exercicio));
    var resolvida = Object.assign({},a);
    ['series','reps','rpe','descanso','obs','metodo'].forEach(function (k) {
      if (resolvida[k] === '') resolvida[k] = item[k] || '';
    });
    if (!a.metodo && a.obs && vdSomenteTecnica_(item.obs)) resolvida.obs=vdSomenteTecnica_(item.obs)+'\n'+a.obs;
    resolvida.video = ex ? ex.video : '';
    resolvida.dica = dicaExecucao(a.exercicio);
    resolvida.disponivel = !!(ex && ex.ativo);
    resolvida.grupoDiferente = !!(principal && ex && principal.grupo && ex.grupo && principal.grupo !== ex.grupo);
    return resolvida;
  });
}

function vd4Registrar_(d, aluno) {
  return vd4RegistrarLote_([d],aluno)[0];
}

function vd4RegistrarLote_(itens,aluno,espelho) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = aba(ABA_REG), ctx = {espelho:espelho===true,linhas:vd4LinhasReg_(sh),alteradas:new Map(),dataAtual:isoDataVD95_(hoje())};
    var resultados = itens.map(function(d) {
      try { return vd4PrepararRegistro_(d,aluno,ctx); }
      catch (err) { return {ok:false,envio:texto(d.envio),erro:mensagem(err)}; }
    });
    var indices = Array.from(ctx.alteradas.keys()).sort(function(a,b){return a-b;});
    if (indices.length) {
      vd4Coluna_(sh,13,'VDIAS_R4_Execucao',true);
      var ultima = indices[indices.length-1];
      if (ultima > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(),ultima-sh.getMaxRows());
      for (var i=0;i<indices.length;) {
        var inicio = indices[i], bloco = [ctx.alteradas.get(inicio)];
        i++;
        while (i<indices.length && indices[i] === inicio + bloco.length) {
          bloco.push(ctx.alteradas.get(indices[i++]));
        }
        sh.getRange(inicio,7,bloco.length,1).setNumberFormat('@');
        sh.getRange(inicio,11,bloco.length,2).setNumberFormat('@');
        sh.getRange(inicio,1,bloco.length,13).setValues(bloco);
      }
      SpreadsheetApp.flush();
    }
    // Ainda sob o bloqueio do lote, após a gravação oficial.
    if (!espelho) {
      try { vd478LimparConfirmados_(aluno,itens,resultados); }
      catch (_) { Logger.log('Limpeza de rascunhos pendente.'); }
    }
    try { vd13AvisarTreinos_(itens,resultados,aluno,ctx); }
    catch (_) { Logger.log('Aviso de conclusão indisponível.'); }
    return resultados;
  } finally { lock.releaseLock(); }
}

function vd4PrepararRegistro_(d,aluno,ctx) {
  var id = texto(d.envio);
  if (!/^[a-f0-9-]{36}$/.test(id)) throw Error('Identificador do registro inválido.');
  var data = isoDataVD95_(d.data);
  var dataAtual = ctx.dataAtual;
  if (!data || !VD834_data_(data) || data > deslocarVD95_(dataAtual,1)) throw Error('Data do registro inválida.');
  var alvo = normCodigo(aluno.codigo), semana = Number(d.semana), sessao = texto(d.sessao).toUpperCase();
  var linhas = ctx.linhas;
  var candidatos = [];
  var assinatura = vd4Digest_(JSON.stringify([data,semana,sessao,d.posicao || '',d.alternativa || '',d.exercicio || '',
    d.series,d.reps,d.carga,d.rpe,d.cargas,d.repsPorSerie,d.obs,d.revisao].concat(d.baseReps464===undefined && d.tempo464===undefined?[]:[d.baseReps464,d.tempo464])));
  for (var i=0; i<linhas.length; i++) {
    var r = linhas[i];
    if (normCodigo(r[1]) !== alvo || isoDataVD95_(r[0]) !== data || numero(r[9]) !== semana ||
        texto(r[3]).toUpperCase() !== sessao) continue;
    var m = vd4MetaRegistro_(r);
    var anterior = (m.envios || []).find(function (x) { return x.id === id; });
    if (anterior) {
      if (anterior.assinatura !== assinatura) throw Error('Conflito de identificador do registro.');
      return {ok:true,confirmado:true,envio:id,revisao:id,posicao:m.posicao,duplicado:true};
    }
    candidatos.push({indice:i+2,linha:r,meta:m});
  }
  if (!ctx.prescricao) ctx.prescricao = vd4LinhasPresc_(aba(ABA_PRESC));
  var prescritos = ctx.prescricao.filter(function (r) {
    return normCodigo(r[0]) === alvo && numero(r[2]) === semana && texto(r[3]).toUpperCase() === sessao;
  });
  var posicoes = prescritos.filter(function (r) {
    return d.posicao ? vd4MetaPresc_(r).id === d.posicao : normalizarNome(r[5]) === normalizarNome(d.exercicio);
  });
  if (!posicoes.length && !d.alternativa && /^(?:p_[A-Za-z0-9_-]{43}|[a-f0-9-]{36})$/.test(texto(d.posicao)) &&
      !candidatos.some(function (x) { return x.meta.posicao === d.posicao; })) {
    var nomeExecutado = normalizarNome(d.exercicio);
    posicoes = prescritos.filter(function (r) {
      return nomeExecutado && normalizarNome(r[5]) === nomeExecutado;
    });
  }
  if (posicoes.length !== 1) {
    return {ok:false,envio:id,codigo:'PRESCRICAO_ALTERADA',erro:'O preenchimento ficou salvo neste aparelho.'};
  }
  var p = posicoes[0], pMeta = vd4MetaPresc_(p), principal = texto(p[5]);
  var alternativa = texto(d.alternativa), ex = principal;
  var historicoLegado = candidatos.some(function (x) {
    return !x.meta.posicao && normalizarNome(x.linha[4]) === normalizarNome(principal);
  });
  if (historicoLegado && d.posicao && prescritos.filter(function (r) {
    return normalizarNome(r[5]) === normalizarNome(principal);
  }).length > 1) return {ok:false,envio:id,codigo:'PRESCRICAO_ALTERADA',erro:'O preenchimento ficou salvo neste aparelho.'};
  var encontrados = candidatos.filter(function (x) {
    return x.meta.posicao ? x.meta.posicao === pMeta.id : normalizarNome(x.linha[4]) === normalizarNome(principal);
  });
  if (encontrados.length > 1) return {ok:false,envio:id,codigo:'PRESCRICAO_ALTERADA',erro:'O preenchimento ficou salvo neste aparelho.'};
  var existente = encontrados[0], antigo = existente ? existente.meta : {};
  if (existente && (antigo.alternativa || '') !== alternativa) throw Error('O exercício desta posição já começou com outra opção.');
  if (alternativa) {
    var alt = pMeta.alternativas.find(function (a) { return a.id === alternativa; });
    if (alt && !ctx.catalogo) ctx.catalogo = vd4Catalogo_();
    var catalogo = alt && ctx.catalogo.get(normalizarNome(alt.exercicio));
    if ((!alt || !catalogo || !catalogo.ativo) && !existente) throw Error('Alternativa indisponível. Atualize a prescrição.');
    ex = existente ? texto(existente.linha[4]) : alt.exercicio;
  }
  if (normalizarNome(ex) !== normalizarNome(d.exercicio)) return {ok:false,envio:id,codigo:'PRESCRICAO_ALTERADA',erro:'O preenchimento ficou salvo neste aparelho.'};
  if (existente && antigo.revisao && antigo.revisao !== texto(d.revisao)) {
    return {ok:false,conflito:true,envio:id,codigo:'REGISTRO_CONCORRENTE',erro:'Já existe um salvamento mais recente. Seu preenchimento continua neste aparelho.'};
  }
  var series = Number(d.series), rpe = Number(d.rpe), carga = d.carga === '' ? 0 : Number(String(d.carga).replace(',','.'));
  var cargas = texto(d.cargas), repsPorSerie = texto(d.repsPorSerie), obs = texto(d.obs);
  if (!Number.isInteger(series) || series < 1 || series > 100 || !Number.isFinite(rpe) || rpe < 1 || rpe > 10 ||
      !Number.isFinite(carga) || carga < 0 || carga > 10000 || cargas.length > 2000 || repsPorSerie.length > 2000 ||
      (cargas && !/^[\d., /-]+$/.test(cargas)) || (repsPorSerie && !/^[\d., /-]+$/.test(repsPorSerie)) || obs.length > 1000) {
    throw Error('Confira os campos preenchidos no exercício.');
  }
  var exec14=null;
  if(!alternativa && (pMeta.plano14 || d.revisao14)){
    if(!pMeta.plano14 || pMeta.revisao14!==d.revisao14 || series!==pMeta.plano14.length)return {ok:false,envio:id,codigo:'SERIES_ALTERADAS',erro:'Treino atualizado. Este registro ficou no aparelho. Reabra o treino antes de continuar.'};
    var fixas465=pMeta.plano14.map(function(s){return [s].concat(s.d).map(function(t){return t.r;}).join('//');}).join('/');
    if(repsPorSerie!==fixas465||texto(d.repsFeitas))return {ok:false,envio:id,codigo:'SERIES_ALTERADAS',erro:'Repetições diferentes da prescrição. O envio ficou neste aparelho. Reabra o treino.'};
    exec14=vd141Exec_(pMeta.plano14,cargas,repsPorSerie);
  }
  if(cargas.includes('//')||repsPorSerie.includes('//'))vdValidarBlocos_(cargas,repsPorSerie,series);
  var envios = (antigo.envios || []).concat([{id:id,assinatura:assinatura}]);
  // Mantém todos os recibos da linha. Rejeita a próxima edição antes de estourar o limite de célula.

  if(!ctx.ordensVD45)ctx.ordensVD45=vd44Ler_(alvo);
  var letraExec=antigo.letraExec || (candidatos.find(function(x){return x.meta.letraExec;})||{meta:{}}).meta.letraExec;
  if(!letraExec && candidatos.length) letraExec=sessao;
  if(!letraExec) {
    letraExec=sessao;
    if(ctx.ordensVD45[semana]){
      var letrasVD45=ctx.prescricao.filter(function(x){return normCodigo(x[0])===alvo && numero(x[2])===semana;})
        .map(function(x){return texto(x[3]).toUpperCase();});
      var ordemVD45=vd44Ordem_(letrasVD45,ctx.ordensVD45[semana]);
      letraExec='ABCDEFG'.charAt(ordemVD45.indexOf(sessao)) || sessao;
    }
  }
  var reps=vdRepsTexto_(exec14?p[7]:d.reps), referencia463=false;
  if(!reps && !repsPorSerie && !exec14){
    var origem464=existente?existente.linha[6]:d.baseReps464;
    if(vdRepsVolume_(origem464)>0){
      reps=vdRepsTexto_(origem464);referencia463=true;
    }
  }
  var tempo463=!reps&&!repsPorSerie&&(d.tempo464===true || (d.tempo464===undefined && antigo.tempo463===true));
  var meta = JSON.stringify({tempo463:tempo463||undefined,referencia463:referencia463||undefined,exec14:exec14||undefined,origemRegistro:ctx.espelho?'treinador':'aluno',letraExec:letraExec,posicao:pMeta.id,principal:antigo.principal || principal,alternativa:alternativa,
    revisao:id,envios:envios,obs:obs});
  if (meta.length > 45000) throw Error('Limite de revisões deste registro atingido.');

  var informadas = texto(d.repsFeitas);
  if (reps.length > 100 || (informadas && (!/^\d+$/.test(informadas) || Number(informadas) < 1 ||
      Number(informadas) > 1000 || informadas !== reps))) {
    throw Error('Informe de 1 a 1.000 repetições.');
  }
  var linha = [data.split('-').reverse().join('/'),aluno.codigo,aluno.nome,sessao,ex,series,vdRepsRegistro_(reps),carga,rpe,semana,cargas,repsPorSerie,meta];
  var indice = existente ? existente.indice : linhas.length + 2;
  linhas[indice-2] = linha;
  ctx.alteradas.set(indice,linha);
  return {ok:true,confirmado:true,envio:id,revisao:id,posicao:pMeta.id,atualizado:!!existente,criado:!existente};
}

function vd4ExigirGatilho_(nome, evento) {
  if (evento && evento.triggerUid && ScriptApp.getProjectTriggers().some(function (t) {
    return t.getHandlerFunction() === nome && t.getUniqueId() === String(evento.triggerUid);
  })) return;
  vd4ExigirContextoInterno_();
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

function vdIlustracaoEducativa_(chave) {
  var imagens = {
    supino: 'data:image/webp;base64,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',
    agachamento: 'data:image/webp;base64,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',
    remada: 'data:image/webp;base64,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',
    desenvolvimento: 'data:image/webp;base64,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',
    legpress: 'data:image/webp;base64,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',
    extensora: 'data:image/webp;base64,UklGRgQ7AABXRUJQVlA4IPg6AAAQEgGdASr6AU8BPpVCnEolo6MhpvM8ILASiWcvmWPTn6AgWADn++X3YUMbeQBOnYhJp1yhjjYt9RH5f3mvmU/aH1wvRl/wvSS6lrecMfulyeO/zX/A8M/yP7T/ef4j93vZCzf9qmqP4D/yvWd/eeEPzf1FPdn+24SkAf6Z/af+P/iv8j6/H4H/l9KP3n/Lf9b3Af1l/7HlveN/9x/7/sF/zb+///L/V+yjpUfSP9h+2vwN/zf/Cddz0kDJ6xg7RaoBh7qQMW9vRUAw91IsK8STBFC6OKgkVyLscXxn/itd11IzL8s9byBm1EcC5A1BnwrmwOtRvawL9kvP5wsDsMJXMeI/gmUq6AB8+AWc1/GIGPc6P2hwD7Fexo3tNM+9nvYFgvqRxb/pOHOyoSUlJiMUNG9pmtNyIRgr6mPsKmK0A3aSYavUX11qVXvH13Cjm1VAgPAMAIct/rmCsYAmIwM94Th76/YhQMTGLz9gaYs4yGt7tMf+8JVMm+m1pbNDehriMaPweETKERSKzPohyxrTcnZaRJQ/kYUOZPz4IFuSm13pqwlr7DfyFY9SbmeIe9UkA9Ym7hGVYLrzMCEoxhucw1SnCfhB0kZeQyZZAeQQhimr7WdL/mErgnsKRPaJB9EYCbDQF/kEETDxoryQ0+mHDUM4dl2OxCK8liKuwwqccPrQ32upDh7XGGqA1w9dJxe8GPFCFNdFTsDcJtMhiyufMwSt/oXdoJK8+0iC0yR9BStnbb/a3Qw3MtVMG5jc4kAfoOem4zao4S6j7EVfeP/0gAeqyryqmLXnu94MeYtLbC2KOPYJNIZBqOaIXlJl1DXb7eeUltb7zgRCQq2RCbu+RrV0kA7QzJtRQrahtGShkAs963R+w3OEa9aucZZ8LEOFSqzWOHlc4sqZQeJWYXGigd5FJM/uZGdZOrrUApg1g548Uo71fC7rxH2rdYrlesJ48IIjd0UL3LhywdFtqSsSxXyKvapchRarJhV03SiVsFjjvDOoh8cZesGOcsXUKDrEHFKOw6OGqMa1PeY2o8vyDnd8wuAv/6jY6HTVj3uK0CTletHgOMtvuLN5ckUAFBN2QtraafnhSXdifRA++W4U/kUCh9kbqQo18dZlmM+Elh06cRVwTT2kb+QNZ9BH9gGxqM8EE9Yr/Ct+5WEnaEInTNYQmxB+qF99e+9oOuryf5L4w8q6oxwbYX6LqavPsf09jX+aAK6E/ih4QUo14zcBwlmwdC+wetLNCD1cQw3/X6vTGNG87g7y5jOOaUAQy89UUt4JgP+QJtaQZCN4QbJzbMy54nWSij88M5ap4rK6j3ClLduo3QE1hV2M8xeRUkd+QcTN0Z8hg0OSn6ZqRl7xTuZr0/jRRTLvnF0PWPbXKLJlUiOVe2Dr8rp+9P47e3l2JtSesh6CVESnWC76C3wnzk4OR85yKBOdquE/5vgrUtfB8byTXCoqHtUuMsYcdLniQchiMozhDV15h19siD8XCMWTXJFxVdMXfqXaJgHX83FbSN1i/XhgXKNCgxjmN3BxWlegr46n4bq3nxpLBcB0afFohfK4P3YTujhMpdLBlWIDGmMmciPb6t2SO7btlRVgNcrod4uGzM8bl6fiKj1c9frBeCl7AGMQw36ZA21PCn3IWQ+Af8XdZff4f6h2UKTCel2G5vOtomsuTc4rgXopQPOWrZZ9hpCsIbdgQcoo2NH060SVbz8Z7F9Nx7jsn8F4oWcanCRN16cDkxicERm3B+iEHLIipbk2vTI9ovGO3FOVr+4UiH0EW95ogtg3K7EVNHpHpC6OifRU10sV91sHTbljPHLzOmToVf69Kid5p5Kumz/OGZwaMnOsxq/WJmsqIvJnMh+xuRvsjyC10nuVEG8KpKuPjeJZ2epRvpGj9Si/cJYJmvM/1SGwUOCFXTlNKtbb/Jvn2M9pc+l4MJMHsXzTm+dvUBYgUn2/TdbpT+X86E16UGnNRRmrURdxRA505Jp8o2VJkJU1qJ5WDPeSDNd+dKkebdFgSUq6Naz8+q71lrois8vpSA7slEgPYWcwQKa3NKMNVl37srRnnsh5kBwHgG4UbViyXaO7K/T5fFIY/rZft0jnmNzoWY1e1yElciDTio/0TqPBN/JyyJCkaIwBXl3g9J0kvymV+HKh6Muz3+ezZXGkYWPpHuAPWMTkKDTh1A2lu96E7jkpy2EM0wubA1R514Bd4F1pNQikbvHcOsGX/v2ExsbwaKE3MaymvNob7ZFxDDXc6zxu9FBfsV/QS7EsYW9s/SB/iMB17jajLI66AwO4ZegkipDW0qDkFW0zonREkeUg6uCStVK3yPJqg1JBkOOob7NO2xdVdnniGpzL9/A+99KGFRNYYe/VQlXYlpLk+iUCf2vZFGQNCuSrkc+UECZLOglJeemS/nmryqbr/qyzAJjaapJ2HwFvSEW8wqbwAW7JxiXHFxEG//01bMgmRtCRns0LKXnabkdces/AskLklKfVawmO9Kggy57IVeIIx6djFDZ3xvM81LdZ7AG9pydVjdeXR0gTu4KI7kIBHrCMvNY/rf92/z9I8OZeb/Y53c084i7z0QLs7qOHYi9q+u/TXr8xRVYoGaHsjgYYsWRilpFPrH1gEvtDUpts/zs/qeryz3HaviP1AyKhW0mt/+PrdoTZyL7wjfGJlrNzjO8tMK/ntXwR7m7yIlXrAbjnYz+sLii6E7hX0A8EF+RnZMqzzQlYr1BmQOLodmTMVvX31klJpgbUjLAoJzEbXtfRKJXcgnXUQ3LiL+7TGXkIiVdw0vtXOc/8wjgZdcGTpyTFqUVKJZJX6n1Eyfl5JvovwQe6Lw6psHkZN/upuwUv9VkpYgwjSlDVm0rlP6lrrUlJjui6P13z+9esVudU5fg5w6jD6XFc/RBRftOd3iMRF+9Akv9+f/57n4RvkjAAoUhAAAD+/W/2orQe0AYb6ljRAAAVvEgmRsARlrm+QZQXrwkGCppUT44+HOnhwviqiMyO6fZYK9FXi2eRC+c8c+JKQTqXRq1w+lzt1MebZ5Vhe+VOgYvrlgVvVId0LCRgr0zQt8F1Jx93wBBLoPdOFQ/ac9mOWb3PjnGOxZZAzbX8oWDIMr5mp+QVkFIIi6VMpnWpy8dlOXXQcqbMDHAsXAxCKMEKryNehEeyy86t+lbgU1bTyhlhTUG38SMCo2pQN8zaMPTYhTWh5ZX59ggMvPUickhb8p0ECqSOMH5tbKGZ+tZ/LzKwxNVGYxAE1PI7Gd1j+HfwnCVXDqpLApfYtL2GkgUadrBAHiahO6n3lRXO+Igqy6EzKaLH2Y6zPGkusJPRz8QBzmpCHZdhAQ8P3kK4paskV8TCAevA6v5O1OPfRwXUrEKlzYQxky5TFb//UCi9hUMSZBJUiWYHNY4603bN8DVEPWjmheNMlZfeXtDpw+rapMjGLhao6bEm/fcboMrTmO9+fxpxwGeNr2VokpnckUM0pn2CtY+/93ibpwQpv3EngVxNQQX8iiXW+TLlisbyj5MXwkhqn1ae4AVhj+h4OAlZpT9PbCqqNHt97iNLfsLqB6nV1v4FSinBsebJl3WHw/DNm4TaCZmGicuYlCJMAY8mDiM3T2VU3rMx66AJ6lk0eScFrRNINEeGiNdY3dvPQXWRbCnopCheBDDB3IOk5QlXjp2881hXTyYkw8KprP2KPbQqgIAIOBYmC+sKyyiVU3aIGv1r2qw7yIqXuPatWbjbHpaOnsCAPHfapDaBWWsxtfyqtdqkDcVi0bSAsL0mTv6vLlhuu1SG6FOiN4GuHu4j6kT90iLmA6MUyxUox4sh2ABHVqUMTixK2u3b4HHPzf+Vc3ysBZ1PSZ+XCj5y/dVVCgtBIcfS8WAIn7phkRVbuYTKp+tic6uZN1g78OJYPjBhe8H6zE5Cm4bdkvcvW/onbbWH9Tcz5Oycc91wIrbo6JUR98DrUZquiONNEeDaCnbCOauDQediBrOPKFWS+DwAAtcbV4MBxa+OjOZo1gDdemyoetWonaxo226McShEZ/2j4f3zVu5ztilcy23b3DLgKV47Dtw96VyNun9HUlZkWrkeNDG7U9wfgIqxaCOUmBOOVlH2ZR5RY2VtEbXAf4ZgYxs3QJHjhg/RTXV+osei68Z6wKLxcdeDQcavdyxvkydqSzhM7PapBdo7VpAJsDDt6R8wWbYXwLGyapcy6zSzE8X6PyiCGs1ARceWOMh/QnvqA3puUqP4pwFOjJB2/4d9756vIhrNk970NF+tAibOutVi8XAqMcF0osy8dWeI17FR758mBpEeF8MAe1qKnPJibXZm+Wbg3kTxtx3rdODKgYyT44pniwXF+X833P0xkBWFff/aTdfDOHsqEIAZNHe7+iHsxbAtOQoINXbltOoeFXT7n/z90T5S2/5rAZ/pRG9tqIAfqH4yZYP24aL86MwlefpmDvxRxpHVYR5Siy1JyEBIt/FXLsoPuGhwVNjjCFChmxqm+qH7/ZEDZoTYDnm2+rPWbAayqIc8rH3CbVmh84hPEGXJTd72T/9GbqW/xfHr5scdBEgn/4U3jNyB0BMvjxPAbmh7/2W004D3TWyMo5JcxwIRbvM9P/6V/zfF8DVCf2aCKS6CMnz/9HlGl48EsBVQ2puZM3yAJMG5N1wQY2/9t9CwEkc/3vZ8u6wFPHW4XmXA/9fkZvU16JPHZFe5SSX9h/V5q3ivccdWjzr1bggSjWXYjVbcXLeml6S19sftyzwW0oabLZHpQ75Dx6o+L3Nm0VH/7MzeWurvI7jtUn8Gck/jV0WoznkEFQaJRwgDhwm5pazf/4RUUxGEoaq7hDV7orzGYpHw/6qNXxQeTfLBqy2m1aNuUFvV6Kv7+9IUYjU1q3E8Qsq+OYkyxh3xrAVda6Xh7VN7acUJKFGAzTQ2xH90D+qca+3SvF4yzRRrTHtTRI0IOOaxEdmmWAp6OYtii92RCn9O8qDHpFQylnEEbeMYtUHF0kSKbpJ5/XagoymE1kVYnGknmmmi/8qnr3gj41dhyt/k7H5QnKVPokNO9PJ5wyLeOAeB8h6FTH1xlVEt48UqsKDjxbYuPL6aDiJRuadD7hftxtqfULCYh6iAre8ojgwuZOeA/yeE7hmSOdQlSOasiBQlhYT1roAOcv8ovNO5Xve93IQvgwhOD82PoXYzdl27xwKj8xM9R3uP0lQzRwsiatm+TOLg41h5JWBUP2a+si10RuxFHD6jqhR7wSb3TB25Wz0Em8q88uafIWcqphrLbFUMIWg9AAgvoii36paNYtIaj7zoPIW/4o92sCBkDtDDOYPOnaVw+/YIzvRpYsQic7yRNIT6Fnc/ix1vgqXYsvJPsws7zu8Z1mREJL2TFAZzXYWIRUZn+GnyKKGi/6h8i02sM4YmESCLfa5ys6FzjviBIuUbSauAGXf474oZC/A23RPOUMv2ls3r+6joVtyXwh1yMk5vxJv5sok3gv9g/Z9rvNVmk7XkE3nCpWp+qJgGe6F7rmAbJF0jMMln4S2o0Fy6CHjVMDB39KYH9RYHd+f/sE/Gq/ZroQz1kGVtKryMWUqI8DTXLxt0ZAgJbyIYqAHQrMxi6NWDVivqME3Xa9qydAfvuSUJ4gpxxQGq0u+x4N5OBKO8vSYwWV6zFvlkiF7Z+QbNIihopdh80vjpSJlDPfKy9WaaDEVUFTxFTOaTDuRO723PoDZhbTkjAzOO9yR9r+2kFLjzSFKsTNhIp2fwrIhF1UEBNrXmwWdgVGYXsLobI2FTf2UWHFYpHCZC0xH4tLRknVC4c6smXr7u+OiBsDkqGSVxBeHDS3uJ2+dKnQPBNYS3UxDQe7USJPWfRSl2St9vqAqCZeCO5GW10J+0GxN2O41hId3UGfNLR80lDBcoJYCNlAd+cF5N/15yp0SbBXqEV7dKJKXY8W9OAxdWv3GY2urYVHM5QiLhbjvFEkqAi9O7jToMj2xTP0gDg0cRSIOpBcJMlhGLmcqSDuxKCRxC+jt2VcRSw4jrZKI6mQmpKFnG45EuIV+cW3k1w/vHoVW0IvJ2rXpS+JuS7c8Rd+70N7TZHxFR9Bp0cZSASXQLzPL6aCKOEeoUVAZRnkLqRGfJdJUfXIghbStj42mp2mj9+QE1xXFHDi3DqoftpYkVKi6HCQBJ5s88IzkRtec+bSD2O1m7x4ijNTDPg3vaPpEM4w1aKW6gvyhV5ReseWX+DfyDENxWwZjZOXD77XS8Cz1o7mzztB/jZQqhjNlCwbMcUMGGYE57e0C+mGGzUNJsF4vwGS4029tswo57jIWFd98I7VadWI+b6cp5kb3fDtr5aIJwQVMp7BOQ/tMAoIhYzvz1IZ/qHO/jnVrq85TlwWeArEAu/+CcbN6UYEEMnBypzQU/hiM9sB0PqdP8uvb2WC/vNcg+zvuMIGilh6TwthM/DpcIrxKX9abvnMY7I3r1sTkjM6xY/qexhkBDTWGPP0muBZVzBEIZwIlsTTF9ydRgd4BHZ2M/avGECYM+AIhqJK+wPVqo5Q7vw0JFDY/ZQ6zbVhcD5H4NLGp85lWUe2WBvnAiWfYkKEsFUSEUjGYZwh4RirskEJwel0I+y05bfpU7BdtomXMzFAIO2gs9PwCtQr9ZnuYX2YVltRFSSf+LkGYuvi/Xjn2cIyYq/YlFvb1gbpe+u2yE9TMSZSVoYfggrV/P7rJ0AuwfPBnr0bNf1daDZXodbM9aMDvkxph/RTCpAda3xFMxBqyeAJy0LoBKPLeCylsLUPGROzAx4wfI6z6Em20mbDUu3ZyINKz4zfsFtcOheGb1pLDS+K4bqbIWFCcJWTR+1pUWmQ3LWCSmwhuUKWTSHLnHWqSjcBVqCrM/oojn6d7RJa2C93pI0G1L9etgFkGqj5hwe7CfzGuSa3Rpc/2uEYnCfej5GiYkbvUsWZ/wcRixo+aTquRRMEwJeARH34As16zkkcVuosRzAsGbOTrwBY9HtBcziPC40MXOznD1C9n2eBv8bYqT8Be+ULB34pDL9JWTUY2QVESQ41pLhBxNJ7v2isl/AATaNTCB+ZJVSDJAsl9bCDpH69stvYLGXI6d01k3J0qOCKRhLrsjWXPbrb+YdaAW9LBeJ70S7odRBbZ9DZQo/wZkrGGY3JH6BXnQ4oxHa9L5pSAR0vlnYO34th8g+UPKurY1cjDVOspoftBf7ZyqTEb9CIfC0zV/ZOJ3nf0cWsj1OxFFyhNvygnyiHddcPyAYpcn663R42kYidzZ6US3zPUJYaqUUcvqSsUla3xZOkYxJyYdFcmSrJ6IfPbzZh1yrqKBTJnhG2++b/JMJNBraWpLmxsesee2RGw3sEQ7lIKDJTmcmC5BYoMOq8zdZx3k2tIqtScSF+vE2OyUC5ANpl6+vPDBai0n6n3ZRR/fB7nsbKpYpMQd61BDX6xHmU4ASLn74xb1Emtn3ZgLStVjwRheVxEZSrKJ3ZdBX3tRwozMiKOJdwkc3KKKgTj7IgE8PQrrSl5aa5BDtMJb9dBqQu5pMBCRecZg60q5fFoKqc1E8vW+TWC1HVJyY+wQQv5V4F4uz4JDat8en3/+ujrb0JVKptDXO8n2w3K3M7QDVMI8iqvur6IM4HVyoR+OubGljou8S2gxJ8pwvjr8k3O78ZfJqVDU9aL+n1IyhF/4OeTNEPgcw7ZuPxvVQcpMIK2/OT8n0G3B7S/g+FpQg3hYnlze9/zx7kryoo+b/TpcnMu24pO5IJ1SJ+7Uc14+DGJ+I8kle1Y0ZomF5cidtV6doeJg2MyD29kDx1tcrF/rVWIdlo0vtXWen/qYYWQJ4Nd/sN1CrU/HWiULU1EyF+vXb6+t45wABElOtyc+/E4G+NhCrciy5bGhd2InSYMmALKCNGCMWfbg4nagQAdSTJw4IQc+0+7V423GaAsp9vh0X+EpGIQEp3hW+v0Kp5YLLI9oCerxGBKyXeBKmnl1T23masTAoMGQb2AT8n3k6wQiY3vq9ypMWeINQ7Z+1DwMmCJt5SDsMSksbkvUyDfqtsUXUHsE3u7ZvB3Gi5FyvORU1asZcmkZ8//X9lYG7HqbqzzsWrhg8hd/UTMt/Dn1Ieq8D8m6d3+YAtH/2JqfSCTnIUXcaF7853Mgdr644r+QyWKNDOU9/+Fwf07M6kBdeA5lbj6ln9pGMv6H07Ptfj0u2ubBGguTDKkvxhpm/3UKKTRg0NS/gpPxaVi8vZqwwjRA07eoRuF875Iha6aWv5aex1C0ShbVtJbS+zgYOGFCfnBppiisLmWfPm7D1lsmnh/NxmiOl9zMUJ2A6shZs1IZ0I13jFt0N4JvK31SX5aty+SGflLlkyLJ0iQDkITf9yPwTAGbUNHXLCYeHihKeaifZKlVDzaJAlpSQKu8AuMDuvsLA+hARds5Vlv77kxCg9keqVi2eJJ16+VWy8EJuQI2enIYiHSeYVAliUXloLluKg1Y6z814EkxaCVAjfwlPvFHR43DBfxqacNfHHP/quIluJ/lKwEn9mwfvX6Bp1WMHZj9fzotaXCk907I2VXWqxbeskJlDqcwPM4bNlYpy8PlEjpDNEbtji+H9oSPGOL/ati6fsk4o6YVBtCBhjI6QsylbIukPXoqNs7j24e4vq+yd1STxtuHH/pH/1sJ0mfWPM9emkKLd762aKYcAJ7mAGZ+vcFaeKKwnDOMUDsWOCkKaAou79F5A+zdV8XloyA1CuhozFbhXtJR48mW/J4ikjd4WbFWo3JJiT97SWNjYIS25SgG0k8/6E+zjlmgPSw5jOZavPeIvcr21YEpgTZdkbk4l0SHVNQAggY5maMSdjYNhdKem6LH1TubGPBQQKnnxAyFiufFlfS6C0R1QygI5v4ClaElM+yZowm0Div5taH6mdlaWcB+iiYGNMvUdJgqOmn8TK1B3cuCiDMZDraBajUr5YrN0zOAeCU9Ti8DxctW0uMKk38jbSUDVwFsolmJHVwUtB5haHYFJvp4arla6oCn9KLs4h0FtkPueFZgJ0FFenYlrFi2EhJIYfh8mJu+a+LjeZp5Hw900tTR4eKp8hpDjS2k69x/fP8VGcH69WlU/7yjq25X7/1UzgSVor3zheYoxCYAqVHqt0v01QqIR8tV/rW/Br/dsR2n0j7Cga6+06cTDubY43mSeSkPysDvwzn8jLKP6kMKH1LHJVOd5q2cgueW+X2jQiQye0U6a2+zzurWOhapEaIDAHxTvE5UqKwYMWVvQX/9B3GlavCCI2IBRcDpGD8AwwYVbjF0y0sAfPE06quTsRtiY1bT0U/k4V7HcmZM0kUjNqeMlMVWJkirru9o36dt+TRPExRABPGQLA1fpQB0geLyen+RIn0t+/pdXCPYcOeHH7oa15VhfqhgjDY3jKHgQJGj0Lm2HgziSbnE7zKPC9LXJQmHb7H+94+TQZqHjNP8/jtxPYzgXfepbddIHCbCNJcFTV3/uj1RSIfQAwmhsRuIWyN1fG4qwb1vXiW4Z+E8SksXPZ6Ggfi5DQQ7M/i8T3Ay3NQDQndfSrgBFD6ikrfMBGqeJ2eN2GZd75xaEjl8VBf3OIh9dnQSPGv8tKUqcRsXysMRR4NbXTMsrSMD4SLtTOGsXS0BTOVcVgOvQljRfCM1Vv9vgmX9JRFKt6XLgc21Fvl0RnSGx2XZcFCy4RtO5JOTxu9R5RiTecTvv0hfAUl0Xte8UoeD7zdCWz/Bt0Bn0dbaCE3dXAZ0Y2fhyfbkmupjQ5FBjH+t9gKws1KfpoDJc8f7wYDX7YYNVK55yJCFtMmNU2xp3wpcTwrHiJM/LzzqOsqcjLGp9EkmYaXPb4ve+raEXOzPH9y/lmYxwYhVmjHsfywXO0vb64mvJbo4WRscg73dNRDQRTZgpl0k90LO7PzQ5grAWDOXYyYwfOmCYZ89mT6GFMc1v6iDRKD49sz6kJpE0Prlebr+nHGgz2vCdRjizWyr8YBLqJz92SnUwrPj2fDyr2vSHWCQO61YsBoNAdYViAu/URNDP/a/8It/R35I5by11HnaD8OJQhgLnFcBWwto7lds+9QjsSVu2dSikm6/EXqjqC6n5f7MMneqcV9BRfxs42EJtSg7YJVnBRELmdpbJA9m7ArTqmb6cDQFicjtuHJ29OEqU2BS43jv4pjZhYAZVwPMhD02nF1lwmEptGEr4kuefBsU0QL1ke0mPa+9tpqXs0CmVL1Re49Xd6cENgDOYk3aMMJP/5LmFcEZQXYv9ew/2ywI1mS4lkQ4cLQPLdXCtOhxTka5Fsi8iXUmiInyla/+9nu89Tryx89NM13L9QMXEr9KjHe+ws06vvYNJu2b+bcXrddStzZIM+k8ngv1BY6BtNapV4p1LS/odnHBNc9t3jdnR/W/1ISgW/VC2MLFVjWnB9x/1Fb0/sWf92xtXopRQUC8BWkje1dp0uoCvAx7YZEH397882lkYP3duntjircRdc03tfH6JoguFJWQoYs4WFlWm4kQ35BDenrKlkfijyS4lWMF77jHV6kzsl52r46SaLGnhR2jgsUJiGOvjoMD4wsKvtRRlcJ9FUCzH3gpXv1y1sWV7yRMRsPqaFXC99hzG2R9roQ3gLeXBAVnWWkFD1eRm10z9W4tP3wJNAWRlgAHyZxBrK1iKEPBp6bmhXoix2j9mmUMt1xY/npHLXuJ22pjTcC52efH/AMFeHS4xi2l6DToSSYr7XWwb5SM2CUNAGN2aXgzHwnFaUkvDyVFjGEHViVfTyGbG3OSICiW3RFhSR05jKqmOdXGAsBFNi5jo3UIKRcejxaCBRNU3VWdHUfmGlswrW1yCwp4olxsP4wMgpi8ZuwhlKsbWlqiKZktv//hN47P7Jaf3DusRIpiKeQ7/3W+8ghA4v+iAuiA6BCuZjGNnVcQ6so30fxzHRaBCID3+e6B51OCd4V1tE178nL7Lf8gFFcCDxRQs0wYeB+fiVRUSTmGTfx95v+nq3Cddc7sJPSJGbjhU9kl6ZZE4oSEHRFLv3Y76l5JsBGVo6YLaOKKHjm3bs1pSHifPeWnc51CPc9upRiP0gvcXTGqwAV1vsQlZGSN+g1piVS60vjGHhLsHPdtvu8WwSI/6UaBs+vZ8RZZNurNaBnPGx3FAWLMoXeKLW36bPIStjMSFUZrQ6TBPkJ0vHyn4ZAT4bFVj8jS0wDSujUAm84PaAxylyY1xrr7J7cw8P44K3nO3SG1mGkl957g4vuADWQ4Zf1K6BSBtQj1n8gflG96uU4jD40YvEPmPNF8JrYlpwFIVVvFJJfOeWhxvKWO1/vR3QKkjmz8OcANP6CkDz8BqqW5CNTUgM/g2/wAuQZotITBqmb9f2uv9exGXYpfPCbkJNzpOXlkqCvPgwW+OBN3kZnKfOSUfXLU9irPRr+yrSxRpWlJ9F5ny95g2jpn8UsQjmeOLZtQojzn+vLP/bNEBHMRbTkKoDPQ+0PMAxenKpw7DcCmnBDlRkKSbO3HiXUuukQbFICMZt0WPJ+g0AzfRSlDV/rFIZI6XfuxAvG7rNe2kV7cqyynXecewN6sTlmMRUv8VidKVUA1aTOWTNe8bYLg3arkuvjMNOAf1JUVDnu8VvPJPOruDug65kGY5nBPMqp/6Hxpc0cCieFBxPN2fNzif4jfuwajhXE9f9rY932njGURgZmAPmUIKpZm4yXk/i9bqHLl0Oi5y7D2XInd7dpqHZolXIScUYnoYYcpaNpBUGXbxjufPDMMVtbphSiX8KLbhxTNWA7zBXah78YVJMEF5QKg4yX0nYHT5PQlfrCjGvCZI0jHw3pqYeKtQNCzdA0DYSkK6bc1XnO4W0z9/eOF9OXfQvu7ITNwaci/NCJOgq9ZOHkZnnSo0X98paNmWEpWbHFDT4A9ZMq/Gh4FRzgLwudwPXFx47+8/YJrwyvx4o3OT+a2WCaD9SLVuH7mlCoo+akDjVBm4sqydM+C/8cqhuZg/dKRVprxBCwuwsOBWnebUumeRV45PZo7O6Q2H9iT8dvUzQ5O4JqMln8jQ0FxEk8tTZ74VoWwFi6VHzEg3AMhrF1ZpdLXu4DyPv0m/QHbfsa3FGLaISKVkWYKouo4Pkm2a+BQDRbEo++j+eTIFGPNvybH+REmztgFcpSmO/EgtutJaRLZUE3fGQKngqMiIHgaoKSG5LxKT3PwVuiKAYZFJSlTLJneCM6JXYgfPhqRLKyEGMg9T1T9esK/smOPxFAt6GZviPn//E3SqZUDldQYhfXg4mPM1mmmA9EROKauHwc+THRd0Hr0i+byKeqvBz7I2SEqhSgV+E4Oo+4awxrP4XYxepHF83egiY82mvfpOs4Ce3prfRD2v6ojxcPY9xIr67bL1H/36E7EmD8gsw/gQriBN/MB5QSF+4ox5lbwA0QheDueSzmgHka+ZfB8FnzmskS9Q+WAQ58ymkCY7reXTYtLpcutKd6aUeERIm8kFb57OM+stsd7m7Qi1oi7Y8/0mpl8j/YDlAS/atbbMrkD44jhoEfFJefN4Tyn0Ad/zGFL1+VhBBgFKx4/+SUDdFUuqCxuk/2yELhChP6w+yVfHVfqoQ0QwPvi96tV3mL1yInj4pwvgyBSbS9QpgZVfz6b6XY+nHciEx8pl1ZYmcWHbS5rnndUlStpmQ7U5xNC8M5VGp0suHPVmo1gjMey1xnf1l6xcmrZBDuehWo+ipM4zxzriLOwHV9r6K7pF64wmuKaJTc4+WJNdetWAckmkIv0DjxHdTJ2gkrTzRdnxhzntI+aKLsKBJEauMCivz0bYV0nHKnc0DYQU8DVTjmpzuaitEvZLr6rJ9HUjAF4JU8syOBcifhJMgHWZLb6eDPItztGfNHxdiEq1fw53wqu7tcWtzzD5AmhJYPRF11SuQUTMrrPSj15VnOrqp/Ul868I19jGRE0RxYXkel+I2UQcKFSmsN3SCQMctRK/il1GhLZRFREV15frtKqZlRJ4k0e5BW4EvEW/8z9yru3GyJ1S6wu1xyJsqDVpOxT4VK+P4QVPOet9J5Ty59OkAiBt0HfjDZT7PFH5eUZOPOVge8ifTklgDtuHDIYWDhhV1Z39N53AJBXerme1uDkFYISi4b/WuMg5hP6gRZrVDpg7iA7zOGEG61UybRQpHwKZbDp0uEK94oVHYeoWU/iWoZ3E2nLeXI9OL7UwlQh+lVohPFgS0xHfS58MUlm6W5d4vIRRTZKmFR9TVfax1KtlKsTMgWKeF2bgiaza/SHENjtXmfNQBurQLxHmGiqzfKHY8gp6IfsoD9JdC0tfOpOQ08K0pglfOyUbSHi5hHHx74KGyh4b8NPb7Yv0xex02hsBM/k+TIMCdxBGrWqfn6H29uLtw+YpG2dbgbaxFoCRWlxoBrNlAy6nFKUCQrVSLgHceZ+c2Q5jJQAcZNLAOFvVEbt/ecSDd3aad+S5CN0ZB/yCGDz17sD/AkFAGOwTPL3aOK+WSdKiv5fBk41fCBr2IId0yY7IHjzKJpen5mt+0JH+zUiJufklYXFuGQtSUAUxd4fpLSvzaceKu7UjG+VKUckqx8D782/jR//EXh8URJPy+peFtFWcYphnEQCKc/HMO/060UnlfNzcVvqBq9TBuOEwlnY81TAvx4WuK50kdvf61NuVoVFfENTHWNbcX51Z4jLAKHeVht7l/mFCR7/0BoreqT8MLvEPD6zSyhRQ0hOBSTV8YqAqpIkJ5ueVR/TwDM2ttpNlyQzoupxyHHlvNnUoCUZN8BGgpnOCbMHgnaHXWpkgCwnD6/zo0C0jcHUIIT2sOgSB9cUsIfb2MtpAqBrXsJUpnqSGZZchND5AacRkULd2L9TRSkVplIoYTsKNjSkeM5OC/iLIFjBG2lTGkJ7PSf9BROYIAcd7lBgPF8ukcmG7IDqx4xClkIgoHcHu4ML0DZR2n1V+tatT26oChAulCanx07mKFHHZMXxtmEZaPB7pdNlzp+eeGjHkkPZp2J+UhS7GJ0TWwgmIZ+01aF8yPFEbAAzykAeeCLOEYq7RD57g4rLE69G9gEAwFX20RsrLOT7wI2aie5OAirr6nFx7Y83iOdIm/yHGo8Pc1m98jyruAf447VLfo6IvZ86EC8jD4KdqZ9pumodX3e1iBZXFh7Rp03TX7yJ2Iq1a9cp/2EaiyH+MQJJI8jPxq20yiJhwwPqCWD8KDOTEVOhCquKhQR2m+0fpBdhq7bNPr2q3elyd5VD5ATYGOOw2Y+MQ/nSXYw3iow9vYuQIzWf5dY6Lu24aTT8laAswoMiHTgRlH4gnFWje0NBD5jlsw152YI3+LmD+KixjCJo2ajvNPxRtDO72S/uiB2FZ6TsHpk5dudqUFiWp3zQdr9covMMJl9sLKieUJzvn/182uZvn+Ll7XkszFtww8/sCfSzY/x9g7Vg0blh+1ZuIVleQLLIlw42vAnrgMdXQk4mMzQuKYbGGn5CJcsKE5eAKSVnUA7PyWs1CRsvadE+v0HTHHF+7iHJPZC3PG3Ik+k2NFfMOoqQQJre+K1VsyQ9Re08HaPrQ36J0QfgvPLucWd7YKLq4aboHs+KSFA2sn+lqmxpeKTLOnawtGIujXP96sqVGvcB6ORoilvux8gUItlOwnH2fSiwkY5prkSHYiLlkscLIYg7BsZw+qrmdtbyKbvmivE60lY+jvGmNE5sIPVlte83zbgoxsBb+FQOaN1/AJ9FkQNUjgqfGP9lqbgjBnk/yMEC/YIORWhjQgBCZz8IcGbq1DOjlQNxkRmaO3Pr2711GfCXXVq3R9zKE4ykQa0PBl+Rv3tt98UAli4vxYi7I7lteS2qFFuykbKjq89hBG0Wl+yE25mEKV+WFFMStT9dBgtLTrMMmX8NjXvAvptpOM2b0iMDHY5sTEvysJgoOTX2AcVSnIeyIG2lMleHDCTM2vNvVaTxnK/Jx7GBb/KVbOYD0PI21r4b8FjIwf408KUDmsGIfmrfy9AdzHpDzg1frrTl2R5MYgGrYzlzOfuokcuGZiceEwYtZA5f6ZjV1BCTpfdYF621kE/+aQVI776lBIT93Z1nRDN/9q9M74otXZe+Ttx4DDatRLf0BjEr7ZCNRQNAeHrdvFqfSayj/FSfm6zE8rX9UF0Fvqj07ROn8lP8zFUolorb+r/H3nOtrW8+X8WVmGHfW7jo4KcaZLtrmLmFRkNf3I2toHPSWH+TncTY6oL3tx4VtR49oV1ul7PGgqcQGyz+Ic5kBFTUwWxvoIKQTijgo55sDrbQzwfo2fNsNF7BX/ov4zBpolAmNjSOByhzuFZWDwRR8uPxp2xhBeUTARxlWeOSIaTeFql0/ceSoz5mbG7eDMqfMg3LHoutGuFDVEiRUtXr3M14IAaSIxLqoiNfPV0A4zywYoK3UZKt3XZ75entHf9+4Xq+R1qhwf1Hrn/1zfFGAvTiy2Nw0nhZXG8QYTK/2Kur4B6S9yMGC++CDqugy0vGJ/fUMCO94yaGs3s0ZKT3MkgWV5E0ogksZWQ2OzEPC3nsUwlY3cUX//xNKDLBwCDSq96XuFftv+w4C1ERC9Xqte+ygoasaK/YPOVHZPy6lJLHCs1r6owHxlLiSbUXK81DGQYwRh04upflzIcKSp7SI3wDoDs5/3vydbBPfW2IrB2cVG0c5y3f8RxT/NXN5YC8dYpfVGp+aBO4BgVXh7rr3OP+d+R7fcdJs4SOKxiipIABg9uXzyNSfr6uhzr7p1CTaCykpdNFMIb5er2S9kUFDD2Ef7pxRehSI9IUVrFeW5OHTMxNSToUHNKxwnSFRp38YtQRm3wIl+yZAa3mXZL35canwMN6UIiLKpqXyy7iMpgJlaPOflNEL/p10+Qoryu1x3VI7Z41His8scH5F2o4pdoRkC6Rdd0ISRj9P+7r5zcaBaLsWu55bcMNTaJ1tFCEQt9bTdwivIuR0/meI/jTwzdmG3AhXRSpeN6jXiouKtadyE8vq6Xv6LJJT5VIGDu+KQGU+jCwAeB3X3D6DopmlPf5OhadOrOA1kfM4H0HkT/jBgdILp1v1aTvABSZyFrr6dPpyFqcvnZ/ZUOgmNPKDLTfF6fNdUZBEpqCTM49kk7Zqupuywo9oHg6QeEqDnAttJkNBj1fja75+Gqq+m7+hEMOoPTM2B8i99q+75ArLc1jneb+/1cT/8AbjGIQyr3J8xIBZd9o0BcZurY6l3IJimFWdvpnxWCucgo8Iio62klQLSZOgwvSzi2QvBIf0ISy2R3fYTQEIlVB5N6i1TXQT8hD5cGPDDoduUOKL+P3xGX1k+rh1b9fif+lP5UXucY4anEpBOsHEnPLH1CoMLi9lr3UnkjZ70nYQ6Yl7wsfhiFU+UFUf5NsOeFMm8KPS3TfF4Wjmy/m7TWseUl7Nw9LW4J1NT7rsjGB3EhP/DO3b2ArBvL2mLyE+FcT0Lgce2t++wToqSekXrqxjx0t7w25cRLFpl1vXjmn26VttaHA0ioCHrK84D6gacDadM546+7HvtCv2WGqnPb9BNxY/IvKfSfM86DP8R0iw9BsTKdFDTVrRDlz2JSQ2xfdHE8edsJTtscjD9np4Dbx8qyTimnCWM6eyScijMqfYrxn9cWuGHZIz8NxEtgPTBI5BHnwGLHmL6kWMCzXttuLQvjSj+9UacYetoLh2Hzlncay3AB2FJm5TqB+GInLSFM+tDq9rLkZPNNoylsHnavL2AFioq76/oIIECeHxj+dGNpuRYcslLNrLPJMVde6mtq/HdEENicsvIUapgcwRGMbHtr/qY4pi9ZfLUiNQWWSSv5pJZah9D4/KPJlL9kxaqQxX9y+YPDBPK89kXznkMTLaBg0658qLA8YfX8jctnEcEPKMC/7X2XiKYTcJwJBU5VPAEAeI7YnsKRHizpzns1RmlBDDXgWu+Dqv0ciTtUO1k06QSMHUQp8MnarqffQ2lUemU3aoWIbl7K8gOxt0WMeOsU2jVg+pVCHiPHg3BLw8OfJdIfzzzKfa28ncTXZMrb7yR4JTC3uAjmH7kdAnG7xVgqcWAqaV4/73FgrXuKtyGm7Wahnp/20eJrnV6amwSV8VsGayuu06+3YV8Q2M9kymiXlqLJAlDXWXRvIvrml7Lsvbclml/5czyUDTUIfL50E9oPUQccpve8xNmspt8k+GY5SqQPE10qBCPFaTMur9xZGMhI4DN956xaAj6MIMZuoDOC6vElTy1crZKhOSlUSZHNPjkNPEDZ3Mb0bOsSsfQ9NK0ievylIUj4eyvvAfaPb8gR8WndVf7yXL46iIynoWqKLHESDQg1FjqhgcoWaG/+Q8bm9oToNuCIuOhfytDDTRuZ0q/+0qbZcqeG940HmsCNmayiXSRB/jDK39LA6HeJtbT2p3rX24I9peIhHp6cxWx3sazyI41MFE51vC68jTfRtLPKJg2SX3I2pHraXXYngIO+aHaSWQ25gmZ5BUmmWYhtNCu88CPlfYkoVGgZIC4Xc913dOcENq3sgWFE75tWRXRbRNpkn1Ka36Ge86utLczg1+rxOEGZbsAEWmrBuxELG9K7KsGXRPX4BN3jwcC1qrabf/g5vPTR7rZt1w+SjLj5VujwfraI81mBd8ZsLG2n5QkcADg1N37WPK8XmIbIx3NUavW2Fq0AxGN+g5PcPdviaZ02yYwLHORWxZxFWx7NAxxIyjjid+1zLzTj4Cly1zUMiJWsLRR8LEdMzl68JY6pxlWKcM5+dLMJO1eKXvL0VWRxqOsBztMi8SJIcSGmX/QwllHmiD2pMT7w5H/dqMZbl7rpgrAoKV19S16nUsw2yGGVQ5ReWSQfT+WdAsymLADcGwa/SG9nfV/xnHdgGgHEmHp0gwAX+880/GlpXq9xZa3XuMtvZmm09t88OuCsL8uJECvSYdgvpjn7NSjfV7FaLSRcK06e1U90tvwt7GAGUW/BEFoJm2HhbGL2kM0cUz0MnGH//fe1jTiQ6P9kAh3bQ1g+Og7Ki1NgTec9pVHUQSZiyAlCsXh5YKxAkzPbRDKEwbHYY2dMMIGuA0w21QrY1N40KV/7/Qp6y9Hs9QJ3vGP8Ljz04AgbhqZh6HGKFF6ALOEjdJ7CICVSTHK2UBAh2BjKY0hyDbSpPaY6MZDqkuilHjoJxPdR/UOxUz97XlCuYHxfVI3eWP62VH/gj7K03P6p+xlV5EXAiviSeR25JwVJHFmoQReEOOVR67BuzsZP1HNvkCIvtc7WTrTlqrGOf4pvWrL6F/UwquSCwAkP6oVGxs7j1ajRvm7dRWTB2nGSZQOL9/Lmf4kd8RSHXo7v3Y3yUnaqA3cpOwzOJ6trThRITsa7zBhMlJJvXFQZfqmmO/gqlmI6VL8SiGvm4KYHLCywg1H+jHvj2Bs4LvAzDsYBIJ8Kt2BLJa9Xu2/6DDKCMgBIQCfgIxLr8XmFgRdu7l44Dipr9DiPbaUmMOHHf2TR34PH9H9WmD/sTcSe3SrzLEWErjIst3w0wHQGtbh8neQbWiT42aN21pBynf7/voX6gVQeXtvUBXzlFMLk5ED25mONF5W7hxSd0EMecvelwRx4cRJHvUfUsbLWU0tnuykDJQ8U7CRza7XOaSVOX4z8fwpmg8itdZRznJmE2fpL0ymR4fNtrvL0/OnbNRrOxPkpBbyKIDL+xwmb2lZpolwkWkuYTTfDoehtRznMaQNHfEmhKGE//9HTdThkMILsOSlgXxHU1AnDR2BLqAwExAJASGT4uWLMw8ZDP4aX2YbY7UqfVdUNW8HSR5N3b/gkY6p/pzNGvWNDirPhrUIUeqfYSSLcQ0T+ymZ+YXNe5Rp32jdp7VelyvEO1tDchKOGUUR51/TBbEDQ47uUkddpu49qnDPrJuWHU6U+mUSya1u8eBZykHb2/XJ9qWtMCF6jOsOR7FD7px4ExdAISmk7/vx9SqG1k/kfah/P/DtHrTolLVNWS+J4NyAb3xG9eM69s0/21+T2QeQNql4qZRacC/3lAGiiipCz8g9HITlr9kD3ZTkd14YUT0wMTP1E0yZnw33vK7AbDqlBHfBY0hQaS7wHHIIGMaLUwsEo9b3PSdTOxJh2CGWY4E4M9b/z+KI05neBUxBOzImuAkCJc/pdofo4vHiIpG0TIy459hjaU8gT7ZAgsClZ1HX11qvrb8UdfcHe7jVzCjEYknT0oCp/7GupMeReiymPC6jXY6CHJAoSQk8HscSLGUT6yVl41Sr23C0NMuKUFuODjLQYQPM9RIJP4MFvhZaf6lcsPLrCAkdUYMYyKJIP4F43kDrsL5zGuK2piHrI2/GVJfofwDv83lqDxu5OaHE9dL5qr4kQRxF8DTtp10Ysp0qVG4MdqxLkcXgmxGdw62jC4huPzY6WNwhQjYDdsM6BLhERHJ4hAi4EB4rmBQd7yjuKHvqqJ6jtzkEF+vWjkdkpyF0NspRcp/yJ/+snxLbQGCUTmERTEgRLH5oaps+RaeiBczzw+Bvc5BQrdmmoHYGOfPuKNFhJqfygcECo4SO/TohAAABLIgQwYHr7UFnpGZwG7Y24kCpDARzT1Wz3Qr2mChMkbPhLUqezyCmMbVmlKvv8PhrazSVf3zbS7XnGmNa145aHVxFCA/pl8Fm9xWA4u55A7ebYHXpGt1KxV+QODKe9tXhK5HF/vnTWKhgcWKVgR42max5DzmyrpEB9kEQeIHTIvt7Oo1p1nF0a9BZJ5jXpxoR2NiXaGpFTIcbNxW6O8ShgvazzeS7DfH8O6QPn72WHku1ZUa5GoPPToI274b4vKg6QyHT6pcFOzsfx9Z3sS0fM3XK4jtxarugAXyvV44XHWFP8JvKxk/qROIW+1BqBb10Dl4akIvrCdu29eZ5HDZHzlYhq2063r1oLc9JY+dTV8Jy6z4o1HnNYs/cVY/v/rwbDlflqR+6jSQS9pL1k8ds8d7zo6e+woptVYAI32wVFFFFUmjH8fwRJv+528XtC+qoDFhs2SDKsGJpCdeG9JTPqfT3P2EX68yessGLqA2YAf5c1rjOkng2f3jk5leJtpn28yqNvXigV04EPZDe0lwXYeornBsfFOSs+/lKP1W6T/DVL/oEw12n4rcsaj08MinJUlOHkWvF9gSi+YuBX5Sreau/P2mnlKisY0Wy6C1mcNrkgkFkvV0VzV6zstzDo0Tp+uHGDJEh8ECwyPsg3xgAARsxhAeJ6PeAKY0wV/EzoqDeALeQAAAAAAIT2NhOFH4Nv1hnoAAAA=',
    flexora: 'data:image/webp;base64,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',
    stiff: 'data:image/webp;base64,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',
    puxada: 'data:image/webp;base64,UklGRvg2AABXRUJQVlA4IOw2AABw+gCdASr6AVABPpVGnEqlo6YhpnHMAMASiWdu4WiCRq1Z3/uOXS6jMuezSev5h/Po8zHmr+mreiJ+f9D/l9/L8Lfx/61/dfnB7N+ZPtp/1vRf+e/mr+d60/7jwn4C/kD7dPV/37tvPQd9+Psv/H/wXkc6u/hX/r+4D+s3/A8tzyRPqX/P/aL4DP5R/gv/b/nfZU/+P9f6hP0H/S/tJ8C/85/wPps+0f0uzA6zbvQbzXMd0+fFj53cBtXMraLTeBfowYMHKI4DYlNl5urScGnetSW09FsaS2pJacppuRAM/2Nfr7uHus/c3ovCYXFtmnyhu63oHBRMKSNbKBAYk4xBRcDaM0Cx/ZRWEm03/MJz7WYTMbXJV2ARnhf8nM8H/kdQXWiBxo0lkadvkhQQJwvcLW0p4yA72bxIj9yy4eeClRo08Kchw1jELJdcAvBbOhb5i1fXQRBPydlD3rX7bQUtlo3C+3as/1PobKPWQwRn6Yb5RCHaniNJbJiuwKFFBLByR5IPopyHAMnPV/aISTohiTY64a+k7sAEKWmd2os+zxaRKdE0Nh5VzRPObbjpu5I8EBbOnDdfv3EBfOrt1igzAJdvCwGw/V6ixMqed727xDQSQmllkXMxpBR5qUP5fLJgecdewI5Ruf3ECobtFcz9CyaRPHLyc25SMB+5wB54gP04x8kiIhygK5IUDM5uTVooeXKpF95Bc9MkOgCJ00paQbPMVPjMTtlZDRpOVqT/UWYwGfeI8L60QjH5jwkwN9jSdq/KnjCfXX1Yev+KAdUJnrLJRlJ8wuR8OH++pJOSEtgkYyfpJyW71M/3Ox1eIYRY0aS2syhQxgIb6nue61X4YSOEJTtXhE4Zv4HwzRkbuJKRdqHN5FEBJz5rntRbxsZU0NmJl4TNNrmD/+/SYQlvHnMeHPEu2K/aLVZpZNGjDFBHkC7Z2dzf3z/A0FGXCvCNKID5s259rRitppH3T51sSlzTrC6go6h++18QvlhnnjcpV//xG4gcBt9NfMj+XX6MnlgH2MhkXs7vuaQ7GIhMM+oa+uYdLDE5IEFhYAlxxsjtQd0cUtf9oEEiEhTUJmGbZoPx7n6IDK6FOl/rJ/Z/6vSRrmra0LiAF/8vy6GObNeRqGn2cXa6hsxCuQBG8/rIXk6PLzfKB1ssnWclsIAGq9yH+PYpb8D7pJj2ourlxpDA6u8FseTZ/LXMltMkBuGDqevS+gWYQF3ZbSRUh2RQ2ZI1JEljfnaIGYkgFDheFVW3a+x033UGMaQNbHIIKs/IdFaGVIldXclVWdEy5gldwV14HzNrkor6IfbLRyKTVrlkhEGUoVRv5exomPPpscxZ0YtqNz14J2XL6IcCclvovOmRWTY8bdTV9kjGo+dQWT2nA+PDhSt6GJQgygBl89yo76V7hxGQrEsS1elapPqSCkjtnEv31liyHt1DP6fOmaZAkO9l0pJC2NwiTaxUqIitX3Gifar2TtwiH6HKNib9Zg1HBl2Vz4WPoQ3cPMCPivc156TayE85C5laSTpHZrSmUsM7OHR/shOPKh+G5HYX1dOIhsFmQo3Pd8NmgNG8J1rl/OimLtTU3e/4GIRyVFxvJEHCMRD7G2EZrO/ZaprsQX+vA7x5DwJQkGF6vewm8NTPp3VILenSmzFzVgVis+lq9FRiWxDdh+dfaf6bokIYpUIH/mumBxyKZKxQHLDUIQ90fUj5YQCUQs/BvWIEZlYEt7PPn7I93FBqR1ni2MuDQoTGj+nM3V2B9EQvAn7UmPKxS/Q30zw4iTjFrL0R7+dd+Z0YGj7QAzidC6GbI7YcUkDNjRDNPt0C2Yh8TlxsHcPGIwet+qDg5K40Eocsrq77V7kj0r8bCLiaW8XLzSOy3ccDNDzUlEkLzBZrtOCQGkqRI4TKIAf+nOe9yl4PmbFdqRjCWCKY5WFldAIFmSriGbTeKCQAADbmi0ap41NiGOFponkX4V6LelXZf6tDUkhElmOKOJ8LGRetwxg6Fn6IM4QHsPDaxQ6L6WJMgYAVCe6e2GID6JW7cKiOcH+G086aMEHVCLsLpgdyDO14YBgQ7a2NSDSClBfu/XEa513y9Yi78hHBt2blisjZ4sCR6BLUwlolQtoDyNDd9QydgpadonL9lmlH0snTLCVqIlTFSpq0hSqcBwefQSTg9KRqFWHbRoape2pJgUVwAcqz5L3nC7sKEo5QH3sUwRUp9aoA+WSBUR9gx+JyBB2VKar4GIEcmBht3DJdEBO2oh8FINUohCBRd/g3w0sQTCIHb7HU9GiJhHlUr6ikIwjVq7Jynk+m1wLTN7f7+Cv7/bhsrhFTQQvFvETGKBlscULQb/Bbmle7nMzOA9sFcP7Qu6aNaOamBe/k973i0lopVUr/ChBJpOpdcG3DJ/1hhFIBfYZO1kB/9FpVIP6iLR/FLVSHu/KozAZZxLOGyzXhxefQNHwGKB3bEqmuYSDdBdVwA8WCktGe4l3dhXHtqokPobCXU9kcT2HjLdlFPq1Dgx8OTUHqGPWTTqkvhtneYq2yutFHlsfdjdbzPRyR4BUU6VUkgOmc7tyiJvsVX3HmpMoZrdn38a+4PtUAvDiD4afTewbnI8nW6Y6WQfxmPSvXtbxu2U1E7h8mnKz9e6UR1DthYxmYfpqlC5F6uFCtfI4HhstQyHsso7qWd/72vU4EAAD+8SUTRABl2TH9pxnezA40Y+zwdThMSjq+Va3KfhplSPo9tB5oym+ypPJrASmvTr72PtH4L3H5AJCqmP7K5FRK8Vl/QFnshVCps7xS031daCiu0tJ0GXr+KvKQL8o50VmjF3Wvrqd31RR2qwDTIeL+a6qgnKioDOZCAhclUTH+uXgT0gpYTkEhvAa310kWYdPe1KHnyMvT70v1y8NgrMEt2lNANB133kwkwPN5W0UlLDV8H7WZCx0hj1OROlN0oOqsiV0WLufPuK3B9nBv4uTfPu5dBG5Pwg+0aZH00q2SGZZKgQSur1otzftXo1f1nw4/gGSD9nDY3Sq3tyqEWPJLNw4eB/BQAIaKZAg1vlnI1SGjx1VGfbLrbtzCldaPb0ifYYoibmCW1M5X6KEzetGacY+7C6JVgH1894ErVWKxcNK20c2t7OpH73x3YNbk92Ht7KzdKXXSiLlmTKmeIW+TSq+7ghh8guyiGewyRaKMdfrpd+giyooqVz+8krY7BqQTtExTnF87q/zrL8rcte3S3RZhYFiMreoqp7N2+fS5jOeBatNNDJkXPOXt/ojyiqs0i4ltpbUQ6+HUIkdjX6lsg4egB/ivnleXFVTsYmf0Y/nQ3PgKQLwlfY+lBUm6fM/pMzBf1jKoeyxbJuHjmn3eogzxhgNZ3aB1IwcGVQKGMW9WJPThSnTC8bgVnaPL0j57xHxgKdFcX8CqAJBBRifr18b16a482b14/U2sx87DE6wZ8dAdsahfjaaPWzhmOiFaOgOq7Zu9pwDVQTj4qRoTLqg6Htur+28uDMWBwn7y+fTQpNj6A19DgXEZ7NnZhvtV8lrLiqFdEDeoDuNxs40MrwReHBiHR0RLvuWxPkec2+hZAh3MX1sO+WXWCGXMuYJGktiiAoTeeTiTt0WeGo2xSy760N1dY+mc+z34dJ8n8fIkZb/V89XW6CkfDQ/LRtbmh5M5HAR6SreG/8GdjWJikO4pwZ8Tx9MYB2lZo/RkDBOrZjQwmTdqQ+qzeIXydd/AvkV5biVtvA3gqX9l/cE5p23kHh8dPhe6EOzp1NcEPmNlT1kzmaUxnfEfw+EVpgtqo43LkGSaIj8GsLeFthXIcldU0Q1V/zVuH9SA2L7YmEGJ4CZxmyGnLD6td0gTreCVDRveJ/l/c3o/b9Sm4YdiZQqtTz9Uh5swvV6s+1l7rsg9fNMvjdHxv9+V/WS1pNHC1CFfkGEfvQh9U1hW/DbukJwx1dQUDO+8EqurqEkYvejs+vTnMTiRHAcKad+BWIgininUrsTlZ/D4q45vRGRjenL35tRkv0T33imdYGnf9g00J6erf8c7O+gj2Znr6G9ZBiKoTsZeiVGoatsaJ2TWMBs4h8DENRQ+JYAQxrP33XHYltCJLixUL4d98mRnfGtBTmBbWWgSt8K+F8iKkL5iBENBqAk1wEIeys3gh1HBbIfsMpc462awHZCIGelSPloH1gnSQwZzsyU5wwhKNP0LaFgfZJcg5ggcH45owDS67nGoq5RHZETLKh6u4/6u4j14us7N+DrkScNIlPCIMYvB1+srW7KMg2Vc5Ry+D6GD/ZPZiBnZ+FKTRjPNUQeC076Nbf3n30KHJRyYenwW0c4rIvUWi09Dpy1uhDoBPBzBqK0p/fyer/8Xh6U34KiXXWIGh7vHXmFiMdxYgnY0uJmTUC5OyDliThPu7Ut03Z9Rcdr6xxXPO33hptMLDndAEKS+Y9rZSsbeY4ytctm1pE7E/UtIx2TDZjGAlODbWjpZSXcK8CmTrCB5FGm6qu8+N8xCAPnt29rKx1DRp/OYYbrdI2OGenllT/qj0zaXoohFdG+2YT+LJ//jbikRQUWng8PfVrvNYhHaGPxIlMjSV38hh7TncmhaW4iRA7uPm5EwjVIuH7G/9h1wCwqfuHln1Kpnt4JPv7LESIiGq1tOG1tsEqveyACPheNTpzqoBj7j288Tj8dxqnxTrejjGyCCTvQxImCivxOyZa8s0TVY+hQL0VNknCkzsgn5tHQL1gMGB0ZzwlF1Ec3A8ZiSiG3Yb8Xd7qmTA9waie//Bpi4djKXwI8Vw1Sfmn0BXmXmSLoywewEUMhugJIJ5AdO2DOv6TMEg4cQ5+UmQYEvktLyVKYyKWY0hMxlxTZJS5jwDyRSAxqHSg7E3y3Zq6sen8bcNtxIliNcSvX20SRH0z5yxoR2zt8ziFxq1eZVyD/40kvE4TwRg9zpTRq7x4k08EjpHOIyBDMy//YUNL13SVCGBXpKl6VpMUmVn9AMLobrvT4pT7za3XHQXgcZhmvhkesmMM6eIBEebTH8OSEsYS1OiGbbrA44rBpnSU57wbdqyhTB1ZrKL+bWpQ/Ihy7vo0Fi56On/M6j1LT+CBe3SQZmuhfQt4WOunMa0lUxJaqvsdtXC70XEqHD+e0W53f1lLOzZ+wVNLfx5jXyGbKN1nazAFOQp6sJAdR9Sx1AHMnuOIVor8/OWcSajsICeqq8FD8BRD5fzt5o2gXKkOIqEI7bD4zCof45hezQfz9KU5jfGuh0PO8Q8YywViXxnbXaS8ZfV0hqZ2dge/vuAW8BvAGWjcvOtwAC04rz2JJV9xyJTwWi0A1KzH3XEk4b+058faZcHg7LHIUHx1XRZ+TvAbNv86MtAMj4P3iYGQnuKAOz8/2JKU9xQAMOt9jkvSbEYE27DQoqXTZUETWr5WQGEP+HowhYIZueDY1m4sqO+Gv745smGO6atrq60HSIVLf7dAFI+sAcTnRQv5CP/JNx76QcaR+4e0AEUQiYFNRv9r9eXR9rp235JNEFC0sVyjs7UEZhcSABVqgFbEEDYubzsFdG9dvZc/R6d/T2jy8T9NrFZCdSlyJ/v3ssa1X5m2NJ8tofUAYDTxuggSszkrOHCjZBUi1pOwYleeDfvAQmRxxLsn0h55sBhghTF4OrTQHp9ULvMgFLDZHltkoz4DQAYYmBu4yWC3+FlFZgT4JqR7arhFMB38f0qnli4wK1s8Zm5PY5BLxgj29B7pSnNLRuVwKih4l/8AImv39LxS20bOwBCT7+S65KlmEJAuQZQMfpGXuOgnOHGavwJhs/q+rrhDrvY/ARXppuCXoWZ/x7TviYs/Dm+lyJGN08+RnT65acR6an+WAovRt0JdLtoPwCATAru1oeTExQZuPG9JhNvBd4x1wHFnsDToLJUAiMCL+rzoRVTXJfJNMCdvZsXbMdXL6Di4J3S5cE1ZgXSTNJAPZpATn8sAXCh/1zriJz9hv1754QfPQReIbMb1P3gPC/ZoPtL+9IcteJ2n5MIYIL6cK7vRqtVZhhxz74igjERX5+AKRg1b+mD2S4NrRO/xPDXy8DdThVG2IRRwS2hPjvxOC5YJLL4yP+Cta+N2ZfRVkQUCsfJP0HojDiKKHk0xU7yF5yl1rZ1zf5eyyvy+rqFVmXEDr3q0lpyOkGfoBuVCypOolktKOJBHUUipTv2vuHw7tT2jxTMDpwYi3F2OAGhD8fxquocgPm/MrMqgeiXs0Rs5bFoOUO2twZxSjR0C6PkCJ6pKkZFpeVSjIsXD/i2/4YMGLseHcqbtyqxEaz1lDKdff9BraibtIoUS2dBXUrUMv3rUUkIVXuyV9hOS4Ztmla47biRg1J/sKYRNPy3OEvczr5G5Q/xgo0/FkUEFEHu6iLu563/0+EBTSkeaB/xt/DjBK3NlDq1jpP5q7ml9uQuRod36vsDH2XtQy4XwzxU3bJ1R3UwjJ4ZPAB/4GtYqvZ58vBoB8nAovoxk/2883RnjSF/CrabHXMI2yQZAvlupHNme3dxVFUzlkcHlr1L2xy9ICeIxX8wH1+fer3C1SzM//t7vBPVBfX4tKtsFRHW24nz6ZYEQS/jn+yjO+JWQ4KWnQsmvSLLiEhF8cna6T54wiaEsAosj/Uf1HP3bPHefe0U+bOHkJBPG5vGWfUQn6VjhoNz2QhgkQl2udNUDG/2LWrSFX+i0x2FAw/zSOeW8xIE6Wb+Ypt7wJbVpcw6R3Vh5CD5D9jDW+UijqorLHUZYZIC74NdRVZuYQAZHom36imBCbjU4g/IAIEOExPHPeYR6yJznJhGAPDDwMa6bGKIBB2cQy4uBFS4U6ih7QejmYx4BX6Tnqz/wN3/FhyykO6rEPjHXr2EqzXrXstRxPUtLCubjzHqu5E2INJruUvcMgJb4p37uFcVzJA0hM6V9F+NVaLsQsO/FmZhWIcCG71pF3uEYzQ4h+hDL0kiE9lejdXoz/ad0HRRw80pOEanYiYC4Q8XImz9lAZxlbSn+GnZsNqPGdeoL4Ti5Vfwo1oDjK2nJhqIWFOLs4xtzjTUanE1HL72OSTf+nSzKwNYlEUgIfNCIZWKZHey2bvCWuyKhAtOItN6wGu+j+hEmQk3lMORYa9BUFYFK2E1UQiSL12APghGYbjgGFsMW93UJkSGK+zbthz1S0Folg3n0E+JO4RMrhF7OdDhl50GutQ0YjZxgfkGeItmIdQJa+IWzFZH4C61kbainS6pbsFxDmaZ/ta3RtlbiTPS3T64KhKIjvM5LqUKDFkGpAY3s8vCfCN1ZpVnfpwxAApEfZikCopF9g3P/TZTQOp2GC9cNmaxuBU4t0qUVj4JY3d5uQtohZ2E0OtelSjjg26XmEsb2nEQVNeTnQfwNpv5IC8ONTOeZJq7hNMSRXcwD+4GkOQoE1rPrFFGwR+QMqqathFqc6870+vlvNl2mahciNdDJVSrBuKsPPDlNOcZ2kEexfsdI5u7txVlI77Qq9OK9ZLBEBFj0PcaybLBCLSMrIfZ9cPRvl8hPh3yid+40MzvH5hEcswbWmw69U7ZhuQxde+yt6W+5/IZX3eDbntv9n8kBlbuVJpIa2MbZRDBCOTwsEvfkJ2x0B+e+k+l4Ovj91rKhsK6R8UuTVhl4kp7bbxN24YrTm8y2nTGR96vA+i9D/g11qcdRG9NAra1YyDvZqwXMZg46A/59o0TWmOMlLzEFR8XKq4WWyTNb2u699S2lAy/7x0UmJPyMVra1FAdkPXAuBUzVquQQjNuOPvpB9Yyrw7tYEGS0o7SRZ7LeDxT3IRRewp5B/HYV+0y1DklFBoI3Rhl7GLCDlZFHMUodVHy2H4Kxk/xwmK8jTK2BgOpd33AGRoWB0rg8lRV9AMimFVvOG4G5VIEuwmEPGZA3QJhfvRVQ6HPGtCZIqHbP7W+Kluw7GtFowpnsPKYFFPKJedhGxkEI4+UG5UJmFmz5Lnny0PE64A4cter+2udp2ctK0SWPU2CDVTAdP0lAE94Vj3ZE+v5zJ8om2F2D8S6Z5e3wmyakhaxmaGElh+hvtAMuGvUOUMTHerXX8C+nZD3vjZInDpt/E2Gl1KpOVAPmcicwxLPjTo4D14OEkI6Fnfa5bx71gRHLlKYm1fqkCedd452+wQAoUJe/SdR5dXHAzEJxcWaLxTpqf1jjtV8cLcSayzkKxtrA9qU+HfdfF/hDfH7ancHzrd7E/GGFfLeEK1Vv4QJ1rxlv2Gjduf4FhbkGV3/JmRrGcSenM1gMqoGQB/5Qs/GKgz5N+KHCmJ+X0eyTn62dTW7EFPilKxFziV3EaEjxaUujg3jN/mcVNJNRtkG79lXBS0/ArpNwYfKEHeYgC+6402swG9Lp59xdxH8XLnsdx3Ke/yh63UXz3Dt0nPwBP1t6gnMxmI3WtAVy4TbhLiFZwcumCkvmjJcPzPD3fxpr9i7GzznHwH6nuTdBrPmDKLIWRKaDkJuBJtPs/M7fY6rAQi5+l+OE9CJCU+4BUFxHCxx0ezbLnnCehBTUsK+xUcLweAWEh022zC6Gdz1GomEPaVa/jbAP37rgHbrqudypsqRYeB72/Ry7tBSlUTU8aaCbEiBtbxhYsXBYI+55C0nt/PY2nbil5pQgaQx4m2vBSce14gPpHjXr6YkOwyW0Bo4V0fbhlF3/cuga0PrcEO2MYAFVwXPTc8U7JAtctfakxoXg9F6IwMM8OyR4wHzT39Fz93NvdQ6M9Q7zoWBRyhLzMiGjPbPVOD/ICZoqK2bNWp6j3ZWCpaZMbGPkAkBLt90Qavr0fEBawde8FuKlHzFVr0D511yD71YvyT17PzJYDfsRA8vBhQ+xu7C9zVIJpjIpMUpmS97GQER/jp0/Of340A+NH0hWTZRBpObeJPcdPIHV2atEDJA6kuFWgaGZ6ad/j7HLt3jEGDoRloFpGiKWfvY2iJCJTo3oIC0Ri7cv+/t3QSafwMUe9jbJ9nSBkllwwtTeCG4llGhkutKFqgjRQXa6jBbAtZXOGGJ2wnAfdScypZnBGkKR72IAxErvrXWJkN95zLXx+TsfhjZmJs1OOQQ1jaAc5k8nSpr5E7/ALt2x3WxGOP9WTbz5kX46ZEyg1lBI479n5AqsBrcCWnUi63RHiZHm7RmGFEjC+v46CiYREc+nGgk9W2o+r/eKfNqW7V14AcAu8MxVRHsmYT28b1ob1MPiUkLP9nnCasZ5Fj+PXFkrq+gZpdSGJRjFToQlfg8Dy8dTiCfcyxMdhAFi5wucVKARZL/T78Cqp2mLS6OQevL1TSJ3YSrdrNsrpnGlYBCt50mx1sCUTT8IJHUzwY9qD7VX2gaV7EId0uu7mFMbTzUeJ/Rc3pVWYTNV6b6JcNJk2kzOmOPCzOPDlWkx79COZvdflu1nS1KZkbIkboMe8MIollZHjWZ2k9A2UshR6WxB6Py7M5jUfLFmdbEZYfkSGx6eUUaCvkZstlIeSsbSbHZnxT8mEcisdCT/qTFMipzJjS1sv1A5gWMPIsQxUkvq/me2GVlAh4j9kxP7YGkbWV/ebNFyNVxpybGOHytDKFrpVcGFfO1nAZn4EqfClhV/+PtOnCx51F4sSeeEwytfxFp+K4AxrU/RqVUhPzuqRtzIslxECYBxaYppIdoKdpmDg010SXS5l/K0T6b1EeggAvxz4EDl4aDZyhnRIBy43DfSAsuQ6iy0vtbrio5Lnw4dnUV89lSgijs8yuSJInquheiZHVa6JviOtfCQDcdLWQWWHCGovnAbRxZxG3q8+Cu5+JbBT3PT1EntGp/TBawA3UlHx4BRo4csuOhjmCJqMQZYpO74jSKsk6oHU0wyj7WtYEu1IPYi3idHX+Grlr5AjGcyKhH+CojcmTWxAnP8A4O1+zoGI6kKFuuUoqbaLDGpbMsJ6yvIrSuwKMFAa1tTvyVjdZyZkcuUPE0OEmz7J+o8gLXnTrx0q/UpcHE19wSxvq6B8s+wjL/8AeaWF99jyHMjvRXU7K5Iofd/5LscrWzXW0hN68S4/MfK7iORun8YgJsEMlg6OU215n1C7z3RdqnNIWx97+YGZb9jxT7us7jpJ4mc8uMdUp6tt7+r7drA4hKmf1r41kw5/m5lkKdtjRocPGJCMukxatfZ9vkaVPsj9xzUyMBFbUAVFDYQ9RVPMdlNhmuVlqjTtEfoNBtan2oOvqgqahWOxU+GKhVmmIFsUsw0zU54FDth9UHGkBdWKzNVuPIHq+q9+zx5fIjAIlW+24fVeqlKhoUDQRPSX9RapiobzQh3MIwNN90poSq7CrOwjfdROldBX88PCZ+/3H0pTPbo2jOuXdR23Gnb+2SBpPvTBt0QjbQ9hO3xHOSL+be1OEasaHql5yCAa4+NmxpSqfiUCA7K7qqtbxgEBuMEs/tcNwhcuPZW6VCPgGTIjo61YcvmZ00PyeohCGgkw5MIFZVHVAh3MLYt3V85hBm3puwOzs12hdv2XDLqj2JvZdG0crUREj6i97dPwu+efB3SbFMPrJHp3ZMnK/2QwYJKJUk0BjHKRCLZW6eZ1XVNlall8rU9ziK5FIeMAHE4Blobz2A5KvFlfQg/tFr5SyGGAGMzGoQkc/PjjPG/CKKENKrgTTyrdYNA11wRDbCqHDcLd7bIdr+xrtEVte2zoNHMG9etdpM9kvWO5WBCBlflmYQFIShE/SlwtKdI5pPjXF2WV8LxFrGkv4uNo7t9/JyJ5wyiURLl2WehHejp8x7fS9x+bzV4yvIftlRLKuGYv2xYu4s2g0v17V8ymm54Kuj4AZs1eL0qmydIryT3v7/GBjhTHjnZCK0BIRl0qzWwPDsvanQsPyLeRVzZpfUfONeW8GQmcteS/39FSR3DbmVerqKyhy9dWY78uL0HJXfJtQz9LBZt2gDcaNEk/EQHpKQEv7V6qNAweFZ0tuRqnz+Ti3M4ts8R0Icq66Xx4ETrCigI9NwO/BzSmdanspaKDJhKXkPRN7ZZJPX8U+WD3xiP2mpk62yh29cibNva0C2AjgR+AmCn3UsXsMPURvGUxSvRDHRsac8v7EJck6pmbAarQNGSjrCtY0OYBZl0Q/dwh1kllljIKntid/PPzDZ4DzekWvtR7Y3L6PS219m8kBwwz+MVLHmHICFWzJJAcrRXY1aYmXIesUCYfpbgWIxENzFDb6Y2GZj0KWVJrlJkMHBPtH3DmVE4B7UGK2UpePqSVxfBDxNl8jfJYZt59Vg1wFqiJKByqG4Tk/RHRV6r+UwlhogdGZ/f9iVUvBJrn0kpJ/MebrylPBCpJeLOgCFh9YtDjSK+HAPiGc5GizkoRciysxSwgThxb2L5pZXD7GYlVXHf0dG7wW7nYBKcR7GfrrCHD9DNaCBAWKkZ3hQhd1loi1S+kC2JfjYn7n+8upVvXu1XoSLjM+NpHOF3xjpYEof8Ygslsys5G216ehH45dV+n8IXiJy/f7h6fgS2qNhEw9NVmR1Kc02Urln23QPCyjavJ5aFXwyyUAoU9dopz5xUB3KdTbuu9FJBmdBO5DN43hnseslpp5zOwm1H9rfFbFoHmJQPw1hF3N2AKvI267LH3sXyBHebgKvpNYpp8pf5WqHtv5x90y83NbmDDRn783j2GIbEeBghdC+nhBbB/mBZiVueCyKnLzb/lxfXlj/0WzmVcruBBGdgUngreXFe910SArWDm8klDi4Q7og9mT1WDB9hNo0Y9h5Y+RUoVvcL4PjUzAkAa54gumSVjwPHTs/f2RlSaleWKiD66OPWoaGKnJmPqu6tdxlCtAPWY/qhLtRpySB7D9ndKBOv4u+bnYJqVKESeJ6DGK0GqoTHWJmHzE9qWH/f7Tr6iYKgBJa8DHCBMZWvHxGBl+qcNkYFX8xAceJJ7G6PSRtJjmiclDkNpnVjMaLepo1fsTwfFGkPyYBNJ3S+hwDmOOCfSV4wpOzQyl64yJ5ki6mc9SI8Dq2JkKrkTakSlnf3cUz81ItgfIITA6ldDpVOL293E+5xo1cSvcv+87gUumUNJdW8N1jLbveoSgJEMYy/Z5CTX7MoQ15xnVM1aZhx8YIQIPwKVHDlXpfTKbD6XL4UIzD41UaaOXj85ApbxeRMp8E7iHvgkrjGqGJaWMli1jPK8E7n8hxJZZo7oNDGGSGZWpqPL9e+jVPTqKcJNv0Ggu+DgiBb1HiSK450mNr2Wfi4vSbGM0+kbOfRueB2m7QLeOr3zyNkCLxc9EzZJwXM3RTcaia5stUimxB52yLHzvPpnj9gozVkF6ubXobVyYWu8c6JgM5NyqOC3fidkzIBmm6Uu7LGLJ7DoouQzpuVD9Z799ClDobViT7+XQJGbBR1qtigZ8vLralsBuPO/PS7nPK3V5zhAIlMi1pNzXSBt3vvhzuets6DrNrO+rAu/jtHt6YcKjgYqy2XG6ixdQg+uVG+WZjS3AG5Rn2q7RRKsMI2uoxot6A1RTMtbJzAJpuIEozZ7awDCkjRvCAv3buojQN3VamK27kDe1BCxzcTj0+uk2U8pVhXDmOa5ARimVhCnjRJwcGY/Yx/3pFsfEszUsTY3/Nuqyp5INBdUYdko92BfgKNX7PROd1/Ng5338xl5uY/SWoQco1gZ5/OQ4wpOvqBMuoP8th98AVoZp/QDDvTFXxraBpowxcGvM2MqlEtChbygRvDApPuhNj0FMJXhcpVlCafDN9Ah6sqiCuGMnynNPUHHGkamOi3krZiTaH5KTUruhz8MReEHtsEIvnA1k13HrnK/yWI01rR2BVllawEICKj6tMkoJB6YKrcN9Z3aVswxpWFBZwtEICkZ5meoPZFPd8Q9SX+odhNZtkkHrDZ17YrKQDr0+ftK5A5gCuLax8q9Wrp/vAjzIuxL/DoPxyEyq3xuh9UmxBUx/M9SYGE/GdUpoDIa5fJelammNxNW7+YBowIdRXB4FofAUc4v8uvkQ+vyArNOJ3lWfhon3ikDVUPn4jhOR5u2FMHIPkwyiehLdjBSAkW0q3IEUZXKgvP4NkdkXg6zyYr/BBarsnqgeGn94RzQI8GslYkXgfFoM/nHrNDYoKHBVBB2XUVtoQmGX3gjD++X9aeRg0gAAIaTC3p6u3lnJ3KqHnrGL23BOmhSX+PXG6JFKh5m/uBEWw6U728JAEByVzanS/+bR5NIa+ud6R69+J5/ulWKf2LOpFzavQDvYk4Bg/ub2msOnJ2pWldcC6NNlJck0hE0g24QVyx5yK/ZmDMtJbTpZZWxw3J0FlrLAziZTm0VO75WVE6e0K0zkz3nrwBz0CwvxBLcN92ppnMNYCKW4m77429ZPtoE1VKkZuKnAjsD+0BTpMt6Q9ieGsdGDhuVMIx/c8aOBDGH92j/Lf35rPDBmH1dz7epaNXPSR6FgYHivqYRqJ8ikUPiJ7Mw755QS9aaFn4AJCpL9YfpmgKRO53z9XPqY2mfgW7VyBAzY0ceABRbrwrG3Fm/hrRy1/qxPcmEPHUl9H67RKyfD245hRLgBVnH/RDWjnlLQkvjuJeMAXlMgDGvD4oIRSMdyOd5mjXqU9ZvYBdxEYp4qA2VP3UgSR/sRufDx5g2EnAm0aeJqUTh+3fHfxEN7n6pajl7++G1GnaOB9C3ABgLzUjpU5pMW4yYdZq2kh1nf+YAoAKr0+LuzeJ0tI1qpxS6iVmImrPaOkR3Lg9b30gorhcOkSXjns14E02UIze5t8VHWPFozAAnVFsFdw7yyBJqg3ij8XvMXXVPY8JHh7FkSG7O4/i4ceERXPr/k0R30+ndfcx8lp4f/iawPwwQ77+v7fvOaUNciezPSLdMEv3+ld0hHhaMPawEsF52o2ISXkd/9TRCjSeDSXJq8Pv3wdcSlS0kW153lYfvXUFIpsSZnbT7lXfH8xJCaXm+kpCJIeneEUF5axB0nfKLo6yO0UYIGZkj86lf1rp9p91SeWgX+qo81o2+XUBcnDzIvQB9i8HOmo1Ci4qoHaYkbhKCQGnA4JJu3tOMXBVBzyCHWxETGDgwEk/OBocZ5SjFKWnpNY9jHB9JFZHsJpngPCdluQKWZBWF0kUzrJ+JyHZBdxF3RIgKAL8SApMLQXnZiJSwindGEs+vKh8dvXLZyuL8l3sC5HxAB7raJ/vciH+S0Esf4S3WxfnH2tbF8ugl4rqr/I3aKQuK3IFuEJOXcA5Eljk/qpX81JJcz78uawvWzUSJ1XQiUCxGh6y38JJCqQ2wr1+07TEU1gMKUBIdVzoDpalzwcHUtZyCcJyVrOXUFS4LRLCKepWNDBJD3e9ihAdYDhdtHyuxd0gq871WbLZ3KiUQiC98/R3WbTBLp6msUu5udkuC8Sh+73qFHtO/AzwSZbYm+N553t0ETcE5VHNWiaYrD0CyPcW1iBbYv0Wq4fPXKThyTtj2u93WItLW1VY/GsaO0HVd+54ZDqgG+oPXjck/67PH3RrzLh/yrTzOrsfh9JIDfSe7dYWz4/YvqAulNpYA32jFAUoMstDlt8PlAdHeJkEelwGbDMlLxGigWnzDven6WQF6xxzKAvazb7MUy15o+L25WMbuW2r+RiV0RcOIQdTz37y3Dstz1lmIz2WiQW+DYY1fNDlAe56+a7eR19B3cstiPp49t+NAYHkGCHvVPH8tJEC9I/Goo6FEwZqbpngn82wGlyt+tMj7/ZjWfDQehjhK9vJfNyHh3+2zo3REI/cPuZwAZabPZTVjWTzW/K/IMURVKukxantOnZl1W+MjD7SEe/WCr7gwbQXZON3974/yFxsi5pK6TxFWvSkySHJe76L427TfaA6B9eamRVjEeSVAmc/tnDuHVGG2vZW+B+KcqSlKmuz0Zwgii1MJFmESS7Ocy9YIaKzdzh1CM8jqqU/Agq5KAtABbcQElEv3+kNwTIwBIcmlimlNAyWlLIsUIuaEMYn+gf0kxR8mfaSEXOT9c1Nr9ut5wem1Hx/3laffhA80Mz0I5WzwDrzlFi5mCPcjsFOgpeR9q8VRVcxWTiK5AI2DejYWVVJP23nlAjtjaGZ9xyCw8QwVdDdCtAPbmiQ12D85wmzSe8p08J4eqFMiULXXqxKQMX3CX2lXNqs8o5cRRMCs1rEb+cKkyEiIy8K+wGxG/jR9qH0Z1hijAj1Nnba2aYQiKzunaSNdk4iDh4+DxwrvFK/yPnOgEibrJNcfBq22K9lHjYKXazoFxcjthehg7wtzI0yV1m//oBd8f0FnYLGsGSJMy10eifU2BFKDl0oLQlFyR2A3zWMk7cSkBo37WNSIjAoL+K5HpLqEFbDHePKZWLmvAdz18OqIJnFYiVKiPHQOYQ1xzRChJlftpgLhLqMRRz0t1tLlwS6NvACtZXb3OvEi2raTrjul1zSpaDejOjilLkXC1Xf6sjbO+lG6grm8q/hFLpaIgNwgGijAXtUD4j5vODgm0xfVLMoUjeLI9WElxPHcYP56kR77ifptMc8Kk9MztkLb8AzEFvE1gQ5yOgbNJOLvYewPmVSds4JxIy2eNVw3Pcnf45fWYhz/ppSpEqxLggWKF1Yzm+jBidQ519xQ3Ivwcb4+cmjDIC+VucRd0dibH4UTzjk64VvOCFLrc7jX7kTlrmhZNW2K6Q/IEQOEMlJe3m/FLmc2Q9IfjM7gOxBVXXW8juxmvubUFhbiKmdUq/++OCQiJU6MUva7c1lqAJEA69PPs7O/GUW9cz/vk2++ZOfYJs3MAWgsAiQXg5XLdXR3kIeqmNkWvA+A3k5/D2fsfhtPWM3QCM4GT5pZDMUaHhJa2m71ClYV9VIspnqbbogJvgjuiKzVdgw3hS09hmI5wLV3d84pNjLipP8eDum/26OusY+A63iYxCMDfWNic3sjPSIyHYMRQS8w2443flaqNoGxWTeiBkcqo9s0HegICaA8UPy82GHCBq8uISQyBR31pjYSOm8wv8iLWmIZIfufFU6259cyNbKv6h3Ct7rDxDSrv1+s9YeR3NZQO4XS6KymMeXZ0I4nANfQvXdrapN6D1+ZFwjhWCqIfDs/LJTH2jLHrAwNHQLnHo13wFsRKKaXZOF89l5hEHEkg3/ORKb9O6VMg1lO18NVbCKXL3tI9CeQ1TCkKqLPSBcVUApTqZF6IqT8PooF/4h7a9PUChdnglKQcWnSZYo7xhhuow6RMZ7HdmXD0b/59HJmL2QJ7QhIKWG453X1EmwYPiAMFLx+YL7ion4jHSE09lodTrNF2pFwf+y/JJKz19HmJHFhRNMtK15DMt+Gzyufu9YcExLEXTL+HzuTBb8eIZQhNPocdWHWt8itBmE4cdexBzgNd8OcCuZrd35xmHnxS8W1r29MQ13ndMwnh1aB+xQc4FPEhMYQ3XX+iSdkUGD3O2QYZ5c8juND1VYsRuMz0EhqT4qsOKnudNKQckgwGnS7cs4ZXGiXFJuZPv7d4PlfNqHVCuVFZ8gGsfPdQM9kXjXghIfsA76V9GWor+0P0HEQblFawp0uAyczJtCWJ1+mdimR4Iymhk5yHEt0TF8bCg8VD7As2qVOYhBVSc92Of79qHF6JhCTCmgsTUaiLRX0tVwSHN7kmn3+GBT3XLveKS4TKy1GFMmzEMZ7Mwi317SwMB+pook7fr7Bj1RwSA//NYyNs+SL/t6P/x80x7RgykcaK8J2F97mq4wwqcSvlmKLvaD4Fvuiu/e3I0W7y7C/0gZdgqZqHs06ilZSDVk/W34dJgf+rPAGiK6WX34UZrE2Ala7Do0L9bgpszfaQloc5Ul/zFAqUjPYymIuLMDSImWAaijCWHcufTTKUaIcVXn/tjs7weLMxEQYWf1sVHogYaO2256dh8FSVFcJsb+NGDebs6bs8NE3NQUq+l6beoO/BUqRD2o2J+Hk2cFAQATF/7yAL7Owri9T+Kno/x9kHmtVCkvV3S0zCpYFx9l8tnWHx13bpBJENrUkP0p6917ydLomQNHsyzizPuPIz0TZidJcM8V0j3XRrX5J8wneoGwz28nks9jyajEsq6JmvNx/65NjK8eCwDtLdhBluO617x9OuVnEUYgPwOqZNlhKr/HXAovRA2iVOdTWJBk2PIpiaqQMEMh/v+TS2qUOSnEVFO8qZCagBzRSdJMcDH+5FbnDeInWR2uoXTzdrZWN1KfMxtDJSW8rh0mRNZWNg2Vd9fZmPJQm8CwmqyNZ5bPbpFpekrrlZshsS3iLWI4TgqeEoUY+mZzA0ywvPIiJgocBLnN61E3VwS8R/s5Vn28rTUdCS+ZLIQLZjC7Ye/NVm1JtLZ75OT968F1LsrUBAMmIEE7PN8cDJbYtDHlLzb0PY4knSTxHSKrmstVYjuW6F1Iyf9oYyg40ountjyIfOmQJKwVjkIjXNDOvElRsDAbmu6DECkjOgpgRWeaamvYYS41Ce3d2m1UsOrM5ldkrHBixmjuccHkxipIeYvSa9rXyNhz/eDxoj6ASFzlwsaLBmfSoQrWr6fyMNgwJEFAzo3JP2S+tW+zEaXEUwobh0O8s8tE1auWUKSSkygH1G9M0M8pHZbToWKmy4FbXQP36322qPIPni3A7YFIGvyi4LPnUN1UyAUxi72PErfszLfuHnOK9xkXfCTu1AQRpVznlw0j3h540coRgR3lde9lHApo1J74E3F7IW4PcM0kFXSO1MpUVT8xZQqOxKOnpPloVB2B1k8+YA/7KE3vaDQxOWoz4B0/iX5n1Hdch79nHuFNP/13tnicZi/Pw2sr5x/4BDCPF/qiMdu/H89XSDhvlVlEwtoazApUbjEnUz7nqYeYRwb5GTII8+EzLiCVF1WU1J4fpGSIfwsx4vEGcqmZOBjeFbjh++PuK85ZbGpbusbPWnA3DX4Won3dE/AENecz1yPBQ38IdxUbzGXO2RDcl4qypE2UBHJG9lWOealPoOst9ytDuLLpytLTSx+2GaMv25H+2GDxBbFXK5Noy7N3hnVq/Jt8yECqqNx5UiskOXfym5eJ/jx/xg6Dzkpy6pWtWyiqx3XsO34bHMKG+JNcNctIK3Pq//KoJ8Z4hPTjt40f8BbIC7xbEnkZIpKRPMSi7YuhFtVXPDxqRJor+d5xi8+dEbLNdnNjcGcgsS9853Zug/wQRbo1RcHnv04fxj57v/Jhd1173H6IooOiNO6EOtzv2E2nfVUoNQ/+nzFm4GGQh1mend65MscHAg464JWPJfDQATSy/xFcdFeJgnbRKRRrTKp2H0uD8FIXrHYRDzd9Qhvje10TOlSG3KGxxDfXvwANEpI70g6aNjdDppao877+lfVJFRDhHY/AApJ5oMc64jkw8+fWVMjAccvj7ncMjo5SQrY2QNhqP4Sp7PHCmvN/Ks/wHKl1ZMTnClTeCa42MYSaG3Db1R6WY2lCBvs4EJrE0zNnNMRiuY7jrK7lfqMs4OocujcqsHZU5kdv2rTjE7rOjYOEOMllR8+rBHL46dKzwVg7YXNYPzx6MnSJFuOuG4nBW3nF0d7cTqyu+GQdd3MgzB1i+Y9qtUW1MdBjTniroPjTKp7TQBeMRHsTjJBOJKlt6mLRP00fTcugj5BfKPwxTo+V+S7xh10lKrlwC66ODFdFT35vG/CMMrrT8dVQgMBiKA4OdEuCc11/NsG3B6eSzBBibZ/RPb9cPfKKX2jY1i5rT2xXEsW3tFql4DBeU+SbCwCRVrsgy/NCpgXThlG3bI/cgJ5pM0bQGJfczdTGPzyxf+qRz9KVoJS9BLju3Ut2rMnBe40B6JomNn75Q5basdTI1zMOhxBhJQZ9t/Xv/zq5vypDFJ67ybJSkCe6wGKTKreDTJKrBBSvXx475Wykz5EgcX/Bq2yQkrmi3qSnOrUjCyt7jAsT8b4Q5sgYTNhGhnUAAAAA==',
    lateral: 'data:image/webp;base64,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',
    rosca: 'data:image/webp;base64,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',
    triceps: 'data:image/webp;base64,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',
    panturrilha: 'data:image/webp;base64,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',
    bulgaro: 'data:image/webp;base64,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'
  };
  if (!Object.prototype.hasOwnProperty.call(imagens,chave)) return {ok:false,erro:'Ilustração indisponível.'};
  return {ok:true,imagem:imagens[chave]};
}

// Melhoria 09 — consulta do titular. Os dados comerciais já registrados são somente leitura.
function vd09AcordoAluno_(codigo) {
  var raw = PropertiesService.getScriptProperties().getProperty('VD142:' + normCodigo(codigo));
  var acordo = raw ? JSON.parse(raw) : null;
  return acordo && normCodigo(acordo.codigo) === normCodigo(codigo) &&
    ['Confirmado','Encerrado'].includes(acordo.status) && acordo.plano ? acordo : null;
}

function vd09PlanoAluno_(codigo) {
  var acordo = vd09AcordoAluno_(codigo), hoje = vd1462Hoje_();
  var plano = acordo ? {
    nome: texto(acordo.plano.nome), modalidade: texto(acordo.plano.modalidade),
    frequencia: Number(acordo.plano.frequencia) || 0, dias: Number(acordo.plano.dias) || 0, valor: Number(acordo.plano.valor) || 0,
    status: acordo.status, confirmadoEm: texto(acordo.confirmadoEm), encerradoEm: texto(acordo.encerradoEm)
  } : null;

  var horarios = null, pagamentos = null, proximoVencimento = '';
  try {
    var abaHorarios = planilha().getSheetByName(ABA_HORARIOS);
    var dias = ['Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado','Domingo'];
    horarios = (abaHorarios ? lerHorariosVD_(abaHorarios) : []).filter(function(h) {
      return normCodigo(h.codigo) === normCodigo(codigo) && !!h.id && h.status === 'Ativo' &&
        (!h.fimVigencia || h.fimVigencia >= hoje);
    }).sort(function(a,b) {
      return dias.indexOf(a.dia) - dias.indexOf(b.dia) || a.hora.localeCompare(b.hora);
    }).map(function(h) {
      return {dia:h.dia,hora:h.hora,duracao:h.duracao,academia:h.academia,
        inicio: h.inicioVigencia > hoje ? h.inicioVigencia : '', fim:h.fimVigencia};
    });
  } catch (_) {}
  try {
    var lancamentos = VD834_lista_(codigo);
    var aberto = lancamentos.find(function(p) {
      return !p.recebimento && VD834_data_(p.vencimento) && p.vencimento >= hoje;
    });
    proximoVencimento = aberto ? aberto.vencimento : '';
    pagamentos = lancamentos.map(function(p) {
      return {descricao:p.descricao,centavos:p.centavos,vencimento:p.vencimento,
        recebimento:p.recebimento,status:p.status};
    });
  } catch (_) {}
  return {ok:true,plano:plano,horarios:horarios,pagamentos:pagamentos,proximoVencimento:proximoVencimento};
}

function vd03DocumentoAtual_(codigo, acordo) {
  var aba = acordo && planilha().getSheetByName('ContratosVD14521');
  if (!aba || aba.getLastRow() < 2) return null;
  var documento = null;
  aba.getRange(2,1,aba.getLastRow()-1,3).getValues().forEach(function(row) {
    if (normCodigo(row[0]) !== normCodigo(codigo) || !row[1] || !row[2]) return;
    var doc;
    try { doc = JSON.parse(row[2]); } catch (_) { return; }
    if (!doc || doc.id !== row[1] || doc.acordo !== acordo.id || !doc.emitido ||
        !Array.isArray(doc.linhas) || !doc.linhas.length ||
        !doc.linhas.every(function(l){return typeof l === 'string';})) return;
    if (documento && documento.emitido >= doc.emitido) return;
    documento = {id:doc.id, acordo:doc.acordo, versao:texto(doc.versao), emitido:doc.emitido, linhas:doc.linhas,
      imagem:Array.isArray(doc.imagem) ? doc.imagem.filter(function(l){return typeof l === 'string';}) : []};
  });
  return documento;
}

// Missão 03: assinatura eletrônica pelo titular autenticado. O Anexo B tem consentimento separado.
var VD03_ACEITE_ = 'Declaro que tenho 18 anos ou mais, li e aceito o contrato e o Anexo A e confirmo minha assinatura eletrônica.';
var VD03_CAB_ = ['Codigo','Recibo','Documento','Comprovante JSON','Copia assinada JSON'];

function vd03Aba_(criar) {
  var ss = planilha(), sh = ss.getSheetByName('AssinaturasContrato_VD03');
  if (!sh && criar) {
    sh = ss.insertSheet('AssinaturasContrato_VD03');
    sh.appendRow(VD03_CAB_);
  }
  if (sh && sh.getRange(1,1,1,VD03_CAB_.length).getDisplayValues()[0].join('|') !== VD03_CAB_.join('|')) {
    throw Error('Registro de assinaturas indisponível.');
  }
  return sh;
}

function vd03Registros_(sh,codigo) {
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2,1,sh.getLastRow()-1,4).getValues().map(function(row,i) {
    return {row:row,linha:i+2};
  }).filter(function(r) {
    return normCodigo(r.row[0]) === normCodigo(codigo) && r.row[1] && r.row[2] && r.row[3];
  });
}

function vd03Copia_(doc) {
  return {id:doc.id,acordo:doc.acordo,versao:doc.versao,emitido:doc.emitido,linhas:doc.linhas};
}

function vd03PermiteAssinatura_(doc,acordo) {
  return acordo.status === 'Confirmado' && !doc.linhas.some(function(linha) {
    var responsavel = /^\s*Respons[aá]vel legal\s*(?:\(se aplic[aá]vel\))?\s*:\s*(.*)/i.exec(linha);
    return responsavel && !/^\s*(?:n[aã]o aplic[aá]vel|n\/a|[-—])?\s*\.?\s*$/i.test(responsavel[1]);
  });
}

function vd09ContratoAluno_(codigo) {
  var acordo = vd09AcordoAluno_(codigo);
  var documento = vd03DocumentoAtual_(codigo,acordo);
  var recibos = vd03Registros_(vd03Aba_(false),codigo).map(function(r){return JSON.parse(r.row[3]);}).reverse();
  var assinado = documento && recibos.find(function(r){return r.documento === documento.id;});
  if (documento) {
    documento.hash = vd4Digest_(JSON.stringify(vd03Copia_(documento)));
    documento.podeAssinar = !assinado && vd03PermiteAssinatura_(documento,acordo);
    documento.assinado = assinado || null;
  }
  return {ok:true,documento:documento,recibos:recibos,aceite:VD03_ACEITE_};
}

function vd03Assinar_(aluno,d) {
  if (d.aceitou !== true || typeof d.hash !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(d.hash) ||
      typeof d.documento !== 'string' || !d.documento || d.documento.length > 120) {
    throw Error('Abra o documento e confirme o aceite para assinar.');
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    // Revalidar sessão e versão no momento da gravação.
    var sessao = vd4LerSessao_(d.tokenAluno);
    if (!sessao || sessao.codigo !== normCodigo(aluno.codigo)) throw Error('Sessão expirada. Entre novamente.');
    aluno = exigirAcessoAluno(aluno.codigo);
    var sh = vd03Aba_(false);
    var existente = vd03Registros_(sh,aluno.codigo).find(function(r){return r.row[2] === d.documento;});
    if (existente) {
      var anterior = JSON.parse(existente.row[3]);
      if (anterior.hash !== d.hash) throw Error('Este documento já tem uma assinatura para outra versão.');
      return {ok:true,recibo:anterior};
    }
    var acordo = vd09AcordoAluno_(aluno.codigo);
    var doc = vd03DocumentoAtual_(aluno.codigo,acordo);
    if (!doc || doc.id !== d.documento) throw Error('O documento mudou. Abra a versão atual e revise antes de assinar.');
    if (!vd03PermiteAssinatura_(doc,acordo)) throw Error('Consulte o treinador para formalizar este contrato.');
    var copia = JSON.stringify(vd03Copia_(doc)), hash = vd4Digest_(copia);
    if (hash !== d.hash) throw Error('O documento mudou. Abra a versão atual e revise antes de assinar.');
    if (copia.length > 49000) throw Error('O documento excede o tamanho permitido para assinatura no app.');
    var recibo = {id:Utilities.getUuid(), documento:doc.id, acordo:doc.acordo, versao:doc.versao,
      nome:aluno.nome, assinadoEm:new Date().toISOString(), hash:hash,
      metodo:'Sessão autenticada por código do aluno', aceite:VD03_ACEITE_};
    // JSON começa com "{", para que o conteúdo nunca seja escrito como fórmula.
    (sh || vd03Aba_(true)).appendRow([normCodigo(aluno.codigo),recibo.id,doc.id,JSON.stringify(recibo),copia]);
    SpreadsheetApp.flush();
    return {ok:true,recibo:recibo};
  } finally { lock.releaseLock(); }
}

function vd03Comprovante_(codigo,id) {
  var sh = vd03Aba_(false);
  var registro = typeof id === 'string' && vd03Registros_(sh,codigo).find(function(r){return r.row[1] === id;});
  if (!registro) throw Error('Comprovante não encontrado.');
  var recibo = JSON.parse(registro.row[3]), copia = sh.getRange(registro.linha,5).getValue();
  if (!copia || recibo.id !== id || vd4Digest_(copia) !== recibo.hash) throw Error('Não foi possível verificar a cópia assinada.');
  return {ok:true,recibo:recibo,documento:JSON.parse(copia)};
}

// Melhoria 08. A aba é criada no primeiro envio confirmado do treinador.
function vd08Item_(linha) {
  var enviadoEm = Number(linha[2]);
  return {id:linha[1], enviadoEm:enviadoEm, data:Utilities.formatDate(new Date(enviadoEm),
    "America/Sao_Paulo","dd/MM/yyyy 'às' HH:mm"), mensagem:JSON.parse(linha[3]).mensagem,lidoEm:Number(JSON.parse(linha[3]).lidoEm)||0};
}

function vd08Listar_(codigo, antes) {
  var sh = planilha().getSheetByName('FeedbackTreinador');
  var limite = 20, itens = [], proximo = null, ultimaLinha = null;
  var total = sh ? sh.getLastRow() : 0;
  if (total < 2) return {ok:true,itens:itens,antes:proximo};
  var cursor = Number(antes);
  var fim = Number.isInteger(cursor) && cursor >= 2 ? Math.min(cursor-1,total) : total;
  if (fim < 2) return {ok:true,itens:itens,antes:proximo};
  var linhas = sh.getRange(2,1,fim-1,4).getValues(), alvo = normCodigo(codigo);
  for (var i = linhas.length - 1; i >= 0; i--) {
    if (linhas[i][0] !== alvo) continue;
    if (itens.length === limite) {
      proximo = ultimaLinha;
      break;
    }
    itens.push(vd08Item_(linhas[i]));
    ultimaLinha = i + 2;
  }
  return {ok:true,itens:itens,antes:proximo};
}

function vd08Enviar_(codigo,d) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { return vd08Gravar_(codigo,d); }
  finally { lock.releaseLock(); }
}

function vd08Gravar_(codigo,d) {
  var alvo = normCodigo(codigo);
  var id = typeof d.id === 'string' ? d.id : '';
  var mensagemFeedback = typeof d.mensagem === 'string' ? d.mensagem.trim() : '';
  if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id)) throw Error('Identificador de envio inválido.');
  if (!mensagemFeedback || mensagemFeedback.length > 1500) throw Error('Escreva uma mensagem de até 1.500 caracteres.');
  var ss = planilha();
  var sh = ss.getSheetByName('FeedbackTreinador') || ss.insertSheet('FeedbackTreinador');
  var ultima = sh.getLastRow();
  if (!ultima) sh.appendRow(['Codigo','Id','EnviadoEmMs','Mensagem']);
  if (ultima > 1) {
    var anteriores = sh.getRange(2,1,ultima-1,4).getValues();
    var anterior = anteriores.find(function(linha) { return linha[1] === id; });
    if (anterior) {
      if (anterior[0] !== alvo || JSON.parse(anterior[3]).mensagem !== mensagemFeedback) throw Error('Identificador já utilizado.');
      return {ok:true,item:vd08Item_(anterior)};
    }
  }
  var nova = [alvo,id,Date.now(),JSON.stringify({mensagem:mensagemFeedback})];
  sh.appendRow(nova);
  SpreadsheetApp.flush();
  return {ok:true,item:vd08Item_(nova)};
}

// Conclusões do dia, a partir das posições confirmadas pelo salvamento do aluno.
function vd13AvisarTreinos_(itens,resultados,aluno,ctx) {
  var grupos = new Map();
  itens.forEach(function(item,i) {
    if (!resultados[i].confirmado) return;
    var data = isoDataVD95_(item.data), semana = Number(item.semana), sessao = texto(item.sessao).toUpperCase();
    if (!data || !Number.isInteger(semana) || semana < 1 || !/^[A-G]$/.test(sessao)) return;
    grupos.set(data+'|'+chaveSessaoVD95_(semana,sessao),{data:data,semana:semana,sessao:sessao});
  });
  if (!grupos.size) return;
  var codigo = normCodigo(aluno.codigo);
  var prescritos = (ctx.prescricao || vd4LinhasPresc_(aba(ABA_PRESC))).filter(function(linha) {
    return normCodigo(linha[0]) === codigo && texto(linha[5]);
  });
  ctx.linhas.forEach(function(linha) {
    if (normCodigo(linha[1]) !== codigo) return;
    var chave = isoDataVD95_(linha[0])+'|'+chaveSessaoVD95_(linha[9],linha[3]);
    var grupo = grupos.get(chave);
    if (!grupo) return;
    if (!grupo.posicoes) { grupo.posicoes = new Set(); grupo.legados = new Set(); }
    var meta = vd4MetaRegistro_(linha);
    if(meta.letraExec && !grupo.letraExec) grupo.letraExec=meta.letraExec;
    if (meta.posicao) grupo.posicoes.add(meta.posicao);
    else grupo.legados.add(nomeExVD95_(linha[4]));
  });
  var avisos = [];
  grupos.forEach(function(grupo,chave) {
    if (!grupo.posicoes) return;
    var sessao = prescritos.filter(function(linha) {
      return chaveSessaoVD95_(linha[2],linha[3]) === chaveSessaoVD95_(grupo.semana,grupo.sessao);
    });
    var nomes = sessao.map(function(linha) { return nomeExVD95_(linha[5]); });
    if (!sessao.length) return;
    var feitos=sessao.filter(function(linha,i) {
      return grupo.posicoes.has(vd4MetaPresc_(linha).id) ||
        (nomes.indexOf(nomes[i]) === nomes.lastIndexOf(nomes[i]) && grupo.legados.has(nomes[i]));
    }).length;
    if(!feitos)return;
    var data = grupo.data.split('-').reverse().join('/');
    var id = ['VT13',grupo.data,grupo.semana,grupo.sessao,vd4Digest_(codigo+'|'+chave)].join(':');
    var mensagemAviso = data+' · Semana '+grupo.semana+' · Sessão '+(grupo.letraExec||grupo.sessao)+
      ' · '+feitos+'/'+sessao.length+' exercícios salvos';
    avisos.push({id:id,mensagem:mensagemAviso,tipo:feitos===sessao.length?'treino_concluido':'treino_parcial'});
  });
  if(avisos.length)vdAvisosAtualizar_(aluno,avisos,false);
}

// Uma linha por aluno, data, semana e sessão. Chamadores mantêm o bloqueio do script.
function vdAvisosAtualizar_(aluno,avisos,atividade){
 const ss=planilha(),sh=ss.getSheetByName('Notificacoes')||ss.insertSheet('Notificacoes');
 if(!sh.getLastRow())sh.appendRow(['id','data','tipo','codigo','aluno','mensagem','lida','timestamp']);
 const n=sh.getLastRow(),dados=n>1?sh.getRange(2,1,n-1,8).getValues():[];
 const mapa=new Map(dados.map((r,i)=>[r[0],i]));
 const agora=Date.now();
 let mudou=false;
 for(const a of avisos){
  const i=mapa.get(a.id),old=dados[i];
  if(old){
   if(old[2]==='treino_concluido')continue;
   if(a.tipo==='treino_iniciado' && (!atividade||old[2]!=='treino_iniciado'||old[6]==='sim'))continue;
   if(a.tipo==='treino_parcial' && old[2]===a.tipo && old[5]===a.mensagem)continue;
  }
  const linha=[a.id,Utilities.formatDate(new Date(agora),'America/Sao_Paulo','dd/MM/yyyy HH:mm'),a.tipo,aluno.codigo,
   /^=/.test(aluno.nome)?"'"+aluno.nome:aluno.nome,a.mensagem,old && old[2]===a.tipo?old[6]:'nao',agora];
  if(old)sh.getRange(i+2,1,1,8).setValues([linha]);else sh.appendRow(linha);
  mudou=true;
 }
 if(mudou)SpreadsheetApp.flush();
}
function vdAvisoVisivel_(r){
 return String(r[6]).toLowerCase()==='nao' && (r[2]!=='treino_iniciado'||Date.now()-Number(r[7])>=7200000);
}

function vdTreinoChaveRecado_(codigo) {
  return 'VD:RECADO:' + vd4Digest_(normCodigo(codigo));
}

function vdTreinoLerRecado_(codigo,props) {
  return JSON.parse(props.getProperty(vdTreinoChaveRecado_(codigo)) || 'null');
}

function vdTreinoRecadoAluno_(codigo) {
  var recado = vdTreinoLerRecado_(codigo,PropertiesService.getScriptProperties());
  return {ok:true,recado:recado && !recado.lido ? {id:recado.id,mensagem:recado.mensagem} : null};
}

function vdTreinoEnviarRecado_(codigo,d) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var props = PropertiesService.getScriptProperties();
    var atual = vdTreinoLerRecado_(codigo,props);
    var textoRecado = typeof d.mensagem === 'string' ? d.mensagem.trim() : '';
    if (atual && atual.id === d.id && atual.mensagem === textoRecado) return {ok:true,recado:atual};
    if ((atual ? atual.id : '') !== d.anterior) throw Error('O recado mudou. Reabra o painel antes de enviar.');
    var item = vd08Gravar_(codigo,d).item;
    var recado = {id:item.id,mensagem:item.mensagem,lido:false};
    props.setProperty(vdTreinoChaveRecado_(codigo),JSON.stringify(recado));
    return {ok:true,recado:recado};
  } finally { lock.releaseLock(); }
}

// Uma resposta por dia civil, mesmo quando o aluno muda de sessão.
function vd437Emocoes_(codigo,itens) {
  var dias = new Set(itens.map(function(it){return isoDataVD95_(it.data);}).filter(Boolean));
  var alvo = normCodigo(codigo), mapa = {}, tempos = {};
  if (!alvo || !dias.size) return mapa;
  var sh = planilha().getSheetByName('CheckinsTreino');
  var n = sh ? sh.getLastRow() : 0;
  if (n < 2) return mapa;
  sh.getRange(2,1,n-1,7).getValues().forEach(function(r){
    if (normCodigo(r[0]) !== alvo) return;
    var dia = isoDataVD95_(r[2]), estado = texto(r[5]).toLowerCase();
    if (!dias.has(dia) || ['animado','tranquilo','cansado','desanimado'].indexOf(estado)<0) return;
    var t = Number(r[6]) || 0;
    if (!mapa[dia] || t >= tempos[dia]) {
      mapa[dia] = estado;
      tempos[dia] = t;
    }
  });
  return mapa;
}

function vdTreinoPainel_(codigo) {
  var recado = vdTreinoLerRecado_(codigo,PropertiesService.getScriptProperties());
  var sh = planilha().getSheetByName('CheckinsTreino'), ultimo = null;
  var n = sh ? sh.getLastRow() : 0;
  if (n > 1) {
    var linhas = sh.getRange(2,1,n-1,7).getValues();
    var alvo = normCodigo(codigo);
    for (var i = linhas.length-1; i >= 0; i--) {
      var r = linhas[i];
      if (r[0] !== alvo) continue;
      var ordem = isoDataVD95_(r[2])+'|'+String(r[6]).padStart(15,'0');
      if (!ultimo || ordem > ultimo.ordem) {
        ultimo = {estado:r[5],data:fmtData(r[2]),semana:r[3],sessao:r[4],ordem:ordem};
      }
    }
  }
  return {ok:true,recado:recado,ultimo:ultimo};
}

function vdTreinoCheckin_(codigo,d,nomeAluno) {
  var id = texto(d.id), estado = texto(d.estado), recadoId = texto(d.recado);
  var data = isoDataVD95_(d.data), semana = Number(d.semana), sessao = texto(d.sessao);
  if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id) ||
      ['animado','tranquilo','cansado','desanimado',''].indexOf(estado) < 0 ||
      !data || data > isoDataVD95_(hoje()) || !Number.isInteger(semana) || semana < 1 || semana > 9 ||
      !/^[A-G]$/.test(sessao)) throw Error('Check-in inválido.');
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if(d.atividade!==true && data===isoDataVD95_(hoje())){
      var diaProps=PropertiesService.getScriptProperties(),diaK=vd46DiaKey_(codigo);
    }
    if (estado) {
      var alvo = normCodigo(codigo), ss = planilha();
      var sh = ss.getSheetByName('CheckinsTreino') || ss.insertSheet('CheckinsTreino');
      var ultima = sh.getLastRow(), registrado = false;
      if (!ultima) sh.appendRow(['Codigo','Id','Data','Semana','Sessao','Estado','RegistradoEmMs']);
      else if (ultima > 1) {
        var linhas = sh.getRange(2,1,ultima-1,7).getValues();
        var anterior = linhas.find(function(linha) { return linha[1] === id; });
        if (anterior) {
          if (anterior[0] !== alvo || isoDataVD95_(anterior[2]) !== data || Number(anterior[3]) !== semana ||
              anterior[4] !== sessao || anterior[5] !== estado) throw Error('Identificador de check-in já utilizado.');
          registrado = true;
        }
      }
      if(!registrado && ultima>1)registrado=linhas.some(function(x){return normCodigo(x[0])===alvo && isoDataVD95_(x[2])===data;});
      if (!registrado) {
        var agora = Date.now(), inicio = Number(d.inicioEm);
        var instante = Number.isSafeInteger(inicio) && inicio > 0 && inicio <= agora+300000 ? inicio : agora;
        sh.appendRow([alvo,id,data.split('-').reverse().join('/'),semana,sessao,estado,instante]);
        SpreadsheetApp.flush();
      }
    }
    if(diaK)diaProps.setProperty(diaK,data.split('-').reverse().join('/'));
    if(d.somenteEmocao!==true && nomeAluno && data===isoDataVD95_(hoje())){
      try{
        var grupo=data+'|'+chaveSessaoVD95_(semana,sessao);
        var aviso={id:['VT13',data,semana,sessao,vd4Digest_(normCodigo(codigo)+'|'+grupo)].join(':'),
          tipo:'treino_iniciado',mensagem:data.split('-').reverse().join('/')+' · Semana '+semana+' · Sessão '+sessao+' · Sem salvamento confirmado há pelo menos 2 h.'};
        vdAvisosAtualizar_({codigo:codigo,nome:nomeAluno},[aviso],d.atividade===true);
      }catch(err){console.warn('Falha no aviso de início: '+err.message);}
    }
    if (recadoId) {
      var props = PropertiesService.getScriptProperties();
      var recado = vdTreinoLerRecado_(codigo,props);
      if (recado && recado.id === recadoId && !recado.lido) {
        recado.lido = true;
        props.setProperty(vdTreinoChaveRecado_(codigo),JSON.stringify(recado));
      }
    }
    return {ok:true};
  } finally { lock.releaseLock(); }
}

function vd43Confirmar_(codigo,id) {
 vd4ExigirContextoInterno_();
 if(typeof id!=='string'||! /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id)) throw Error('Identificador inválido.');
 var lock=LockService.getScriptLock();lock.waitLock(10000);
 try {var sh=planilha().getSheetByName('FeedbackTreinador');if(!sh||sh.getLastRow()<2)throw Error('Mensagem não encontrada.');var rows=sh.getRange(2,1,sh.getLastRow()-1,4).getValues();var i=rows.findIndex(function(r){return r[0]===normCodigo(codigo)&&r[1]===id;});if(i<0)throw Error('Mensagem não encontrada.');var payload=JSON.parse(rows[i][3]);if(!payload.lidoEm){payload.lidoEm=Date.now();sh.getRange(i+2,4).setValue(JSON.stringify(payload));SpreadsheetApp.flush();}return {ok:true,lidoEm:payload.lidoEm};}finally{lock.releaseLock();}
}

function vdValidarBlocos_(kg,reps,series){
 const erro=()=>{throw Error('Confira as etapas e séries do exercício.');};
 const a=kg.replace(/\/\//g,'+').split('/'),b=reps.replace(/\/\//g,'+').split('/');
 if(a.length!==series||b.length!==series)erro();
 a.forEach((s,i)=>{
  const c=s.split('+'),r=b[i].split('+');
  if(c.length!==r.length||c.some(v=>!/^\d+(?:\.\d+)?$/.test(v)||Number(v)>10000)||
     r.some(v=>!/^\d+$/.test(v)||Number(v)<1||Number(v)>1000))erro();
 });
}

/* Sequência por aluno e semana. Não altera Prescrição ou Registros. */
function vd44Key_(codigo) { return 'VD44Seq:'+vd4Digest_(normCodigo(codigo)); }
function vd44Ler_(codigo) {
  return JSON.parse(PropertiesService.getScriptProperties().getProperty(vd44Key_(codigo)) || '{}');
}
function vd44Ordem_(letras, salva) {
  var base = Array.from(new Set(letras)).sort();
  return Array.from(new Set((salva || '').split('').filter(function(x){return base.indexOf(x)>=0;}).concat(base))).join('');
}
function vd44Salvar_(d) {
  vd4ExigirContextoInterno_();
  checarCodigo(d.codigo);
  var codigo=normCodigo(d.codigo), sem=Number(d.semana);
  if(!codigo||!Number.isInteger(sem)||sem<1||sem>9||typeof d.ordem!=='string'||!/^[A-G]{2,7}$/.test(d.ordem)) throw Error('Sequência inválida.');
  var lock=LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var letras=vd4LinhasPresc_(aba(ABA_PRESC)).filter(function(r){
      return normCodigo(r[0])===codigo && numero(r[2])===sem;
    }).map(function(r){return texto(r[3]).toUpperCase();});
    var mapa=vd44Ler_(codigo), base=vd44Ordem_(letras,''), antes=vd44Ordem_(letras,mapa[sem]);
    if(d.anterior!==antes || d.ordem.split('').sort().join('')!==base)
      throw Error('As sessões mudaram. Reabra a prescrição e confira a ordem.');
    if(d.ordem===base) delete mapa[sem]; else mapa[sem]=d.ordem;
    var store=PropertiesService.getScriptProperties(), key=vd44Key_(codigo);
    if(Object.keys(mapa).length) store.setProperty(key,JSON.stringify(mapa)); else store.deleteProperty(key);
    return {ok:true, ordem:d.ordem};
  } finally {lock.releaseLock();}
}

function vd46DiaKey_(codigo){return 'VD46D:'+vd4Digest_(normCodigo(codigo));}
function vd46Contato_(d){
 var lock=LockService.getScriptLock();lock.waitLock(10000);
 try{
  vd4SessaoAtual_=vd4LerSessao_(d.tokenAluno);
  var a=exigirAcessoAluno(d.codigo),codigo=normCodigo(a.codigo);
  if(a.email!==d.emailAnterior||a.whatsapp!==d.foneAnterior)throw Error('Seu cadastro mudou. Reabra o perfil.');
  var email=texto(d.email).toLowerCase(),fone=texto(d.whatsapp);
  var mail=email!==a.email, tel=fone!==a.whatsapp;
  if(!mail&&!tel)return {ok:true,igual:true};
  if(mail&&!emailValido(email))throw Error('Informe um e-mail válido.');
  if(tel){
    fone=vd4814Telefone_(fone,true);
    tel=fone!==a.whatsapp;
  }
  if(!mail&&!tel)return {ok:true,igual:true};
  var sh=aba(ABA_ALUNOS),rows=sh.getRange(2,1,sh.getLastRow()-1,10).getValues();
  if(mail&&rows.some(function(r){return normCodigo(r[0])!==codigo&&texto(r[9]).toLowerCase()===email;}))throw Error('Não foi possível usar esse e-mail.');
  var idx=rows.findIndex(function(r){return normCodigo(r[0])===codigo;});
  if(idx<0)throw Error('Cadastro indisponível.');
  var celular=sh.getRange(idx+2,3),correio=sh.getRange(idx+2,10);
  var props=PropertiesService.getScriptProperties(),ver=vd109EmailKey_(codigo);
  try{
    if(tel)celular.setNumberFormat('@').setValue(fone ? "'"+fone : '');
    if(mail)correio.setValue(email);
    SpreadsheetApp.flush();
    var mudancas=[mail?'E-mail: '+email:'',tel?'Telefone: '+fone:''].filter(Boolean);
    vdAvisosAtualizar_(a,[{id:'CONT-'+Utilities.getUuid(),tipo:'contato_aluno',mensagem:'Cadastro atualizado. '+mudancas.join(' · ')+'. Atualize também sua agenda de contatos.'}],false);
  }catch(e){
    if(mail)correio.setValue(a.email);
    if(tel)celular.setValue(a.whatsapp);
    SpreadsheetApp.flush();throw Error('Não foi possível concluir a atualização. Reabra o perfil e confira.');
  }
  if(mail){
    var key=vd4SessaoKey_(d.tokenAluno),lista='VD4:I:'+vd4SessaoAtual_.owner;
    var manter=vd436Indice_(props,vd4SessaoAtual_.owner).filter(function(s){
      if(s.key===key)return true;
      props.deleteProperty(s.key);return false;
    });
    props.setProperty(lista,JSON.stringify(manter));props.deleteProperty(ver);
  }
  return {ok:true,email:email,whatsapp:tel?fone:a.whatsapp};
 }finally{lock.releaseLock();}
}

// Missão 14.0. Apenas na entrada. Mantém ordem, registros repetidos e primeira carga em empate de data.
function vd14Resumo_(codigo, linhas) {
  var alvo=normCodigo(codigo), progresso=[], ultimas=Object.create(null);
  if(!alvo)throw Error('Informe o codigo do aluno');
  for(var i=0;i<linhas.length;i++){
    var r=linhas[i];
    if(normCodigo(r[1])!==alvo)continue;
    var meta=vd4MetaRegistro_(r), data=fmtData(r[0]), nome=texto(r[4]), semana=numero(r[9]);
    progresso.push({data:data,semana:semana,sessao:texto(r[3]),exercicio:nome,
      posicao:meta.posicao||'',principal:meta.principal||nome,alternativa:meta.alternativa||'',revisao:meta.revisao||''});
    var k=nome.toLowerCase();
    if(!k || (ultimas[k] && !(compararData(data,ultimas[k].data)>0)))continue;
    var txt=texto(r[10]), c=parseListaNumeros(txt), carga=numero(r[7])||0;
    ultimas[k]={exercicio:nome,cargaPrimeira:c.length?c[0]:carga,cargaUltima:c.length?c[c.length-1]:carga,
      cargas:txt,reps:vdRepsRegistro_(r[6]),series:numero(r[5]),rpe:numero(r[8]),data:data,semana:semana};
  }
  return {progresso:progresso,ultimas:ultimas};
}

// Formato opcional. Não altera a planilha, o contrato legado ou os metadados de cada posição.
function vd14Transporte_(res,d){
  if(d.formatoVD14!==1 || !res.ok || res.prescricao.length+res.progresso.length<20)return res;
  var refs=[], mapa=new Map();
  res.prescricao.forEach(function(it){
    var chave=JSON.stringify([it.dica,it.video,it.biblioteca]);
    if(!mapa.has(chave)){mapa.set(chave,refs.length);refs.push(chave);}
    it.ref14=mapa.get(chave);
    delete it.dica;delete it.video;delete it.biblioteca;
  });
  res.refs14=refs;
  res.progresso=res.progresso.map(function(h){
    return [h.data,h.semana,h.sessao,h.exercicio,h.posicao,h.principal===h.exercicio?'':h.principal,h.alternativa,h.revisao];
  });
  return res;
}

function vd47Obs_(obs){
 var head=vdSomenteTecnica_(obs),tag=/^\[Grupo ([A-Z0-9]{1,8})\]$/m.exec(texto(obs));
 return head&&tag?head+'\n'+tag[0]:head;
}
function vd47PlanoItem_(x){
 return x.plano14==null?null:vd141Plano_(x.plano14,numero(x.series),x.obs);
}
function vd141Plano_(p,n,obs){
 var tec=vdSomenteTecnica_(obs).slice(10,-1),blocos=tec==='Rest-pause'||tec==='Cluster';
 if(tec&&['Drop-set','Rest-pause','Cluster','Pirâmide crescente','Pirâmide decrescente'].indexOf(tec)<0)throw Error('Use a orientação da técnica selecionada ou a prescrição convencional.');
 if(!Array.isArray(p)||p.length!==n||!n||n>100)throw Error('Confira a quantidade de séries.');
 function num(x,min,max,int){if(typeof x!=='number'||!isFinite(x)||x<min||x>max||(int?x%1:Math.abs(x*100-Math.round(x*100))>0.00001))throw Error('Confira os números de cada série.');return x;}
 var etapas=0;
 var plano=p.map(function(s){
  var ant=num(s.k,0,10000,false),semCarga=s.semCarga47===true&&s.k===0&&Array.isArray(s.d)&&s.d.every(function(x){return x.k===0;});
  if(!Array.isArray(s.d))throw Error('Confira as etapas.');
  if(tec.indexOf('Pirâmide')===0&&s.d.length)throw Error('Escolha Convencional para combinar com reduções.');
  var drops=s.d.map(function(t){
   if(blocos){etapas++;return {k:s.k,r:num(t.r,1,1000,true),pausa:num(t.pausa,1,3600,true)};}
   var k=num(t.k,0,10000,false);if(!semCarga&&k>=ant)throw Error('A carga deve diminuir em cada redução. Informe também a carga inicial.');ant=k;etapas++;return {k:k,r:num(t.r,1,1000,true)};});
  var serie={t:num(s.t,0,2,true),k:s.k,r:num(s.r,1,1000,true),p:num(s.p,1,3600,true),c:num(s.c,0,120,true),i:num(s.i,0,600,true),d:drops};if(semCarga)serie.semCarga47=true;return serie;
 });
 if(!etapas&&(tec==='Drop-set'||blocos))throw Error(blocos?'Defina ao menos um bloco adicional.':'Defina ao menos uma redução.');
 if(etapas+n>180)throw Error('Excesso de etapas para o registro.');
 return plano;
}
function vd141Salvar_(d){
 exigirTreinador(d.pin);checarCodigo(d.codigo);
 var lock=LockService.getScriptLock();lock.waitLock(15000);
 try{
  var sh=aba(ABA_PRESC),rows=vd4LinhasPresc_(sh),alvo=normCodigo(d.codigo),ids=[];
  rows.forEach(function(r,i){if(normCodigo(r[0])===alvo&&numero(r[2])===Number(d.semana)&&texto(r[3])===d.sessao&&vd4MetaPresc_(r).id===d.posicao)ids.push(i);});
  if(ids.length!==1)throw Error('Reabra a prescrição. O exercício mudou.');
  var r=rows[ids[0]],m=vd4MetaPresc_(r);
  if(texto(r[5])!==d.exercicio||(m.revisao14||'')!==d.antes)throw Error('Prescrição atualizada. Reabra a tela.');
  var anterior462=JSON.stringify(m.plano14||null);
  if(d.plano===null){delete m.plano14;}
  else{
   if(vdSomenteTecnica_(r[11])!==texto(d.tecnica47))throw Error('A técnica mudou. Reabra a prescrição.');
   m.plano14=vd141Plano_(d.plano,numero(r[6]),r[11]);
  }
  if(anterior462===JSON.stringify(m.plano14||null))return {ok:true,igual:true};
  m.revisao14=Utilities.getUuid();
  var json=JSON.stringify(m);if(json.length>45000)throw Error('Estrutura muito extensa.');
  vd4Coluna_(sh,14,'VDIAS_R4_Posicao',true);
  salvarVersaoPrescVD_(alvo,'Antes de personalizar séries');
  sh.getRange(ids[0]+2,14).setValue(json);SpreadsheetApp.flush();return {ok:true};
 }finally{lock.releaseLock();}
}
function vd141Exec_(p,kg,reps){
 vdValidarBlocos_(kg,reps,p.length);
 var cargas=kg.replace(/\/\//g,'+').split('/'),cont=reps.replace(/\/\//g,'+').split('/'),vol=[0,0,0];
 p.forEach(function(s,i){
  var v=cargas[i].split('+'),r=cont[i].split('+');
  if(v.length!==1+s.d.length)throw Error('Confira as reduções de cada série.');
  v.forEach(function(x,j){
    if(j&&s.d[j-1].pausa&&Number(x)!==Number(v[0]))throw Error('Mantenha a mesma carga nos blocos da série.');
    if(j&&!s.d[j-1].pausa&&Number(x)>=Number(v[j-1]))throw Error('Confira a carga da redução da série '+(i+1)+'.');
    vol[s.t]+=Number(x)*Number(r[j]);
   });
 });
 return {plano:p,volume:vol.map(function(v){return Math.round(v*100)/100;})};
}

// Auditoria manual privada. Não cria colunas nem escreve nas abas.
function vd462Diagnostico_(){
 return vd4Interno_(function(){
  var flags463=PropertiesService.getScriptProperties().getProperties();
  var out={bloqueios:0,avisos:0,detalhes:{},linhas:{}},ss=planilha(),sizes=new Map();
  function add(key,row,warn){
   out[warn?'avisos':'bloqueios']++;
   var v=out.detalhes[key]||(out.detalhes[key]={total:0,linhas:[]});
   v.total++;if(v.linhas.length<8)v.linhas.push(row);
  }
  function clean(x){return String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');}
  function scan(name,layout,meta,kind){
   var sh=ss.getSheetByName(name),n=layout.length,ids=new Set();
   if(!sh||!sh.getLastRow()){add(name+' ausente ou vazia',1);return;}
   var width=Math.min(sh.getMaxColumns(),n+(meta?1:0)),last=sh.getLastRow();
   var h=sh.getRange(1,1,1,width).getValues()[0];
   layout.forEach(function(a,i){if(a.split('|').indexOf(clean(h[i]))<0)add(name+' conferir coluna '+(i+1),1);});
   if(meta&&h[n]&&h[n]!==meta)add(name+' cabeçalho de controle ocupado',1);
   out.linhas[name]=last-1;
   for(var start=2;start<=last;start+=500){
    sh.getRange(start,1,Math.min(last-start+1,500),width).getValues().forEach(function(r,i){
     if(!r.some(function(v){return v!==''&&v!=null;}))return;
     var row=start+i,code=normCodigo(r[kind===2?1:0]),id=code;
     if(!code)add(name+' sem código',row);
     if(kind){
      var rep=r[kind===1?7:6];
      if(rep instanceof Date||(!texto(rep)&&!(kind===1&&vd464Tempo_(r[11]))&&!(kind===2&&(texto(r[11])||/"tempo463":true/.test(texto(r[12]))))))add(name+' repetições ausentes ou data'+(flags463['VD463_TESTE_'+code]==='1'?' (conta de teste)':''),row,true);
      if(!h[n]&&r[n]!==''&&r[n]!=null)add(name+' controle sem cabeçalho',row);
      try{
       if(kind===1){
        var m=vd4MetaPresc_(r);
        if(!m.id||!Array.isArray(m.alternativas))throw Error();
        id=JSON.stringify([code,numero(r[2]),texto(r[3]).toUpperCase(),m.id]);
        if(m.plano14){if(!m.revisao14)throw Error();vd141Plano_(m.plano14,numero(r[6]),r[11]);}
       }else{
        var reg=vd4MetaRegistro_(r);
        if(!reg||typeof reg!=='object'||Array.isArray(reg))throw Error();
        return;
       }
      }catch(e){add(name+' controle ou séries inválidos',row);return;}
      var z=sizes.get(code)||{len:1,row:row};
      z.len+=JSON.stringify(r).length+1;sizes.set(code,z);
     }
     if(ids.has(id))add(name+' identificador repetido'+(kind===1&&flags463['VD463_TESTE_'+code]==='1'?' (conta de teste)':''),row);
     ids.add(id);
    });
   }
  }
  scan('Alunos',['codigo'],null,0);
  scan(ABA_PRESC,'codigo aluno|nome semana sessao ordem exercicio series reps|repeticoes carga|cargakg rpe|rpealvo descanso observacao|obs iddoenvio|envio'.split(' '),'VDIAS_R4_Posicao',1);
  scan('Registros','data codigo nome|aluno sessao exercicio series reps|repeticoes carga|cargakg rpe semana cargas repsporserie'.split(' '),'VDIAS_R4_Execucao',2);
  sizes.forEach(function(z){if(z.len>=45000)add('Prescrição com versão extensa',z.row,z.len<=50000);});
  console.log(JSON.stringify(out));return out;
 });
}

function vd464Tempo_(obs){
 var s=String(obs||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 if(/\b(segurar|sustentar|manter)\b.*\b(maximo|quanto puder|ate a falha)\b/.test(s))return true;
 return s.split(/[;\n.]/).some(function(x){
  return !/\b(descanso|descansar|intervalo|cadencia|pausa|isometria|excentrica|concentrica)\b/.test(x)&&/\d+\s*(?:(?:segundos?|seg|s|minutos?|min)\b|["″])|\b\d{1,2}:\d{2}\b/.test(x);
 });
}
function vd463Conta_(codigo,flag,aviso){
 if(typeof flag!=='boolean')return aviso;
 try{
  var p=PropertiesService.getScriptProperties(),key='VD463_TESTE_'+normCodigo(codigo);
  if(flag)p.setProperty(key,'1');else p.deleteProperty(key);
 }catch(e){return (aviso+' Cadastro salvo. Confira a classificação de teste.').trim();}
 return aviso;
}

function vd47CopiarPlano_(r,comCarga){
 var p=vd4MetaPresc_(r).plano14;
 if(!p||comCarga)return p||null;
 return p.map(function(s){
  return Object.assign({},s,{k:0,semCarga47:true,d:s.d.map(function(t){return Object.assign({},t,{k:0});})});
 });
}


function vd476Linha_(owner, criar) {
  var livro = planilha();
  var nome = 'VDIAS_Rascunhos';
  var abaDados = livro.getSheetByName(nome);
  if (!abaDados && criar) {
    abaDados = livro.insertSheet(nome);
    abaDados.getRange(1,1,1,2).setValues([['Conta','Rascunhos do dia']]);
  }
  if (!abaDados) return null;
  if (abaDados.getRange(1,1).getValue() !== 'Conta' || abaDados.getRange(1,2).getValue() !== 'Rascunhos do dia') throw Error('Aba de rascunhos incompatível.');
  var id = 'u_' + vd4Digest_(owner);
  var total = abaDados.getLastRow();
  var ids = total > 1 ? abaDados.getRange(2,1,total-1,1).getValues() : [];
  var indice = ids.findIndex(function(row){return row[0] === id;});
  if (indice < 0 && !criar) return null;
  var linha = indice < 0 ? total+1 : indice+2;
  var valor = indice < 0 ? '' : abaDados.getRange(linha,2).getValue();
  if(typeof valor==='string' && valor.indexOf('VD429:')===0){
    var n=Number(valor.slice(6)); if(!Number.isInteger(n)||n<1||n>20)throw Error('Cópia incompatível.');
    valor=abaDados.getRange(linha,3,1,n).getValues()[0].join('');
  }
  valor=vd432Abrir_(valor,id);
  var dados = valor ? JSON.parse(valor) : {};
  var dia = hoje();
  if (!valor) dados = {dia:dia,itens:[]};
  var limite = Date.now()-604800000;
  var atividades = new Map();
  dados.itens.forEach(function(item) {
    var grupo = JSON.stringify([item.semana,item.sessao]);
    atividades.set(grupo,Math.max(atividades.get(grupo)||0,item.ts));
  });
  dados.itens = dados.itens.filter(function(item) {
    return atividades.get(JSON.stringify([item.semana,item.sessao])) >= limite;
  });
  dados.confirmados = (dados.confirmados || []).filter(function(c){return c.ts>=limite;});
  dados.dia = dia;
  return {aba:abaDados,linha:linha,id:id,dados:dados};
}

function vd476Salvar_(owner, lote) {
  if (!Array.isArray(lote) || !lote.length || lote.length>50) throw Error('Lote inválido.');
  var lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    var reg = vd476Linha_(owner,true);
    var resultados=[], vistos=new Set();
    lote.forEach(function(item){
      var ack={k:item&&item.k,ts:item&&item.ts,op434:item&&item.op434||'',ok:false}; resultados.push(ack);
      try {
      if(!item)return;
      var r = item.r;
      if (typeof item.k !== 'string' || !item.k || item.k.length>500 ||
          !Number.isSafeInteger(item.ts) || item.ts>Date.now()+120000 ||
          typeof item.assinatura !== 'string' || item.ts<Date.now()-604800000 ||
          (item.op434!==undefined && (typeof item.op434!=='string' || !/^[a-f0-9-]{36}$/.test(item.op434))) ||
          (item.linha434!==undefined && (!Array.isArray(item.linha434)||item.linha434.length>16||item.linha434.some(function(x){return typeof x!=='string'||!/^[a-f0-9-]{36}$/.test(x);}))) ||
          (item.op434 && r && r.op434 && r.op434!==item.op434) ||
          (item.baseOp434!==undefined && item.baseOp434!=='' && !/^[a-f0-9-]{36}$/.test(String(item.baseOp434))) ||
          (item.origem433!==undefined && (typeof item.origem433!=='string' || item.origem433.length>64)) ||
          typeof item.dia!=='string' || !/^\d{2}\/\d{2}\/\d{4}$/.test(item.dia) ||
          (r!==null && (!r || r.timestamp!==item.ts || r.data!==item.dia || typeof r.feito!=='boolean' ||
            !Array.isArray(r.valores) || r.valores.some(function(v){return typeof v!=='string';})))) throw Error('Rascunho inválido.');
      if(vistos.has(item.k))throw Error('Duplicado');
      vistos.add(item.k);
      var limite=(reg.dados.confirmados||[]).find(function(c){return c.k===item.k;});
      if(limite && item.ts<=limite.ts && !(limite.ts>Date.now()+120000 && item.base432===limite.ts)){ack.erro='finalizado';return;}
      var idx=reg.dados.itens.findIndex(function(x){return x.k===item.k;});
      var antigo=reg.dados.itens[idx];
      if(antigo && antigo.ts===item.ts && vd432Canon_(antigo)===vd432Canon_(item)){
        ack.ok=true;ack.estado='identico';return;
      }
      var versao=antigo?antigo.ts:(limite?limite.ts:0);
      if((antigo && item.ts<=antigo.ts && antigo.ts<=Date.now()+120000) || (item.base432!==undefined && item.base432!==versao) ||
          (item.base432===undefined && antigo) ||
          (antigo && antigo.op434 && item.baseOp434!==antigo.op434)){
        // R4.8.34: identifica a operação atual; o aparelho sozinho não comprova a gravação.
        ack.erro='conflito';ack.versao=versao;ack.opAtual434=antigo&&antigo.op434||'';ack.origem=(antigo && antigo.ts===versao && typeof antigo.origem433==='string')?antigo.origem433:'';return;
      }
      if(limite && limite.ts>Date.now()+120000)limite.ts=item.ts-1;
      if(idx<0)reg.dados.itens.push(item);else reg.dados.itens[idx]=item;
      ack.ok=true;ack.estado='gravado';
      } catch(e){ack.erro="Rascunho inválido";}
    });
    if(resultados.some(function(x){return x.estado==='gravado';})){
      reg.dados.atualizadoEm=Date.now();
      vd429Escrever_(reg,JSON.stringify(reg.dados));
    }
    if(resultados.some(function(x){return x.ok;})){
      var lido=vd476Linha_(owner,false);
      resultados.forEach(function(x,i){
        if(!x.ok)return;
        var gravado=lido && lido.dados.itens.find(function(y){return y.k===x.k;});
        if(!gravado || vd432Canon_(gravado)!==vd432Canon_(lote[i]))throw Error('Confira a conexão e tente novamente.');
      });
    }
    return {ok:true,resultados:resultados};
  } finally { lock.releaseLock(); }
}

function vd478LimparConfirmados_(aluno,itens,resultados) {
  var limites = new Map(), ops434=new Map();
  var dia = hoje();
  resultados.forEach(function(res,i){
    var envio = itens[i];
    if (!res.ok || !res.confirmado || res.envio !== envio.envio ||
        !envio.chaveCard || !Number.isSafeInteger(envio.timestamp) ||
        envio.timestamp < Date.now()-604800000) return;
    var chave = envio.chaveCard;
    if (envio.posicao && chave !== res.posicao + (envio.alternativa ? '_' + envio.alternativa : '')) return;
    if(envio.timestamp>=(limites.get(chave)||0)){
      limites.set(chave,envio.timestamp);
      if(envio.opRascunho434)ops434.set(chave,envio.opRascunho434);else ops434.delete(chave);
    }
  });
  if (!limites.size) return;
  var owner = PropertiesService.getScriptProperties().getProperty('VD4:OWNER:'+normCodigo(aluno.codigo));
  if (!owner) return;
  var reg = vd476Linha_(owner,true);
  (reg.dados.confirmados || []).forEach(function(c){
    if(c.ts>(limites.get(c.k)||0)){
      limites.set(c.k,c.ts);if(c.op434)ops434.set(c.k,c.op434);else ops434.delete(c.k);
    }
  });
  reg.dados.itens = reg.dados.itens.filter(function(item){
    return !limites.has(item.k) || item.ts > limites.get(item.k) ||
      (item.op434 && item.op434!==ops434.get(item.k));
  });
  // Apenas identificador e horário para descartar reenvios atrasados.
  reg.dados.confirmados = Array.from(limites,function(par){return {k:par[0],ts:par[1],op434:ops434.get(par[0])||''};});
  reg.dados.atualizadoEm=Date.now();
  vd429Escrever_(reg,JSON.stringify(reg.dados));
  SpreadsheetApp.flush();
}

function vd432Canon_(v){
  return JSON.stringify(v,function(k,x){
    if(!x||typeof x!=='object'||Array.isArray(x))return x;
    var r=Object.create(null);
    Object.keys(x).sort().forEach(function(p){r[p]=x[p];});
    return r;
  });
}
// Duas linhas por conta para alternar cópias grandes sem tocar em C:V da aba original.
function vd432Extra_(criar){
  var ss=planilha(), nome='VDIAS_Partes432', sh=ss.getSheetByName(nome);
  if(!sh && criar){sh=ss.insertSheet(nome);sh.getRange(1,1).setValue('VDIAS_PARTES_432');}
  if(!sh||sh.getRange(1,1).getValue()!=='VDIAS_PARTES_432')throw Error('Aba de cópias indisponível.');
  return sh;
}
function vd432Abrir_(v,id){
  if(typeof v!=='string'||v.indexOf('VD432:')!==0)return v;
  var p=v.split(':'), n=Number(p[2]),linha=Number(p[1]);
  if(!Number.isInteger(linha)||linha<2||!Number.isInteger(n)||n<1||n>20)throw Error('Referência inválida.');
  var row=vd432Extra_(false).getRange(linha,1,1,n+1).getValues()[0];
  if(row.shift()!==id)throw Error('Conta incompatível.');
  var json=row.map(function(x){if(typeof x!=='string'||x[0]!=='~')throw Error('Parte incompleta.');return x.slice(1);}).join('');
  if(vd4Digest_(json)!==p[3])throw Error('Cópia incompleta.');
  return json;
}
function vd429Escrever_(reg,json){
  var destino=reg.aba.getRange(reg.linha,1,1,2), antes=destino.getValues()[0];
  if((antes[0] && antes[0]!==reg.id)||(!antes[0]&&antes[1])||destino.getFormulas()[0].some(Boolean))throw Error('Destino ocupado.');
  var valor=json;
  if(json.length>40000){
    var partes=[];
    for(var i=0;i<json.length;){
      var fim=Math.min(i+40000,json.length);
      if(fim<json.length && /[\uD800-\uDBFF]/.test(json[fim-1]))fim--;
      partes.push('~'+json.slice(i,fim));i=fim;
    }
    if(partes.length>20)throw Error('Limite da cópia temporária.');
    var sh=vd432Extra_(true),total=sh.getLastRow(),atual=String(antes[1]).split(':');
    var ids=total>1?sh.getRange(2,1,total-1,1).getValues():[];
    var idx=ids.findIndex(function(row,j){return row[0]===reg.id && !(atual[0]==='VD432' && Number(atual[1])===j+2);});
    var linha=idx<0?total+1:idx+2;
    if(linha>sh.getMaxRows())sh.insertRowsAfter(sh.getMaxRows(),1);
    var dados=[reg.id].concat(partes);
    while(dados.length<21)dados.push('');
    sh.getRange(linha,1,1,21).setValues([dados]);
    SpreadsheetApp.flush();
    valor='VD432:'+linha+':'+partes.length+':'+vd4Digest_(json);
    if(vd432Abrir_(valor,reg.id)!==json)throw Error('Verificação da cópia falhou.');
  }
  destino.setValues([[reg.id,valor]]);
  SpreadsheetApp.flush();
  if(destino.getValues()[0][1]!==valor)throw Error('Gravação não confirmada.');
  // R4.8.34: ao sair do formato antigo (VD429, partes nas colunas C em diante) limpa as partes que ficaram sem uso.
  var velho=String(antes[1]);
  if(velho.indexOf('VD429:')===0){
    var nVelho=Number(velho.slice(6));
    if(Number.isInteger(nVelho) && nVelho>=1 && nVelho<=20){
      try{reg.aba.getRange(reg.linha,3,1,nVelho).clearContent();}catch(_){Logger.log('[VD433] limpeza de partes antigas adiada');}
    }
  }
}

// Execute uma vez no editor do projeto que atende os alunos.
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
function vd419Cal_(){
  vd4ExigirContextoInterno_();
  if(typeof Calendar==='undefined'||!Calendar.Events)throw Error('Ative o serviço Google Calendar API (Calendar v3).');
  var c=calendarioProfissionalVD_();
  if(String(c.getName()).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()!=='v dias agenda profissional'||c.getTimeZone()!==VD419_TZ)throw Error('Agenda profissional ou fuso divergente. Nenhuma alteração efetuada.');
  return c.getId();
}
function vd419Meia_(d){return Utilities.parseDate(d+' 00:00',VD419_TZ,'yyyy-MM-dd HH:mm').toISOString();}
function vd419Lista_(id,a,b,publicados){
  var opt={timeMin:vd419Meia_(a),timeMax:vd419Meia_(deslocarVD95_(b,1)),singleEvents:true,showDeleted:false,timeZone:VD419_TZ,maxResults:250},out=[],pages=0;
  if(publicados)opt.privateExtendedProperty='vdias419Publicado=1';
  do{if(++pages>40)throw Error('Muitos eventos no período. Reduza o intervalo.');var r=Calendar.Events.list(id,opt);out=out.concat(r.items||[]);opt.pageToken=r.nextPageToken;}while(opt.pageToken);
  return out.filter(function(e){return e.status!=='cancelled';});
}
// R4.8.20: the marker alone is not proof of a duplicate.
function vd420ChaveEspelho_(e){
  if(!e.start||!e.start.dateTime||!e.end||!e.end.dateTime||e.recurringEventId)return '';
  var m=/^VDIAS_SYNC_945:([^\r\n]+\|\d{4}-\d{2}-\d{2})$/.exec(String(e.description||''));
  return m&&VD834_data_(m[1].slice(-10))?m[1]:'';
}
function vd420DiaGerado_(e){
  return !!(e.start&&e.start.date&&e.end&&e.end.date===deslocarVD95_(e.start.date,1)&&String(e.description||'')==='VDIAS_DIA_483:'+e.start.date&&/^V\.DIAS — /.test(String(e.summary||''))&&!e.recurringEventId);
}
function vd419Legado_(e){return !!vd420ChaveEspelho_(e)||vd420DiaGerado_(e);}
// Remove only an exact technical marker from a direct event when saving it.
function vd420MarcadorTecnico_(e){return !vd419Legado_(e)&&/^VDIAS_(?:SYNC_945:[^\r\n]+|DIA_483:\d{4}-\d{2}-\d{2})$/.test(String(e.description||''));}
function vd420AtivoEspelho_(x){return x&&!['Cancelado','Excluído'].includes(x.status);}
function vd420ChaveInterna_(x){return String(x.chave||x.id+'|'+x.data);}
function vd420Vinculo_(e,registros,ajustes){
  var chave=vd420ChaveEspelho_(e);if(!chave)return {vinculado:false,duplicado:false};
  var x=ajustes.find(function(x){return vd420ChaveInterna_(x)===chave;})||registros.find(function(x){return vd420ChaveInterna_(x)===chave;});
  if(!vd420AtivoEspelho_(x))return {vinculado:false,duplicado:false};
  var ini=Utilities.formatDate(new Date(e.start.dateTime),VD419_TZ,'yyyy-MM-dd HH:mm'),fim=Utilities.formatDate(new Date(e.end.dateTime),VD419_TZ,'yyyy-MM-dd HH:mm');
  return {vinculado:true,duplicado:ini===x.data+' '+x.hora&&fim===x.data+' '+x.fim&&String(e.summary||'')==='V.DIAS — '+x.nome};
}
function vd420VinculoAtual_(e){
  var chave=vd420ChaveEspelho_(e);if(!chave)return {vinculado:false,duplicado:false};
  var origem=chave.slice(-10),r=agendaVD93_({inicio:origem,fim:origem},[]);
  if(!r.ok||r.avisos)throw Error('Não foi possível conferir o vínculo com os atendimentos. Nenhum evento alterado.');
  return vd420Vinculo_(e,r.eventos,lerAjustesVD93_());
}
function vd420RemoverEspelhoAvulso_(x){
  if(x.codigo||x.status!=='Excluído')throw Error('Registro não autorizado para exclusão.');
  var id=vd419Cal_(),chave=vd420ChaveInterna_(x),eventos=vd419Lista_(id,x.data,x.data,false);
  eventos.forEach(function(e){
    if(vd420ChaveEspelho_(e)!==chave)return;
    if(String(e.summary||'')!=='V.DIAS — '+x.nome||!vd419Info_(e).excluivel)throw Error('Cópia antiga divergente ou com convidados. Confira no Google.');
    Calendar.Events.remove(id,e.id,{sendUpdates:'none'});
  });
}
function vd419AvisoEvento_(e){
  var p=(e.extendedProperties||{}).private||{};if(p.vdias419Publicado!=='1')return null;
  try{var a=JSON.parse(p.vdias419Aviso||'null');return a&&['todos','presencial','consultoria','especificos'].includes(a.publico)&&VD834_data_(a.inicio)&&typeof a.texto==='string'&&a.texto.length<=220&&Array.isArray(a.alunos)?a:null;}catch(_){return null;}
}
function vd419Info_(e){
  var inteiro=!!e.start.date,ini=inteiro?e.start.date:Utilities.formatDate(new Date(e.start.dateTime),VD419_TZ,'yyyy-MM-dd'),fim=inteiro?deslocarVD95_(e.end.date,-1):Utilities.formatDate(new Date(Date.parse(e.end.dateTime)-1),VD419_TZ,'yyyy-MM-dd');
  var h1=inteiro?'':Utilities.formatDate(new Date(e.start.dateTime),VD419_TZ,'HH:mm'),h2=inteiro?'':Utilities.formatDate(new Date(e.end.dateTime),VD419_TZ,'HH:mm');
  return {id:e.id,etag:e.etag||'',nome:e.summary||'Compromisso sem título',local:e.location||'',inicio:ini,fim:fim,diaInteiro:inteiro,horaInicio:h1,horaFim:h2,dataTermino:inteiro?fim:Utilities.formatDate(new Date(e.end.dateTime),VD419_TZ,'yyyy-MM-dd'),aviso485:vd419AvisoEvento_(e),recorrente:!!e.recurringEventId,editavel:(!e.eventType||e.eventType==='default')&&!e.locked&&!(e.attendees||[]).length,excluivel:(!e.eventType||e.eventType==='default')&&!(e.attendees||[]).length};
}
function vd418AgendaDireta_(d){
  var a=String(d.inicio||''),b=String(d.fim||'');if(!VD834_data_(a)||!VD834_data_(b)||b<a||Date.parse(b)-Date.parse(a)>30*86400000)throw Error('Escolha intervalo de até 31 dias.');
  var all=vd419Lista_(vd419Cal_(),a,b,false),lista=[],duplicados=0,registros=[],ajustes=[],vinculosOk=true;
  if(all.some(vd420ChaveEspelho_))try{var r=agendaVD93_({inicio:a,fim:b},[]);if(!r.ok||r.avisos)throw Error('Atendimentos indisponíveis');registros=r.eventos;ajustes=lerAjustesVD93_();}catch(_){vinculosOk=false;}
  all.forEach(function(e){
    var info=vd419Info_(e),chave=vd420ChaveEspelho_(e),gerado=vd420DiaGerado_(e);
    if(chave){
      var v=vinculosOk?vd420Vinculo_(e,registros,ajustes):{vinculado:true,duplicado:false};
      if(v.duplicado)duplicados++;
      info.chaveEspelho=chave;info.duplicado=v.duplicado;
      // An unmatched legacy copy must be shown; it is never silently discarded.
      info.editavel=false;info.avisoPermitido=false;
      info.excluivel=info.excluivel&&!v.vinculado&&vinculosOk;
      info.origemLegada=v.vinculado?'Vinculado a atendimento — gerencie pelo registro original.':'Cópia antiga sem correspondência neste período.';
    }else if(gerado){info.editavel=false;info.excluivel=false;info.avisoPermitido=false;info.origemLegada='Data gerada pelo calendário antigo — altere na configuração de datas.';}
    else info.avisoPermitido=true;
    lista.push(info);
  });
  lista.sort(function(x,y){return (x.inicio+x.horaInicio).localeCompare(y.inicio+y.horaInicio)||x.nome.localeCompare(y.nome);});return {ok:true,nome:'V.DIAS — Agenda Profissional',eventos:lista,consultados:all.length,gerenciados:duplicados,vinculosOk:vinculosOk};
}
function vd419Datas_(d){
  var a=String(d.inicio||''),b=String(d.fim||'');if(!VD834_data_(a)||!VD834_data_(b)||b<a||Date.parse(b)-Date.parse(a)>366*86400000)throw Error('Informe um período válido de até 367 dias.');
  if(d.diaInteiro===true)return {start:{date:a},end:{date:deslocarVD95_(b,1)}};
  var h=String(d.horaInicio||''),j=String(d.horaFim||'');if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(h)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(j)||a+h>=b+j)throw Error('O término deve ser posterior ao início.');
  return {start:{dateTime:Utilities.parseDate(a+' '+h,VD419_TZ,'yyyy-MM-dd HH:mm').toISOString(),timeZone:VD419_TZ},end:{dateTime:Utilities.parseDate(b+' '+j,VD419_TZ,'yyyy-MM-dd HH:mm').toISOString(),timeZone:VD419_TZ}};
}
function vd419Props_(a,ini){
  var v=vd485Aviso_(a,ini),s=v?JSON.stringify(v):'';if(Utilities.newBlob(s).getBytes().length>1000)throw Error('Aviso muito grande para o Google. Reduza a mensagem ou o número de alunos selecionados.');
  return {vdias419Publicado:v?'1':'0',vdias419Aviso:s};
}
function vd419Operar_(d,lockExterno){
  var id=vd419Cal_(),op=String(d.op||''),lock=lockExterno?null:LockService.getScriptLock();if(lock&&!lock.tryLock(10000))throw Error('Agenda ocupada. Tente novamente.');
  try{
    if(!['novo','editar','aviso','excluir'].includes(op))throw Error('Operação inválida.');
    var e=null, info=null;
    if(op!=='novo'){
      if(!/^[a-zA-Z0-9_-]{1,1024}$/.test(String(d.id||'')))throw Error('Identificador inválido.');
      e=Calendar.Events.get(id,d.id);if(!e||e.status==='cancelled')throw Error('Evento indisponível. Atualize a agenda.');
      info=vd419Info_(e);if(d.etag!==info.etag)throw Error('O compromisso mudou no Google. Atualize antes de salvar.');
      if(vd420DiaGerado_(e))throw Error('Data gerada pelo calendário antigo. Altere na configuração de datas.');
      if(vd420ChaveEspelho_(e)&&(op!=='excluir'||vd420VinculoAtual_(e).vinculado))throw Error('Compromisso vinculado ao sistema antigo. Gerencie o registro de atendimento original.');
      if(op==='excluir'&&!info.excluivel)throw Error('Evento com convidados ou tipo especial. Exclua diretamente no Google Agenda.');
      if(op==='editar'&&!info.editavel)throw Error('Este evento deve ser alterado no Google Agenda.');
    }
    if(op==='excluir'){Calendar.Events.remove(id,e.id,{sendUpdates:'none'});return {ok:true};}
    if(op==='aviso'){
      var meta=vd419Props_(d.aviso485,info.inicio),patch={extendedProperties:{private:meta}};if(vd420MarcadorTecnico_(e)&&info.editavel)patch.description='';var atualizado=Calendar.Events.patch(patch,id,e.id);return {ok:true,evento:vd419Info_(atualizado)};
    }
    if(op==='editar'&&d.parcial426===true){var patch={};if(d.local){if(String(d.local).length>120)throw Error('Local inválido.');patch.location=String(d.local);}if(d.hora||d.duracao){if(info.diaInteiro||info.inicio!==info.dataTermino)throw Error('Evento de dia inteiro ou vários dias: edite individualmente.');var h=String(d.hora||info.horaInicio),dur=d.duracao?Number(d.duracao):(Date.parse(e.end.dateTime)-Date.parse(e.start.dateTime))/60000;if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(h)||!Number.isInteger(dur)||dur<15||dur>180)throw Error('Horário ou duração inválido.');var m=horarioEmMinutosVD(h)+dur;if(m>=1440)throw Error('Horário ultrapassa o dia.');Object.assign(patch,vd419Datas_({inicio:info.inicio,fim:info.inicio,horaInicio:h,horaFim:('0'+Math.floor(m/60)).slice(-2)+':'+('0'+m%60).slice(-2)}));var ini=Date.parse(patch.start.dateTime),fim=Date.parse(patch.end.dateTime);var internos=agendaVD93_({inicio:info.inicio,fim:info.inicio});if(!internos.ok||internos.avisos)throw Error('Agenda interna indisponível.');if(internos.eventos.some(function(x){return !['Cancelado','Excluído','Falta'].includes(x.status)&&h<x.fim&&('0'+Math.floor(m/60)).slice(-2)+':'+('0'+m%60).slice(-2)>x.hora;}))throw Error('Conflito interno.');if(vd419Lista_(id,info.inicio,info.inicio,false).some(function(x){return x.id!==e.id&&!vd419Legado_(x)&&x.transparency!=='transparent'&&ini<Date.parse(x.end.dateTime||vd419Meia_(x.end.date))&&fim>Date.parse(x.start.dateTime||vd419Meia_(x.start.date));}))throw Error('Conflito Google.');}if(!Object.keys(patch).length)throw Error('Informe uma alteração.');return {ok:true,evento:vd419Info_(Calendar.Events.patch(patch,id,e.id,{sendUpdates:'none'}))};}
    if(op==='editar'&&d.somenteLocal422===true){var loc=String(d.local||'').trim();if(!loc||loc.length>120)throw Error('Local inválido.');return {ok:true,evento:vd419Info_(Calendar.Events.patch({location:loc},id,e.id,{sendUpdates:'none'}))};}
    var body=vd419Datas_(d),nome=String(d.nome||'').trim(),local=String(d.local||'').trim();if(!nome||nome.length>120||local.length>120)throw Error('Informe nome e local válidos (até 120 caracteres).');
    body.summary=nome;body.location=local;body.extendedProperties={private:vd419Props_(d.aviso485,String(d.inicio))};
    if(op==='novo'){
      var req=String(d.req||'');if(!/^[a-f0-9]{32}$/.test(req))throw Error('Identificador de cadastro inválido. Reabra o formulário.');
      body.id='vdias'+req;body.extendedProperties.private.vdias419Req=req;body.reminders={useDefault:false,overrides:[{method:'popup',minutes:30}]};
      var atualizado;try{atualizado=Calendar.Events.insert(body,id,{sendUpdates:'none'});}catch(err){var existente;try{existente=Calendar.Events.get(id,body.id);}catch(_){throw err;}if(!existente||existente.status==='cancelled'||(existente.extendedProperties?.private||{}).vdias419Req!==req)throw err;atualizado=existente;}
    }else {if(vd420MarcadorTecnico_(e))body.description='';atualizado=Calendar.Events.patch(body,id,e.id,{sendUpdates:'none'});}
    return {ok:true,evento:vd419Info_(atualizado)};
  }finally{if(lock)lock.releaseLock();}
}
// R4.8.21: lista atual de publicações do calendário profissional, sem cópias locais.
function vd421EventosPublicados_(){
  var h=vd1462Hoje_(),limite=(Number(h.slice(0,4))+1)+'-12-31';
  return vd419Lista_(vd419Cal_(),h,limite,true).filter(function(e){
    return e&&e.status!=='cancelled'&&e.start&&e.end&&!vd419Legado_(e)&&!!vd419AvisoEvento_(e);
  }).map(vd419Info_).filter(function(e){return e.aviso485&&e.fim>=h;});
}
function vd421Publicados_(){
  return {ok:true,eventos:vd421EventosPublicados_().sort(function(a,b){return (a.inicio+a.horaInicio).localeCompare(b.inicio+b.horaInicio);}),ate:(Number(vd1462Hoje_().slice(0,4))+1)+'-12-31'};
}
function vd419AvisosAluno_(aluno,ano){
  if(!vd4Ativo_(aluno))return [];
  var h=vd1462Hoje_(),cod=normCodigo(aluno.codigo),tipo=texto(aluno.tipo).toLowerCase();
  return vd421EventosPublicados_().filter(function(e){var a=e.aviso485;return a&&a.inicio<=h&&h<=e.fim&&(!ano||(e.inicio<=ano+'-12-31'&&e.fim>=ano+'-01-01'))&&(a.publico==='todos'||(['presencial','consultoria'].includes(a.publico)&&a.publico===tipo)||(a.publico==='especificos'&&a.alunos.includes(cod)));}).map(function(e){return {data:e.inicio,dataFim:e.fim,hora:e.horaInicio,fim:e.horaFim,diaInteiro:e.diaInteiro,texto:e.aviso485.texto,tipo:'agenda419-'+vd4Digest_(e.id+'|'+e.inicio+'|'+e.fim+'|'+e.aviso485.texto),titulo:'Aviso do treinador'};});
}

// R4.8.24 — lote de compromissos diretos, com resultado individual.
function vd422Lote_(d){
  if(!Array.isArray(d.itens)||!d.itens.length||d.itens.length>40||!['excluir','editar','aviso'].includes(d.op))throw Error('Selecione de 1 a 40 compromissos.');
  var vistos=new Set();
  d.itens.forEach(function(x){if(!x||!x.id||!x.etag||vistos.has(x.id))throw Error('Seleção inválida ou repetida.');vistos.add(x.id);});
  var resultados=[],lock=LockService.getScriptLock();if(!lock.tryLock(10000))throw Error('Agenda ocupada.');
  try{d.itens.forEach(function(x){try{
    var r=vd419Operar_(Object.assign({},x,{op:d.op}),true);resultados.push({id:x.id,ok:!!r.ok,evento:r.evento||null,erro:r.ok?'':(r.erro||'Operação não concluída')});
  }catch(err){resultados.push({id:x.id,ok:false,erro:mensagem(err)});}});
  return {ok:true,resultados:resultados};}finally{lock.releaseLock();}
}

// R4.8.24: cancelamento de ocorrências futuras, sem apagar contratos ou histórico.
function vd424Previa_(d){
 var a=String(d.inicio||''),b=String(d.fim||''),hoje=vd1462Hoje_();
 if(!VD834_data_(a)||!VD834_data_(b)||a<hoje||b<a||Date.parse(b)-Date.parse(a)>92*86400000)throw Error('Escolha um período futuro de até 93 dias.');
 var agora=Utilities.formatDate(new Date(),VD419_TZ,'yyyy-MM-dd HH:mm'),lista=[];
 for(var t=a;t<=b;){var f=deslocarVD95_(t,30);if(f>b)f=b;var r=agendaVD93_({inicio:t,fim:f});if(!r.ok||r.avisos)throw Error('Agenda inconsistente.');
 r.eventos.forEach(function(x){if(x.codigo&&(!d.codigo||normCodigo(x.codigo)===normCodigo(d.codigo))&&x.data+' '+x.hora>agora&&['Agendado','Reagendado','Cancelado'].includes(x.status||'Agendado')&&!x.ocultoAgenda420)lista.push(x);});t=deslocarVD95_(f,1);}
 return {ok:true,eventos:lista};
}
function vd424Cancelar_(d){
 if(!Array.isArray(d.itens)||!d.itens.length||d.itens.length>40)throw Error('Selecione até 40 atendimentos.');
 var lock=LockService.getScriptLock();if(!lock.tryLock(10000))throw Error('Agenda ocupada.');
 try{var atuais=vd424Previa_(d).eventos,map=new Map(atuais.map(function(x){return [vd420ChaveInterna_(x),x];})),vistos=new Set(),resultados=[];
 d.itens.forEach(function(y){var k=String(y.chave||''),x=map.get(k);if(vistos.has(k))throw Error('Seleção repetida.');vistos.add(k);if(!x||x.rev485!==y.rev485)throw Error('Atendimento alterado ou protegido. Atualize a prévia.');});
 d.itens.forEach(function(y){var x=map.get(y.chave);try{x.chave=y.chave;x.status='Cancelado';x.ocultoAgenda420=true;delete x.aviso485;x.rev485=Utilities.getUuid();salvarAjusteVD93_(x);resultados.push({id:y.chave,ok:true});}catch(e){resultados.push({id:y.chave,ok:false,erro:mensagem(e)});}});SpreadsheetApp.flush();return {ok:true,resultados:resultados};
 }finally{lock.releaseLock();}
}

// R4.8.26 — seleção unificada, edição e cancelamento de ocorrências.
function vd426Previa_(d){
 var a=String(d.inicio||''),b=String(d.fim||'');
 if(!VD834_data_(a)||!VD834_data_(b)||b<a||Date.parse(b)-Date.parse(a)>92*86400000)throw Error('Período inválido: até 93 dias.');
 var agora=Utilities.formatDate(new Date(),VD419_TZ,'yyyy-MM-dd HH:mm'),internos=[],google=[],avisos=0;
 for(var t=a;t<=b;){var f=deslocarVD95_(t,30);if(f>b)f=b;var r=agendaVD93_({inicio:t,fim:f});if(!r.ok)throw Error(r.erro);avisos+=r.avisos||0;internos=internos.concat(r.eventos);t=deslocarVD95_(f,1);}
 var erroGoogle='';try{for(var t=a;t<=b;){var f=deslocarVD95_(t,30);if(f>b)f=b;google=google.concat(vd418AgendaDireta_({inicio:t,fim:f}).eventos);t=deslocarVD95_(f,1);}}catch(e){erroGoogle=mensagem(e);google=[];}
 var vistos=new Set();return {ok:true,avisos:avisos,erroGoogle:erroGoogle,eventos:internos.filter(function(x){return x.data+' '+x.hora>agora&&!x.ocultoAgenda420&&['Agendado','Reagendado','Avulso'].includes(x.status||'Agendado');}).map(function(x){return Object.assign({},x,{tipo426:'interno',chave:vd420ChaveInterna_(x)});}).concat(google.filter(function(x){if(vistos.has(x.id)||!x.excluivel||(x.fim&&x.fim<agora.slice(0,10)))return false;vistos.add(x.id);return true;}).map(function(x){return Object.assign({},x,{tipo426:'google'});} ))};
}
function vd426Gravar_(xs){
 var sh=planilha().getSheetByName('AgendaOcorrencias');if(!sh){sh=planilha().insertSheet('AgendaOcorrencias');sh.appendRow(['Chave','Registro_JSON']);sh.setFrozenRows(1);}
 var n=sh.getLastRow(),rows=n>1?sh.getRange(2,1,n-1,2).getValues():[],map=new Map(rows.map(function(r,j){return [r[0],j];}));
 var mudancas=[];xs.forEach(function(x){var j=map.get(x.chave),r=[x.chave,JSON.stringify(x)];if(j===undefined){j=rows.length;map.set(x.chave,j);rows.push(r);}mudancas.push({j:j,r:r});});
 if(rows.length+1>sh.getMaxRows())sh.insertRowsAfter(sh.getMaxRows(),rows.length+1-sh.getMaxRows());
 mudancas.sort(function(a,b){return a.j-b.j;});for(var k=0;k<mudancas.length;){var j=k+1;while(j<mudancas.length&&mudancas[j].j===mudancas[j-1].j+1)j++;sh.getRange(mudancas[k].j+2,1,j-k,2).setValues(mudancas.slice(k,j).map(function(x){return x.r;}));k=j;}
}
function vd426Interno_(d){
 if(!Array.isArray(d.itens)||!d.itens.length||d.itens.length>40||!['excluir','editar'].includes(d.op))throw Error('Seleção inválida.');
 var lock=LockService.getScriptLock();if(!lock.tryLock(10000))throw Error('Agenda ocupada.');
 try{var a=String(d.inicio),b=String(d.fim),agora=Utilities.formatDate(new Date(),VD419_TZ,'yyyy-MM-dd HH:mm'),todos=[],vistos=new Set();
 if(!VD834_data_(a)||!VD834_data_(b)||b<a||Date.parse(b)-Date.parse(a)>92*86400000)throw Error('Período inválido.');
 for(var t=a;t<=b;){var f=deslocarVD95_(t,30);if(f>b)f=b;var r=agendaVD93_({inicio:t,fim:f});if(!r.ok)throw Error(r.erro);if(d.op==='editar'&&r.avisos)throw Error('Revise horários inválidos antes de editar.');todos=todos.concat(r.eventos);t=deslocarVD95_(f,1);}
 var map=new Map(todos.map(function(x){return [vd420ChaveInterna_(x),x];}));
 var xs=d.itens.map(function(y){var x=map.get(y.chave);if(!x||vistos.has(y.chave)||x.rev485!==y.rev485||x.data+' '+x.hora<=agora||x.ocultoAgenda420||!['Agendado','Reagendado','Avulso'].includes(x.status||'Agendado'))throw Error('Registro alterado ou protegido. Atualize a lista.');vistos.add(y.chave);return Object.assign({},x,{chave:y.chave});});
 xs.forEach(function(x){if(d.op==='excluir'){x.status=x.codigo?'Cancelado':'Excluído';x.ocultoAgenda420=true;delete x.aviso485;}else{var h=String(d.hora||x.hora),dur=d.duracao===''||d.duracao==null?Number(x.duracao):Number(d.duracao),loc=String(d.local||x.academia).trim();if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(h)||!Number.isInteger(dur)||dur<15||dur>180||!loc||loc.length>120)throw Error('Horário, duração ou local inválido.');var m=horarioEmMinutosVD(h)+dur;if(m>=1440||x.data+' '+h<=agora)throw Error('Horário fora do dia ou passado.');x.hora=h;x.duracao=dur;x.fim=('0'+Math.floor(m/60)).slice(-2)+':'+('0'+m%60).slice(-2);x.academia=loc;x.status=x.codigo?'Reagendado':'Avulso';}x.rev485=Utilities.getUuid();});
 if(d.op==='editar'){var outros=todos.filter(function(x){return !vistos.has(vd420ChaveInterna_(x))&&!['Cancelado','Excluído','Falta'].includes(x.status);});var externos=vd419Lista_(vd419Cal_(),a,b,false).filter(function(e){return !vd420DiaGerado_(e)&&!vd420Vinculo_(e,todos,[]).duplicado&&e.transparency!=='transparent';});xs.forEach(function(x,j){if(outros.concat(xs.slice(0,j)).some(function(y){return x.data===y.data&&x.hora<y.fim&&x.fim>y.hora;}))throw Error('Conflito interno: '+x.nome+' '+x.data);var ini=Utilities.parseDate(x.data+' '+x.hora,VD419_TZ,'yyyy-MM-dd HH:mm').getTime(),fim=ini+x.duracao*60000;if(externos.some(function(e){return ini<Date.parse(e.end.dateTime||vd419Meia_(e.end.date))&&fim>Date.parse(e.start.dateTime||vd419Meia_(e.start.date));}))throw Error('Conflito Google: '+x.nome+' '+x.data);});}
 vd426Gravar_(xs);SpreadsheetApp.flush();var pendencias=vd427Espelhos_(xs,a,b);return {ok:true,total:xs.length,pendencias:pendencias};
 }finally{lock.releaseLock();}
}

// R4.8.27 — reconcile existing mirrors only, never create an unverified event.
function vd427Espelhos_(xs,a,b){
 var erros=[];try{var id=vd419Cal_(),map=new Map(xs.map(function(x){return [x.chave,x];})),eventos=vd419Lista_(id,a,b,false);eventos.forEach(function(e){var x=map.get(vd420ChaveEspelho_(e));if(!x)return;try{if(String(e.summary||'')!=='V.DIAS — '+x.nome||!vd419Info_(e).editavel)throw Error('Espelho divergente ou protegido.');if(['Cancelado','Excluído'].includes(x.status)){Calendar.Events.remove(id,e.id,{sendUpdates:'none'});}else{var datas=vd419Datas_({inicio:x.data,fim:x.data,horaInicio:x.hora,horaFim:x.fim});Calendar.Events.patch(Object.assign(datas,{location:x.academia}),id,e.id,{sendUpdates:'none'});}}catch(err){erros.push(x.nome+' '+x.data+': '+mensagem(err));}});}catch(err){erros.push(mensagem(err));}return erros;
}

// VD39 — generic atlas (no student data) and optional postural JSON.
function obterCorpo2DVD39(sexo,tipo){
 if(['M','F'].indexOf(sexo)<0||['magro','medio','sobrepeso','obeso','atletico','fisiculturista'].indexOf(tipo)<0)throw Error('Modelo inválido.');
 var a=JSON.parse(HtmlService.createHtmlOutputFromFile('VDIAS_Corpo2D_'+sexo+'_'+tipo).getContent());
 if(a.version!==39||a.sex!==sexo||a.type!==tipo||!a.views||a.views.length!==4)throw Error('Atlas inválido.');
 return a;
}
function vd39ValidatePostura_(p){
 if(p==null||p==='')return '';
 if(typeof p==='string'){if(p.length>3000)throw Error('Postura inválida.');try{p=JSON.parse(p);}catch(e){throw Error('Postura inválida.');}}
 if(!p||typeof p!=='object'||Array.isArray(p))throw Error('Postura inválida.');
 var bounds={cabeca:[0,3],toracica:[-1,3],lombar:[-1,3],pelve:[-1,3],ombros:[0,3],ombroGrau:[0,3],pelveGrau:[0,3],cabecaGrau:[0,3],escolioseGrau:[0,3],joelhos:[-3,3]};
 var sides=['ombroLado','pelveLado','cabecaLado','escolioseLado'],o={};
 Object.keys(p).forEach(function(k){var v=p[k];if(Object.prototype.hasOwnProperty.call(bounds,k)){if(typeof v!=='number'||!Number.isInteger(v)||v<bounds[k][0]||v>bounds[k][1])throw Error('Grau postural inválido: '+k);o[k]=v;}
 else if(sides.indexOf(k)>=0){if(['','D','E'].indexOf(v)<0)throw Error('Lado inválido.');o[k]=v;}
 else if(k==='escolioseRegiao'){if(['','T','L'].indexOf(v)<0)throw Error('Região inválida.');o[k]=v;}
 else if(k==='guias'){if(typeof v!=='boolean')throw Error('Guias inválidas.');o[k]=v;}else throw Error('Campo postural inválido.');});
 ['ombro','pelve','cabeca','escoliose'].forEach(function(k){if(!o[k+'Lado']||(k==='escoliose'&&!o.escolioseRegiao))o[k+'Grau']=0;});
 return JSON.stringify(o);
}
function vd39PostColumn_(sh){
 if(sh.getMaxColumns()<40)sh.insertColumnsAfter(sh.getMaxColumns(),40-sh.getMaxColumns());
 var h=sh.getRange(1,40),name=h.getValue();
 if(name&&name!=='postura')throw Error('Coluna 40 ocupada. Não altere os dados existentes.');
 if(!name){if(sh.getLastRow()>1&&sh.getRange(2,40,sh.getLastRow()-1,1).getValues().some(function(r){return r[0]!==''&&r[0]!=null;}))throw Error('Coluna 40 contém dados sem cabeçalho.');h.setValue('postura');}
}

// R4.8.45 RC2 — remove o plano alimentar do aluno excluído. Chamar com a trava ativa e antes de apagar o OWNER.
function vd45ApagarDieta_(codigo){
  var owner=PropertiesService.getScriptProperties().getProperty('VD4:OWNER:'+normCodigo(codigo));
  if(!owner)return 0;
  var sh=planilha().getSheetByName('VD_Dietas');
  if(!sh)return 0;
  if(sh.getRange(1,1).getValue()!=='VD_DIETA_V1')throw Error('Confira a aba VD_Dietas.');
  var n=sh.getLastRow(),total=0,chave='D-'+vd4Digest_(String(owner));
  if(n<2)return 0;
  var ids=sh.getRange(2,1,n-1,1).getValues();
  for(var i=ids.length-1;i>=0;i--)if(ids[i][0]===chave){sh.deleteRow(i+2);total++;}
  return total;
}

// R4.8.45 — dados vinculados ao titular da sessão. Nunca receber binários.
function vd44Dieta_(d,coach){
  if(coach){
    exigirTreinador(d.pin);
    if(d.op && d.op!=='ler')throw Error('Acesso somente para leitura.');
  }else exigirAcessoAluno(d.codigo);
  var op=coach?'ler':d.op, lock=LockService.getScriptLock();
  lock.waitLock(10000);
  try{
    var codigo=normCodigo(d.codigo),props=PropertiesService.getScriptProperties();
    var owner=props.getProperty('VD4:OWNER:'+codigo);
    var aluno=coach?acharAluno_(codigo):exigirAcessoAluno(codigo);
    if(!codigo||!aluno||normCodigo(aluno.codigo)!==codigo)throw Error('Aluno não encontrado.');
    if(!coach){
      var s=vd4LerSessao_(d.tokenAluno);
      if(!s||!owner||s.owner!==owner||s.owner!==vd4SessaoAtual_.owner||s.codigo!==codigo)throw Error('Entre novamente.');
    }
    var vazio={rev:'',texto:'',dias:{}};
    function resposta(p){
      return coach?{ok:true,codigo:String(d.codigo),nome:String(aluno.nome||''),plano:{texto:p.texto,dias:p.dias}}:{ok:true,plano:p};
    }
    if(!owner)return resposta(vazio);
    var chave='D-'+vd4Digest_(String(owner)), ss=planilha(), sh=ss.getSheetByName('VD_Dietas');
    var row=0;
    if(sh){
      if(sh.getRange(1,1).getValue()!=='VD_DIETA_V1')throw Error('Confira a aba VD_Dietas com o administrador.');
      var n=sh.getLastRow();
      if(n>1)sh.getRange(2,1,n-1,1).getValues().forEach(function(a,i){if(a[0]===chave){if(row)throw Error('Planos duplicados. Solicite revisão.');row=i+2;}});
    }
    var pair=row?sh.getRange(row,1,1,2).getValues()[0]:null;
    if(pair&&pair[0]!==chave)throw Error('Registro alterado. Tente novamente.');
    var p=pair?JSON.parse(pair[1]):vazio;
    if(op==='ler')return resposta(p);
    if(p.rev!==d.rev)throw Error('Plano alterado em outra sessão. Reabra a dieta para atualizar.');
    if(op==='apagar'){
      if(row)sh.deleteRow(row);
      SpreadsheetApp.flush();return {ok:true,plano:vazio};
    }
    if(op==='salvar'){
      if(typeof d.texto==='string')d.texto=d.texto.replace(/\r\n?/g,'\n').split(/^---$/m).map(function(v){return v.trim();}).filter(Boolean).join('\n---\n');
      if(typeof d.texto!=='string'||!d.texto.trim()||d.texto.length>30000||d.texto.split(/^---$/m).length>60)throw Error('Revise o texto. Limite de 30.000 caracteres e 60 blocos.');
      p={texto:d.texto.trim(),dias:d.texto.trim()===p.texto?p.dias:{}};
    }else if(op==='marcar'){
      if(typeof d.dia!=='string'||!p.texto||!/^20\d\d-\d\d-\d\d$/.test(d.dia)||!Number.isInteger(d.indice)||d.indice<0||d.indice>=p.texto.split(/^---$/m).length)throw Error('Marcação inválida.');
      var date=new Date(d.dia+'T12:00:00Z');
      if(!isFinite(date.getTime())||date.toISOString().slice(0,10)!==d.dia)throw Error('Data inválida.');
      var itens=p.dias[d.dia]||[], j=itens.indexOf(d.indice);
      if(j<0)itens.push(d.indice);else itens.splice(j,1);
      p.dias[d.dia]=itens;
      Object.keys(p.dias).sort().slice(0,-30).forEach(function(k){delete p.dias[k];});
    }else throw Error('Operação inválida.');
    p.rev=Utilities.getUuid();
    var payload=JSON.stringify(p);
    if(payload.length>48000)throw Error('Texto muito longo. Reduza antes de salvar.');
    if(!sh){sh=ss.insertSheet('VD_Dietas');sh.getRange(1,1,1,2).setValues([['VD_DIETA_V1','Plano e marcações']]);}
    sh.getRange(row||sh.getLastRow()+1,1,1,2).setValues([[chave,payload]]);
    SpreadsheetApp.flush();return {ok:true,plano:p};
  }finally{lock.releaseLock();}
}
