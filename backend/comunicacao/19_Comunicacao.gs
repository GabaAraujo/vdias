/**
 * V.DIAS — comunicacao
 * Arquivo: 19_Comunicacao.gs
 * Funções movidas do dump R4.8.45-RC2 sem reescrever o corpo.
 */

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

function jaNotificado(chave) { vd4ExigirContextoInterno_();
  return !!CacheService.getScriptCache().get('lemb:' + chave);
}

function marcarNotificado(chave) { vd4ExigirContextoInterno_();
  CacheService.getScriptCache().put('lemb:' + chave, '1', 21600);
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
