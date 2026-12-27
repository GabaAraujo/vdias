(function () {
  var focoIdx = 0;
  var listaCompleta = false;
  var descansoTick = null;
  var orientacaoPedida = "";

  function $(id) {
    return document.getElementById(id);
  }

  function reduzido() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function saudacao() {
    var h = Number(
      new Intl.DateTimeFormat("pt-BR", {
        hour: "numeric",
        hour12: false,
        timeZone: "America/Sao_Paulo",
      }).format(new Date())
    );
    if (h < 12) return "Bom dia";
    if (h < 18) return "Boa tarde";
    return "Boa noite";
  }

  function dataHoje() {
    return new Intl.DateTimeFormat("pt-BR", {
      weekday: "long",
      day: "numeric",
      month: "short",
      timeZone: "America/Sao_Paulo",
    }).format(new Date());
  }

  function paneAtual() {
    if ($("vd83-workout") && !$("vd83-workout").hidden) return "treino";
    if ($("vd83-mais") && !$("vd83-mais").hidden) return "mais";
    return "hoje";
  }

  function marcarNav() {
    var nav = document.querySelector("#screen-aluno-plano .vd83-nav");
    if (!nav) return;
    var pane = paneAtual();
    nav.querySelectorAll("button").forEach(function (btn) {
      var alvo = btn.getAttribute("data-nav");
      if (alvo === pane) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    });
    document.body.classList.toggle("vd-em-treino", pane === "treino");
  }

  function atualizarSaudacao() {
    var nomeEl = $("plano-aluno-nome");
    var saudEl = $("vd-hoje-saudacao");
    var dataEl = $("vd-hoje-data");
    if (!saudEl) return;
    var nome = (nomeEl && nomeEl.textContent.trim()) || "aluno";
    if (nome === "Aluno") nome = "aluno";
    saudEl.textContent = saudacao() + ", " + nome.split(" ")[0];
    if (dataEl) dataEl.textContent = dataHoje();
  }

  function selecionada() {
    return {semana: selSemanaAluno.value, sessao: selSessaoAluno.value};
  }

  function atualizarCta() {
    if (!vd4Sessao || vd4Sessao.espelho || $("vd83-home").hidden) return;
    const btn = $("btn-proximo-treino");
    const meta = $("vd-hoje-meta-sessao");
    const wrap = $("aluno-proximo-treino");
    const atual = selecionada();
    const temRascunho = sessao => sessao && vd4DeveRetomarTreino({
      ...sessao, tela:"screen-aluno-plano", aba:"vd83-treinos"
    });
    let pausa;
    try { pausa = JSON.parse(sessionStorage.getItem(vd4Chave("pausa"))); } catch (_) {}
    const retomar = temRascunho(atual) ? atual : temRascunho(pausa) ? pausa : null;
    const destino = retomar || calcularProximoTreino();
    const itens = destino ? state.prescricao.filter(it => vd481Chave(it) === vd481Chave(destino)) : [];
    const lista = itens.map(vd4ExercicioAtivo);
    const historico = lista.find(it => Number(state.ultimasCargas[String(it.exercicio).toLowerCase()]?.cargaUltima) > 0);
    $("vd-resumo-carga").textContent = historico
      ? historico.exercicio + " · Última carga de " + Number(state.ultimasCargas[historico.exercicio.toLowerCase()].cargaUltima).toLocaleString("pt-BR") + " kg"
      : "Consulte seus registros por exercício e acompanhe as cargas ao longo do tempo.";
    const hoje = getTodayFormatted();
    const salvos = itens.filter(it => vd4RegistroDia(it, hoje)).length;
    const completo = itens.length && salvos === itens.length && !retomar;
    const pendente = destino && vd4Fila(vd4Sessao.owner).some(({dados}) => vd481Chave(dados) === vd481Chave(destino));
    wrap.style.display = "block";
    wrap.querySelector(".vd45-label").textContent = !destino ? "Meus treinos" : completo ? "Treino concluído" :
      retomar ? "Em andamento" : "Próximo treino";
    $("proximo-treino-valor").textContent = destino ? "Sessão " + vd44LetraAluno(destino.semana, destino.sessao) : "Sem treino publicado";
    if (destino) {
      wrap.dataset.semana = destino.semana;
      wrap.dataset.sugestao = destino.sessao;
    } else {
      delete wrap.dataset.semana;
      delete wrap.dataset.sugestao;
    }
    meta.textContent = destino ? "Semana " + destino.semana + " · " + itens.length +
      (itens.length === 1 ? " exercício" : " exercícios") +
      (pendente ? " · Envio pendente" : salvos ? " · " + salvos + (salvos === 1 ? " salvo" : " salvos") : "")
      : "Seu treino aparecerá aqui quando o treinador publicar a prescrição.";
    $("vd-acao-texto").textContent = !destino ? "Ver orientações" : completo ? "Ver registro de hoje" :
      pendente ? "Conferir envio" : retomar || salvos ? "Continuar treino" : "Começar treino";
    btn.dataset.acao = !destino ? "orientacoes" : completo ? "historico" : "treinar";
  }

  document.addEventListener("vd:cargas", atualizarCta);

  function cards() {
    return Array.from(document.querySelectorAll("#aluno-exercicios-list .exercise-card"));
  }

  function aplicarFoco() {
    var workout = $("vd83-workout");
    var lista = cards();
    if (!workout) return;
    $("vd-seguinte").hidden = listaCompleta || !lista[focoIdx + 1];
    $("vd-seguinte").textContent = $("vd-seguinte").hidden ? "" : "A seguir · " + lista[focoIdx + 1].querySelector(".vd84-ex-name").textContent;
    $("vd-treino-ver-todos").hidden = lista.length < 2;
    workout.classList.toggle("vd-curto", lista.length < 2);
    if (!lista.length) {
      $("vd-treino-foco-status").textContent = "Nenhum exercício nesta sessão";
      if (vd4Sessao && !workout.hidden) $("vd83-treinos").open = true;
      workout.classList.remove("vd-modo-foco");
      workout.classList.remove("vd-lista-completa");
      return;
    }
    if (focoIdx >= lista.length) focoIdx = lista.length - 1;
    if (focoIdx < 0) focoIdx = 0;
    workout.classList.toggle("vd-modo-foco", !listaCompleta);
    workout.classList.toggle("vd-lista-completa", listaCompleta);
    lista.forEach(function (card, i) {
      card.classList.toggle("vd-ex-ativo", listaCompleta || i === focoIdx);
    });
    var status = $("vd-treino-foco-status");
    if (status) {
      status.textContent = listaCompleta
        ? lista.length + (lista.length === 1 ? " exercício nesta sessão" : " exercícios nesta sessão")
        : "Exercício " + (focoIdx + 1) + " de " + lista.length;
    }
    var prev = $("vd-treino-anterior");
    var next = $("vd-treino-proximo");
    if (prev) prev.disabled = listaCompleta || focoIdx === 0;
    if (next) next.disabled = listaCompleta || focoIdx >= lista.length - 1;
    var toggle = $("vd-treino-ver-todos");
    if (toggle) toggle.textContent = listaCompleta ? "Ver um por vez" : "Ver todos os exercícios";
  }

  function irFoco(delta) {
    focoIdx += delta;
    aplicarFoco();
    var ativo = document.querySelector("#aluno-exercicios-list .exercise-card.vd-ex-ativo");
    if (ativo) {
      ativo.tabIndex = -1;
      ativo.focus({preventScroll:true});
    }
    if (ativo) ativo.scrollIntoView({ block: "start", behavior: reduzido() ? "auto" : "smooth" });
  }

  // O motor conta as séries. Esta faixa apenas acompanha o intervalo ativo.
  function atualizarDescanso(restaurar = false) {
    clearTimeout(descansoTick);
    const faixa = $("vd-descanso-persistente");
    faixa.classList.remove("on");
    if (!vd4Sessao || vd4Sessao.espelho || $("vd83-workout").hidden) return;
    const chave = vd4Chave("intervalo", vd481Chave(selecionada()));
    if (restaurar) {
      try {
        const d = JSON.parse(sessionStorage.getItem(chave));
        const botao = d && $("descanso-btn-" + d.chave);
        if (botao && !descansoTimers[d.chave] && Number.isFinite(d.inicio) &&
            Number.isFinite(d.total) && d.inicio <= Date.now() && d.inicio + d.total * 1000 > Date.now() &&
            Number(seriesContador[d.chave]) === d.serie) {
          iniciarDescanso(d.chave, d.total, Number(botao.dataset.series), d.inicio);
          v14sync(botao.closest(".exercise-card"));
          return;
        }
      } catch (_) { /* Armazenamento opcional. */ }
    }
    const ativo = cards().map(card => vd461Relogios.get(card.dataset.chave))
      .filter(Boolean).sort((a,b) => b.inicio - a.inicio)[0];
    if (!ativo) return;
    const segundos = Math.ceil((ativo.inicio + ativo.total * 1000 - Date.now()) / 1000);
    if (segundos <= 0) return;
    faixa.textContent = "Descanso · " + formatarSegundos(segundos);
    faixa.classList.add("on");
    descansoTick = setTimeout(atualizarDescanso, 1000);
  }

  document.addEventListener("vd:descanso", ({detail:d}) => {
    if (!vd4Sessao || vd4Sessao.espelho) return;
    const chave = vd4Chave("intervalo", vd481Chave(selecionada()));
    try {
      if (d.total) sessionStorage.setItem(chave, JSON.stringify({...d, serie:seriesContador[d.chave]}));
      else if (JSON.parse(sessionStorage.getItem(chave))?.chave === d.chave) sessionStorage.removeItem(chave);
    } catch (_) { /* O relógio em memória continua disponível. */ }
    atualizarDescanso();
  });

  function carregarOrientacao() {
    var bloco = $("vd-hoje-orientacao");
    var texto = $("vd-hoje-orientacao-texto");
    if (!bloco || !texto) return;
    if (typeof state === "undefined" || !state.aluno || !state.aluno.codigo || typeof api !== "function") {
      bloco.hidden = true;
      return;
    }
    if (orientacaoPedida === state.aluno.codigo) return;
    const aluno = state.aluno;
    orientacaoPedida = aluno.codigo;
    bloco.hidden = true;
    texto.textContent = "";
    api({ action: "orientacoesVD833", codigo: state.aluno.codigo, _vdBackground: true })
      .then(function (r) {
        if (state.aluno !== aluno) return;
        if (!r?.ok) orientacaoPedida = "";
        var item = r && r.ok && Array.isArray(r.itens) ? r.itens[0] : null;
        if (!item) {
          bloco.hidden = true;
          return;
        }
        texto.textContent = (item.titulo ? item.titulo + ". " : "") + (item.texto || "");
        bloco.hidden = false;
      })
      .catch(function () {
        if (state.aluno !== aluno) return;
        orientacaoPedida = "";
        bloco.hidden = true;
      });
  }

  function primeiroPendente() {
    focoIdx = Math.max(0, cards().findIndex(card =>
      card.dataset.registrado !== "1" && !card.querySelector(".chk-exercicio").checked));
    aplicarFoco();
    atualizarDescanso(true);
  }

  function observar() {
    const lista = $("aluno-exercicios-list");
    new MutationObserver(() => {
      primeiroPendente();
      atualizarCta();
    }).observe(lista, {childList:true});
    new MutationObserver(atualizarCta).observe($("vd4-sync-status"), {childList:true});
    new MutationObserver(() => {
      atualizarSaudacao();
      carregarOrientacao();
    }).observe($("plano-aluno-nome"), {childList:true});
  }

  document.addEventListener("vd:sair", () => {
    orientacaoPedida = "";
    try { sessionStorage.removeItem(vd4Chave("pausa")); } catch (_) {}
    listaCompleta = false;
    clearTimeout(descansoTick);
    $("vd-hoje-orientacao").hidden = true;
    $("vd-hoje-orientacao-texto").textContent = "";
    $("vd-resumo-carga").textContent = "";
    $("vd4-sync-status").textContent = "";
    $("vd83-treinos").open = false;
  });

  $("vd-treino-voltar-hoje").addEventListener("click", () => {
    if (vd4Sessao && !vd4Sessao.espelho) {
      try { sessionStorage.setItem(vd4Chave("pausa"), JSON.stringify(selecionada())); } catch (_) {}
    }
  }, true);

  document.addEventListener("vd:aba", () => {
    marcarNav();
    if (paneAtual() === "treino") primeiroPendente();
    else {
      atualizarDescanso();
      atualizarCta();
      carregarOrientacao();
    }
    const titulo = $(paneAtual() === "treino" ? "vd-treino-foco-status" :
      paneAtual() === "mais" ? "vd83-mais" : "vd-hoje-saudacao");
    const alvo = titulo.getClientRects().length ? titulo : $("vd-treino-voltar-hoje");
    if (alvo === titulo) titulo.tabIndex = -1;
    alvo.focus({preventScroll:true});
  });

  document.addEventListener("vd:tela", ({detail:id}) => {
    const tela = $(id);
    marcarNav();
    if (id === "screen-aluno-plano") {
      atualizarSaudacao();
      atualizarCta();
      if (paneAtual() === "treino") atualizarDescanso(true);
    }
    const aluno = vd4Sessao && !vd4Sessao.espelho && !state.coachPin;
    const destino = id === "screen-evolucao" && state.evolucaoOrigin === "screen-aluno-plano"
      ? "evolucao" : ["screen-vd833-aluno","screen-vd834","screen-vd832"].includes(id) ? "mais" : "";
    let nav = tela.querySelector(".vd-nav-secundaria");
    if (nav) nav.remove();
    if (aluno && destino) {
      nav = document.querySelector("#screen-aluno-plano .vd83-nav").cloneNode(true);
      nav.classList.add("vd-nav-secundaria");
      nav.querySelectorAll("button").forEach(btn => {
        const alvo = btn.dataset.nav;
        btn.removeAttribute("onclick");
        btn.removeAttribute("aria-current");
        if (alvo === destino) btn.setAttribute("aria-current","page");
        btn.onclick = () => {
          if (alvo === "evolucao") return $("btn-aluno-ver-evolucao").click();
          navigateTo("screen-aluno-plano");
          vd83Ir({hoje:"screen-aluno-plano",mais:"vd83-mais",treino:"vd83-treinos"}[alvo]);
        };
      });
      tela.append(nav);
    }
    tela.tabIndex = -1;
    tela.focus({preventScroll:true});
  });

  document.addEventListener("vd:revelar", e => {
    focoIdx = cards().indexOf(e.target.closest(".exercise-card"));
    aplicarFoco();
  });

  document.addEventListener("click", function (e) {
    if (e.target.id === "vd-treino-anterior") irFoco(-1);
    if (e.target.id === "vd-treino-proximo") irFoco(1);
    if (e.target.id === "vd-treino-ver-todos") {
      listaCompleta = !listaCompleta;
      aplicarFoco();
    }
    if (e.target.id === "vd-hoje-ver-evolucao") {
      var evo = $("btn-aluno-ver-evolucao");
      if (evo) evo.click();
    }
    if (e.target.id === "vd-hoje-orientacoes" && typeof vd833Aluno === "function") vd833Aluno("orientacoes");
  });

  document.addEventListener("change", function (e) {
    if (!e.target.classList || !e.target.classList.contains("chk-exercicio")) return;
    setTimeout(function () {
      atualizarCta();
      aplicarFoco();
      var lista = cards();
      if (!listaCompleta && e.target.checked && lista[focoIdx]?.contains(e.target) && lista[focoIdx].querySelector(".input-rpe")?.value && lista[focoIdx].classList.contains("done") && focoIdx < lista.length - 1) {
        irFoco(1);
      }
    }, reduzido() ? 0 : 220);
  });

  function atualizarConexao() {
    const aviso = $("vd-conexao");
    aviso.hidden = navigator.onLine;
    aviso.textContent = navigator.onLine ? "" : "Sem conexão. Mantenha o app aberto e confira o envio ao reconectar.";
  }

  function iniciar() {
    window.addEventListener("online", atualizarConexao);
    window.addEventListener("offline", atualizarConexao);
    atualizarConexao();
    observar();
    atualizarSaudacao();
    atualizarCta();
    aplicarFoco();
    marcarNav();
    carregarOrientacao();
    atualizarDescanso(true);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
