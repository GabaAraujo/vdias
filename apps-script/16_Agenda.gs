/**
 * V.DIAS — agenda
 * Arquivo: 16_Agenda.gs
 * Funções movidas do dump R4.8.45-RC2 sem reescrever o corpo.
 */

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
