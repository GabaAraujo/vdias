(function(){
  const el = id => document.getElementById(id);
  const dialog = el('vd09-dialog'), status = el('vd09-status'), resumo = el('vd09-resumo');
  const btn = el('vd09-contrato'), docStatus = el('vd09-doc-status'), documento = el('vd09-documento');
  const moeda = new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
  const data = value => /^\d{4}-\d{2}-\d{2}$/.test(value || '') ? value.split('-').reverse().join('/') : 'A confirmar';
  const adicionar = (parent, tag, value) => {
    const node = document.createElement(tag);
    node.textContent = value;
    parent.appendChild(node);
    return node;
  };
  const painel = (titulo) => {
    const sec = adicionar(resumo,'section','');
    adicionar(sec,'h3',titulo);
    return sec;
  };
  function lista(sec,itens,vazio,formatar) {
    if (!Array.isArray(itens)) { adicionar(sec,'p','Consulta indisponível. Reabra Meu plano para tentar novamente.'); return; }
    if (!itens.length) { adicionar(sec,'p',vazio); return; }
    const ul = adicionar(sec,'ul','');
    itens.forEach(item => adicionar(ul,'li',formatar(item)));
  }
  function render(r) {
    const plano = painel('Plano contratado'), p = r.plano;
    if (p) {
      adicionar(plano,'p',p.nome + ' · ' + p.status);
      if (p.valor > 0) adicionar(plano,'p',
        (['individual','dupla'].includes(p.modalidade) ? 'Mensalidade: ' : 'Valor do plano: ') + moeda.format(p.valor));
      if (p.frequencia > 0) adicionar(plano,'p','Frequência contratada: ' + p.frequencia + ' por semana');
      if (p.modalidade === 'online' && p.dias > 0) adicionar(plano,'p','Duração contratada: ' + p.dias + ' dias');
      if (p.confirmadoEm) adicionar(plano,'p','Confirmação: ' + data(p.confirmadoEm));
      if (p.encerradoEm) adicionar(plano,'p','Encerramento: ' + data(p.encerradoEm));
    } else adicionar(plano,'p','Nenhum plano confirmado.');
    const horarios = painel('Horários contratados');
    lista(horarios,r.horarios,'Nenhum horário vigente ou futuro cadastrado.',h =>
      h.dia + ' às ' + h.hora + (h.duracao ? ' · ' + h.duracao + ' min' : '') +
      (h.academia ? ' · ' + h.academia : '') + (h.inicio ? ' · A partir de ' + data(h.inicio) : '') +
      (h.fim ? ' · Até ' + data(h.fim) : ''));
    const financeiro = painel('Pagamentos e vencimentos');
    if (r.proximoVencimento) adicionar(financeiro,'p','Próximo vencimento: ' + data(r.proximoVencimento));
    lista(financeiro,r.pagamentos,'Nenhum pagamento lançado.',p =>
      (p.descricao || 'Pagamento') + ' · ' + moeda.format(p.centavos/100) + ' · ' + p.status +
      (p.vencimento ? ' · Vence em ' + data(p.vencimento) : '') +
      (p.recebimento ? ' · Recebido em ' + data(p.recebimento) : ''));
  }
  const form = el('vd03-form'), confirmacao = el('vd03-aceite'), assinar = el('vd03-assinar');
  const historico = el('vd03-recibos'), copia = el('vd03-copia');
  let contrato = null, recibos = [], assinando = false;
  function limparAssinatura() {
    contrato = null;
    recibos = [];
    form.hidden = true;
    confirmacao.checked = false;
    historico.replaceChildren();
    copia.replaceChildren();
  }
  const dataHora = new Intl.DateTimeFormat('pt-BR',{
    dateStyle:'short',timeStyle:'short',timeZone:'America/Sao_Paulo'
  });
  function mostrarRecibos(aluno,vez) {
    historico.replaceChildren();
    if (!recibos.length) return;
    adicionar(historico,'h3','Contratos assinados');
    recibos.forEach(recibo => {
      const abrir = adicionar(historico,'button',
        'Ver cópia assinada · ' + dataHora.format(new Date(recibo.assinadoEm)));
      abrir.type = 'button';
      abrir.className = 'btn-ghost-sm';
      abrir.onclick = async () => {
        if (!ativa(vez,aluno) || assinando || btn.disabled) return;
        abrir.disabled = btn.disabled = true;
        form.hidden = true;
        copia.textContent = 'Carregando cópia assinada…';
        try {
          const r = await api({action:'vd03ComprovanteContrato',codigo:aluno.codigo,recibo:recibo.id,_vdBackground:true});
          if (!ativa(vez,aluno)) return;
          if (!r?.ok) throw Error(r?.erro);
          const c = r.recibo;
          copia.textContent = [
            'Cópia assinada pelo aluno', ...r.documento.linhas,
            'Assinatura de ' + c.nome + ' em ' + dataHora.format(new Date(c.assinadoEm)) + ' (horário de Brasília)',
            c.aceite, 'Método: ' + c.metodo, 'Comprovante: ' + c.id,
            'Versão: ' + (c.versao || 'Sem identificação na origem'), 'SHA-256 (Base64URL): ' + c.hash
          ].join('\n\n');
        } catch (_) {
          if (ativa(vez,aluno)) copia.textContent = 'Não foi possível consultar a cópia assinada.';
        } finally {
          if (ativa(vez,aluno)) {
            abrir.disabled = btn.disabled = false;
            form.hidden = !contrato?.podeAssinar;
          }
        }
      };
    });
  }
  let abertura = 0;
  const ativa = (vez,aluno) => vez === abertura && dialog.open && state.aluno === aluno;
  el('vd09-abrir').onclick = async () => {
    const aluno = state.aluno;
    if (!aluno || dialog.open) return;
    const vez = ++abertura;
    limparAssinatura();
    resumo.replaceChildren();
    documento.replaceChildren();
    docStatus.textContent = '';
    btn.disabled = false;
    status.textContent = 'Carregando Meu plano…';
    dialog.showModal();
    try {
      const r = await api({action:'vd09PlanoAluno',codigo:aluno.codigo,_vdBackground:true});
      if (!ativa(vez,aluno)) return;
      if (!r?.ok) throw Error();
      render(r);
      status.textContent = '';
    } catch (_) { if (ativa(vez,aluno)) status.textContent = 'Não foi possível consultar seu plano. Feche e tente novamente.'; }
  };
  el('vd09-fechar').onclick = () => dialog.close();
  dialog.addEventListener('close', () => {
    abertura++;
    limparAssinatura();
    resumo.replaceChildren();
    documento.replaceChildren();
    status.textContent = docStatus.textContent = '';
  });
  btn.onclick = async () => {
    const aluno = state.aluno, vez = abertura;
    if (!aluno || !dialog.open || btn.disabled || assinando) return;
    limparAssinatura();
    btn.disabled = true;
    documento.replaceChildren();
    docStatus.textContent = 'Carregando documento…';
    try {
      const r = await api({action:'vd09ContratoAluno',codigo:aluno.codigo,_vdBackground:true});
      if (!ativa(vez,aluno)) return;
      if (!r?.ok) throw Error();
      recibos = r.recibos || [];
      mostrarRecibos(aluno,vez);
      if (!r.documento) { docStatus.textContent = 'Nenhum documento registrado para o acordo atual.'; return; }
      const d = contrato = r.documento;
      docStatus.textContent = 'Documento registrado em ' + data(d.emitido.slice(0,10)) + '.';
      documento.textContent = d.linhas.concat(d.imagem).join('\n\n');
      if (d.assinado) docStatus.textContent += ' Assinado pelo aluno.';
      else if (!d.podeAssinar) docStatus.textContent += ' Consulte o treinador para formalizar este contrato.';
      el('vd03-declaracao').textContent = r.aceite || '';
      form.hidden = !d.podeAssinar;
    } catch (_) { if (ativa(vez,aluno)) docStatus.textContent = 'Não foi possível abrir o documento. Tente novamente.'; }
    finally { if (ativa(vez,aluno)) btn.disabled = false; }
  };
  form.onsubmit = async event => {
    event.preventDefault();
    const aluno = state.aluno, vez = abertura, doc = contrato;
    if (!aluno || !dialog.open || !doc?.podeAssinar || !confirmacao.checked || assinando) return;
    assinando = true;
    assinar.disabled = btn.disabled = true;
    docStatus.textContent = 'Registrando assinatura…';
    try {
      const r = await api({action:'vd03AssinarContrato',codigo:aluno.codigo,documento:doc.id,hash:doc.hash,aceitou:true,_vdBackground:true});
      if (!ativa(vez,aluno)) return;
      if (!r?.ok || !r.recibo) throw Error(r?.erro || 'Não foi possível registrar a assinatura.');
      doc.podeAssinar = false;
      form.hidden = true;
      confirmacao.checked = false;
      docStatus.textContent = 'Assinatura registrada. Sua cópia está disponível abaixo.';
      recibos = [r.recibo,...recibos.filter(x => x.id !== r.recibo.id)];
      mostrarRecibos(aluno,vez);
    } catch (err) {
      if (ativa(vez,aluno)) docStatus.textContent = err.message || 'Não foi possível registrar a assinatura.';
    } finally {
      assinando = false;
      assinar.disabled = false;
      if (ativa(vez,aluno)) btn.disabled = false;
    }
  };
})();
