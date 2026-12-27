function vd1452Painel(panel,c,r,pin,codigo,sel,add){
 const b=add('button','Central de Contratos',panel);b.type='button';b.className='btn-gold';
 b.onclick=async()=>{const w=window.open('about:blank','_blank');if(!w){showToast('Permita abrir nova janela.','error');return;}try{const q=await api({action:'vd146Abrir',pin,codigo});if(!q.ok)throw Error(q.erro);if(sel.value!==codigo||state.coachPin!==pin)throw Error('Seleção alterada.');w.location.href=q.url;}catch(e){w.close();showToast(e.message,'error');}};
}

async function vd142VerAssinados(pin,codigo,seletor){
 if(!pin || pin!==state.coachPin || document.getElementById('vd142-assinados'))return;
 const add=(parent,tag,texto)=>{const e=document.createElement(tag);e.textContent=texto||'';parent.append(e);return e;};
 const dialog=add(document.body,'dialog');
 dialog.id='vd142-assinados';dialog.setAttribute('aria-labelledby','vd142-assinados-titulo');
 const topo=add(dialog,'div');topo.className='vd142-assina-topo';
 const titulo=add(topo,'h2','Contratos assinados');titulo.id='vd142-assinados-titulo';
 const fechar=add(topo,'button','Fechar');fechar.className='btn-ghost-sm';fechar.type='button';
 fechar.onclick=()=>dialog.close();
 const aluno=state.coachAlunos.find(a=>a.codigo===codigo);
 add(dialog,'p',aluno?.nome||codigo);
 const status=add(dialog,'p','Carregando assinaturas…');status.setAttribute('role','status');
 const lista=add(dialog,'div');lista.className='vd142-assina-lista';
 const copia=add(dialog,'div');copia.className='vd142-assina-copia';
 const formato=new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Sao_Paulo'});
 const dataHora=v=>{const d=new Date(v);return Number.isFinite(d.getTime())?formato.format(d):'Data indisponível';};
 const ativo=()=>dialog.open&&dialog.isConnected&&state.coachPin===pin&&seletor.isConnected&&seletor.value===codigo;
 let consulta=0;
 dialog.addEventListener('close',()=>{consulta++;dialog.remove();},{once:true});
 dialog.showModal();
 try{
   const r=await api({action:'vd03ListarAssinadosCoach',pin,codigo,_vdBackground:true});
   if(!ativo())return;
   if(!r?.ok)throw Error(r?.erro);
   const recibos=r.assinados||[];
   status.textContent=recibos.length?'':'Nenhum contrato assinado por este aluno.';
   recibos.forEach(recibo=>{
     const row=add(lista,'article');
     add(row,'strong',recibo.nome);
     add(row,'p','Assinado em '+dataHora(recibo.assinadoEm)+(recibo.versao?' · '+recibo.versao:''));
     const botao=add(row,'button','Ver cópia assinada');botao.type='button';botao.className='btn-outline-gold';
     botao.onclick=async()=>{
       if(!ativo()||botao.disabled)return;
       const seq=++consulta;botao.disabled=true;status.textContent='Carregando cópia assinada…';copia.replaceChildren();
       try{
         const d=await api({action:'vd03AbrirAssinadoCoach',pin,codigo,recibo:recibo.id,_vdBackground:true});
         if(!ativo()||seq!==consulta)return;
         if(!d?.ok)throw Error(d?.erro);
         const a=d.recibo;
         add(copia,'h3','Cópia assinada pelo aluno');
         add(copia,'p',[
           ...d.documento.linhas,'Assinado por '+a.nome+' em '+dataHora(a.assinadoEm)+' (horário de Brasília)',
           a.aceite,'Método: '+a.metodo,'Comprovante: '+a.id,'SHA-256 (Base64URL): '+a.hash
         ].join('\n\n'));
         status.textContent='';
       }catch(_){if(ativo()&&seq===consulta)status.textContent='Não foi possível abrir a cópia assinada.';}
       finally{botao.disabled=false;}
     };
   });
 }catch(_){if(ativo())status.textContent='Não foi possível carregar as assinaturas. Feche e tente novamente.';}
}

async function vdCapacidadeAbrir(){
  const pin = state.coachPin;
  if (!pin || document.getElementById('vd-capacidade')) return;
  const dialog = document.createElement('dialog');
  dialog.id = 'vd-capacidade';
  dialog.setAttribute('aria-labelledby', 'vd-capacidade-titulo');
  function add(parent, tag, label) {
    const element = document.createElement(tag);
    if (label) element.textContent = label;
    parent.append(element);
    return element;
  }
  const header = add(dialog, 'header');
  add(header, 'h2', 'Capacidade operacional').id = 'vd-capacidade-titulo';
  const close = add(header, 'button', 'Fechar');
  close.type = 'button';
  close.onclick = () => dialog.close();
  dialog.addEventListener('close', () => dialog.remove());
  const cards = add(dialog, 'div');
  cards.className = 'capacidade-metricas';
  const status = add(dialog, 'p');
  status.setAttribute('role', 'status');
  const refresh = add(dialog, 'button', 'Atualizar dados');
  refresh.type = 'button';
  const format = (n, digits) => n.toLocaleString('pt-BR', { maximumFractionDigits: digits });
  function card(title) {
    const item = add(cards, 'section');
    add(item, 'h3', title);
    return item;
  }
  async function carregar() {
    if (refresh.disabled || state.coachPin !== pin) return;
    refresh.disabled = true;
    status.textContent = 'Consultando dados…';
    try {
      const result = await api({action:'vdCapacidade', pin, _vdBackground:true});
      if (!dialog.isConnected || state.coachPin !== pin) return;
      if (!result.ok) throw Error(result.erro || 'Falha na consulta.');
      cards.replaceChildren();
      const drive = card('Armazenamento do Drive');
      const used = result.driveUsado, limit = result.driveLimite;
      if (Number.isFinite(used) && used >= 0 && Number.isFinite(limit) && limit > 0) {
        const pct = 100 * used / limit;
        const unit = 1024 ** 3;
        add(drive, 'strong', format(used / unit, 3) + ' / ' + format(limit / unit, 2) + ' GiB');
        const bar = add(drive, 'progress');
        bar.max = 100;
        bar.value = Math.min(100, pct);
        bar.setAttribute('aria-label', 'Percentual usado do armazenamento informado');
        add(drive, 'p', (pct > 0 && pct < .01 ? 'Menos de 0,01%' : format(pct, 2) + '%') + ' da cota informada pelo Drive.');
      } else add(drive, 'strong', 'Cota indisponível');
      const email = card('Envio de e-mail');
      const remaining = result.emailRestante;
      add(email, 'strong', Number.isFinite(remaining) && remaining >= 0 ? format(remaining, 0) + ' destinatários restantes' : 'Cota indisponível');
      add(email, 'p', 'Saldo diário informado pelo Apps Script.');
      const triggers = card('Execuções e gatilhos');
      add(triggers, 'p', 'Confira duração e falhas no histórico de execuções do projeto.');
      const link = add(triggers, 'a', 'Abrir Execuções ↗');
      link.href = 'https://script.google.com/home/executions';
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      status.textContent = 'Consultado às ' + new Date().toLocaleTimeString('pt-BR', {hour:'2-digit',minute:'2-digit'}) + '.';
    } catch(e) {
      status.textContent = (cards.children.length ? 'Falha na atualização. Últimos dados mantidos. ' : 'Falha na consulta. ') + (e.message || '');
    } finally {
      refresh.disabled = false;
    }
  }
  refresh.onclick = carregar;
  document.body.append(dialog);
  dialog.showModal();
  carregar();
}
