(function (root) {
  var PIN_TESTE = 'TESTE';
  var SESSAO_KEY = 'vdias:teste:sessao';
  var TOTAL_TESTE = 120;
  var PRESC = [{
    posicao: 'T1',
    alternativas: [],
    semana: 1,
    sessao: 'A',
    ordem: 1,
    exercicio: 'Agachamento livre',
    series: 3,
    reps: '10',
    carga: 20,
    rpe: 7,
    descanso: '60s',
    obs: 'Exercício fictício do ambiente de teste.',
    dica: 'Execute o movimento de forma controlada, priorizando a técnica sobre a carga.'
  }];

  function agora() { return Date.now(); }
  function codigoNorm(v) { return String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function alunoFicticio(n) {
    var codigo = n === 1 ? 'VD-TESTE01' : 'VD-TESTE' + pad2(n);
    var status = n % 23 === 0 ? 'Encerrado' : (n % 17 === 0 ? 'Pausado' : 'Ativo');
    return {
      codigo: codigo,
      nome: n === 1 ? 'Aluno Teste' : 'Aluno Teste ' + pad2(n),
      whatsapp: '',
      objetivo: 'Ambiente de teste',
      nivel: n % 5 === 0 ? 'Intermediário' : 'Iniciante',
      freq: String((n % 3) + 2),
      status: status,
      inicio: '27/12/2026',
      obs: 'Cadastro fictício. Não é aluno real.',
      email: '',
      teste463: true,
      emailVerificado: false,
      tipo: n % 3 === 0 ? 'Presencial' : 'Consultoria'
    };
  }
  function listarAlunosTeste() {
    var lista = [];
    for (var i = 1; i <= TOTAL_TESTE; i++) lista.push(alunoFicticio(i));
    return lista;
  }
  function acharAlunoTeste(codigo) {
    var alvo = codigoNorm(codigo);
    var lista = listarAlunosTeste();
    for (var i = 0; i < lista.length; i++) {
      if (codigoNorm(lista[i].codigo) === alvo) return lista[i];
    }
    return null;
  }
  var ALUNO = alunoFicticio(1);

  function lerSessao() {
    try { return JSON.parse(root.localStorage.getItem(SESSAO_KEY) || 'null'); } catch (_) { return null; }
  }
  function gravarSessao(sessao) {
    try {
      if (!sessao) root.localStorage.removeItem(SESSAO_KEY);
      else root.localStorage.setItem(SESSAO_KEY, JSON.stringify(sessao));
    } catch (_) {}
  }
  function sessaoValida(token) {
    var s = lerSessao();
    return !!(s && token && s.token === token && s.exp > agora());
  }
  function novaSessao() {
    var sessao = {
      token: 'teste-' + agora().toString(36) + '-' + Math.random().toString(36).slice(2, 10),
      owner: 'teste-owner',
      exp: agora() + 7 * 24 * 60 * 60 * 1000,
      codigo: ALUNO.codigo
    };
    gravarSessao(sessao);
    return sessao;
  }
  function entradaAluno() {
    var sessao = novaSessao();
    return {
      ok: true,
      aluno: { codigo: ALUNO.codigo, nome: ALUNO.nome },
      prescricao: PRESC,
      progresso: [],
      ultimas: {},
      aceite: { aceito: true, dataHora: null, versao: 'teste' },
      sessaoAluno: { token: sessao.token, owner: sessao.owner, exp: sessao.exp },
      agoraServidor: agora(),
      checkinDia: ''
    };
  }
  function pinOk(pin) { return String(pin || '') === PIN_TESTE; }
  function paginaAlunos(dados) {
    var lista = listarAlunosTeste();
    var busca = String(dados.busca || '').trim().toLowerCase();
    var tipo = String(dados.tipo || '').trim().toLowerCase();
    if (busca) {
      lista = lista.filter(function (a) {
        return String(a.nome).toLowerCase().indexOf(busca) >= 0 || String(a.codigo).toLowerCase().indexOf(busca) >= 0;
      });
    }
    if (tipo) {
      lista = lista.filter(function (a) { return String(a.tipo).toLowerCase() === tipo; });
    }
    var total = lista.length;
    var limite = Number(dados.limite);
    var pagina = Number(dados.pagina);
    if (limite > 0) {
      if (!(pagina > 0)) pagina = 1;
      var inicio = (pagina - 1) * limite;
      lista = lista.slice(inicio, inicio + limite);
    } else {
      pagina = 1;
      limite = total;
    }
    return { ok: true, alunos: lista, total: total, pagina: pagina, limite: limite };
  }

  function vdiasApiTeste(dados) {
    var d = dados || {};
    var acao = String(d.action || 'ping');

    if (acao === 'ping' || acao === 'quemSou') {
      return { ok: true, ambiente: 'teste', aluno: ALUNO.codigo, alunosTeste: TOTAL_TESTE };
    }
    if (acao === 'entradaAlunoVD853') {
      if (codigoNorm(d.codigo) !== codigoNorm(ALUNO.codigo)) {
        return { ok: false, erro: 'Código inválido ou cadastro inativo.' };
      }
      return entradaAluno();
    }
    if (acao === 'vd4Retomar') {
      if (!sessaoValida(d.tokenAluno)) return { ok: false, expirada: true, erro: 'Sessão expirada. Entre novamente.' };
      var retomada = entradaAluno();
      retomada.sessaoAluno = lerSessao();
      return retomada;
    }
    if (acao === 'vd4Sair') {
      gravarSessao(null);
      return { ok: true };
    }
    if (acao === 'vd434Hora') {
      if (!sessaoValida(d.tokenAluno)) return { ok: false, expirada: true };
      return { ok: true, agoraServidor: agora() };
    }
    if (acao === 'vd4Diag') return { ok: true };
    if (acao === 'alunos') {
      if (!pinOk(d.pin)) return { ok: false, erro: 'PIN incorreto' };
      return paginaAlunos(d);
    }
    if (acao === 'dashboardTreinador') {
      if (!pinOk(d.pin)) return { ok: false, erro: 'PIN incorreto' };
      var ativos = listarAlunosTeste().filter(function (a) { return a.status === 'Ativo'; }).length;
      return {
        ok: true,
        retencao: { emRisco: 0, semTreinar7: 0, reavaliacoesVencidas: 0 },
        crescimento: { novosMes: TOTAL_TESTE, taxaAdesao: 0 },
        qualidade: { estagnados: 0 },
        capacidade: { alunos: TOTAL_TESTE, ativos: ativos }
      };
    }
    if (acao === 'listarNotificacoes') {
      if (!pinOk(d.pin)) return { ok: false, erro: 'PIN incorreto' };
      return { ok: true, notificacoes: [], naoLidas: 0 };
    }
    if (acao === 'historico') {
      return { ok: true, historico: [], registros: [], itens: [], meta95: { meta: 3, realizados: 0, percentual: 0, faltam: 3, status: 'Em andamento', sequencia: 0, semana: 'Semana de teste', historico: [] } };
    }
    if (acao === 'prescricao' || acao === 'vdPrescricaoCoachV3') {
      var alunoPresc = acharAlunoTeste(d.codigo) || ALUNO;
      return {
        ok: true,
        aluno: { codigo: alunoPresc.codigo, nome: alunoPresc.nome },
        prescricao: alunoPresc.codigo === ALUNO.codigo ? PRESC : []
      };
    }
    if (acao === 'verificarAceite') return { ok: true, aceito: true, dataHora: null };
    if (acao === 'avisosAluno') return { ok: true, avisos: [] };
    if (acao === 'progressoMetaVD95') {
      return {
        ok: true,
        progresso: {
          meta: 3,
          realizados: 0,
          percentual: 0,
          faltam: 3,
          status: 'Em andamento',
          sequencia: 0,
          semana: 'Semana de teste',
          historico: []
        }
      };
    }
    if (acao === 'mensagemDoDia') return { ok: true, mensagem: 'Ambiente de teste. Nenhum dado real.' };
    if (acao === 'perfilVD833') {
      var alunoPerfil = acharAlunoTeste(d.codigo) || ALUNO;
      return { ok: true, perfil: { email: '', whatsapp: '', nome: alunoPerfil.nome, codigo: alunoPerfil.codigo, objetivo: alunoPerfil.objetivo, nivel: alunoPerfil.nivel, freq: alunoPerfil.freq, tipo: alunoPerfil.tipo, status: alunoPerfil.status, inicio: alunoPerfil.inicio } };
    }
    if (acao === 'orientacoesVD833' || acao === 'pagamentosVD834') {
      return { ok: true, itens: [], pix: '' };
    }
    if (acao === 'listarExercicios' || acao === 'listarGerenciamentoExercicios') {
      if (!pinOk(d.pin)) return { ok: false, erro: 'PIN incorreto' };
      return { ok: true, exercicios: [{ nome: PRESC[0].exercicio, grupo: 'Pernas', ativo: true }] };
    }
    if (acao === 'listarGruposMusculares') {
      if (!pinOk(d.pin)) return { ok: false, erro: 'PIN incorreto' };
      return { ok: true, grupos: ['Pernas'] };
    }
    return { ok: false, erro: 'Ainda não disponível no ambiente de teste.' };
  }

  function vdiasApiHttp(dados) {
    // Apenas no Hosting fictício. O worker não tem acesso ao localStorage da janela.
    const worker = root.navigator?.serviceWorker?.controller;
    if (worker?.scriptURL === root.location.origin + '/sw-api-teste.js' &&
        ['entradaAlunoVD853', 'vd4Retomar', 'vd4Sair', 'vd434Hora'].includes(dados?.action)) {
      return Promise.resolve().then(() => vdiasApiTeste(dados));
    }
    return fetch('/api', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dados || {})
    }).then(function (resp) {
      if (!resp.ok) throw new Error('API de teste indisponível');
      return resp.json();
    }).then(function (data) {
      if (!data || typeof data !== 'object') throw new Error('Resposta invalida do servidor');
      return data;
    }).catch(function () {
      return vdiasApiTeste(dados || {});
    });
  }

  root.vdiasApiTeste = vdiasApiTeste;
  root.vdiasApiHttp = vdiasApiHttp;

  if (root.window === root && root.navigator && root.navigator.serviceWorker && root.location && /^https?:$/.test(root.location.protocol)) {
    root.navigator.serviceWorker.register('/sw-api-teste.js').catch(function () {});
  }
})(typeof self !== 'undefined' ? self : this);
