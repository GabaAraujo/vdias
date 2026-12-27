(function(){
  const el=id=>document.getElementById(id);
  const add=(parent,tag,text)=>{const node=document.createElement(tag); if(text)node.textContent=text;parent.append(node);return node;};
  const campos={cpf:'CPF',nascimento:'Nascimento',responsavel:'Responsável legal',cpfResponsavel:'CPF do responsável',cep:'CEP',logradouro:'Logradouro',numero:'Número',complemento:'Complemento',bairro:'Bairro',cidade:'Cidade',estado:'UF',enderecoLegado:'Endereço em texto livre'};
  const forms={};
  function grupo(form,titulo,aberto){
    const d=add(form,'details');d.open=aberto;d.className='vd1462-grupo';add(d,'summary',titulo);
    return add(d,'div',null);
  }
  function mover(dest,id){
    const e=el(id), g=e.closest('.form-group');
    dest.append(g && g.querySelectorAll('input,select,textarea').length===1?g:e.parentElement);
  }
  function campo(grid,k,tipo='text'){
    const l=add(grid,'label',campos[k]);l.className='form-label';
    const e=add(l,'input');e.type=tipo;e.className='vd-input';e.maxLength=k==='enderecoLegado'?300:120;e.autocomplete='off';
    if(['cpf','cpfResponsavel','cep'].includes(k))e.inputMode='numeric';
    return e;
  }
  for(const p of ['novo','edit']){
    const form=el(p==='novo'?'form-novo-aluno':'form-editar-aluno');
    form.classList.add('vd1462-form');
    const submit=form.querySelector('[type=submit]');
    const ids=grupo(form,'Identificação pessoal',true), contato=grupo(form,'Contato',true);
    const endereco=grupo(form,'Endereço',false), treino=grupo(form,'Treinamento',true), gestao=grupo(form,'Gestão profissional',false);
    for(const grid of [ids,contato,endereco,treino,gestao])grid.className='vd1462-grid';
    mover(ids,p+'-nome');
    if(p==='edit')mover(ids,'edit-codigo');
    else {
      const l=add(ids,'label','Código do aluno');l.className='form-label';
      const inp=add(l,'input');inp.id='novo-codigo';inp.className='vd-input';inp.placeholder='Gerado automaticamente';inp.maxLength=40;
    }
    const inputs={};
    for(const k of Object.keys(campos)) inputs[k]=campo(['cpf','nascimento','responsavel','cpfResponsavel'].includes(k)?ids:endereco,k,k==='nascimento'?'date':'text');
    for(const k of ['whatsapp','email'])mover(contato,p+'-'+k);
    for(const k of ['objetivo','nivel','freq','tipo'])mover(treino,p+'-'+k);
    form.querySelector('[for='+p+'-freq]').textContent='Frequência semanal de treinamento';
    const msg=add(ids,'p');msg.className='vd1462-wide';msg.setAttribute('role','status');
    const sug=add(treino,'p');sug.className='vd1462-wide';
    const freq=el(p+'-freq');
    const l=add(treino,'label','Personalizar meta semanal');l.className='form-label';l.htmlFor=p+'-personalizar1463';
    const modo=add(l,'input');modo.type='checkbox';modo.id=p+'-personalizar1463';
    let meta;
    if(p==='edit'){
      meta=el('vd951-meta');mover(treino,'vd951-meta');
    }else{
      const lbl=add(treino,'label','Meta semanal personalizada');lbl.className='form-label';lbl.htmlFor='novo-meta1462';
      meta=add(lbl,'select');meta.id='novo-meta1462';meta.className='vd-select';
      for(let n=1;n<=7;n++)meta.add(new Option(n+' sessões completas',n));
    }
    const sugerir=()=>{
      if(p==='novo'&&!modo.checked)meta.value=freq.value;
      meta.disabled=modo.disabled||!modo.checked;
      sug.textContent=modo.checked?'A meta inclui sessões completas com o treinador e por conta própria.':'Meta automática: '+freq.value+' sessões completas por semana. Inclui treinos com o treinador e por conta própria.';
    };
    modo.addEventListener('change',sugerir);freq.addEventListener('change',sugerir);
    form.addEventListener('reset',()=>setTimeout(sugerir,0));sugerir();
    if(p==='edit')add(treino,'small','Para mudar o modo, salve a meta semanal. Salve a frequência no cadastro para atualizar a meta automática.');
    for(const k of ['status','obs'])mover(gestao,p+'-'+k);
    const resumo=add(gestao,'div');resumo.className='vd1462-wide';
    if(p==='edit'){
      gestao.append(el('vd91-editar'));gestao.parentElement.open=true;
      const aviso=add(resumo,'p');aviso.id='vd1462-horarios-atual';
    }else resumo.textContent='Configure os horários fixos e o acordo comercial após cadastrar.';
    form.append(submit);
    forms[p]={inputs,msg,resumo,version:null};
    form.addEventListener('invalid',e=>{const d=e.target.closest('details');if(d)d.open=true;},true);
  }
  let perfilSeq=0;
  window.vd1462LimparPerfil=()=>{
    perfilSeq++;
    for(const f of Object.values(forms)){
      f.version=null;f.msg.textContent='';
      Object.values(f.inputs).forEach(i=>{i.value='';});
    }
    el('vd1462-horarios-atual').textContent='';
  };
  window.vd1462CargaPerfil=async codigo=>{
    const seq=++perfilSeq,pin=state.coachPin,f=forms.edit;f.version=null;
    f.msg.textContent='Carregando dados pessoais…';
    for(const i of Object.values(f.inputs)){i.value='';i.disabled=true;}
    const gestao=el('vd1462-horarios-atual');gestao.textContent='';
    try{
      const r=await api({action:'vd1462Cadastro',codigo,pin,_vdBackground:true});
      if(seq!==perfilSeq||state.coachPin!==pin||state.editingAluno?.codigo!==codigo)return;
      if(!r.ok)throw Error(r.erro);
      f.version=r.versaoPerfil;
      for(const [k,i] of Object.entries(f.inputs)){i.value=r.perfil[k]||'';i.disabled=false;}
      f.msg.textContent=[!r.versaoPerfil?'Confira os dados importados e salve o cadastro.':'',...r.avisos].filter(Boolean).join(' ');
      const p=r.plano;
      gestao.textContent=(p?p.nome+' · '+p.modalidade+' · '+p.frequencia+' atendimentos com o treinador no plano · '+Number(p.valor).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}):'Sem acordo cadastrado.')+' | '+(r.horario||'Sem horários fixos vigentes em '+r.referencia);
    }catch(e){if(seq===perfilSeq)f.msg.textContent=e.message;}
  };
  window.vd1462CargaResumo=async()=>{
    const codigo=state.editingAluno?.codigo,pin=state.coachPin,seq=perfilSeq;if(!codigo||!pin)return;
    try{
      const r=await api({action:'vd1462Cadastro',codigo,pin,_vdBackground:true});
      if(!r.ok||seq!==perfilSeq||state.coachPin!==pin)return;
      const p=r.plano;
      el('vd1462-horarios-atual').textContent=(p?p.nome+' · '+p.modalidade+' · '+p.frequencia+' atendimentos com o treinador no plano · '+Number(p.valor).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}):'Sem acordo cadastrado.')+' | '+(r.horario||'Sem horários fixos vigentes em '+r.referencia);
    }catch(e){if(seq===perfilSeq)el('vd1462-horarios-atual').textContent=e.message;}
  };
  window.vd1462PerfilEnvio=p=>{
    const f=forms[p];
    if(p==='edit'&&f.version===null)return {};
    return {versaoPerfil:f.version,perfil1462:Object.fromEntries(Object.entries(f.inputs).map(([k,i])=>[k,i.value]))};
  };
  const tipos=['Estadual MG','Municipal Itabirito','Ponto facultativo','Descanso meio do ano','Descanso após o Natal','Férias do treinador','Interrupção'];
  const painel=el('vd1462-calendario'), ano=el('vd1462-ano'), lista=el('vd1462-itens'), status=el('vd1462-cal-status');
  const publicar=el('vd1463-publicar'), sugerirLocais=el('vd1463-sugerir-locais');
  let sugestoesLocais=[];
  const salvar=el('vd1462-salvar'), novo=el('vd1462-novo'), abrir=el('vd1462-carregar');
  ano.value=new Intl.DateTimeFormat('en',{year:'numeric',timeZone:'America/Sao_Paulo'}).format(new Date());
  let revisao='',anoCarregado=null,dono=null,ocupado=false;
  function item(d={}){
    const row=add(lista,'div');row.className='vd1462-grid vd1462-grupo';
    for(const [k,label,tipo] of [['tipo','Categoria','select'],['inicio','Início','date'],['fim','Término','date'],['descricao','Descrição','text'],['fonte','Fonte oficial (URL)','url'],['comunicacao','Data real da comunicação','date']]){
      const l=add(row,'label',label);l.className='form-label';
      const input=add(l,tipo==='select'?'select':'input');input.className='vd-input';input.dataset.campo=k;
      if(tipo==='select')tipos.forEach(t=>input.add(new Option(t,t)));
      else{input.type=tipo;input.maxLength=k==='fonte'?220:130;}
      input.value=d[k]|| (k==='tipo'?tipos[0]:'');
    }
    const rem=add(row,'button','Remover entrada');rem.type='button';rem.className='btn-ghost-sm';rem.onclick=()=>{if(!ocupado)row.remove();};
  }
  async function carregar(gravar=false){
    const pin=state.coachPin,n=Number(ano.value);
    if(!pin||ocupado||(gravar&&(anoCarregado!==n||dono!==pin)))return;
    ocupado=true;publicar.disabled=sugerirLocais.disabled=salvar.disabled=novo.disabled=abrir.disabled=ano.disabled=true;status.textContent=gravar?'Salvando…':'Carregando…';
    try{
      const itens=[...lista.children].map(row=>Object.fromEntries([...row.querySelectorAll('[data-campo]')].map(i=>[i.dataset.campo,i.value])));
      const r=await api({action:'vd1462Calendario',pin,ano:n,salvar:gravar,revisao,publicado:publicar.checked,itens:gravar?itens:undefined,_vdBackground:true});
      if(state.coachPin!==pin)return;
      if(!r.ok)throw Error(r.erro);
      sugestoesLocais=r.sugestoes||[];publicar.checked=r.publicado===true;revisao=r.revisao;anoCarregado=n;dono=pin;lista.replaceChildren();r.itens.forEach(item);
      el('vd1462-nacionais').textContent=r.nacionais.map(e=>e.inicio.slice(5).split('-').reverse().join('/')+' '+e.descricao).join(' · ');
      status.textContent=(gravar?'Salvo. ':'')+(r.publicado?'Feriados locais publicados. Compromissos e férias: use Visibilidade no Google profissional.':'Feriados locais não publicados. Compromissos e férias: use Visibilidade no Google profissional.');
      if(gravar)window.dispatchEvent(new Event('vd483Calendario'));
    }catch(e){status.textContent=e.message;}
    finally{ocupado=false;ano.disabled=abrir.disabled=false;publicar.disabled=sugerirLocais.disabled=salvar.disabled=novo.disabled=(anoCarregado!==Number(ano.value)||dono!==state.coachPin);}
  }
  sugerirLocais.onclick=()=>{
    const datas=new Set([...lista.children].filter(row=>row.querySelector('[data-campo=tipo]').value==='Municipal Itabirito')
      .map(row=>row.querySelector('[data-campo=inicio]').value));
    const novas=sugestoesLocais.filter(e=>!datas.has(e.inicio));
    novas.forEach(item);
    status.textContent=novas.length?'Confira as datas acrescentadas e salve o ano.':'As datas sugeridas já estão na lista.';
  };
  painel.addEventListener('toggle',()=>{if(painel.open&&(dono!==state.coachPin||anoCarregado===null))carregar();});
  abrir.onclick=()=>carregar();salvar.onclick=()=>carregar(true);novo.onclick=()=>item();ano.oninput=()=>{sugerirLocais.disabled=publicar.disabled=salvar.disabled=novo.disabled=true;status.textContent='Carregue o ano para editar.';};
})();

