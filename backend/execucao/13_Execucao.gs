/**
 * V.DIAS — execucao
 * Arquivo: 13_Execucao.gs
 * Funções movidas do dump R4.8.45-RC2 sem reescrever o corpo.
 */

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

function vd10Salvar_(d){var lock=LockService.getScriptLock();lock.waitLock(10000);try{if(!acharAluno_(d.codigo))throw new Error('Aluno inexistente.');if(!/^\d{4}-\d{2}-\d{2}$/.test(d.data)||!isFinite(Date.parse(d.data))||new Date(d.data).toISOString().slice(0,10)!==d.data)throw new Error('Data inválida.');if(!(Number(d.peso)>0&&Number(d.altura)>0&&d.percentual_gordura!==''&&Number(d.percentual_gordura)>0&&Number(d.percentual_gordura)<100))throw new Error('Confira peso, altura e gordura.');var r=listarAvaliacoes_(d.codigo);if(!r.ok)return r;if(r.avaliacoes.some(function(a){return vd10Data_(a.data)===vd10Data_(d.data)&&Number(a.peso)===Number(d.peso)&&Number(a.percentual_gordura)===Number(d.percentual_gordura);}))return {ok:false,erro:'Possível avaliação duplicada: mesma data, peso e gordura.'};return salvarAvaliacao_(d);}finally{lock.releaseLock();}}

function vd4LinhasReg_(sh) {
  var n = sh.getLastRow() - 1;
  return n > 0 ? sh.getRange(2,1,n,vd4Coluna_(sh,13,'VDIAS_R4_Execucao',false) ? 13 : 12).getValues() : [];
}

function vd4MetaRegistro_(r) {
  return r[12] ? JSON.parse(r[12]) : {};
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

