/**
 * V.DIAS — prescricao
 * Arquivo: 12_Prescricao.gs
 * Funções movidas do dump R4.8.45-RC2 sem reescrever o corpo.
 */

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

function vd4LinhasPresc_(sh) {
  var n = sh.getLastRow() - 1;
  return n > 0 ? sh.getRange(2,1,n,vd4Coluna_(sh,14,'VDIAS_R4_Posicao',false) ? 14 : 13).getValues() : [];
}

function vd4MetaPresc_(r) {
  if (r[13]) return JSON.parse(r[13]);
  // Identidade determinística das linhas legadas até a primeira edição.
  return {id:'p_' + vd4Digest_(JSON.stringify([normCodigo(r[0]),numero(r[2]),texto(r[3]).toUpperCase(),numero(r[4]),texto(r[5])])), alternativas:[]};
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
function vd47Obs_(obs){
 var head=vdSomenteTecnica_(obs),tag=/^\[Grupo ([A-Z0-9]{1,8})\]$/m.exec(texto(obs));
 return head&&tag?head+'\n'+tag[0]:head;
}
function vd47PlanoItem_(x){
 return x.plano14==null?null:vd141Plano_(x.plano14,numero(x.series),x.obs);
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

