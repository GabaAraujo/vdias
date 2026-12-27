/**
 * V.DIAS — exercicios
 * Arquivo: 11_Exercicios.gs
 * Funções movidas do dump R4.8.45-RC2 sem reescrever o corpo.
 */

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

