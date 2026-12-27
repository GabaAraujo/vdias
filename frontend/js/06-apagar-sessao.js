(function(){
 var a=document.getElementById('vd-del-session'),b=document.getElementById('vd-del-week');
 async function excluir(modo){
 if(!state.activePrescAluno||a.disabled||b.disabled)return;
 const codigo=state.activePrescAluno.codigo, semana=Number(prescSemana.value), sessao=prescSessao.value.trim().toUpperCase();
 const total=state.activePrescList.filter(x=>Number(x.semana)===semana&&(modo==='semana'||String(x.sessao).trim().toUpperCase()===sessao)).length;
 if(!total){showToast('Nenhum exercício para excluir.','warning');return;}
 if(!confirm('Excluir '+total+' exercícios de '+(state.activePrescAluno.nome||codigo)+' — Semana '+semana+(modo==='sessao'?' / Sessão '+vd44LetraTreinador(semana, sessao):' (todas as sessões)')+'? Os registros de execução serão mantidos.'))return;
 a.disabled=b.disabled=true;
 try{const r=await api({action:'vdExcluirBlocoPresc',pin:state.coachPin,codigo,semana,sessao,modo,confirmado:true,totalEsperado:total});if(!r||!r.ok)throw Error(r&&r.erro||'Falha na exclusão.');showToast(r.total+' exercícios excluídos.','success');if(state.activePrescAluno&&state.activePrescAluno.codigo===codigo)await carregarPrescricaoCoach();}catch(e){showToast(e.message,'error');}finally{a.disabled=b.disabled=false;}
 }
 a.addEventListener('click',()=>excluir('sessao'));b.addEventListener('click',()=>excluir('semana'));
})();
