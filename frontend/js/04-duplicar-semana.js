(function(){
document.getElementById('btn-duplicar-semana-fila').onclick=function(){
 if(salvandoFilaPrescricao||!filaPrescricao.length){showToast('Adicione exercícios à fila primeiro.','warning');return;}
 vdCopyWeeks(true);
};
document.getElementById('vd-copy-saved').onclick=()=>vdCopyWeeks(false);
function vdCopyWeeks(queue){
 if(!state.activePrescAluno)return;
 const codigo=state.activePrescAluno.codigo, source=queue?filaPrescricao:state.activePrescList;
 const origins=[...new Set(source.map(x=>Number(x.semana)))].filter(Number.isInteger).sort((a,b)=>a-b);
 if(!origins.length){showToast('Não há treino para duplicar.','warning');return;}
 const overlay=document.createElement('div');overlay.className='conclusao-overlay on';
 const f=document.createElement('form');f.className='conclusao-card';overlay.append(f);
 f.innerHTML='<h3>Duplicar '+(queue?'fila':'treino salvo')+'</h3><label class="form-label">Semana de origem</label><select class="vd-select" id="vd-copy-origin"></select><label class="form-label" style="margin-top:12px">Sessões</label><select class="vd-select" id="vd-copy-mode"><option value="one">Sessão selecionada</option><option value="all">Todas as sessões</option></select><p>Semanas de destino</p><div id="vd-copy-targets" style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px"></div><button type="button" class="btn-ghost-sm" id="vd-copy-all">Selecionar todas</button><button type="submit" class="btn-gold">Duplicar</button><button type="button" class="btn-ghost-sm" id="vd-copy-cancel">Cancelar</button>';
 const origin=f.querySelector('#vd-copy-origin');origins.forEach(w=>origin.add(new Option('Semana '+w,w)));if(origins.includes(Number(prescSemana.value)))origin.value=prescSemana.value;
 const targets=f.querySelector('#vd-copy-targets');const available=Array.from(prescSemana.options).map(o=>Number(o.value));
 function refresh(){targets.replaceChildren();available.filter(w=>w!==Number(origin.value)).forEach(w=>{const l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.value=w;l.append(c,' '+w);targets.append(l);});}origin.onchange=refresh;refresh();
 f.querySelector('#vd-copy-all').onclick=()=>targets.querySelectorAll('input').forEach(c=>c.checked=true);f.querySelector('#vd-copy-cancel').onclick=()=>overlay.remove();
 f.onsubmit=async e=>{e.preventDefault();const weeks=[...targets.querySelectorAll('input:checked')].map(c=>Number(c.value)),from=Number(origin.value),session=f.querySelector('#vd-copy-mode').value==='one'?prescSessao.value:'';
 if(!state.activePrescAluno||state.activePrescAluno.codigo!==codigo){overlay.remove();return;}
 if(!weeks.length){showToast('Selecione as semanas.','warning');return;}
 const base=source.filter(x=>String(x.exercicio||'').trim()&&Number(x.semana)===from&&(!session||String(x.sessao).trim().toUpperCase()===session));if(!base.length){showToast('Origem vazia.','warning');return;}
 const conflict=queue&&weeks.some(w=>filaPrescricao.some(x=>String(x.exercicio||'').trim()&&Number(x.semana)===w&&base.some(b=>String(b.sessao).trim().toUpperCase()===String(x.sessao).trim().toUpperCase())));if(conflict){showToast('Destino já contém exercícios na fila.','warning');return;}
 if(!confirm('Copiar '+base.length+' exercícios para '+weeks.length+' semanas? '+(queue?'':'Sessões ocupadas serão preservadas.')))return;
 if(queue){const copies=weeks.flatMap(w=>base.map(x=>({...x,semana:w})));if(filaPrescricao.length+copies.length>200){showToast('Limite de 200 itens na fila.','warning');return;}filaPrescricao=filaPrescricao.concat(copies);filaIdEnvio=null;atualizarFilaPrescricao();overlay.remove();showToast('Fila duplicada. Revise e salve.','success');return;}
 const btn=f.querySelector('[type=submit]');btn.disabled=true;try{const r=await api({action:'vdDuplicarPresc',pin:state.coachPin,codigo,origem:from,semanas:weeks,sessao:session});if(!r||!r.ok)throw Error(r?.erro||'Falha ao duplicar');overlay.remove();showToast(r.total+' exercícios duplicados.'+(r.ignorados?.length?' Preservadas: '+r.ignorados.join('; '):''),r.ignorados?.length?'warning':'success');await carregarPrescricaoCoach();}catch(err){showToast(err.message,'error');}finally{btn.disabled=false;}};
 document.body.append(overlay);
}


})();
