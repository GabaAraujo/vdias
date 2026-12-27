(() => {
  const byId=id=>document.getElementById(id);
  const dialog=byId('vd1463-cal-dialog'), ano=byId('vd1463-cal-ano'), img=byId('vd1463-cal-card'), msg=byId('vd1463-cal-msg');
  const anoAtual=Number(new Intl.DateTimeFormat('en',{year:'numeric',timeZone:'America/Sao_Paulo'}).format(new Date()));
  for(const n of [anoAtual-1,anoAtual,anoAtual+1])ano.add(new Option(n,n,n===anoAtual,n===anoAtual));
  const data=s=>s.slice(5).split('-').reverse().join('/');
  let token=0;
  const lista=byId('vd-agenda-lista'),imagem=byId('vd-agenda-imagem');
  function limparLista(){
    lista.replaceChildren();
    imagem.hidden=true;
    imagem.open=false;
  }
  function desenhar(itens){
    const titulo=document.createElement('h3');
    titulo.textContent='Feriados e descansos do treinador';
    lista.append(titulo);
    if(!itens.length){
      lista.append('Nenhuma data cadastrada para este ano.');
      return;
    }
    imagem.hidden=false;
    const canvas=document.createElement('canvas');canvas.width=900;
    const ctx=canvas.getContext('2d'), linhas=[];
    ctx.font='30px Arial';
    for(const item of itens){
      const periodo=item.inicio.slice(0,4)!==item.fim.slice(0,4)?[item.inicio,item.fim].map(x=>x.split('-').reverse().join('/')).join(' a '):data(item.inicio)+(item.fim===item.inicio?'':' a '+data(item.fim));
      const linhaAgenda=document.createElement('article');
      const quando=document.createElement('strong');
      quando.textContent=periodo;
      linhaAgenda.append(quando,item.titulo);
      lista.append(linhaAgenda);
      const textos=[];
      let linha='';
      for(const palavra of item.titulo.split(/\s+/)){
        if(linha && ctx.measureText(linha+' '+palavra).width>690){textos.push(linha);linha='';}
        if(ctx.measureText(palavra).width>690){
          let parte='';
          for(const letra of palavra){
            if(ctx.measureText(parte+letra).width>690){textos.push(parte);parte='';}
            parte+=letra;
          }
          linha=parte;continue;
        }
        linha+=(linha?' ':'')+palavra;
      }
      textos.push(linha);
      linhas.push({periodo,textos});
    }
    canvas.height=152+linhas.reduce((total,x)=>total+38+36*x.textos.length,28);
    ctx.fillStyle='#151515';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle=getComputedStyle(dialog).getPropertyValue('--accent').trim();ctx.font='bold 42px Arial';ctx.fillText('V.DIAS | Calendário '+ano.value,48,67);
    ctx.fillStyle='#ddd';ctx.font='28px Arial';ctx.fillText('Feriados e descansos do treinador',48,112);
    let y=154;
    for(const row of linhas){
      ctx.fillStyle=getComputedStyle(dialog).getPropertyValue('--accent').trim();ctx.font='bold 26px Arial';ctx.fillText(row.periodo,48,y+18);
      y+=36;ctx.font='30px Arial';ctx.fillStyle='#eee';
      for(const t of row.textos){ctx.fillText(t,48,y+18);y+=36;}
      y+=2;
    }
    img.alt='Calendário '+ano.value+'. '+itens.map(x=>data(x.inicio)+(x.fim===x.inicio?'':' a '+data(x.fim))+' '+x.titulo).join('. ');
    img.src=canvas.toDataURL('image/png');img.hidden=false;
  }
  async function carregar(){
    limparLista();
    const seq=++token,codigo=state.aluno?.codigo;
    const avisos=byId('vd485-avisos');avisos.replaceChildren();
    img.hidden=true;img.removeAttribute('src');msg.textContent='Carregando…';
    try{
      const r=await api({action:'vd1463CalendarioAluno',codigo,ano:Number(ano.value),_vdBackground:true});
      if(seq!==token||!dialog.open||state.aluno?.codigo!==codigo)return;
      if(!r.ok)throw Error(r.erro);
      for(const x of r.avisos485||[]){
        const box=document.createElement('article'),titulo=document.createElement('strong');
        titulo.textContent=x.data.split('-').reverse().join('/')+(x.dataFim&&x.dataFim!==x.data?' a '+x.dataFim.split('-').reverse().join('/'):'')+' · '+(x.diaInteiro?'Dia inteiro':x.hora+' – '+x.fim);
        box.append(titulo,x.texto);avisos.append(box);
      }
      desenhar(r.itens);msg.textContent=r.avisosIndisponiveis?'Avisos temporariamente indisponíveis. Tente novamente mais tarde.':'';
    }catch(e){if(seq===token)msg.textContent=e.message;}
  }
  byId('vd1463-cal-aluno').onclick=()=>{if(state.aluno?.codigo&&!dialog.open){dialog.showModal();carregar();}};
  ano.onchange=carregar;
  byId('vd421-atualizar-aluno').onclick=carregar;
  function limpar486(){
    limparLista();
    token++;byId('vd485-avisos').replaceChildren();img.hidden=true;img.alt='';img.removeAttribute('src');msg.textContent='';
  }
  window.vd486FecharCalendario=()=>{limpar486();if(dialog.open)dialog.close();};
  dialog.addEventListener('close',()=>{if(!dialog.open)limpar486();});
  document.addEventListener('visibilitychange',()=>{
    if(!dialog.open)return;
    if(document.hidden)limpar486();
    else if(state.aluno?.codigo)carregar();
    else window.vd486FecharCalendario();
  });
})();
