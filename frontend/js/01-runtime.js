
const v14tipos=['Aquecimento','Ajuste','Válida'];
const vd47Modos=['Drop-set','Rest-pause','Cluster','Pirâmide crescente','Pirâmide decrescente'];
const vd47Grupos={'Bi-set':2,'Tri-set':3,'Super-série':2};
function vd47Pedir(it){
 if(!vd47Modos.includes(vdSepararTec(it.obs).nome))return Promise.resolve(null);
 return new Promise(resolve=>v14editar(it,resolve));
}
function v14editar(it,resolver){
 const modo=vdSepararTec(it.obs).nome,blocos=modo==='Rest-pause'||modo==='Cluster',pir=modo.startsWith('Pirâmide');
 if(modo&&!vd47Modos.includes(modo)){showToast('Edite a orientação desta técnica no lápis.','warning');resolver?.(false);return;}
 if(!Number.isInteger(+it.series)||+it.series<1||+it.series>100){showToast('Informe de 1 a 100 séries.','warning');resolver?.(false);return;}
 const aluno=state.activePrescAluno,dlg=document.createElement('dialog');
 dlg.className='v14dlg';document.body.append(dlg);
 dlg.onclose=()=>{dlg.remove();resolver?.(false)};
 const p=it.plano14?JSON.parse(JSON.stringify(it.plano14)):Array.from({length:Number(it.series)},()=>({t:2,k:Number(it.carga)||0,r:/^\d+$/.test(it.reps)?Number(it.reps):'',p:parseSegundosDescanso(it.descanso)||'',c:0,i:0,d:[]}));
 p.forEach(s=>{if(s.semCarga47){delete s.semCarga47;s.k='';s.d.forEach(t=>t.k='');}});
 function field(o,k,t,min,max){
 const l=document.createElement('label'),x=document.createElement('input');l.textContent=t;x.className='vd-input';x.type='number';x.step=k==='k'?'0.01':'1';x.min=min;x.max=max;x.required=true;x.value=o[k];x.oninput=()=>o[k]=x.value===''?'':Number(x.value);l.append(x);return l;
 }
 function render(){
 dlg.innerHTML='<form><b>'+escapeHtml(it.exercicio)+'</b><p>Personalizar séries</p><small>Os valores abaixo substituem carga, repetições e descanso do exercício principal. Use zero para desativar a descida controlada ou a isometria.</small><div class="linhas"></div><p role="alert"></p><div class="v14btn"><button type="button">Cancelar</button><button type="submit">Salvar séries</button></div></form>';
 const f=dlg.querySelector('form');
 if(modo){
  f.querySelector('p').textContent=modo+' · Prescrição por série';
  f.querySelector('small').textContent=(blocos?'Informe as repetições do primeiro bloco e de cada bloco adicional, sem repetir o total. A carga é a mesma dentro da série.':pir?'Defina as cargas e as repetições na ordem de execução.':'Informe a carga inicial e adicione reduções apenas nas séries desejadas.')+' O aluno edita somente as cargas.';
 }
 if(resolver)f.querySelector('[type=submit]').textContent='Confirmar séries';
 f.querySelector('button').onclick=()=>dlg.close();
 p.forEach((s,j)=>{
 const b=document.createElement('div');b.className='v14set';b.innerHTML='<strong>Série '+(j+1)+'</strong><select aria-label="Tipo da série '+(j+1)+'">'+v14tipos.map((t,k)=>'<option value="'+k+'">'+t+'</option>').join('')+'</select>';
 const sel=b.querySelector('select');sel.value=s.t;sel.onchange=()=>s.t=Number(sel.value);
 b.append(field(s,'k','Carga (kg)',0,10000),field(s,'r','Repetições',1,1000),field(s,'p','Descanso (s)',1,3600),field(s,'c','Descida (s)',0,120),field(s,'i','Isometria (s)',0,600));
 function btn(t,fn){const a=document.createElement('button');a.type='button';a.textContent=t;a.onclick=()=>{const top=dlg.scrollTop;fn();render();dlg.scrollTop=top};b.append(a)}
 if(j)btn('Copiar anterior',()=>p[j]=JSON.parse(JSON.stringify(p[j-1])));
 s.d.forEach((t,k)=>{
  if(blocos)b.append(field(t,'pausa','Pausa antes do bloco '+(k+2)+' (s)',1,3600),field(t,'r','Repetições',1,1000));
  else b.append(field(t,'k','Redução '+(k+1)+' (kg)',0,10000),field(t,'r','Repetições',1,1000));
  btn(blocos?'Excluir bloco '+(k+2):'Excluir redução '+(k+1),()=>s.d.splice(k,1));
 });
 if(!pir)btn(blocos?'+ Bloco':'+ Redução',()=>s.d.push(blocos?{pausa:'',r:''}:{k:'',r:''}));
 f.querySelector('.linhas').append(b);
 });
 if(it.plano14){const a=document.createElement('button');a.type='button';a.textContent='Voltar à prescrição geral';a.onclick=()=>{if(confirm('Remover a personalização deste exercício?'))salvar(null)};f.append(a)}
 f.onsubmit=e=>{e.preventDefault();salvar(p)};
 async function salvar(plano){
 if(state.activePrescAluno!==aluno)return dlg.close();
 if(resolver && plano===null){resolver(null);dlg.close();return;}
 if(plano){
  const err=f.querySelector('[role=alert]');
  if((blocos||modo==='Drop-set')&&!p.some(x=>x.d.length)){err.textContent=blocos?'Adicione pelo menos um bloco.':'Adicione pelo menos uma redução.';return;}
  if(p.some(x=>x.d.some((t,j)=>!blocos&&t.k>=(j?x.d[j-1].k:x.k)))){err.textContent='Cada redução deve ter carga menor que a etapa anterior.';return;}
  if(p.reduce((a,x)=>a+1+x.d.length,0)>180){err.textContent='Limite de 180 etapas.';return;}
  if(resolver){resolver(plano);dlg.close();return;}
 }
 const btns=f.querySelectorAll('button,input,select');btns.forEach(b=>b.disabled=true);
 try{
 const r=await api({action:'vd141Salvar',pin:state.coachPin,codigo:aluno.codigo,semana:it.semana,sessao:it.sessao,posicao:it.posicao,exercicio:it.exercicio,antes:it.revisao14||'',tecnica47:modo?'[Técnica: '+modo+']':'',plano});
 if(!r?.ok)throw Error(r?.erro||'Não foi possível salvar.');
 dlg.close();if(state.activePrescAluno===aluno)await carregarPrescricaoCoach();
 }catch(e){f.querySelector('[role=alert]').textContent=e.message;btns.forEach(b=>b.disabled=false)}
 }
 }
 render();dlg.showModal();
}
function vd472Incompativel(r,n){
 return !!r?.simples47&&(!Array.isArray(r.valores)||r.valores.length!==n+3);
}
function vd471Migrar(r,n,reps,base){
 if(!r||r.simples47)return r;
 if(r.rev14||r.etapas||r.repsFeitas||!Array.isArray(r.valores))return null;
 const v=r.valores,pares=v.length===2*n+3;
 if(!pares&&v.length!==3||r.piramide&&!pares)return null;
 const antiga=pares&&!r.cargaManual,offset=antiga?v.length-3:0;
 const cargas=[];
 for(let i=0;i<n;i++){
  const j=(antiga?0:2)+2*i;
  if(r.piramide&&v[j+1]&&String(v[j+1])!==String(reps)&&Number(v[j+1])!==vdRepsVolume_(reps))return null;
  const kg=r.piramide?v[j]:v[offset];
  cargas.push(kg==null||kg===''?String(base):String(kg));
 }
 return {...r,simples47:true,cargaManual:false,piramide:false,valores:[...cargas,String(base||''),v[offset+1],v.at(-1)]};
}
function vd47Simples(item,rascunho){
 const nome=String(item.metodo||vdSepararTec(item.obs).nome).trim();
 const n=Number(item.series);
 if(!Number.isInteger(n)||n<1||n>100||!vdRepsVolume_(item.reps)||nome==='Isometria')return null;
 if(rascunho&&!rascunho.simples47&&(vd47Modos.includes(nome)||!vd471Migrar(rascunho,n,item.reps,Number(item.carga)||0)))return null;
 return Array.from({length:n},()=>({t:2,r:String(item.reps),k:Number(item.carga)||0,p:parseSegundosDescanso(item.descanso),c:0,i:0,d:[],simples:true,semCarga47:!Number(item.carga)}));
}
function v14guia(s){
 return [s.c?'Desça em '+s.c+' segundos.':'',s.i?'Mantenha a posição indicada por '+s.i+' segundos.':'',s.d.length?(s.d[0].pausa?'Faça as pausas indicadas entre os blocos da mesma série.':'Reduza a carga na ordem indicada antes de descansar.') :''].filter(Boolean).join(' ');
}
function v14html(p,modo=''){
 const grupos=[],validas=p.filter(s=>s.t===2).length;
 p.forEach((s,i)=>{const a=grupos.at(-1);if(a&&JSON.stringify(a.s)===JSON.stringify(s))a.f=i;else grupos.push({s,i,f:i})});
 const nome=g=>g.i===g.f?'Série '+(g.i+1):'Séries '+(g.i+1)+' a '+(g.f+1);
 const dicas=grupos.filter(g=>v14guia(g.s)).map(g=>'<p><b>'+nome(g)+'</b> · '+escapeHtml(v14guia(g.s))+'</p>').join('');
 return '<div class="v14bloc"><div>'+(p.length===validas?'':p.length+(p.length===1?' série':' séries')+' · ')+validas+(validas===1?' série válida':' séries válidas')+'</div>'+
 (p[0]?.simples&&['Drop-set','Rest-pause','Cluster'].includes(modo)?'<small>Registro das séries principais. Etapas extras sem prescrição detalhada.</small>':'')+
 (dicas||modo?'<details class="v14aviso"><summary>⚠ Atenção! '+(modo?escapeHtml(modo)+' · Como fazer?':'Este exercício contém técnicas.')+'</summary>'+(modo?'<p>'+escapeHtml(vd47Orientar(modo))+'</p>':'')+dicas+'</details>':'')+
 '<table class="v465"><thead><tr><th>Série</th><th>Tipo</th><th>Repetições</th><th>Carga (kg)</th></tr></thead><tbody>'+
 p.map((s,i)=>[s,...s.d].map((t,j)=>{
 const label='Série '+(i+1),tipo=j?(t.pausa?'Pausa '+t.pausa+' s · Bloco '+(j+1):'Redução '+j):v14tipos[s.t];
 return '<tr data-de="'+i+'" data-ate="'+i+'"><td>'+label+'</td><td style="color:'+['#ffd460','#91c7ff','#61e6a0'][s.t]+'">'+tipo+'</td><td>'+escapeHtml(String(t.r))+'</td><td>'+(t.pausa?'Mesma carga':'<div class="vd-ajuste"><button type="button" class="vd-passo" data-passo="-1" aria-label="Diminuir meio quilo, '+label+', '+tipo+'">−</button><input aria-label="Carga em kg, '+label+', '+tipo+'" class="v14val" type="number" inputmode="decimal" min="0" max="10000" step="0.01" required value="'+escapeHtml(s.semCarga47?'':String(t.k))+'"><button type="button" class="vd-passo" data-passo="1" aria-label="Aumentar meio quilo, '+label+', '+tipo+'">+</button></div>')+'</td></tr>' 
 }).join('')).join('')+'</tbody></table><div class="v14prox"></div></div>';
}
function v14sync(card){
 const p=card?.plano14;if(!p)return;
 const k=card.dataset.chave,n=Number(seriesContador[k]||0),b=card.querySelector('.descanso-btn'),rod=!!descansoTimers[k],s=p[n];
 card.querySelectorAll('.v14bloc tr[data-de]').forEach(r=>{r.classList.toggle('agora',!!b&&n>=+r.dataset.de&&n<=+r.dataset.ate);r.classList.toggle('vd-serie-feita',n>+r.dataset.ate)});
 const guia=s?v14guia(s):'';
 card.querySelector('.v14prox').textContent=s?(n||guia?(n?'A seguir · Série ':'Série ')+(n+1)+' · '+s.r+' repetições. '+guia:''):'Ao concluir o exercício, marque Feito.';
 if(!b)return;
 b.disabled=!rod&&!s;
 b.textContent=rod?'Pular descanso':s?'Registrar série e descansar':'Fim das séries';
 card.querySelector('.descanso-label').textContent='Descanso após a série '+Math.min(n+(rod?0:1),p.length);
 if(!rod){b.dataset.seg=s?s.p:0;const tempo=card.querySelector('.descanso-tempo');tempo.className='descanso-tempo';tempo.textContent=formatarSegundos(s?s.p:0)}
}
function v14ler(card){
 const inputs=card.querySelectorAll('.v14val');let i=0;
 const cargas=[],reps=[];
 for(const s of card.plano14){
  const partes=[s,...s.d];
  let base,ultima;
  cargas.push(partes.map((parte,j)=>{
   if(parte.pausa)return base;
   const el=inputs[i++];
   if(!el||el.value===''||!el.checkValidity()){el?.focus();throw Error('Confira a carga de cada série. Use 0 para uma série sem peso adicional.')}
   const kg=Number(el.value);
   if(j&&kg>=ultima){el.focus();throw Error('Cada redução precisa de carga menor que a anterior.');}
   ultima=kg;if(!j)base=String(kg);
   return String(kg);
  }).join('//'));
  reps.push(partes.map(t=>s.simples?vdRepsVolume_(t.r):t.r).join('//'));
 }
 if(i!==inputs.length)throw Error('Reabra a sessão para conferir as séries.');
 return [cargas.join('/'),reps.join('/')];
}
function vd465Restaurar(campos,valores){
 const n=campos.filter(el=>el.classList.contains('v14val')).length;
 if(!n||valores.length!==campos.length+n)return valores;
 let i=0;
 return campos.map(el=>{const valor=valores[i++];if(el.classList.contains('v14val'))i++;return valor;});
}
    var ANAMNESE_PUBLICA = document.getElementById('vd-runtime-source').getAttribute('data-anamnese') || '';

    function vd14Expandir(data){
      if(!Array.isArray(data.refs14))return data;
      const refs=data.refs14.map(s=>JSON.parse(s));
      for(const it of data.prescricao){
        const [dica,video,biblioteca]=refs[it.ref14];
        it.dica=dica;it.video=video;
        if(biblioteca)it.biblioteca={...biblioteca};
        delete it.ref14;
      }
      data.progresso=data.progresso.map(([data,semana,sessao,exercicio,posicao,principal,alternativa,revisao])=>
        ({data,semana,sessao,exercicio,posicao,principal:principal||exercicio,alternativa,revisao}));
      delete data.refs14;
      return data;
    }
    const VD4_SESSAO = 'vd4:sessao';
    let vd4Sessao = null;
    const vd4EdicoesDaVisita = new Map();
    const vd4EnviosDaVisita = new Set();
    let vd4Abrindo = false;
    let vd4EnvioAtual = null;
    let vd4BloqueioArmazenamento = false;
    let vd4Progresso = [];
    let vd4SincronizarTimer;
    let vd4RetryTimer;
    let vd4RetryDelay = 2500;

    const state = {
      aluno: null,
      prescricao: [],
      coachPin: null,
      coachAlunos: [],
      activePrescAluno: null,
      activePrescList: [],
      editingAluno: null,
      evolucaoOrigin: 'screen-aluno-plano',
      evolucaoTarget: null,
      piramideAtiva: {},
      dicaAberta: {},
      ultimasCargas: {},
      avalAluno: null,
      avalEditando: null,
      anamAluno: null,
      anamPublicoCodigo: null,
      anamEtapa: 1,
      anamDados: {},
      notificacoes: [],
      filtroTipo: ''
    };

    let activeRequestsCount = 0;
    const spinner = document.getElementById('loading-spinner');

    function updateSpinner(inc) {
      activeRequestsCount += inc;
      if (activeRequestsCount > 0) {
        spinner.style.display = 'flex';
      } else {
        activeRequestsCount = 0;
        spinner.style.display = 'none';
      }
    }

    function escapeHtml(v) {
      return String(v === null || v === undefined ? '' : v)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
        .replace(/`/g, '&#96;');
    }

    function showToast(mensagem, tipo) {
      var container = document.getElementById('toast-container');
      if (!container) return;
      var el = document.createElement('div');
      el.className = 'custom-toast ' + (tipo || 'success');
      el.textContent = mensagem;
      container.appendChild(el);
      setTimeout(function () {
        el.style.opacity = '0';
        el.style.transition = 'opacity 0.25s';
        setTimeout(function () {
          if (el.parentNode) el.parentNode.removeChild(el);
        }, 260);
      }, 3000);
    }

    function getTodayFormatted() {
      return vdTreinoData();



    }

    function api(params) {
      return new Promise((resolve, reject) => {
         
        const semBloqueio = params && params._vdBackground === true;
        if (!semBloqueio) updateSpinner(1);
        let isDone = false;
        let timer = null;
        function finish(fn, value) {
          if (isDone) return;
          isDone = true;
          if (timer) clearTimeout(timer);
          if (!semBloqueio) updateSpinner(-1);
          fn(value);
        }
        timer = setTimeout(function () {
          finish(reject, new Error('Tempo esgotado'));
        }, 90000);
        var dados = {};
        for (var k in params) {
          if (Object.prototype.hasOwnProperty.call(params, k) && k !== 'callback' && k !== '_vdBackground') {
            dados[k] = params[k];
          }
        }
        if (vd4Sessao && !dados.tokenAluno && state.aluno && dados.codigo === state.aluno.codigo && !dados.pin) dados.tokenAluno = vd4Sessao.token;
        if(vd4Sessao?.espelho && state.aluno && dados.codigo===state.aluno.codigo &&
           ['vd4RegistrarLote','ultimasCargas','prescricao'].includes(dados.action)){
          dados.operacao=dados.action;dados.action='vd46Espelho';dados.pin=state.coachPin;
          delete dados.tokenAluno;
        }
        if(['entradaAlunoVD853','vd4Retomar'].includes(dados.action))dados.formatoVD14=1;
        if (typeof google === 'undefined' || !google.script || !google.script.run) {
          if (typeof window.vdiasApiHttp !== 'function') {
            finish(reject, new Error('A API de teste não carregou.'));
            return;
          }
          window.vdiasApiHttp(dados).then(function (data) {
            if (data && typeof data === 'object') {
              try {finish(resolve, vd14Expandir(data));}
              catch(e){finish(reject,new Error('Não foi possível ler o plano. Tente novamente.'));}
            } else {
              finish(reject, new Error('Resposta invalida do servidor'));
            }
          }).catch(function (err) {
            finish(reject, new Error((err && err.message) ? err.message : 'Sem conexão com o servidor de teste'));
          });
          return;
        }
        try {
          google.script.run
            .withSuccessHandler(function (data) {
              if (data && typeof data === 'object') {
                try {finish(resolve, vd14Expandir(data));}
                catch(e){finish(reject,new Error('Não foi possível ler o plano. Tente novamente.'));}
              } else {
                finish(reject, new Error('Resposta invalida do servidor'));
              }
            })
            .withFailureHandler(function (err) {
              finish(reject, new Error((err && err.message) ? err.message : 'Sem conexão com a planilha'));
            })
            .apiServidor(dados);
        } catch (e) {
          finish(reject, new Error('Sem conexão com a planilha'));
        }
      });
    }

    var ONBOARDING_KEY = 'vd_onboarding_visto';

    function onboardingJaVisto() {
      try {
        return localStorage.getItem(ONBOARDING_KEY) === '1';
      } catch (e) {
        return false;
      }
    }

    function marcarOnboardingVisto() {
      try {
        localStorage.setItem(ONBOARDING_KEY, '1');
      } catch (e) {
        console.warn('localStorage bloqueado:', e);
      }
    }

    function talvezMostrarOnboarding() {
      if (onboardingJaVisto()) return false;
      navigateTo('screen-onboarding');
      return true;
    }
    function vd83Ir(id, autorizado = false) {
      if(vd4Sessao?.espelho){id='vd83-treinos';autorizado=true;}
      if (id === 'vd83-treinos' && !autorizado) {
        return vdTreinoIniciar(selSemanaAluno.value,selSessaoAluno.value,() => vd83Ir(id,true));
      }
      const treino = id === 'vd83-treinos';
      const mais = id === 'vd83-mais';
      const home = document.getElementById('vd83-home');
      const workout = document.getElementById('vd83-workout');
      const maisEl = document.getElementById('vd83-mais');
      if (home) home.hidden = treino || mais;
      if (workout) workout.hidden = !treino;
      if (maisEl) maisEl.hidden = !mais;
      try { sessionStorage.setItem('vdias:aluno-pane', treino ? 'treino' : mais ? 'mais' : 'hoje'); } catch (_) {}
      if (!treino) vdTreinoNoInicio();
      document.dispatchEvent(new Event('vd:aba'));
      window.scrollTo({top:0,behavior:'auto'});
      if (vd4Sessao) vd4SalvarNavegacao();
    }

    function vd842YoutubeId(raw) {
      try {
        const u = new URL(raw);
        if (!['https:', 'http:'].includes(u.protocol)) return '';
        const host = u.hostname.toLowerCase();
        const parts = u.pathname.split('/').filter(Boolean);
        let id = '';
        if (host === 'youtu.be') id = parts[0];
        else if (['youtube.com','www.youtube.com','m.youtube.com','www.youtube-nocookie.com','youtube-nocookie.com'].includes(host)) {
          id = parts[0] === 'watch' ? u.searchParams.get('v') : ['shorts','embed','live','v'].includes(parts[0]) ? parts[1] : '';
        }
        return /^[A-Za-z0-9_-]{11}$/.test(id || '') ? id : '';
      } catch (_) { return ''; }
    }
    function vd842FecharVideo(wrap) {
      const panel = wrap.querySelector('.vd842-player');
      const btn = wrap.querySelector('.vd842-video-btn');
      panel.replaceChildren(); panel.hidden = true;
      btn.textContent = '▶ Ver vídeo'; btn.setAttribute('aria-expanded','false');
    }
    function vd842AlternarVideo(btn) {
      const wrap = btn.closest('.vd-video-aluno');
      const panel = wrap.querySelector('.vd842-player');
      if (!panel.hidden) { vd842FecharVideo(wrap); return; }
      document.querySelectorAll('.vd-video-aluno').forEach(other => { if(other !== wrap && other.querySelector('.vd842-player')) vd842FecharVideo(other); });
      const id = vd842YoutubeId(wrap.dataset.video);
      if (id) {
        const frame = document.createElement('iframe');
        frame.title = 'Demonstração do exercício';
        frame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?playsinline=1&rel=0';
        frame.referrerPolicy = 'strict-origin-when-cross-origin';
        frame.allow = 'encrypted-media; picture-in-picture; fullscreen';
        frame.allowFullscreen = true;
        panel.appendChild(frame);
      }
      const note = document.createElement('p');
      note.textContent = id ? 'Se o vídeo não reproduzir aqui: ' : 'Este link não possui um player integrado compatível. ';
      try {
        const u = new URL(wrap.dataset.video);
        if (u.protocol === 'https:' || u.protocol === 'http:') {
          const link = document.createElement('a'); link.href = u.href; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.textContent = 'Abrir vídeo externamente (opcional)'; note.appendChild(link);
        }
      } catch (_) {}
      panel.appendChild(note); panel.hidden = false;
      btn.textContent = '▲ Fechar vídeo'; btn.setAttribute('aria-expanded','true');
    }

    function navigateTo(screenId) {
      if (screenId !== 'screen-evolucao') {
        vd08Fechar();
        vdTreinoFecharPainel();
      }
      if (screenId === 'screen-aluno-plano' && !document.getElementById(screenId).classList.contains('active')) {
        let pane = 'hoje';
        try { pane = sessionStorage.getItem('vdias:aluno-pane') || 'hoje'; } catch (_) {}
        const home = document.getElementById('vd83-home');
        const workout = document.getElementById('vd83-workout');
        const maisEl = document.getElementById('vd83-mais');
        if (home) home.hidden = pane !== 'hoje';
        if (workout) workout.hidden = pane !== 'treino';
        if (maisEl) maisEl.hidden = pane !== 'mais';
      }
      if (screenId !== "screen-aluno-plano") document.querySelectorAll(".vd-video-aluno").forEach(w => { if(w.querySelector(".vd842-player")) vd842FecharVideo(w); });
      document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
      const target = document.getElementById(screenId);
      if (target) {
        target.classList.add('active');
        document.dispatchEvent(new CustomEvent('vd:tela', {detail: screenId}));
        if(screenId==='screen-coach-pin'){const portrait=target.querySelector('[data-vdp-src]');if(portrait&&!portrait.hasAttribute('src'))portrait.src=portrait.dataset.vdpSrc;}
        window.scrollTo(0, 0);
        if (vd4Sessao) vd4SalvarNavegacao();
      }
    }

     
     
     
    function chaveExercicio(item) {
      return item.posicao ? item.posicao + (item.alternativa ? '_' + item.alternativa : '') : encodeURIComponent(vd4ChaveLegada(item));
    }

     
     
     
    window.abrirComparar = function (codigo, nome) {
      state.activePrescAluno = { codigo, nome };
      document.getElementById('cmp-aluno-nome').textContent = nome;
      document.getElementById('cmp-aluno-codigo').textContent = codigo;
      navigateTo('screen-comparar');
      if (typeof window.carregarComparacao === 'function') {
        window.carregarComparacao();
      }
    };

    window.abrirVolume = function (codigo, nome) {
      state.activePrescAluno = { codigo, nome };
      document.getElementById('vol-aluno-nome').textContent = nome;
      document.getElementById('vol-aluno-codigo').textContent = codigo;
      navigateTo('screen-volume');
      if (typeof window.carregarVolume === 'function') {
        window.carregarVolume();
      }
    };
    window.baixarPdfPlano = async function (codigo, nome) {
      showToast('Gerando PDF...', 'warning');
      try {
        var res = await api({ action: 'gerarPdfPlano', pin: state.coachPin, codigo: codigo });
        if (!res || !res.ok) {
          showToast((res && res.erro) || 'Erro ao gerar PDF', 'error');
          return;
        }
        var bin = atob(res.base64);
        var bytes = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        var blob = new Blob([bytes], { type: 'application/pdf' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = res.nome || ('Plano_' + codigo + '.pdf');
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
        showToast('PDF gerado: ' + res.semanas + ' semana(s), ' + res.exercicios + ' exercício(s)', 'success');
      } catch (err) {
        showToast(err.message || 'Sem conexão', 'error');
      }
    };
    document.querySelectorAll('.btn-back').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.target;
        if (target) navigateTo(target);
      });
    });

    document.getElementById('btn-goto-aluno').addEventListener('click', () => {
      document.getElementById('aluno-codigo-input').value = '';
      document.getElementById('aluno-login-error').style.display = 'none';
      navigateTo('screen-aluno-login');
      setTimeout(() => document.getElementById('aluno-codigo-input').focus(), 150);
    });

    document.getElementById('btn-goto-coach').addEventListener('click', () => {
      document.getElementById('coach-pin-input').value = '';
      document.getElementById('coach-pin-error').style.display = 'none';
      navigateTo('screen-coach-pin');
      setTimeout(() => document.getElementById('coach-pin-input').focus(), 150);
    });

    const alunoCodigoInput = document.getElementById('aluno-codigo-input');
    const alunoLoginError = document.getElementById('aluno-login-error');
    alunoCodigoInput.addEventListener('input', () => {
      alunoCodigoInput.removeAttribute('aria-invalid');
      alunoLoginError.style.display = 'none';
    });

    alunoCodigoInput.addEventListener('input', (e) => {
      e.target.value = e.target.value.toUpperCase();
      alunoLoginError.style.display = 'none';
    });

    let vd853Entrando = false;
    document.getElementById('form-aluno-login').addEventListener('submit', async e => {
      e.preventDefault();
      const codigo = alunoCodigoInput.value.trim().toUpperCase();
      if (!codigo || vd853Entrando) return;
      vd853Entrando = true;
      alunoLoginError.style.display = 'none';
      const inicio = performance.now();
      try {
        const resp = await api({action:'entradaAlunoVD853',codigo});
        vd02Medir('consulta de entrada', inicio);
        await vd4Entrar(resp,false,inicio);
      }
      catch (err) { vd4ErroLogin(err.message || 'Acesso indisponível.'); }
      finally { vd853Entrando = false; }
    });

    document.getElementById('btn-onboarding-entendi').addEventListener('click', function () {
      marcarOnboardingVisto();
      navigateTo('screen-aluno-plano');
      showToast('Bom treino!', 'success');
    });
    document.getElementById('btn-aluno-ver-evolucao').addEventListener('click', () => {
      if (!state.aluno) return;
      abrirEvolucao(state.aluno.codigo, state.aluno.nome, 'screen-aluno-plano');
    });

    const selSemanaAluno = document.getElementById('select-semana-aluno');
    const selSessaoAluno = document.getElementById('select-sessao-aluno');
    const listAlunoExercicios = document.getElementById('aluno-exercicios-list');

    document.getElementById('btn-aluno-sair').addEventListener('click',vd4Sair);

    var ultimaSessaoAluno = null;
    var ultimaSemanaAluno = null;

    async function carregarProximoTreino() {
      if (!state.aluno) return;
      try {
        var resp = await api({ action: 'historico', codigo: state.aluno.codigo, _vdBackground: true });
        if (!resp || !resp.ok) return;
        var registros = resp.historico || resp.registros || resp.itens || [];
        if (!registros.length) {
          ultimaSessaoAluno = null;
          ultimaSemanaAluno = null;
          renderProximoTreino();
          return;
        }
        registros.sort(function (a, b) {
          var da = String(a.data || '').split('/');
          var db = String(b.data || '').split('/');
          var ma = da.length === 3 ? new Date(Number(da[2]), Number(da[1]) - 1, Number(da[0])).getTime() : 0;
          var mb = db.length === 3 ? new Date(Number(db[2]), Number(db[1]) - 1, Number(db[0])).getTime() : 0;
          return mb - ma;
        });
        ultimaSessaoAluno = String(registros[0].sessao || '').trim().toUpperCase() || null;
        ultimaSemanaAluno = registros[0].semana !== undefined && registros[0].semana !== null
          ? Number(registros[0].semana)
          : null;
        renderProximoTreino();
      } catch (err) {
        console.warn('carregarProximoTreino falhou:', err);
      }
    }

    function sessoesDaSemana(sem){return vd44Letras(state.prescricao,sem);}
    function semanasDisponiveis() {
      var set = {};
      state.prescricao.forEach(function (it) {
        if (it.semana !== undefined && it.semana !== null && it.semana !== '') {
          set[Number(it.semana)] = true;
        }
      });
      return Object.keys(set).map(Number).sort(function (a, b) { return a - b; });
    }

    function calcularProximoTreino() {
      var semanas = semanasDisponiveis();
      if (!semanas.length) return null;

      if (!ultimaSessaoAluno || !ultimaSemanaAluno) {
        var primeiraSem = semanas[0];
        var sess = sessoesDaSemana(primeiraSem);
        if (!sess.length) return null;
        return { semana: primeiraSem, sessao: sess[0] };
      }

      var semAtual = Number(ultimaSemanaAluno);
      var sessoesAtuais = sessoesDaSemana(semAtual);
      var idx = sessoesAtuais.indexOf(ultimaSessaoAluno);

      if (idx === -1) {
        if (sessoesAtuais.length) {
          return { semana: semAtual, sessao: sessoesAtuais[0] };
        }
        var proxSemFallback = semanas.filter(function (s) { return s > semAtual; })[0];
        if (proxSemFallback) {
          var s2 = sessoesDaSemana(proxSemFallback);
          if (s2.length) return { semana: proxSemFallback, sessao: s2[0] };
        }
        return { semana: semanas[0], sessao: sessoesDaSemana(semanas[0])[0] };
      }

      if (idx < sessoesAtuais.length - 1) {
        return { semana: semAtual, sessao: sessoesAtuais[idx + 1] };
      }

      var proximaSemana = semanas.filter(function (s) { return s > semAtual; })[0];
      if (proximaSemana) {
        var sessoesProx = sessoesDaSemana(proximaSemana);
        if (sessoesProx.length) {
          return { semana: proximaSemana, sessao: sessoesProx[0] };
        }
      }

      return { semana: semAtual, sessao: sessoesAtuais[0] };
    }

    function renderProximoTreino() {
      var wrap = document.getElementById('aluno-proximo-treino');
      var valorEl = document.getElementById('proximo-treino-valor');
      if (!wrap || !valorEl) return;

      var prox = calcularProximoTreino();
      if (!prox) {
        wrap.style.display = 'none';
        return;
      }

      var semAtualSel = Number(selSemanaAluno.value);
      var rotulo = prox.semana !== semAtualSel
        ? 'PRÓXIMO TREINO: SEMANA ' + prox.semana + ' · SESSÃO ' + vd44LetraAluno(prox.semana, prox.sessao)
        : 'PRÓXIMO TREINO: SESSÃO ' + vd44LetraAluno(prox.semana, prox.sessao);

      valorEl.textContent = rotulo.replace('PRÓXIMO TREINO: ', '');
      wrap.style.display = 'block';
      wrap.setAttribute('data-semana', String(prox.semana));
      wrap.setAttribute('data-sugestao', prox.sessao);
    }
    var ultimaSessaoAluno = null;
    var ultimaSemanaAluno = null;

    function sessoesDaSemana(sem){return vd44Letras(state.prescricao,sem);}
    function semanasDisponiveis() {
      var set = {};
      state.prescricao.forEach(function (it) {
        if (it.semana !== undefined && it.semana !== null && it.semana !== '') {
          set[Number(it.semana)] = true;
        }
      });
      return Object.keys(set).map(Number).sort(function (a, b) { return a - b; });
    }

    function calcularProximoTreino() {
      var semanas = semanasDisponiveis();
      if (!semanas.length) return null;

      if (!ultimaSessaoAluno || !ultimaSemanaAluno) {
        var primeiraSem = semanas[0];
        var sess = sessoesDaSemana(primeiraSem);
        if (!sess.length) return null;
        return { semana: primeiraSem, sessao: sess[0] };
      }

      var semAtual = Number(ultimaSemanaAluno);
      var pendente44=vd44Pendente(semAtual);
      if(pendente44)return pendente44;
      if(state.prescricao.some(x=>Number(x.semana)===semAtual && x.sequenciaVD)){
        var seguinte44=semanas.find(s=>s>semAtual);
        var alvo44=seguinte44||semAtual;
        return vd44Pendente(alvo44)||{semana:alvo44,sessao:sessoesDaSemana(alvo44)[0]};
      }
      var sessoesAtuais = sessoesDaSemana(semAtual);
      var idx = sessoesAtuais.indexOf(ultimaSessaoAluno);

      if (idx === -1) {
        if (sessoesAtuais.length) {
          return { semana: semAtual, sessao: sessoesAtuais[0] };
        }
        var proxSemFallback = semanas.filter(function (s) { return s > semAtual; })[0];
        if (proxSemFallback) {
          var s2 = sessoesDaSemana(proxSemFallback);
          if (s2.length) return { semana: proxSemFallback, sessao: s2[0] };
        }
        var s1 = sessoesDaSemana(semanas[0]);
        return s1.length ? { semana: semanas[0], sessao: s1[0] } : null;
      }

      if (idx < sessoesAtuais.length - 1) {
        return { semana: semAtual, sessao: sessoesAtuais[idx + 1] };
      }

      var proximaSemana = semanas.filter(function (s) { return s > semAtual; })[0];
      if (proximaSemana) {
        var sessoesProx = sessoesDaSemana(proximaSemana);
        if (sessoesProx.length) {
          return { semana: proximaSemana, sessao: sessoesProx[0] };
        }
      }

      return { semana: semAtual, sessao: sessoesAtuais[0] };
    }

    function renderProximoTreino() {
      var wrap = document.getElementById('aluno-proximo-treino');
      var valorEl = document.getElementById('proximo-treino-valor');
      if (!wrap || !valorEl) return;

      var prox = calcularProximoTreino();
      if (!prox) {
        wrap.style.display = 'none';
        wrap.removeAttribute('data-semana');
        wrap.removeAttribute('data-sugestao');
        return;
      }

      var semAtualSel = Number(selSemanaAluno.value);
      var rotulo = prox.semana !== semAtualSel
        ? 'SEMANA ' + prox.semana + ' · SESSÃO ' + vd44LetraAluno(prox.semana, prox.sessao)
        : 'SESSÃO ' + vd44LetraAluno(prox.semana, prox.sessao);

      valorEl.textContent = rotulo;
      wrap.style.display = 'block';
      wrap.setAttribute('data-semana', String(prox.semana));
      wrap.setAttribute('data-sugestao', prox.sessao);
    }


var semanasConcluidasAluno = {};

function normalizarTextoTreino(valor) {
  return String(valor || '')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function calcularSemanasConcluidas(registros) {
  semanasConcluidasAluno = {};
  const realizado = vd4Conclusao(registros);
  semanasDisponiveis().forEach(sem => {
    const prescritos = state.prescricao.filter(it => Number(it.semana) === sem);
    if (prescritos.length && prescritos.every(realizado)) semanasConcluidasAluno[sem] = true;
  });
  atualizarVisualSemanas();
}

function atualizarVisualSemanas() {
  if (!selSemanaAluno) return;

  Array.from(selSemanaAluno.options).forEach(function(opt) {
    var concluida = !!semanasConcluidasAluno[String(opt.value)];

    opt.textContent = concluida
      ? '✓ Semana ' + opt.value + ' — CONCLUÍDA'
      : 'Semana ' + opt.value;

    opt.style.color = concluida ? '#3DDC84' : '#F5F5F5';
    opt.style.backgroundColor = concluida ? '#123524' : '#121212';
  });

  atualizarCorSemanaSelecionada();
}


var sessoesConcluidasAluno = {};

function calcularSessoesConcluidas(registros) {
  sessoesConcluidasAluno = {};
  const realizado = vd4Conclusao(registros);
  const sessoes = new Map();
  state.prescricao.forEach(it => {
    const k = Number(it.semana) + '|' + String(it.sessao).trim().toUpperCase();
    sessoes.set(k,(sessoes.get(k) ?? true) && realizado(it));
  });
  sessoes.forEach((completa,k) => { if (completa) sessoesConcluidasAluno[k] = true; });
  atualizarVisualSessoes();
}

function atualizarVisualSessoes() {
  if (!selSessaoAluno) return;

  var semana = Number(selSemanaAluno.value);

  Array.from(selSessaoAluno.options).forEach(function(opt) {
    var chave = semana + '|' + String(opt.value).toUpperCase();
    var concluida = !!sessoesConcluidasAluno[chave];

    opt.textContent = concluida
      ? '✓ Sessão ' + vd44LetraAluno(semana, opt.value) + ' — CONCLUÍDA'
      : 'Sessão ' + vd44LetraAluno(semana, opt.value);

    opt.style.color = concluida ? '#3DDC84' : '#F5F5F5';
    opt.style.backgroundColor = concluida ? '#123524' : '#121212';
  });

  atualizarCorSessaoSelecionada();
}

function atualizarCorSessaoSelecionada() {
  if (!selSessaoAluno) return;

  var chave =
    Number(selSemanaAluno.value) + '|' +
    String(selSessaoAluno.value).toUpperCase();

  var concluida = !!sessoesConcluidasAluno[chave];

  selSessaoAluno.style.color =
    concluida ? '#3DDC84' : '#F5F5F5';

  selSessaoAluno.style.borderColor =
    concluida ? '#3DDC84' : '#2A2A2A';
}

function atualizarCorSemanaSelecionada() {
  if (!selSemanaAluno) return;

  var concluida =
    !!semanasConcluidasAluno[String(selSemanaAluno.value)];

  selSemanaAluno.style.color =
    concluida ? '#3DDC84' : '#F5F5F5';

  selSemanaAluno.style.borderColor =
    concluida ? '#3DDC84' : '#2A2A2A';
}


async function carregarProximoTreino(progressoInicial) {
  if (!state.aluno) return;

  try {
    var resp = Array.isArray(progressoInicial) ? {ok:true,historico:progressoInicial} : await api({
      action: 'historico',
      codigo: state.aluno.codigo
    });

    if (!resp || !resp.ok) {
      renderProximoTreino();
      return;
    }

    var registros = Array.isArray(resp.historico)
      ? resp.historico
      : Array.isArray(resp.registros)
        ? resp.registros
        : Array.isArray(resp.itens)
          ? resp.itens
          : [];

    vd4Progresso = registros.slice();
     
    calcularSemanasConcluidas(registros);
    calcularSessoesConcluidas(registros);

    if (!registros.length) {
      ultimaSessaoAluno = null;
      ultimaSemanaAluno = null;
      renderProximoTreino();
      return;
    }

    registros.sort(function(a, b) {
      var da = String(a.data || '').split('/');
      var db = String(b.data || '').split('/');

      var ma = da.length === 3
        ? new Date(Number(da[2]), Number(da[1]) - 1, Number(da[0])).getTime()
        : 0;

      var mb = db.length === 3
        ? new Date(Number(db[2]), Number(db[1]) - 1, Number(db[0])).getTime()
        : 0;

      return mb - ma;
    });

    ultimaSessaoAluno =
      String(registros[0].sessao || '').trim().toUpperCase() || null;

    ultimaSemanaAluno =
      registros[0].semana !== undefined &&
      registros[0].semana !== null &&
      registros[0].semana !== ''
        ? Number(registros[0].semana)
        : null;

    renderProximoTreino();

  } catch (err) {
    console.warn('carregarProximoTreino falhou:', err);
    renderProximoTreino();
  }
}


    function aplicarProximoTreino() {
      var wrap = document.getElementById('aluno-proximo-treino');
      if (!wrap) return;
      var sem = wrap.getAttribute('data-semana');
      var ses = wrap.getAttribute('data-sugestao');
      if (!sem || !ses) return;

      var existeSemana = Array.from(selSemanaAluno.options).some(function (o) {
        return String(o.value) === String(sem);
      });
      if (!existeSemana) return;

      selSemanaAluno.value = sem;
      updateAlunoSessoes();

      var existeSessao = Array.from(selSessaoAluno.options).some(function (o) {
        return String(o.value) === String(ses);
      });
      if (existeSessao) selSessaoAluno.value = ses;

      renderAlunoExercicios();
      atualizarProgressoSessao();
      renderProximoTreino();
      vd4SalvarNavegacao();
    }


    async function initAlunoPlano(progressoInicial) {
      document.getElementById('plano-aluno-nome').textContent = state.aluno.nome;
      document.getElementById('plano-aluno-codigo').textContent = state.aluno.codigo;
      marcarInicioTreino();
      ultimaSessaoAluno = null;
      ultimaSemanaAluno = null;

      const semanasSet = new Set();
      state.prescricao.forEach(item => {
        if (item.semana !== undefined && item.semana !== null && item.semana !== '') {
          semanasSet.add(Number(item.semana));
        }
      });
      const semanas = Array.from(semanasSet).sort((a, b) => a - b);

      selSemanaAluno.innerHTML = '';
      if (semanas.length === 0) {
        for (let s = 1; s <= 9; s++) {
          const opt = document.createElement('option');
          opt.value = s;
          opt.textContent = `Semana ${s}`;
          selSemanaAluno.appendChild(opt);
        }
      } else {
        semanas.forEach(s => {
          const opt = document.createElement('option');
          opt.value = s;
          opt.textContent = `Semana ${s}`;
          selSemanaAluno.appendChild(opt);
        });
      }

      await carregarProximoTreino(progressoInicial);
      updateAlunoSessoes(false);
      aplicarProximoTreino(false);
    }

    function aplicarProximoTreino(renderizar) {
      var wrap = document.getElementById('aluno-proximo-treino');
      if (!wrap) return;
      var sem = wrap.getAttribute('data-semana');
      var ses = wrap.getAttribute('data-sugestao');
      if (!sem || !ses) return;

      var existeSemana = Array.from(selSemanaAluno.options).some(function (o) {
        return String(o.value) === String(sem);
      });
      if (!existeSemana) return;

      selSemanaAluno.value = sem;
      updateAlunoSessoes(false);

      var existeSessao = Array.from(selSessaoAluno.options).some(function (o) {
        return String(o.value) === String(ses);
      });
      if (existeSessao) {
        selSessaoAluno.value = ses;
      }
      atualizarCorSessaoSelecionada();
      if (renderizar !== false) renderAlunoExercicios();
      renderProximoTreino();
      vd4SalvarNavegacao();
    }


function updateAlunoSessoes(renderizar) {
  const selectedSemana = Number(selSemanaAluno.value);
  const sessoes = sessoesDaSemana(selectedSemana);
  selSessaoAluno.innerHTML = '';

  if (sessoes.length === 0) {
    ['A', 'B', 'C'].forEach(l => {
      const opt = document.createElement('option');
      opt.value = l;
      opt.textContent = `Sessão ${l}`;
      selSessaoAluno.appendChild(opt);
    });
  } else {
    sessoes.forEach(s => {
      const opt = document.createElement('option');
      opt.value = s;
      opt.textContent = `Sessão ${s}`;
      selSessaoAluno.appendChild(opt);
    });
  }

  atualizarVisualSessoes();
  if (renderizar !== false) {
    renderAlunoExercicios();
    atualizarProgressoSessao();
  }
}


selSemanaAluno.addEventListener('change', function () {
  updateAlunoSessoes();
  atualizarCorSemanaSelecionada();
  renderProximoTreino();


  vd4SalvarNavegacao();
});

    document.getElementById('btn-proximo-treino').addEventListener('click', function () {
      const proximo = document.getElementById('aluno-proximo-treino');
      if (this.dataset.acao === 'orientacoes') return vd833Aluno('orientacoes');
      if (this.dataset.acao === 'historico' && state.aluno) {
        return abrirEvolucao(state.aluno.codigo, state.aluno.nome, 'screen-aluno-plano', 'evolucao',
          {data:getTodayFormatted(), semana:proximo.dataset.semana, sessao:proximo.dataset.sugestao});
      }
      vdTreinoIniciar(proximo.getAttribute('data-semana'),proximo.getAttribute('data-sugestao'),() => {
        if (String(selSemanaAluno.value) !== proximo.dataset.semana ||
            selSessaoAluno.value !== proximo.dataset.sugestao) aplicarProximoTreino();
        vd83Ir("vd83-treinos", true);
      });
    });
selSessaoAluno.addEventListener('change', function () {
  renderAlunoExercicios();
  atualizarProgressoSessao();
  atualizarCorSessaoSelecionada();


  vd4SalvarNavegacao();
});

    async function carregarUltimasCargas() {
      if (!state.aluno) return;
      const codigoConsultado = state.aluno.codigo;
      try {
        const resp = await api({ action: 'ultimasCargas', codigo: codigoConsultado, _vdBackground: true });
        if (resp && resp.ok && resp.ultimas) {
           
           
          if (!state.aluno || state.aluno.codigo !== codigoConsultado) return;
          state.ultimasCargas = resp.ultimas;
          atualizarIndicadoresUltimasCargas();
          document.dispatchEvent(new Event('vd:cargas'));
        }
      } catch (err) {
        console.warn('carregarUltimasCargas falhou:', err);
      }
    }

    function sugerirPiramide(cargaAlvo, series, desc) {
      var base = Number(cargaAlvo) || 0;
      var n = Number(series) || 3;
      if (base <= 0) return [];
      var out = [];
      for (var i = 0; i < n; i++) {
        var fator = 1 + ((desc ? -0.05 : 0.05) * i);
        if(fator <= 0)break;
        var v = base * fator;
        v = Math.round(v * 2) / 2;
        out.push(v);
      }
      return out;
    }
    function renderDescansoBox(chave, item) {
      var seg = parseSegundosDescanso(item.descanso);
      if (seg <= 0) return '';
      var totalSeries = Number(item.series) || 0;
      var feitas = seriesContador[chave] || 0;
      var completo = totalSeries > 0 && feitas >= totalSeries;
      var textoContador = totalSeries > 0
        ? 'Série <span class="num">' + feitas + '</span> de ' + totalSeries
        : 'Séries feitas: <span class="num">' + feitas + '</span>';
      return `
        <div class="descanso-wrap">
          <div class="descanso-topo">
            <div>
              <div class="descanso-label">Descanso prescrito: ${escapeHtml(item.descanso || '')}</div>
              <div class="descanso-tempo" id="descanso-tempo-${escapeHtml(chave)}">${formatarSegundos(seg)}</div>
            </div>
            <button type="button" class="descanso-btn" id="descanso-btn-${escapeHtml(chave)}"
              data-chave="${escapeHtml(chave)}" data-seg="${seg}" data-series="${totalSeries}">Registrar série e descansar</button>
          </div>
          <div class="descanso-barra">
            <div class="descanso-barra-fill" id="descanso-barra-${escapeHtml(chave)}"></div>
          </div>
          <div class="descanso-contador${completo ? ' completo' : ''}" id="descanso-contador-${escapeHtml(chave)}">${textoContador}</div>
        </div>
      `;
    }

    function renderPiramideBox(chave, item, nome, ativo) {
      const desc=nome==='Pirâmide decrescente';
      var series = Number(item.series) || 3;
      var cargaAlvo = Number(item.carga) || 0;
      var repsBase = vdRepsVolume_(item.reps) || '';
      const manual = nome==='carga-manual';
      const fixas47=!!(item.metodo||vdSepararTec(item.obs).nome);
      var sugestao = manual ? Array.from({length:series},()=>cargaAlvo) : sugerirPiramide(cargaAlvo, series,desc);
      var linhas = '';
      for (var i = 0; i < series; i++) {
        var cargaSug = sugestao[i] !== undefined ? sugestao[i] : '';
        linhas += `
          <div class="piramide-serie-row">
            <span class="piramide-serie-label" style="white-space:nowrap;width:auto">Série ${i + 1}</span>
            <input type="number" step="0.5" class="piramide-carga" data-chave="${escapeHtml(chave)}" data-serie="${i}"
              placeholder="kg" value="${cargaSug}">
            <input type="number" ${fixas47?'readonly aria-label="Repetições prescritas"':''} class="piramide-reps" data-chave="${escapeHtml(chave)}" data-serie="${i}"
              placeholder="reps" value="${repsBase}">
          </div>
        `;
      }
      return `
        <div class="piramide-box ${ativo?'on':''}" id="piramide-box-${escapeHtml(chave)}" data-reps="${escapeHtml(String(item.reps || ''))}">
          ${linhas}
          <div class="piramide-hint">
            ${fixas47?'Ajuste somente as cargas. As repetições seguem a prescrição.':manual?'Ajuste a carga de cada série. As repetições começam com o valor prescrito.':`Carga (kg) e reps de cada série. Sugestão editável: ${desc?'−5%':'+5%'} da carga alvo a cada série.`}
          </div>
          <div class="piramide-resumo" id="piramide-resumo-${escapeHtml(chave)}"></div>
        </div>
      `;
    }

    function atualizarResumoPiramide(chave) {
      var box = document.getElementById('piramide-box-' + chave);
      if (!box) return;
      var cargas = Array.from(box.querySelectorAll('.piramide-carga')).map(i => Number(i.value) || 0);
      const repsFeitas = box.closest('.exercise-card')?.dataset.repsAnteriores || '';
      var reps = Array.from(box.querySelectorAll('.piramide-reps')).map(i =>
        vdRepsDaSerie(i,repsFeitas || box.dataset.reps,repsFeitas));
      var volume = 0;
      for (var i = 0; i < cargas.length; i++) {
        volume += cargas[i] * (reps[i] || 0);
      }
      var resumo = document.getElementById('piramide-resumo-' + chave);
      if (resumo) {
        if (volume > 0) {
          resumo.textContent = `Volume: ${volume.toLocaleString('pt-BR')} kg · ${cargas.length} séries`;
        } else {
          resumo.textContent = '';
        }
      }
    }

function vd464Tempo_(obs){
 var s=String(obs||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 if(/\b(segurar|sustentar|manter)\b.*\b(maximo|quanto puder|ate a falha)\b/.test(s))return true;
 return s.split(/[;\n.]/).some(function(x){
  return !/\b(descanso|descansar|intervalo|cadencia|pausa|isometria|excentrica|concentrica)\b/.test(x)&&/\d+\s*(?:(?:segundos?|seg|s|minutos?|min)\b|["″])|\b\d{1,2}:\d{2}\b/.test(x);
 });
}
function vdRepsVolume_(valor) {
  var t = String(valor ?? '').trim();
  if (/^\d+$/.test(t)) return Number(t);
  var intervalo = /^(\d+)\s*(?:[-–—]|a)\s*(\d+)$/i.exec(t);
  return intervalo ? Math.min(Number(intervalo[1]),Number(intervalo[2])) : 0;
}
    function vdRepsDaSerie(campo,repsBase,repsFeitas) {
      const atual = String(campo?.value || '').trim();
      return atual && (!repsFeitas || atual !== campo.defaultValue) ? vdRepsVolume_(atual) : vdRepsVolume_(repsBase);
    }

    function coletarPiramide(chave,repsBase,repsFeitas) {
      const box = document.getElementById('piramide-box-'+chave);
      if (!box) return {cargas:'',repsPorSerie:''};
      const cargas = [], repeticoes = [];
      const campos = box.querySelectorAll('.piramide-reps');
      box.querySelectorAll('.piramide-carga').forEach((campo,i) => {
        const carga = String(campo.value).trim();
        if (!carga) return;
        const reps = campos[i];
        const atual = String(reps?.value || '').trim();
        if (reps?.validity?.badInput || (atual && (!/^\d+$/.test(atual) || Number(atual) < 1 || Number(atual) > 1000))) {
          reps?.focus();
          throw Error('Informe de 1 a 1.000 repetições para cada série da pirâmide.');
        }
        cargas.push(carga);
        repeticoes.push(vdRepsDaSerie(reps,repsBase,repsFeitas));
      });
      return {cargas:cargas.join('/'),repsPorSerie:repeticoes.join('/')};
    }

    var descansoTimers = {};
    const vd461Relogios=new Map();
    function vd461Pintar(k){
      const t=vd461Relogios.get(k);
      if(!t)return;
      const el=document.getElementById('descanso-tempo-'+k);
      if(!el)return;
      const segundos=Math.max(0, t.total-Math.floor((Date.now()-t.inicio)/1000));
      el.textContent=formatarSegundos(segundos);el.className='descanso-tempo rodando';
      const barra=document.getElementById('descanso-barra-'+k);
      if(barra){barra.className='descanso-barra-fill rodando';barra.style.width=(100*segundos/t.total)+'%';}
      const btn=document.getElementById('descanso-btn-'+k);
      if(btn){btn.classList.add('ativo');btn.textContent=btn.closest('.v14ativo')?'Pular descanso':'Parar';}
    }
    var seriesContador = {};

    function parseSegundosDescanso(txt) {
      var s = String(txt || '').trim().toLowerCase();
      if (!s) return 0;
      var relogio=/^(\d{1,2}):([0-5]\d)$/.exec(s);
      if(relogio)return +relogio[1]*60 + +relogio[2];
      var misto=/^(\d+)\s*min(?:utos?)?\s*(\d+)\s*(?:s|seg|segundos?)?$/.exec(s);
      if(misto)return +misto[1]*60 + +misto[2];
      var m = s.match(/(\d+)\s*(s|seg|segundos?)?/);
      if (!m) return 0;
      var n = Number(m[1]);
      if (isNaN(n) || n <= 0) return 0;
      if (s.indexOf('min') !== -1) return n * 60;
      return n;
    }

    function formatarSegundos(seg) {
      var s = Math.max(0, Math.floor(seg));
      var m = Math.floor(s / 60);
      var r = s % 60;
      return ('0' + m).slice(-2) + ':' + ('0' + r).slice(-2);
    }

    function tocarAlertaDescanso() {
      try {
        var ctx = new (window.AudioContext || window.webkitAudioContext)();
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'sine';
        osc.frequency.value = 880;
        gain.gain.setValueAtTime(0.25, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
        osc.start();
        osc.stop(ctx.currentTime + 0.8);
        setTimeout(function () { ctx.close(); }, 1000);
      } catch (e) {
        console.warn('audio indisponivel:', e);
      }
      if (navigator.vibrate) {
        try { navigator.vibrate([300, 120, 300, 120, 500]); } catch (e) {}
      }
    }
    function atualizarContadorSeries(chave, totalSeries) {
      var el = document.getElementById('descanso-contador-' + chave);
      if (!el) return;
      var feitas = seriesContador[chave] || 0;
      var total = totalSeries || 0;
      if (total <= 0) {
        el.innerHTML = 'Séries feitas: <span class="num">' + feitas + '</span>';
        return;
      }
      var completo = feitas >= total;
      el.className = 'descanso-contador' + (completo ? ' completo' : '');
      el.innerHTML = 'Série <span class="num">' + feitas + '</span> de ' + total;
    }

    function incrementarSerie(chave, totalSeries) {
      seriesContador[chave] = (seriesContador[chave] || 0) + 1;
      atualizarContadorSeries(chave, totalSeries);
    }

    function iniciarDescanso(chave, totalSeg, totalSeries, retomarEm = null) {
      pararDescanso(chave);
      if (!totalSeg || totalSeg <= 0) return;
      if (retomarEm === null) incrementarSerie(chave, totalSeries);
      var elTempo = document.getElementById('descanso-tempo-' + chave);
      var elBarra = document.getElementById('descanso-barra-' + chave);
      var elBtn = document.getElementById('descanso-btn-' + chave);
      var restante = totalSeg;
      if (elTempo) {
        elTempo.textContent = formatarSegundos(restante);
        elTempo.className = 'descanso-tempo rodando';
      }
      if (elBtn) {
        elBtn.textContent = 'Parar';
        elBtn.classList.add('ativo');
      }
      if (elBarra) {
        elBarra.className = 'descanso-barra-fill rodando';
        elBarra.style.width = '100%';
      }
      var inicio = retomarEm ?? Date.now();
      vd461Relogios.set(chave,{inicio:inicio,total:totalSeg});
      var id = setInterval(function () {
        if(descansoTimers[chave]!==id)return;
        elTempo=document.getElementById('descanso-tempo-'+chave);
        elBarra=document.getElementById('descanso-barra-'+chave);
        elBtn=document.getElementById('descanso-btn-'+chave);
        var decorrido = Math.floor((Date.now() - inicio) / 1000);
        restante = totalSeg - decorrido;
        if (elTempo) elTempo.textContent = formatarSegundos(restante);
        if (elBarra) {
          var pct = Math.max(0, (restante / totalSeg) * 100);
          elBarra.style.width = pct + '%';
        }
        if (restante <= 0) {
          clearInterval(id);
          delete descansoTimers[chave];vd461Relogios.delete(chave);
          document.dispatchEvent(new CustomEvent('vd:descanso', {detail: {chave}}));
          if (elTempo) {
            elTempo.textContent = '00:00';
            elTempo.className = 'descanso-tempo fim';
          }
          if (elBarra) elBarra.style.width = '0%';
          if (elBtn) {
            elBtn.textContent = 'Reiniciar';
            elBtn.classList.remove('ativo');
          }
          if(elBtn)v14sync(elBtn.closest('.exercise-card'));
          tocarAlertaDescanso();
        }
      }, 1000);
      descansoTimers[chave] = id;
      vd461Pintar(chave);
      document.dispatchEvent(new CustomEvent('vd:descanso', {detail: {chave, inicio, total: totalSeg}}));
    }

    function pararDescanso(chave) {
      if (descansoTimers[chave]) {
        clearInterval(descansoTimers[chave]);
        delete descansoTimers[chave];vd461Relogios.delete(chave);
          document.dispatchEvent(new CustomEvent('vd:descanso', {detail: {chave}}));
      }
      var elTempo = document.getElementById('descanso-tempo-' + chave);
      var elBarra = document.getElementById('descanso-barra-' + chave);
      var elBtn = document.getElementById('descanso-btn-' + chave);
      if (elTempo) elTempo.className = 'descanso-tempo';
      if (elBarra) {
        elBarra.className = 'descanso-barra-fill';
        elBarra.style.width = '0%';
      }
      if (elBtn) {
        elBtn.textContent = 'Registrar série e descansar';
        elBtn.classList.remove('ativo');
      }
    }

    function toggleDescanso(chave, totalSeg, totalSeries) {
      if (descansoTimers[chave]) {
        pararDescanso(chave);
      } else {
        iniciarDescanso(chave, totalSeg, totalSeries);
      }
    }
    function atualizarProgressoSessao() {
      const wrap = document.getElementById('aluno-progresso-wrap');
      const cards = Array.from(listAlunoExercicios.querySelectorAll('.exercise-card'));
      const total = cards.length;
      wrap.style.display = total ? 'block' : 'none';
      if (!total) return;

      let salvos=0, marcados=0, feitos=0;
      cards.forEach(card=>{
        const salvo=card.dataset.registrado==='1', marcado=!!card.querySelector('.chk-exercicio')?.checked;
        if(salvo) salvos++;
        if(marcado) marcados++;
        if(salvo || marcado) feitos++;
      });
      const completo = feitos === total;
      const porcentagem = Math.round(feitos * 100 / total);
      const barra = document.getElementById('aluno-progresso-barra');
      const texto = document.getElementById('aluno-progresso-texto');
      const pendentes = document.getElementById('aluno-progresso-pendentes');
      document.getElementById('aluno-progresso-sessao').textContent =
        'Semana ' + selSemanaAluno.value + ' · Sessão ' + vd44LetraAluno(selSemanaAluno.value, selSessaoAluno.value);
      texto.textContent = feitos + ' de ' + total + ' exercícios feitos · ' + salvos + ' salvos nesta sessão';
      texto.style.color = completo ? '#3DDC84' : '';
      barra.style.width = porcentagem + '%';
      barra.style.background = completo ? '#3DDC84' : '#FFC93C';
      document.getElementById('aluno-progresso-trilho').setAttribute('aria-valuenow',String(porcentagem));
      pendentes.hidden = !marcados;
      pendentes.textContent = marcados ? marcados + (marcados === 1 ?
        ' exercício marcado, aguardando salvamento.' : ' exercícios marcados, aguardando salvamento.') : '';
    }
     
    function criarIndicadorUltimaCarga(item, ult) {
      if (!ult || !(Number(ult.cargaUltima) > 0)) return '';
      const cargaAlvoNum = Number(item.carga) || 0;
      const cargaAnterior = Number(ult.cargaUltima);
      const diff = cargaAlvoNum > 0 ? cargaAlvoNum - cargaAnterior : 0;
      let cor = '#4A9EFF';
      let seta = '→';
      if (diff > 0) { cor = '#3DDC84'; seta = '↑'; }
      else if (diff < 0) { cor = '#FF6B6B'; seta = '↓'; }
      const diffTxt = cargaAlvoNum > 0 ? (diff === 0 ? 'Mesmo alvo' : 'Diferença para o alvo: ' + (diff > 0 ? '+' : '−') + Number(Math.abs(diff).toFixed(3)) + ' kg') : '';
      return '<div class="chip-ultima" style="color:#C9C9C9;border-color:#444;background:#191919;">' +
        '<span>Última carga: ' + escapeHtml(cargaAnterior) + ' kg</span>' +
        (diffTxt ? '<span style="color:' + cor + ';font-weight:600;">' + escapeHtml(diffTxt) + '</span>' : '') +
        '</div>';
    }

    function atualizarIndicadoresUltimasCargas() {
      const sem = Number(selSemanaAluno.value);
      const ses = String(selSessaoAluno.value).trim().toUpperCase();
      const itens = state.prescricao.filter(function (it) {
        return Number(it.semana) === sem && String(it.sessao).trim().toUpperCase() === ses;
      });
      const slots = listAlunoExercicios.querySelectorAll('.vd-ultima-carga-slot');
      slots.forEach(function (slot, idx) {
        const item = itens[idx];
        if (!item) return;
        const nome = String(item.exercicio || '').toLowerCase();
        slot.innerHTML = criarIndicadorUltimaCarga(item, state.ultimasCargas[nome]);
      });
    }

     
     
     

    function imagemAnatomicaAluno(nome) {
      const n = String(nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      if (/supino/.test(n) && /barra|reto/.test(n) && !/halter|inclinado|declinado|maquina|smith/.test(n)) return 'supino';
      if (/agachamento/.test(n) && /livre|barra|costas/.test(n) && !/smith|hack|sumo|frontal/.test(n)) return 'agachamento';
      if (/remada/.test(n) && /baixa|sentad|cabo/.test(n) && !/curvada|unilateral|serrote/.test(n)) return 'remada';
      if (/desenvolvimento/.test(n) && /halter/.test(n) && !/arnold/.test(n)) return 'desenvolvimento';
      if (/leg press/.test(n) && !/horizontal|unilateral/.test(n)) return 'legpress';
      if (/cadeira extensora|extensao de joelho/.test(n) && !/unilateral/.test(n)) return 'extensora';
      if (/mesa flexora|flexora deitad/.test(n) && !/sentad|cadeira|unilateral/.test(n)) return 'flexora';
      if (/stiff|terra romeno/.test(n) && !/unilateral|halter/.test(n)) return 'stiff';
      if (/puxada/.test(n) && /alta|frente|pulley/.test(n) && !/supinad|triangulo|unilateral/.test(n)) return 'puxada';
      if (/elevacao lateral/.test(n) && /halter/.test(n) && !/cabo|polia|unilateral/.test(n)) return 'lateral';
      if (/rosca/.test(n) && /direta|alternada/.test(n) && /halter/.test(n) && !/scott|martelo/.test(n)) return 'rosca';
      if (/triceps/.test(n) && /corda|polia/.test(n) && !/testa|frances|coice/.test(n)) return 'triceps';
      if (/panturrilha/.test(n) && /em pe|maquina|standing/.test(n) && !/sentad|leg press/.test(n)) return 'panturrilha';
      return null;
    }

     
    function imagemVdiasEspecifica(nome) {
      const n = String(nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
      return /^agachamento bulgaro$/.test(n) ? 'bulgaro' : null;
    }
     
function vdEtapasHTML(nome,item) {
 if(!Object.hasOwn(vdTecnicas,nome)||nome.startsWith('Pirâmide'))return '';
 const n=Number(item.series)||3;
 if(!Number.isInteger(n)||n<1||n>100)return '';
 const tempo=nome==='Isometria' && !vdRepsVolume_(item.reps);
 return `<details class="vdet" data-nome="${escapeHtml(nome)}" data-n="${n}" data-reps="${vdRepsVolume_(item.reps)}" data-tempo="${+tempo}" data-kg="${Number(item.carga)||0}">
 <summary>${escapeHtml(nome)} · Como fazer?</summary>
 <small>${escapeHtml(vd47Orientar(nome))}${nome==='Isometria'?'': ' Campos iniciais vazios usam os valores gerais. Em faixas, vale o mínimo.'}</small>
 <div class="vdet-linhas"></div><output style="display:block;color:#ffc93c;padding:8px 0" aria-live="polite"></output></details>`;
}
function vdEtapasLer(card){
 const box=card.querySelector('.vdet');
 if(!box)return null;
 const linhas=Array.from(box.querySelectorAll('fieldset'),f=>Array.from(f.querySelectorAll('.vdet-row'),row=>{
 const vals=Array.from(row.querySelectorAll('input'),x=>x.value);
 if(row.dataset.anterior){const a=JSON.parse(row.dataset.anterior);a[a.length-1]=vals[0];return a;}
 return vals;
}));
 return linhas.some(l=>l.length>1||l.some(r=>r.some(Boolean)))?{nome:box.dataset.nome,linhas}:null;
}
function vdEtapasCalc(d,kg,r,tempo){
 if(d.nome==='Isometria'){
  let seg=0;
  const notas=d.linhas.map((l,i)=>{
   const v=l[0].at(-1);if(v==='')return '';
   if(!/^\d+$/.test(v)||+v<1||+v>86400)throw Error('Informe os segundos da série '+(i+1)+'.');
   seg+=Number(v);return 'S'+(i+1)+' '+v+'s';
  });
  const anterior=d.linhas.some(l=>l[0].length>1);
  const cargas=anterior?d.linhas.map(l=>l[0][0]||kg).join('/'):'';
  const repsPorSerie=anterior?d.linhas.map(l=>tempo?0:l[0][1]||r).join('/'):'';
  return {seg,nota:['Isometria',...notas.filter(Boolean)].join(' · '),cargas,repsPorSerie};
 }
 const cs=[],rs=[],notas=[];let volume=0,total=0,seg=0;
 const num=(v,min,max,int=true)=>{
  const x=Number(v);
  if(String(v).trim()===''||!Number.isFinite(x)||x<min||x>max||(int&&!Number.isInteger(x)))throw Error('Confira carga, repetições e tempos em '+d.nome+'.');
  return x;
 };
 d.linhas.forEach((linha,i)=>{
  const c=[],p=[],t=[];
  linha.forEach(([peso,rep,extra],j)=>{
   const k=num(peso!==''?peso:j&&d.nome!=='Drop-set'?c[0]:j?'':kg,0,10000,false);
   const q=num(rep!==''?rep:j||tempo?'':r,1,tempo?86400:1000);
   if(tempo){seg+=q;t.push(q+'s');}
   if(extra){
    if(d.nome==='Cadência controlada'){
     if(!/^\d{4}$/.test(extra))throw Error('Informe a cadência com quatro dígitos, como 3010.');
     t.push(extra);
    }else t.push(num(extra,0,86400)+'s');
   }
   c.push(k);p.push(tempo?0:q);total+=tempo?0:q;volume+=tempo?0:k*q;
  });
  cs.push(c.join('//'));rs.push(p.join('//'));
  if(t.length)notas.push('S'+(i+1)+' '+t.join(', '));
 });
 const cargas=cs.join('/'),repsPorSerie=rs.join('/');
 if(Math.max(cargas.length,repsPorSerie.length)>2000)throw Error('Há etapas demais para salvar neste exercício.');
 return {cargas,repsPorSerie,volume,total,seg,nota:d.nome+(notas.length?' · '+notas.join(' · '):'')};
}
function vdEtapasIniciar(box){
 const card=box.closest('.exercise-card'),{nome,n,reps,tempo,kg}=box.dataset;
 const area=box.querySelector('.vdet-linhas'),out=box.querySelector('output');
 const multi=['Drop-set','Rest-pause','Cluster'].includes(nome);
 const pausa=['Rest-pause','Cluster','Pausa no movimento','Isometria'].includes(nome);
 function linha(f,i,j,v=[]){const vOriginal=v;
  const row=document.createElement('div');row.className='vdet-row';
  row.style.cssText='display:flex;gap:5px;align-items:center;margin:2px 0';
  const tag=document.createElement('small');tag.textContent=j?'Etapa '+(j+1):'Série '+(i+1);tag.style.color='#ffc93c';row.append(tag);
  function input(label,k,text=false){
   const x=document.createElement('input');x.type=text?'text':'number';x.inputMode=k?'numeric':'decimal';x.className='vd-input vdet-val';
   x.style.cssText='min-width:0;width:0;flex:1;padding:9px 5px';x.placeholder=label;x.setAttribute('aria-label','Série '+(i+1)+' etapa '+(j+1)+' '+label);
   if(text)x.maxLength=4;else{x.min=k?'1':'0';x.step=k?'1':'any';}
   x.value=v[k]??'';row.append(x);
  }
  if(nome==='Isometria'){
   const antigo=v.length===3?v[2]:v.length===2?v[1]:v[0];
   v=[antigo??''];input('Segundos',0);const x=row.querySelector('input');x.min='1';x.max='86400';x.step='1';x.inputMode='numeric';
   if(vOriginal.length>1)row.dataset.anterior=JSON.stringify(vOriginal);
   return f.insertBefore(row,null);
  }
  input('kg',0);input('Repetições',1);
  if(multi){const rep=row.querySelectorAll('input')[1];rep.readOnly=true;rep.placeholder=j?'—':reps;}
  if(nome==='Cadência controlada')input('Ritmo',2,true);
  else if(pausa&&!+tempo)input(nome==='Isometria'?'Isom. (s)':'Pausa (s)',2);
  if(j){
   const del=document.createElement('button');del.type='button';del.className='btn-ghost-sm';del.textContent='×';del.setAttribute('aria-label','Remover etapa');
   del.onclick=()=>{row.remove();const d=vdEtapasLer(card);box.restaurar(d);box.open=true;vd4Rascunho(card);};row.append(del);
  }
  f.insertBefore(row,f.querySelector('.vdet-add'));
 }
 box.restaurar=d=>{
  area.replaceChildren();out.textContent='';
  if(d&&(d.nome!==nome||d.linhas.length!==+n))return;
  if(!d&&!box.open)return;
  for(let i=0;i<+n;i++){
   const f=document.createElement('fieldset');f.style.cssText='border:0;border-bottom:1px solid #333;min-width:0;padding:4px 0;margin:0';area.append(f);
   (d?.linhas[i]||[[]]).forEach((v,j)=>linha(f,i,j,v));
   if(multi&&!vd47Modos.includes(nome)){
    const add=document.createElement('button');add.type='button';add.className='btn-ghost-sm vdet-add';add.textContent=nome==='Drop-set'?'+ Redução':'+ Bloco';
    add.onclick=()=>{linha(f,i,f.querySelectorAll('.vdet-row').length);box.atualizar();vd4Rascunho(card);};f.append(add);
   }
  }
  if(d)box.open=true;box.atualizar();
 };
 box.calcular=()=>vdEtapasCalc(vdEtapasLer(card),card.querySelector('.input-feita').value||kg,card.dataset.repsAnteriores||reps,+tempo);
 box.atualizar=()=>{
  const ativo=!!vdEtapasLer(card);
  const toggleP=card.querySelector('.piramide-toggle');if(toggleP)toggleP.disabled=ativo;
  try{if(!ativo){out.textContent='';return;}
   const a=box.calcular();out.textContent=n+' séries · '+(nome==='Isometria'?a.seg+' s':a.total+' reps · '+a.volume.toLocaleString('pt-BR')+' kg');
  }catch(err){out.textContent=err.message;}
 };
 box.ontoggle=()=>{if(box.open&&!area.children.length)box.restaurar(null);};
 card.addEventListener('input',box.atualizar);
 box.hidden=state.piramideAtiva[card.dataset.chave]===true;
}

const vdTecnicas = {
  "Pirâmide crescente": "A carga aumenta de uma série para outra. Use o modo Pirâmide para informar carga e repetições de cada série.",
  "Pirâmide decrescente": "A carga diminui a cada série. Use o modo Pirâmide para registrar os valores de cada série.",
  "Drop-set": "Após o bloco indicado, reduza a carga e continue conforme a orientação. Use + Redução para informar a nova carga e as repetições.",
  "Rest-pause": "Faça uma pausa curta dentro da série e retome com a mesma carga. Use + Bloco e informe apenas as repetições de cada etapa. A pausa não conta como série.",
  "Bi-set": "Faça os dois exercícios indicados em sequência. Registre cada exercício no próprio cartão.",
  "Tri-set": "Faça os três exercícios indicados em sequência. Registre cada exercício no próprio cartão.",
  "Super-série": "Alterne os dois exercícios indicados pelo treinador. Siga o intervalo da dupla e registre cada exercício no seu cartão.",
  "Isometria": "Fique na posição indicada pelo treinador, sem mover a articulação. Respire normalmente durante o tempo orientado e depois volte devagar.",
  "Cadência controlada": "Siga o ritmo indicado pelo treinador em cada fase do movimento. Por exemplo, 3010 significa 3 segundos na fase de alongamento do músculo, sem pausa, 1 segundo na contração e sem pausa no final.",
  "Pausa no movimento": "Interrompa o movimento no ponto indicado, mantenha a posição pelo tempo combinado e termine a repetição. A pausa não conta como outra repetição.",
  "Cluster": "Divida a série em blocos com as pausas indicadas. Use + Bloco para registrar as repetições de cada etapa sem repetir o total."
};
function vdSepararTec(valor){
 const raw=String(valor??'').trim().replace(/\r\n?/g,'\n');
 const m=/^\[Técnica: ([^\]\r\n]+)\](?:\r?\n|$)/.exec(raw);
 return m && Object.hasOwn(vdTecnicas,m[1]) ? {nome:m[1],texto:raw.slice(m[0].length)} : {nome:'',texto:raw};
}
function vdJuntarTec(nome,txt){
 return [nome?'[Técnica: '+nome+']':'',String(txt??'').trim()].filter(Boolean).join('\n');
}
function vdCombinarTec(origem,destino,nome,nota){
 const a=vdSepararTec(origem),b=vdSepararTec(destino);
 return vdJuntarTec(nome===a.nome?b.nome:nome,nota.trim()===a.texto.trim()?b.texto:nota);
}
function vd47Vinculos(items){
 const tags=new Map(),out=new Map();
 items.forEach((x,i)=>{
  const t=vdSepararTec(x.obs),m=/^\[Grupo ([A-Z0-9]{1,8})\](?:\n|$)/.exec(t.texto);
  if(!m||!vd47Grupos[t.nome])return;
  const k=t.nome+' '+m[1];if(!tags.has(k))tags.set(k,[]);
  tags.get(k).push({i,x,nome:t.nome,letra:m[1]});
 });
 tags.forEach(list=>{
  const a=list[0],ultimo=list.at(-1);
  if(list.length!==vd47Grupos[a.nome]||!+a.x.series||!list.every(({i,x},j)=>i===a.i+j&&+x.series===+a.x.series&&!x.plano14&&x.posicao)||new Set(list.map(v=>v.x.posicao)).size!==list.length)return;
  const nomes=list.map(({x})=>vd4ExercicioAtivo(x));
  if(nomes.some(x=>x.alternativa))return;
  list.forEach(({i},j)=>out.set(i,{nome:a.nome,letra:a.letra,nomes:nomes.map(x=>x.exercicio),j,ultimo:i===ultimo.i}));
 });
 return out;
}
function vd47Faixa(g){
 const titulo=escapeHtml(g.nome+' '+g.letra+' · '+(g.j+1)+' de '+g.nomes.length);
 return '<div class="v47group"><b>'+titulo+'</b> · '+(g.ultimo?'Descanse ao terminar a sequência.':'A seguir, '+escapeHtml(g.nomes[g.j+1]))+
 (g.j===0?'<details><summary>Como fazer?</summary>'+g.nomes.map(x=>escapeHtml(x)).join(' → ')+'<br>'+escapeHtml(vdTecnicas[g.nome])+'</details>':'')+'</div>';
}
function vdLegendaTec(nome){
 if(!Object.hasOwn(vdTecnicas,nome))return '';
 if(nome==='Bi-set'||nome==='Tri-set')return '<details class="vd-tec-info"><summary>'+nome+' · '+(nome==='Bi-set'?'2':'3')+' exercícios em sequência · Como fazer?</summary><small>'+escapeHtml(vd47Orientar(nome))+' Siga a ordem e o descanso indicados pelo treinador.</small></details>';
 return '<details class="vd-tec-info"><summary>'+escapeHtml(nome)+' · Como fazer?</summary><small>'+escapeHtml(vd47Orientar(nome))+'</small></details>';
}
function vd47Orientar(nome){
 return ({'Drop-set':'Faça a série inicial e siga as reduções orientadas pelo treinador.','Rest-pause':'Após as primeiras repetições, faça a pausa curta e continue com a mesma carga.','Cluster':'Divida cada série em blocos, com as pausas indicadas.','Pirâmide crescente':'Aumente a carga a cada série conforme a orientação.','Pirâmide decrescente':'Reduza a carga a cada série conforme a orientação.'})[nome]||vdTecnicas[nome]||'';
}
const vdTec=document.getElementById('vd-tec');
function vdAjudaTec(){
 const wrap=document.getElementById('vd47-wrap');wrap.hidden=!vd47Grupos[vdTec.value];
 if(vd47Modos.includes(vdTec.value)){
  document.getElementById('vd-tec-ajuda').textContent='Ao adicionar, configure as séries e as repetições. '+vd47Orientar(vdTec.value);return;
 }
 if(vd47Grupos[vdTec.value]){
  document.getElementById('vd-tec-ajuda').textContent='Use a mesma letra nos '+vd47Grupos[vdTec.value]+' exercícios consecutivos, com séries iguais. O descanso do último vale para o grupo.';
  return;
 }
 document.getElementById('vd-tec-ajuda').textContent=vdTec.value?vdTecnicas[vdTec.value]+(vdTec.value==='Isometria'?' Para uma sustentação, use 30s em Reps, por exemplo.':' Em Reps, use um número ou faixa.')+' Detalhe tempos, pares e etapas em Como executar.':'';
}
vdTec.onchange=vdAjudaTec;
function vdLimparTec(){document.getElementById('vd47-grupo').value='';vdTec.value='';vdAjudaTec();}
function vdValidarTec(nome,reps){
 if(nome && !vdRepsVolume_(reps) && !(nome==='Isometria' && /^[1-9]\d*\s*s$/i.test(String(reps).trim())))
 throw Error('Em Reps, informe um número ou faixa, como 8–12. Coloque os detalhes da técnica em Como executar.');
}
    function vdLerOrientacoes(obs) {
      const s = String(obs || '');
      const m = s.match(/(?:^|\n)Como executar:\s*([\s\S]*?)(?=\nDicas do treinador:|$)/i);
      const d = s.match(/(?:^|\n)Dicas do treinador:\s*([\s\S]*)$/i);
      const geral = s.split(/(?:^|\n)(?:Como executar|Dicas do treinador):/i)[0].trim();
      return {geral: geral, executar: m ? m[1].trim() : '', dicas: d ? d[1].trim() : ''};
    }
    function vdMontarOrientacoes(geral, executar, dicas) {
      const letra=document.getElementById('vd47-grupo').value;
      return [vdTec.value ? '[Técnica: '+vdTec.value+']' : '',letra&&vd47Grupos[vdTec.value]?'[Grupo '+letra+']':'',String(geral||'').trim(), executar ? 'Como executar: '+String(executar).trim() : '', dicas ? 'Dicas do treinador: '+String(dicas).trim() : ''].filter(Boolean).join('\n');
    }

     
    function guiaExecucaoAluno(nome) {
      const n = String(nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      const guias = [
        [/supino inclinado/i, "Peitoral superior, tríceps e deltoide anterior", "Ajuste o banco inclinado, estabilize as escápulas e desça a carga com controle na direção do peito superior."],
        [/supino declinado/i, "Peitoral, tríceps e deltoide anterior", "Mantenha apoio estável, punhos alinhados e controle a descida antes de empurrar a carga."],
        [/supino.*halter/i, "Peitoral, tríceps e deltoide anterior", "Mantenha as escápulas estáveis e desça os halteres de modo simétrico, sem forçar a amplitude dos ombros."],
        [/supino/i, "Peitoral, tríceps e deltoide anterior", "Apoie os pés, estabilize as escápulas e controle a descida e a subida da carga."],
        [/crucifixo inverso|reverse fly/i, "Deltoide posterior e musculatura escapular", "Com cotovelos levemente flexionados, abra os braços sem elevar os ombros ou impulsionar o tronco."],
        [/crucifixo|peck deck|voador|crossover/i, "Peitoral", "Aproxime os braços de forma controlada, mantendo leve flexão dos cotovelos e evitando alongamento excessivo dos ombros."],
        [/flexao de braco|flexoes|push.?up/i, "Peitoral, tríceps e estabilizadores do tronco", "Mantenha o corpo alinhado, desça flexionando os cotovelos e empurre o chão sem perder a estabilidade."],
        [/paralela|mergulho|dip/i, "Tríceps e peitoral", "Estabilize os ombros, flexione os cotovelos em amplitude confortável e suba sem impulsos."],
        [/agachamento bulgaro|bulgaro/i, "Quadríceps e glúteos", "Apoie o pé traseiro, mantenha o pé da frente firme e desça controlando o alinhamento do joelho."],
        [/agachamento sumo|sumo squat/i, "Quadríceps, glúteos e adutores", "Adote base mais ampla e mantenha joelhos na direção dos pés durante a descida."],
        [/agachamento frontal|front squat/i, "Quadríceps, glúteos e estabilizadores do tronco", "Mantenha a carga à frente, cotovelos elevados quando aplicável e tronco firme ao agachar."],
        [/agachamento hack|hack squat/i, "Quadríceps e glúteos", "Mantenha quadril e tronco apoiados no aparelho e flexione os joelhos com controle."],
        [/agachamento smith|smith.*agachamento/i, "Quadríceps e glúteos", "Ajuste os pés à trajetória guiada, mantenha o tronco estável e evite perder o apoio dos calcanhares."],
        [/agachamento/i, "Quadríceps, glúteos e estabilizadores do tronco", "Mantenha os pés firmes, joelhos acompanhando a direção dos pés e amplitude sob controle."],
        [/leg press.*unilateral/i, "Quadríceps e glúteos", "Trabalhe uma perna de cada vez, mantendo a pelve apoiada e o joelho alinhado ao pé."],
        [/leg press/i, "Quadríceps e glúteos", "Mantenha a lombar apoiada, flexione os joelhos sem tirar o quadril do banco e empurre com os pés inteiros."],
        [/extensora|extensao de joelho/i, "Quadríceps", "Alinhe os joelhos ao eixo da máquina e estenda as pernas com controle, sem lançar a carga."],
        [/flexora|flexao de joelho/i, "Isquiotibiais", "Ajuste o aparelho, mantenha o quadril estável e flexione os joelhos sem usar balanço."],
        [/stiff|terra romeno|romanian deadlift/i, "Isquiotibiais e glúteos", "Leve o quadril para trás, mantenha a carga próxima às pernas e a coluna estável."],
        [/terra sumo|sumo deadlift/i, "Glúteos, adutores e quadríceps", "Posicione os pés mais afastados, mantenha a barra próxima ao corpo e estenda quadris e joelhos juntos."],
        [/levantamento terra|deadlift/i, "Glúteos, isquiotibiais e estabilizadores do tronco", "Mantenha a carga próxima ao corpo, tronco firme e estenda quadris e joelhos de forma coordenada."],
        [/hip thrust|elevacao pelvica|ponte de gluteo/i, "Glúteos", "Mantenha pés firmes e tronco estável, eleve o quadril até alinhá-lo ao tronco sem hiperestender a lombar."],
        [/gluteo.*polia|coice|kickback/i, "Glúteos", "Mantenha o tronco estável e estenda o quadril sem compensar com a lombar."],
        [/abdutora|abducao de quadril/i, "Glúteo médio e outros abdutores do quadril", "Abra as pernas com controle, mantendo a pelve apoiada e evitando impulso."],
        [/adutora|aducao de quadril/i, "Adutores da coxa", "Aproxime as pernas de forma controlada, mantendo quadril e tronco estáveis."],
        [/afundo|passada|lunge|step.?up|subida no banco/i, "Quadríceps e glúteos", "Mantenha o pé de apoio firme e controle a flexão do joelho e do quadril."],
        [/panturrilha.*sentad/i, "Sóleo e gastrocnêmio", "Com joelhos flexionados, eleve os calcanhares e retorne lentamente, sem impulsos."],
        [/panturrilha|gemeos|calf raise/i, "Gastrocnêmio e sóleo", "Eleve os calcanhares com controle, faça uma pausa breve e retorne sem quicar."],
        [/puxada.*supinad/i, "Latíssimo do dorso e bíceps", "Mantenha o tronco firme, puxe os cotovelos para baixo e retorne sem deixar os ombros perderem o controle."],
        [/puxada.*triangulo|puxada.*neutra/i, "Latíssimo do dorso, romboides e bíceps", "Puxe a pegada em direção à parte superior do tórax, aproximando os cotovelos do tronco."],
        [/puxada|pulldown/i, "Latíssimo do dorso e bíceps", "Puxe os cotovelos para baixo com o tronco estável e retorne de forma controlada."],
        [/barra fixa|pull.?up|chin.?up/i, "Latíssimo do dorso, bíceps e musculatura escapular", "Inicie com ombros estáveis, eleve o corpo sem balanço e desça sob controle."],
        [/remada.*unilateral|serrote/i, "Latíssimo do dorso, romboides e bíceps", "Estabilize o tronco e puxe o cotovelo para trás, evitando girar excessivamente o corpo."],
        [/remada.*curvada/i, "Dorsais, romboides e estabilizadores do tronco", "Incline o tronco pelo quadril, mantenha a coluna estável e puxe a carga em direção ao abdômen."],
        [/remada.*alta/i, "Trapézio e deltoides", "Eleve a carga em amplitude confortável, mantendo punhos alinhados e ombros sem desconforto."],
        [/remada/i, "Dorsais, romboides e bíceps", "Mantenha o tronco estável e puxe levando os cotovelos para trás sem usar impulso."],
        [/pullover/i, "Latíssimo do dorso e peitoral", "Mantenha o tronco estável e movimente os braços em amplitude confortável, sem arquear a lombar."],
        [/encolhimento/i, "Trapézio superior", "Eleve os ombros de forma controlada sem rodá-los ou balançar o tronco."],
        [/face pull/i, "Deltoide posterior, trapézio e rotadores externos", "Puxe a corda em direção ao rosto, abrindo os cotovelos sem elevar excessivamente os ombros."],
        [/desenvolvimento arnold|arnold press/i, "Deltoides e tríceps", "Gire os antebraços de maneira suave durante a elevação, sem arquear a lombar."],
        [/desenvolvimento|press militar/i, "Deltoides e tríceps", "Mantenha o abdômen firme e empurre a carga acima da cabeça sem compensar com a lombar."],
        [/elevacao lateral/i, "Deltoide lateral", "Eleve os braços lateralmente sem balanço, com cotovelos levemente flexionados."],
        [/elevacao frontal/i, "Deltoide anterior", "Eleve os braços à frente em amplitude controlada, sem impulsionar o tronco."],
        [/elevacao posterior|crucifixo invertido/i, "Deltoide posterior", "Abra os braços com controle, mantendo pescoço relaxado e tronco estável."],
        [/rotacao externa/i, "Rotadores externos do ombro", "Mantenha o cotovelo estável junto ao tronco e gire o antebraço lentamente."],
        [/rosca martelo/i, "Braquial, braquiorradial e bíceps", "Use pegada neutra, mantenha os cotovelos próximos ao tronco e evite balanço."],
        [/rosca scott/i, "Bíceps e braquial", "Apoie os braços no banco e flexione os cotovelos sem tirar os braços do apoio."],
        [/rosca concentrada/i, "Bíceps", "Apoie o braço e flexione o cotovelo com controle, evitando movimento do ombro."],
        [/rosca inversa/i, "Braquiorradial e extensores do antebraço", "Use pegada pronada e flexione os cotovelos sem compensar com o tronco."],
        [/rosca/i, "Bíceps e braquial", "Mantenha os cotovelos estáveis e flexione os braços sem impulsionar o tronco."],
        [/triceps.*testa/i, "Tríceps", "Mantenha os braços estáveis e flexione os cotovelos levando a carga na direção da cabeça, com controle."],
        [/triceps.*frances/i, "Tríceps", "Mantenha os braços elevados e estenda os cotovelos sem arquear a lombar."],
        [/triceps.*coice/i, "Tríceps", "Com tronco estável e braço junto ao corpo, estenda o cotovelo sem balanço."],
        [/triceps|pulley.*triceps/i, "Tríceps", "Mantenha os cotovelos próximos ao corpo e estenda os braços sem mover o tronco."],
        [/prancha lateral/i, "Oblíquos e estabilizadores do tronco", "Mantenha quadris elevados e corpo alinhado, respirando normalmente."],
        [/prancha/i, "Abdominais e estabilizadores do tronco", "Mantenha cabeça, tronco e quadris alinhados, sem deixar a lombar ceder."],
        [/abdominal.*infra|elevacao de pernas/i, "Reto abdominal e flexores do quadril", "Controle o movimento da pelve e das pernas, evitando compensar com a lombar."],
        [/abdominal.*obliquo|rotacao de tronco|russian twist/i, "Oblíquos e reto abdominal", "Gire o tronco de maneira controlada sem usar impulso excessivo."],
        [/abdominal|crunch/i, "Reto abdominal", "Flexione o tronco suavemente, sem puxar o pescoço, e retorne de forma controlada."],
        [/dead bug/i, "Abdominais profundos e estabilizadores do tronco", "Mantenha a lombar estável enquanto alterna braços e pernas lentamente."],
        [/bird dog/i, "Estabilizadores do tronco e glúteos", "Estenda braço e perna opostos sem rodar o quadril ou arquear a lombar."],
        [/extensao lombar|hiperextensao/i, "Eretores da coluna e glúteos", "Estenda o quadril e o tronco até posição neutra, sem hiperestender a coluna."],
        [/flexao plantar/i, "Gastrocnêmio e sóleo", "Empurre pela região anterior dos pés e retorne lentamente."],
        [/flexao de punho|rosca punho/i, "Flexores do antebraço", "Apoie os antebraços e mova os punhos sem compensar com os cotovelos."],
        [/extensao de punho/i, "Extensores do antebraço", "Apoie os antebraços e estenda os punhos com amplitude confortável."],
        [/adu[cç][aã]o escapular|retracao escapular/i, "Romboides e trapézio médio", "Aproxime as escápulas sem elevar os ombros e retorne lentamente."],
      ];
      const guia = guias.find(([regex]) => regex.test(n));
      return guia ? {musculos: guia[1], instrucao: guia[2]} : null;
    }


     
     
    const VD_MAPA_MUSCULAR_CATALOGO = Object.freeze({"rosca direta com barra":"biceps","rosca direta com halteres":"biceps","rosca martelo alternada com halteres":"biceps","rosca alternada com giro":"biceps","rosca scott livre":"biceps","rosca concentrada":"biceps","rosca com barra w":"biceps","rosca no cabo":"biceps","rosca scott na maquina":"biceps","rosca 21":"biceps","rosca 21 com halteres":"biceps","rosca de punho com barra":"forearms","rosca inversa barra w":"forearms","rosca direta no banco inclinado":"biceps","rosca direta polia alta unilateral":"biceps","rosca direta polia alta simultanea":"biceps","rolamento de punho antebraco":"forearms","caminhada do fazendeiro (farmer walk)":"fullbody","clean alto (power clean)":"fullbody","swing com kettlebell":"fullbody","burpee":"fullbody","empurrar treno (sled push)":"fullbody","saltos na corda":"fullbody","turkish get-up":"fullbody","abdominal na polia":"core","prancha":"core","abdominal supra":"core","abdominal infra":"core","abdominal obliquos":"core","extensao lombar":"lowerback","vacuo abdominal":"core","elevacao de pernas na barra abdomen":"core","elevacao de pernas no banco declinado":"core","hiperextensao focada no posterior":"hamstrings","canone (obliquos na maquina)":"core","prancha lateral":"core","abdominal na roda":"core","bicicleta (bicycle crunch)":"core","pallof press":"core","copenhagen plank":"core","dead bug":"core","puxada alta":"back","remada curvada":"back","remada unilateral serrote":"back","barra fixa":"back","remada curvada com halteres":"back","remada curvada no banco com halteres":"back","remada neutra na maquina":"back","remada pronada na maquina":"back","remada cross":"back","pull-down":"back","remada cavalinho pronada":"back","puxada supinada":"back","remada neutra (cavalinho)":"back","remada baixa triangulo":"back","remada apoiada no banco":"back","pullover":"back","elevacao pelvica com apoio nas costas":"glutes","gluteo 4 apoios":"glutes","gluteo na maquina":"glutes","gluteo no cross (coice)":"glutes","extensao de quadril na polia":"glutes","abducao de quadril na polia por tras":"glutes","cadeira abdutora":"glutes","elevacao pelvica no solo":"glutes","bulgaro com enfase em gluteo":"glutes","elevacao pelvica unilateral no solo":"glutes","aducao de quadril maquina":"adductors","desenvolvimento militar com barra":"shoulders","desenvolvimento militar com halteres":"shoulders","elevacao lateral":"shoulders","elevacao unilateral no cross":"shoulders","elevacao frontal na poliacom corda":"shoulders","elevacao frontal com halteres":"shoulders","elevacao frontal unilateral":"shoulders","crucifixo inverso com halteres sentado":"rearshoulder","crucifixo inverso maquina":"rearshoulder","crucifixo inverso no banco 45º":"rearshoulder","crucifixo inverso em y no banco 45°":"rearshoulder","desenvolvimento em pe com halteres":"shoulders","desenvolvimento arnold":"shoulders","desenvolvimento pegada pronada na maquina":"shoulders","desenvolvimento pegada neutra na maquina":"shoulders","elevacao pelvica com barra":"glutes","encolhimento com barra":"traps","encolhimento com halteres":"traps","face pull":"rearshoulder","landmine press":"shoulders","panturrilha em pe":"calves","panturrilha sentado":"calves","panturrilha unilateral em pe":"calves","panturrilha no leg press":"calves","panturrilha no burro":"calves","supino reto com barra":"chest","supino inclinado com halteres":"chest","crucifixo na polia":"chest","supino declinado com barra":"chest","crucifixo reto com halteres":"chest","crucifixo inclinado com halteres":"chest","crucifixo declinado com halteres":"chest","flexao de braco":"chest","peck deck (crucifixo na maquina)":"chest","pull-over":"back","supino inclinado com barra":"chest","supino reto com halteres":"chest","supino na maquina":"chest","agachamento livre":"quads","leg press 45":"quads","cadeira extensora":"quads","afundo com halteres":"quads","agachamento frontal":"quads","agachamento sumo":"adductors","agachamento bulgaro":"quads","cadeira adutora":"adductors","passada caminhando":"quads","cadeira extensora unilateral":"quads","agachamento no smith":"quads","hack squat":"quads","sissy squat":"quads","agachamento goblet":"quads","step-up na caixa":"quads","levantamento terra romeno":"hamstrings","mesa flexora":"hamstrings","levantamento terra":"fullbody","stiff":"hamstrings","cadeira flexora":"hamstrings","bom dia com barra":"hamstrings","terra sumo":"adductors","flexora nordica":"hamstrings","rdl unilateral com halteres":"hamstrings","flexora em pe unilateral":"hamstrings","trap bar deadlift":"fullbody","reverse hyperextension":"hamstrings","hiperextensao de lombar no banco romano":"lowerback","triceps na corda":"triceps","paralelas (mergulho)":"chest","supino fechado":"chest","rosca testa":"biceps","triceps frances com anilha":"triceps","triceps coice":"triceps","triceps barra no cabo":"triceps","frances unilateral sentado com halter":"triceps","triceps corda acima da cabeca":"triceps","triceps na maquina":"triceps","paralelas entre bancos":"triceps","triceps frances sentado com halter":"triceps","triceps frances unilateral na polia":"triceps"});
    const VD_MAPA_MUSCULAR_LABELS = Object.freeze({
      calves:'Panturrilhas',forearms:'Antebraços',biceps:'Bíceps e flexores do cotovelo',
      triceps:'Tríceps',core:'Abdômen e estabilizadores',lowerback:'Região lombar',
      hamstrings:'Posteriores de coxa',glutes:'Glúteos',adductors:'Adutores',
      quads:'Quadríceps',back:'Musculatura das costas',chest:'Peitoral',
      rearshoulder:'Deltoide posterior',shoulders:'Deltoides',traps:'Trapézio',
      fullbody:'Múltiplos grupos musculares'
    });
    function vdNormalizarNomeExercicio(nome) {
      return String(nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g,' ').trim();
    }
    function vdMapaMuscularGrupo(nome) {
      const n=vdNormalizarNomeExercicio(nome);
      if (Object.prototype.hasOwnProperty.call(VD_MAPA_MUSCULAR_CATALOGO,n)) return VD_MAPA_MUSCULAR_CATALOGO[n];
      return null;  
    }
    function vdMapaMuscularSvg(nome) {
      const grupo=vdMapaMuscularGrupo(nome);
      if (!grupo) return null;
      const formas={
        chest:['frontChest'],back:['backLats'],quads:['frontQuads'],hamstrings:['backThighs'],
        glutes:['backGlutes'],adductors:['frontInnerThighs'],calves:['backCalves'],
        biceps:['frontBiceps'],triceps:['backTriceps'],forearms:['frontForearms'],
        shoulders:['frontShoulders','backShoulders'],rearshoulder:['backShoulders'],
        traps:['backTraps'],core:['frontCore'],lowerback:['backLower'],
        fullbody:['frontChest','frontCore','frontQuads','backLats','backGlutes','backThighs']
      };
      const regions={
        frontChest:'<path d="M88 79 Q106 70 117 85 L117 111 Q102 118 88 105 Z M121 85 Q132 70 150 79 L150 105 Q135 118 121 111 Z"/>',
        frontCore:'<rect x="103" y="113" width="32" height="56" rx="9"/>',
        frontShoulders:'<ellipse cx="82" cy="91" rx="12" ry="19"/><ellipse cx="156" cy="91" rx="12" ry="19"/>',
        frontBiceps:'<ellipse cx="70" cy="133" rx="8" ry="23" transform="rotate(11 70 133)"/><ellipse cx="168" cy="133" rx="8" ry="23" transform="rotate(-11 168 133)"/>',
        frontForearms:'<ellipse cx="62" cy="184" rx="7" ry="25" transform="rotate(9 62 184)"/><ellipse cx="176" cy="184" rx="7" ry="25" transform="rotate(-9 176 184)"/>',
        frontQuads:'<ellipse cx="104" cy="230" rx="15" ry="42"/><ellipse cx="134" cy="230" rx="15" ry="42"/>',
        frontInnerThighs:'<ellipse cx="113" cy="228" rx="7" ry="34"/><ellipse cx="125" cy="228" rx="7" ry="34"/>',
        backLats:'<path d="M323 102 L350 111 L341 174 L327 166 Z M369 111 L396 102 L392 166 L378 174 Z"/>',
        backTraps:'<path d="M343 77 L359 67 L375 77 L389 93 L359 113 L329 93 Z"/>',
        backShoulders:'<ellipse cx="320" cy="93" rx="13" ry="20"/><ellipse cx="398" cy="93" rx="13" ry="20"/>',
        backTriceps:'<ellipse cx="307" cy="137" rx="8" ry="23" transform="rotate(11 307 137)"/><ellipse cx="411" cy="137" rx="8" ry="23" transform="rotate(-11 411 137)"/>',
        backLower:'<rect x="344" y="143" width="30" height="35" rx="8"/>',
        backGlutes:'<ellipse cx="343" cy="190" rx="18" ry="21"/><ellipse cx="375" cy="190" rx="18" ry="21"/>',
        backThighs:'<ellipse cx="343" cy="235" rx="15" ry="40"/><ellipse cx="375" cy="235" rx="15" ry="40"/>',
        backCalves:'<ellipse cx="342" cy="317" rx="11" ry="32"/><ellipse cx="376" cy="317" rx="11" ry="32"/>'
      };
      const silhouette=(dx)=>`<g transform="translate(${dx} 0)" fill="#C7CDD2" stroke="#7F8993" stroke-width="1.5"><circle cx="119" cy="42" r="23"/><path d="M109 63 L129 63 L133 73 L150 77 Q167 78 172 97 L183 174 L194 214 Q196 225 186 228 Q177 230 173 219 L158 175 L154 139 L149 179 L149 192 L153 261 L148 349 Q146 364 134 364 Q123 362 125 348 L120 277 L115 277 L112 348 Q114 362 103 364 Q91 364 90 349 L85 261 L89 192 L84 139 L80 175 L65 219 Q61 230 52 228 Q42 225 44 214 L55 174 L66 97 Q71 78 88 77 L105 73 Z"/></g>`;
      const highlighted=(formas[grupo]||[]).map(id=>regions[id]||'').join('');
      const label=VD_MAPA_MUSCULAR_LABELS[grupo]||'Grupos musculares';
      const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 478 420" role="img" aria-label="Mapa muscular esquematico: ${label}"><rect width="478" height="420" rx="16" fill="#F6F8FA"/><text x="239" y="25" text-anchor="middle" fill="#17212B" font-family="Arial,sans-serif" font-size="16" font-weight="bold">MAPA MUSCULAR</text>${silhouette(0)}${silhouette(240)}<g fill="#D83B45" fill-opacity=".88" stroke="#A72531" stroke-width="1.2">${highlighted}</g><g font-family="Arial,sans-serif" font-size="13" font-weight="bold" fill="#344052"><text x="119" y="393" text-anchor="middle">FRENTE</text><text x="359" y="393" text-anchor="middle">COSTAS</text></g><text x="239" y="411" text-anchor="middle" fill="#8A3540" font-size="11" font-family="Arial,sans-serif">${label}</text></svg>`;
      return 'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(svg);
    }

    function renderAlunoExercicios() {
      const sem = Number(selSemanaAluno.value);
      const ses = String(selSessaoAluno.value).trim().toUpperCase();
      const items = state.prescricao.filter(it =>
        Number(it.semana) === sem && String(it.sessao).trim().toUpperCase() === ses
      );
      vdTreinoAtualizarBotao();
      if (items.length === 0) {
        listAlunoExercicios.innerHTML = `
          <div class="vd-card" style="text-align: center; color: #9A9A9A; padding: 32px 16px;">
            Nenhum exercício prescrito para a Semana ${sem} · Sessão ${vd44LetraAluno(sem, ses)}.
          </div>
        `;
        return;
      }
      const planos47=[],grupos47=vd47Vinculos(items);
      listAlunoExercicios.innerHTML = items.map((planejado, idx) => {
        const grupo47=grupos47.get(idx);
        const item = vd4ExercicioAtivo(planejado);
        const chave = chaveExercicio(item);
        let rascunho = vd4Sessao ? vd4Ler(vd4Chave('rascunho',chave)) : null;
        if(rascunho && (vd472Incompativel(rascunho,Number(item.series))||(rascunho.rev14||'')!==(item.alternativa?'':item.plano14?item.revisao14:''))){rascunho=null;delete seriesContador[chave];}
        const confirmado = vd4RegistroDia(planejado);
        if (rascunho) {
          state.piramideAtiva[chave] = rascunho.piramide;
          seriesContador[chave] = rascunho.series;
        } else if (confirmado && !vd4BloqueioArmazenamento) {
          delete state.piramideAtiva[chave];
          delete seriesContador[chave];
        }
        const cargaPresc = item.carga ? `${item.carga} kg` : '—';
        const repsPresc = `${item.series || '3'} × ${item.reps || '—'}`;
        const rpeAlvo = item.rpe ? `Esforço alvo ${item.rpe}` : 'Esforço alvo —';
        const descanso = item.descanso ? `Descanso: ${item.descanso}` : '';
        const vdInfoTec=vdSepararTec(item.obs);
        const orient = vdLerOrientacoes(grupo47?vdInfoTec.texto.replace(/^\[Grupo [A-Z0-9]{1,8}\]\s*/,''):vdInfoTec.texto);
        const plano14=(!item.alternativa&&item.plano14)||vd47Simples(item,rascunho);
        planos47[idx]=plano14;
        const nomeTec=String(item.metodo||vdInfoTec.nome).trim();
        const prescritaP=!plano14&&(nomeTec==='Pirâmide crescente'||nomeTec==='Pirâmide decrescente');
        const continuaP=!!rascunho?.piramide;
        const mostrarP=prescritaP;
        if(!continuaP)delete state.piramideAtiva[chave];
        const instrucao=[...new Set([orient.geral,orient.executar,orient.dicas].filter(Boolean))].join('\n');
        const obs=instrucao?'<div class="vd-recado"><b>Seu treinador · </b>'+escapeHtml(instrucao)+'</div>':'';
        const informativa=['Bi-set','Tri-set','Super-série','Isometria','Cadência controlada','Pausa no movimento'].includes(nomeTec);
        const isoTempo=nomeTec==='Isometria' && !continuaP;
        const legado=informativa && rascunho?.etapas?.nome===nomeTec && rascunho.etapas.linhas?.length===Number(item.series||3);
        const etapasHTML=plano14||continuaP||informativa&&!legado?'':vdEtapasHTML(nomeTec,item);
        const abrirEtapas = !!etapasHTML;
        const cargaManual = !plano14 && !prescritaP && !abrirEtapas && !isoTempo && (continuaP||rascunho?.cargaManual||!!vdRepsVolume_(item.reps));
        const videoUrl = item.video || '';
        const dica = item.dica || '';
        const biblioteca = item.biblioteca || {};
        const guia = guiaExecucaoAluno(item.exercicio);
        const urlBiblioteca = String(biblioteca.ilustracao || '').trim();
        const imagemAnatomica = /^https:\/\/[^\s<>"']+$/i.test(urlBiblioteca) ? urlBiblioteca : '';
        const chaveIlustracao = imagemAnatomica ? '' : imagemVdiasEspecifica(item.exercicio) || imagemAnatomicaAluno(item.exercicio);
        const execucaoBiblioteca = String(biblioteca.execucao || '').trim();
        const cuidadosBiblioteca = String(biblioteca.cuidados || '').trim();
        if(plano14)delete state.piramideAtiva[chave];
        const piramideOn = state.piramideAtiva[chave] === true;
        const chaveUlt = String(item.exercicio || '').toLowerCase();
        const ult = state.ultimasCargas[chaveUlt];
        const ultimaHtml = criarIndicadorUltimaCarga(item, ult);
        return `
          <div class="exercise-card ${plano14?'v14ativo':''}" id="card-ex-${idx}" data-idx="${idx}" data-chave="${escapeHtml(chave)}" data-registrado="${confirmado ? 1 : 0}">
            <div class="vd84-ex-header">
              <h2 class="vd84-ex-name">${escapeHtml(item.exercicio || 'Exercício')}</h2>
              <span class="vd84-ex-number">${String(idx + 1).padStart(2, '0')}</span>
            </div>
            ${grupo47?vd47Faixa(grupo47):''}
            ${plano14?v14html(plano14,grupo47||nomeTec==='Convencional'?'':nomeTec):`<div class="vd84-prescricao">
              <div><small>Séries</small><strong>${escapeHtml(String(item.series || '—'))}</strong></div>
              <div><small>${(nomeTec==='Isometria'||vd464Tempo_(item.obs)) && !vdRepsVolume_(item.reps)?'Tempo':'Repetições'}</small><strong>${escapeHtml(String(item.reps || '—'))}</strong></div>
              <div><small>Esforço alvo</small><strong>${escapeHtml(String(item.rpe || '—'))}</strong></div>
              <div><small>Descanso</small><strong>${escapeHtml(String(grupo47&&!grupo47.ultimo?'Em sequência':item.descanso || '—'))}</strong></div>
            </div>
            `}<div class="vd84-carga"><span>Carga alvo <b>${escapeHtml(cargaPresc)}</b></span><span class="vd-ultima-carga-slot" data-exercicio="${escapeHtml(chaveUlt)}">${ultimaHtml}</span></div>
            ${vd4Opcoes(planejado,item)}
            ${item.metodo && !Object.hasOwn(vdTecnicas,nomeTec)?'<small>'+escapeHtml(item.metodo)+'</small>':''}
            ${confirmado ? '<small style="color:#3DDC84">Execução salva</small>' : ''}
            ${obs}
            ${plano14||etapasHTML||mostrarP||grupo47?'':vdLegendaTec(nomeTec)}
            ${etapasHTML}
            ${mostrarP?`<details class="vd-tec-info" ${piramideOn?'open':''}>
              <summary>${prescritaP?escapeHtml(nomeTec)+' · Como fazer?':'Pirâmide · treino em andamento'}</summary>
              <small>${prescritaP?escapeHtml(vdTecnicas[nomeTec]):'Conclua o registro iniciado anteriormente.'}</small>
              <button type="button" class="piramide-toggle ${piramideOn?'on':''}" data-chave="${escapeHtml(chave)}">${piramideOn?'✓ Pirâmide ativa':'⚡ Ativar pirâmide'}</button>
              ${renderPiramideBox(chave,item,nomeTec,piramideOn)}
            </details>`:''}
            <div class="vd-atalhos">
            ${`<details class="guia-execucao-aluno" style="margin:10px 0;border:1px solid rgba(255,201,60,.25);border-radius:10px;padding:10px;background:rgba(255,201,60,.04);">
              <summary style="cursor:pointer;color:#FFC93C;font-size:12px;font-weight:700;">Como executar</summary>
              ${imagemAnatomica ? `<img src="${escapeHtml(imagemAnatomica)}" alt="Ilustração anatômica específica do exercício" loading="lazy" style="display:block;width:100%;height:auto;max-width:540px;margin:10px auto;border-radius:9px;background:white;">` :
                chaveIlustracao ? `<div data-vd-ilustracao="${escapeHtml(chaveIlustracao)}"></div>` : ''}
              <div style="margin-top:9px;font-size:12px;line-height:1.55;color:#E4E4E4;">
                ${guia ? `<div><strong style="color:#FFC93C;">Músculos envolvidos:</strong> ${escapeHtml(guia.musculos)}</div>` : ''}
                ${(execucaoBiblioteca || guia || dica) ? `<div style="margin-top:6px;"><strong style="color:#FFC93C;">Como executar:</strong> ${escapeHtml(execucaoBiblioteca || (guia ? guia.instrucao : dica))}</div>` : `<div style="margin-top:6px;color:#C9C9C9;">Ainda não há uma orientação técnica específica cadastrada para este exercício. Consulte o treinador antes de executar.</div>`}
                ${cuidadosBiblioteca ? `<div style="margin-top:6px;white-space:pre-line;"><strong style="color:#FFC93C;">Cuidados técnicos:</strong> ${escapeHtml(cuidadosBiblioteca)}</div>` : ''}


                <div style="margin-top:6px;font-size:11px;color:#AAA;">Orientação educativa geral. Siga a prescrição e as orientações individuais do treinador.</div>
              </div>
            </details>`}
            ${videoUrl ? `<div class="vd-video-aluno" data-video="${escapeHtml(videoUrl)}" style="margin:0 0 10px;"><button type="button" class="vd842-video-btn" aria-expanded="false" onclick="vd842AlternarVideo(this)">▶ Ver vídeo</button><div class="vd842-player" hidden></div></div>` : ''}
            </div>
            <div class="vd473-registro">${grupo47&&!grupo47.ultimo?'':renderDescansoBox(chave, plano14?{...item,descanso:plano14[0].p+'s'}:item)}
            <div class="registro-compacto ${piramideOn ? 'modo-piramide' : ''}">
            <div class="piramide-simples" id="piramide-simples-${escapeHtml(chave)}" style="${piramideOn && !cargaManual ? 'display:none;' : ''}">
              <div style="margin-top: 14px;">
                <label class="form-label" style="font-size: 11px;" for="vd-kg-${idx}">Carga feita (kg)</label>
                <div class="vd-carga-controle">
                  <button type="button" class="vd-passo" data-passo="-1" aria-label="Diminuir meio quilo">−</button>
                  <input id="vd-kg-${idx}" type="number" inputmode="decimal" step="0.5" class="vd-input input-feita" data-chave="${escapeHtml(chave)}"
                    aria-label="Carga feita em kg" placeholder="${item.carga || '0'}" value="${confirmado ? '' : item.carga || ''}" ${cargaManual && piramideOn?'hidden':''}>
                  <button type="button" class="vd-passo" data-passo="1" aria-label="Aumentar meio quilo">+</button>
                  ${cargaManual || abrirEtapas ? `<button type="button"
                    class="btn-ghost-sm vd-carga-mais ${cargaManual?'piramide-toggle':'vd-abrir-etapas'}"
                    data-chave="${escapeHtml(chave)}" data-carga-manual="${cargaManual?'1':'0'}"
                    aria-expanded="${cargaManual && piramideOn?'true':'false'}"
                    aria-label="${cargaManual && piramideOn?'Recolher cargas por série':'Clique aqui para adicionar carga por série'}"
                    title="Clique aqui para adicionar carga por série" ${item.indisponivel?'disabled':''}>${cargaManual && piramideOn?'−':'+'}</button>`:''}
                </div>
                ${cargaManual || abrirEtapas ? '<small class="vd-carga-legenda">'+(cargaManual && piramideOn?'Cargas por série ativas.':'Clique aqui para adicionar carga por série.')+'</small>':''}
                ${cargaManual?'<button type="button" class="btn-ghost-sm vd-unica" '+(piramideOn?'':'hidden')+'>Usar carga única</button>':''}
              </div>
            </div>
<div class="rpe-wrap" id="rpe-wrap-${escapeHtml(chave)}" style="margin-top: 14px;">
  <label class="form-label rpe-label" id="rpe-label-${escapeHtml(chave)}" for="rpe-${escapeHtml(chave)}" style="font-size: 11px; display:inline;">Seu esforço (1 a 10)</label><button type="button" class="rpe-ajuda" aria-label="Explicação da escala de esforço" aria-expanded="false" onclick="const info=this.parentElement.querySelector('.rpe-ajuda-texto'); info.hidden=!info.hidden; this.setAttribute('aria-expanded',String(!info.hidden));">?</button>
  <input type="number" min="1" max="10" id="rpe-${escapeHtml(chave)}" class="vd-input input-rpe" data-chave="${escapeHtml(chave)}"
    placeholder="alvo: ${item.rpe || '8'}" value="">
  <div class="rpe-ajuda-texto" hidden>
    <b style="color:#9A9A9A;">1-3</b> leve, sobrou muito ·
    <b style="color:#9A9A9A;">4-6</b> moderado, dava pra mais<br>
    <b style="color:#9A9A9A;">7-8</b> difícil, sobrou pouco ·
    <b style="color:#9A9A9A;">9</b> quase máximo · <b style="color:#9A9A9A;">10</b> máximo
  </div>
</div>
            </div>
            </div>${cargaManual?renderPiramideBox(chave,item,'carga-manual',piramideOn):''}
            <details class="vd473-recado">
              <summary>Seu recado ao treinador <span>(opcional)</span></summary>
              <label for="recado-ex-${idx}">Como foi este exercício? Conte se teve alguma dificuldade, desconforto ou dúvida.</label>
              <textarea id="recado-ex-${idx}" class="vd-input vd4-obs-exec" rows="2" placeholder="Ex.: Na última série, precisei diminuir a carga." maxlength="1000"></textarea>
            </details>
          <label class="done-checkbox-wrap" for="chk-ex-${idx}">
              <input type="checkbox" id="chk-ex-${idx}" class="done-checkbox chk-exercicio" data-idx="${idx}" data-chave="${escapeHtml(chave)}" ${item.indisponivel ? 'disabled' : ''}>
              <span style="font-size: 14px; font-weight: 600; color: #F5F5F5;">Feito</span>
            </label>
          </div>
        `;
      }).join('');

      document.querySelectorAll('.chk-exercicio').forEach(chk => {
        chk.addEventListener('change', (e) => {
          const card = document.getElementById(`card-ex-${e.target.dataset.idx}`);
          if (card) {
            if (e.target.checked) card.classList.add('done');
            else card.classList.remove('done');
          }
          atualizarProgressoSessao();

          var chaveRpe = e.target.dataset.chave;
          var rpeWrap = document.getElementById('rpe-wrap-' + chaveRpe);
          if (rpeWrap) {
            if (e.target.checked) rpeWrap.classList.add('destaque');
            else rpeWrap.classList.remove('destaque');
          }
        });
      });

      listAlunoExercicios.querySelectorAll('.vd-abrir-etapas').forEach(btn => {
        const detalhes = btn.closest('.exercise-card').querySelector('.vdet');
        btn.addEventListener('click', () => {
          detalhes.open = !detalhes.open;
          if (detalhes.open) detalhes.scrollIntoView({block:'nearest'});
        });
        detalhes.addEventListener('toggle', () => {
          btn.textContent = detalhes.open ? '−' : '+';
          btn.setAttribute('aria-expanded', String(detalhes.open));
          btn.setAttribute('aria-label', detalhes.open ? 'Recolher cargas por série' : 'Clique aqui para adicionar carga por série');
        });
      });
      listAlunoExercicios.querySelectorAll('.vd-unica').forEach(unica=>{
        unica.onclick=()=>{
          const card=unica.closest('.exercise-card'),k=card.dataset.chave;
          const btn=card.querySelector('[data-carga-manual="1"]');
          state.piramideAtiva[k]=false;
          card.querySelector('.piramide-box').classList.remove('on');
          card.querySelector('.input-feita').hidden=false;
          card.querySelector('.vd-carga-legenda').textContent='Clique aqui para adicionar carga por série.';
          btn.textContent='+';
          btn.setAttribute('aria-expanded','false');
          btn.setAttribute('aria-label','Adicionar carga por série');
          btn.title='Adicionar carga por série';
          unica.hidden=true;
          vd4Rascunho(card);
        };
      });
      document.querySelectorAll('.piramide-toggle').forEach(btn => {
        btn.addEventListener('click', () => {
          const chave = btn.dataset.chave;
          const ativo = state.piramideAtiva[chave] === true;
          const etapas=btn.closest('.exercise-card').querySelector('.vdet');
          if(etapas)etapas.hidden=!ativo;
          state.piramideAtiva[chave] = !ativo;
          const box = document.getElementById('piramide-box-' + chave);
          const simples = document.getElementById('piramide-simples-' + chave);
          const rpeBox = document.getElementById('piramide-rpe-' + chave);
          if (btn.dataset.cargaManual === '1') {
            const input = simples.querySelector('.input-feita');
            if (!ativo && !box.dataset.cargaManualIniciada) {
              const serie = Array.from(box.querySelectorAll('.piramide-carga'));
              if (serie.every(campo => campo.value === campo.defaultValue)) {
                serie.forEach(campo => { campo.value = input.value || input.placeholder || '0'; });
              }
              box.dataset.cargaManualIniciada = '1';
            }
            const abrir=!ativo || !box.classList.contains('on');
            state.piramideAtiva[chave]=true;
            input.hidden=true;
            box.classList.toggle('on',abrir);
            btn.textContent=abrir?'−':'+';
            btn.title=abrir?'Recolher cargas por série':'Ver cargas por série';
            btn.setAttribute('aria-label',btn.title);
            btn.setAttribute('aria-expanded',String(abrir));
            simples.querySelector('.vd-unica').hidden=false;
            simples.querySelector('.vd-carga-legenda').textContent=abrir?'Cargas por série ativas.':'Cargas por série mantidas.';




            atualizarResumoPiramide(chave);
            return;
          }
          if (state.piramideAtiva[chave]) {
            btn.classList.add('on');
            btn.textContent = '✓ Pirâmide ativa';
            if (box) box.classList.add('on');
            if (simples) simples.style.display = 'none';
            const reg = simples && simples.parentElement;
            if (reg) reg.classList.add('modo-piramide');
            if (rpeBox) rpeBox.style.display = '';
            atualizarResumoPiramide(chave);
          } else {
            btn.classList.remove('on');
            btn.textContent = '⚡ Ativar pirâmide';
            if (box) box.classList.remove('on');
            if (simples) simples.style.display = '';
            const reg = simples && simples.parentElement;
            if (reg) reg.classList.remove('modo-piramide');
            if (rpeBox) rpeBox.style.display = 'none';
          }
        });
      });

      document.querySelectorAll('.descanso-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const v14card=btn.closest('.exercise-card');
          toggleDescanso(
            btn.dataset.chave,
            Number(btn.dataset.seg) || 0,
            Number(btn.dataset.series) || 0
          );
          v14sync(v14card);
        });
      });

      document.querySelectorAll('.piramide-carga, .piramide-reps').forEach(inp => {
        inp.addEventListener('input', () => {
          atualizarResumoPiramide(inp.dataset.chave);
        });
      });

      Object.keys(state.piramideAtiva).forEach(k => {
        if (state.piramideAtiva[k]) atualizarResumoPiramide(k);
      });

      listAlunoExercicios.querySelectorAll('.vdet').forEach(vdEtapasIniciar);
      listAlunoExercicios.querySelectorAll('.v14ativo').forEach(card=>{
        const it=items[+card.dataset.idx];card.plano14=planos47[+card.dataset.idx];card.rev14=card.plano14[0].simples?'':it.revisao14;
      });
      vd4RestaurarCards();
      listAlunoExercicios.querySelectorAll('.v14ativo').forEach(v14sync);
      vd461Relogios.forEach((_,k)=>vd461Pintar(k));
      atualizarProgressoSessao();
    }

    function vdAlunoTreinoEmAndamento() {
      return salvando || Object.keys(descansoTimers).length > 0 ||
        Array.from(listAlunoExercicios.querySelectorAll('.exercise-card')).some(card => Number(seriesContador[card.dataset.chave] || 0) > 0) ||
        !!listAlunoExercicios.querySelector('.chk-exercicio:checked, .piramide-toggle.on') ||
        Array.from(listAlunoExercicios.querySelectorAll('input:not([type="checkbox"])')).some(el => el.value !== el.defaultValue);
    }

    document.getElementById('btn-aluno-recarregar').addEventListener('click', async function () {
      if (!state.aluno || this.disabled) return;
      if (salvando) { showToast('Aguarde o salvamento em andamento.', 'warning'); return; }
      const btn = this;
      const aluno = state.aluno;
      const semana = selSemanaAluno.value;
      const sessao = selSessaoAluno.value;
      btn.disabled = true;
      btn.setAttribute('aria-busy', 'true');
      try {
        const resp = await api({ action: 'prescricao', codigo: aluno.codigo });
        if (state.aluno !== aluno) return;
        if (!resp || !resp.ok) throw new Error((resp && resp.erro) || 'Não foi possível atualizar o treino.');
        const itens = resp.itens || resp.prescricao || resp.dados;
        if (!Array.isArray(itens)) throw new Error('Resposta inválida da prescrição.');
        if (salvando || semana !== selSemanaAluno.value || sessao !== selSessaoAluno.value) {
          showToast('A sessão mudou ou está sendo salva. Tente novamente.', 'warning');
          return;
        }
        if (vdAlunoTreinoEmAndamento()) {
           
          const pertence = it => Number(it.semana) === Number(semana) && String(it.sessao).trim().toUpperCase() === String(sessao).trim().toUpperCase();
          const anteriores = state.prescricao.filter(pertence);
          const novos = itens.filter(pertence);
          const assinatura = it => JSON.stringify([chaveExercicio(it),it.revisao14,it.series,it.reps,it.carga,it.rpe,it.descanso,vdSepararTec(it.obs).nome,it.dica,it.alternativas]);
          const mudou = JSON.stringify(anteriores.map(assinatura)) !== JSON.stringify(novos.map(assinatura));
          const unicos = new Map();
          novos.forEach(it => { const k = chaveExercicio(it); unicos.set(k, unicos.has(k) ? null : it); });
          const atualizados = anteriores.map(it => {
            const n = unicos.get(chaveExercicio(it));
            return n ? Object.assign({}, it, { biblioteca:n.biblioteca, video:n.video, obs:assinatura(it)===assinatura(n)?n.obs:it.obs }) : it;
          });
          const anterior = state.prescricao;
          const originais = Array.from(listAlunoExercicios.childNodes);
          const cards = Array.from(listAlunoExercicios.querySelectorAll('.exercise-card'));
          try {
            state.prescricao = anterior.map(it => pertence(it) ? atualizados[anteriores.indexOf(it)] : it);
            listAlunoExercicios.replaceChildren();
            renderAlunoExercicios();
            const frescos = Array.from(listAlunoExercicios.querySelectorAll('.exercise-card'));
            if (frescos.length !== cards.length || cards.some((c,i)=>c.dataset.chave !== frescos[i].dataset.chave)) throw new Error('Não foi possível associar os cartões.');
            cards.forEach((card,i) => {
              const guia = card.querySelector('.guia-execucao-aluno');
              const recado=card.querySelector('.vd-recado'),novoRecado=frescos[i].querySelector('.vd-recado');
              if(recado)recado.remove();
              if(novoRecado)card.querySelector('.vd-tec-info,.vdet,.vd-atalhos')?.before(novoRecado);
              const novoGuia = frescos[i].querySelector('.guia-execucao-aluno');
              if (guia && novoGuia) { novoGuia.open = guia.open; guia.replaceWith(novoGuia); }
              const video = card.querySelector('.vd-video-aluno');
              const novoVideo = frescos[i].querySelector('.vd-video-aluno');
              if (video && novoVideo) video.replaceWith(novoVideo);
              else if (video) video.remove();
              else if (novoVideo) card.querySelector('.guia-execucao-aluno').after(novoVideo);
            });
          } catch (e) { state.prescricao = anterior; throw e; }
          finally { listAlunoExercicios.replaceChildren(...originais); atualizarProgressoSessao(); }
          showToast(mudou ? 'Biblioteca atualizada. Mudanças na prescrição ficam para depois de salvar o treino atual.' : 'Treino atualizado! Seus registros foram mantidos.', mudou ? 'warning' : 'success');
          return;
        }
        state.prescricao = itens;
        const semanas = [...new Set(itens.filter(it => it.semana !== '' && it.semana != null).map(it => Number(it.semana)).filter(Number.isFinite))].sort((a,b)=>a-b);
        selSemanaAluno.replaceChildren();
        (semanas.length ? semanas : [1,2,3,4,5,6,7,8,9]).forEach(n => selSemanaAluno.add(new Option('Semana '+n, String(n))));
        if (Array.from(selSemanaAluno.options).some(o => o.value === semana)) selSemanaAluno.value = semana;
        updateAlunoSessoes();
        if (Array.from(selSessaoAluno.options).some(o => o.value === sessao)) selSessaoAluno.value = sessao;
        renderAlunoExercicios();
        atualizarVisualSemanas();
        atualizarVisualSessoes();
        renderProximoTreino();
        carregarUltimasCargas();
        carregarProximoTreino();
        showToast('Treino atualizado!', 'success');
      } catch (err) {
        showToast(err.message || 'Erro ao recarregar treino.', 'error');
      } finally {
        btn.disabled = false;
        btn.removeAttribute('aria-busy');
      }
    });

    let salvando = false;
    let treinoInicioTs = null;

    const vdIlustracoesEducativas = new Map();

    function vdCarregarIlustracao(chave) {
      if (!vdIlustracoesEducativas.has(chave)) {
        const pedido = api({action:'vdIlustracaoEducativa',chave,_vdBackground:true}).then(r => {
          if (r?.ok !== true || !/^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(r.imagem || '')) {
            throw Error('Ilustração indisponível.');
          }
          return r.imagem;
        }).catch(err => {
          vdIlustracoesEducativas.delete(chave);
          throw err;
        });
        vdIlustracoesEducativas.set(chave,pedido);
      }
      return vdIlustracoesEducativas.get(chave);
    }

    async function vdAbrirIlustracaoEducativa(e) {
      const guia = e.target;
      if (!guia.open || !guia.classList.contains('guia-execucao-aluno')) return;
      const destino = guia.querySelector('[data-vd-ilustracao]');
      if (!destino || destino.dataset.estado === 'carregando' || destino.dataset.estado === 'pronta') return;
      destino.dataset.estado = 'carregando';
      destino.textContent = 'Carregando ilustração…';
      try {
        const src = await vdCarregarIlustracao(destino.dataset.vdIlustracao);
        if (!destino.isConnected) return;
        const img = document.createElement('img');
        img.alt = 'Ilustração anatômica específica do exercício';
        img.style.cssText = 'display:block;width:100%;height:auto;max-width:540px;margin:10px auto;border-radius:9px;background:white;';
        img.src = src;
        destino.replaceChildren(img);
        destino.dataset.estado = 'pronta';
      } catch (_) {
        if (!destino.isConnected) return;
        destino.dataset.estado = 'falha';
        destino.textContent = 'Ilustração indisponível. Feche e reabra para tentar novamente.';
      }
    }
    listAlunoExercicios.addEventListener('toggle',vdAbrirIlustracaoEducativa,true);

    function marcarInicioTreino() {
      treinoInicioTs = Date.now();
    }

    var proximaSessaoPendente = null;

    function abrirCardConclusao(dados) {
      const overlay = document.getElementById('conclusao-overlay');
      if (!overlay) return;
      document.getElementById('conclusao-sub').textContent =
        `Semana ${dados.semana} · Sessão ${vd44LetraAluno(dados.semana, dados.sessao)}`;
      document.getElementById('conclusao-series').nextElementSibling.textContent = dados.resumoUltimoEnvio ? 'Séries deste envio' : 'Séries';
      document.getElementById('conclusao-volume').nextElementSibling.textContent = dados.resumoUltimoEnvio ? 'Volume deste envio (kg)' : 'Volume (kg)';
      document.getElementById('conclusao-series').textContent = dados.series;
      document.getElementById('conclusao-volume').textContent =
        Math.round(dados.volume).toLocaleString('pt-BR');
      document.getElementById('conclusao-exercicios').textContent = dados.exercicios;
      document.getElementById('conclusao-duracao').textContent =
        dados.duracaoMin > 0 ? dados.duracaoMin + 'min' : '—';
      const offlineBox = document.getElementById('conclusao-offline-box');
      offlineBox.style.display = dados.offline ? 'block' : 'none';

      var btnProx = document.getElementById('btn-proxima-sessao');
      var semanas = semanasDisponiveis();
      var semAtual = Number(dados.semana);
      var sessoesAtuais = sessoesDaSemana(semAtual);
      var idxAtual = sessoesAtuais.indexOf(String(dados.sessao).toUpperCase());
      var destino = null;

      if (idxAtual !== -1 && idxAtual < sessoesAtuais.length - 1) {
        destino = { semana: semAtual, sessao: sessoesAtuais[idxAtual + 1] };
      } else {
        var proxSem = semanas.filter(function (s) { return s > semAtual; })[0];
        if (proxSem) {
          var sessoesProx = sessoesDaSemana(proxSem);
          if (sessoesProx.length) {
            destino = { semana: proxSem, sessao: sessoesProx[0] };
          }
        }
      }

      var faltante44=vd44Pendente(semAtual,String(dados.sessao).toUpperCase());
      if(faltante44)destino=faltante44;
      else if(state.prescricao.some(x=>Number(x.semana)===semAtual && x.sequenciaVD)){
        var nova44=semanas.find(s=>s>semAtual);
        destino=nova44?(vd44Pendente(nova44)||{semana:nova44,sessao:sessoesDaSemana(nova44)[0]}):null;
      }
      if (btnProx) {
        if (destino) {
          proximaSessaoPendente = destino;
          btnProx.textContent = destino.semana !== semAtual
            ? 'IR PARA SEMANA ' + destino.semana + ' · SESSÃO ' + vd44LetraAluno(destino.semana, destino.sessao)
            : 'IR PARA SESSÃO ' + vd44LetraAluno(destino.semana, destino.sessao);
          btnProx.style.display = 'inline-flex';
        } else {
          proximaSessaoPendente = null;
          btnProx.style.display = 'none';
        }
      }

      overlay.classList.add('on');
      carregarMensagemDoDia();

      if (navigator.vibrate) {
        try { navigator.vibrate([120, 80, 120, 80, 220]); } catch (e) {}
      }
    }

    function fecharCardConclusao() {
      const overlay = document.getElementById('conclusao-overlay');
      if (overlay) overlay.classList.remove('on');
      proximaSessaoPendente = null;
    }

    async function carregarMensagemDoDia() {
      const el = document.getElementById('conclusao-msg-texto');
      if (!el) return;
      try {
        const resp = await api({ action: 'mensagemDoDia', codigo: state.aluno ? state.aluno.codigo : '', _vdBackground: true });
        if (resp && resp.ok && resp.mensagem) {
          el.textContent = resp.mensagem;
        } else {
          el.textContent = 'Você apareceu hoje. Isso já é uma vitória.';
        }
      } catch (err) {
        console.warn('carregarMensagemDoDia falhou:', err);
        el.textContent = 'Você apareceu hoje. Isso já é uma vitória.';
      }
    }

    (function initCardConclusao() {
      function ligar() {
        const btnFechar = document.getElementById('btn-fechar-conclusao');
        const overlay = document.getElementById('conclusao-overlay');
        if (btnFechar) btnFechar.addEventListener('click', fecharCardConclusao);

        var btnProx = document.getElementById('btn-proxima-sessao');
        if (btnProx) {
          btnProx.addEventListener('click', function () {
            if (!proximaSessaoPendente) return;
            const destino = proximaSessaoPendente;
            vdTreinoIniciar(destino.semana,destino.sessao,() => {
              selSemanaAluno.value = String(destino.semana);
              updateAlunoSessoes(false);
              selSessaoAluno.value = destino.sessao;
              atualizarCorSemanaSelecionada();
              atualizarCorSessaoSelecionada();
              renderAlunoExercicios();
              atualizarProgressoSessao();
              fecharCardConclusao();
              vd83Ir('vd83-treinos');
              showToast('Semana ' + destino.semana + ' · Sessão ' + vd44LetraAluno(destino.semana, destino.sessao) + ' carregada.', 'success');
            });
          });
        }
        if (overlay) {
          overlay.addEventListener('click', (e) => {
            if (e.target === overlay) fecharCardConclusao();
          });
        }
      }
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', ligar);
      } else {
        ligar();
      }
    })();

    const vd429Mem = new Map();
    let vd432Tempo=0, vd432Inicio=0, vd432Geracao=0;
    let vd434Mono=0, vd434HoraEm=0, vd434HoraPendente=null;
    const vd434BaseOp=new Map(), vd434Linhas=new Map();
    function vd434Id(){
      try{return crypto.randomUUID();}catch(_){return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const n=Math.floor(Math.random()*16);return (c==='x'?n:(n&3)|8).toString(16);});}
    }
    function vd434AjustarHora(t){if(!Number.isSafeInteger(t)||t<=0)return;vd432Tempo=t;vd432Inicio=Date.now();vd434Mono=performance.now();vd434HoraEm=vd434Mono;}
    function vd434RelogioMudou(){return !!vd432Tempo && Math.abs((Date.now()-vd432Inicio)-(performance.now()-vd434Mono))>30000;}
    async function vd434ConferirHora(forcar=false){
      const sessao=vd4Sessao;
      if(!sessao?.token||sessao.espelho||navigator.onLine===false)return false;
      if(!forcar&&!vd434RelogioMudou())return true;
      if(vd434HoraPendente)return vd434HoraPendente;
      const p=(async()=>{try{const r=await api({action:'vd434Hora',tokenAluno:sessao.token,_vdBackground:true});if(vd4Sessao!==sessao||!r?.ok)return false;vd434AjustarHora(r.agoraServidor);return true;}catch(_){return false;}})();
      vd434HoraPendente=p;try{return await p;}finally{if(vd434HoraPendente===p)vd434HoraPendente=null;}
    }
    function vd434IgualOp(a,b){return !!a&&!!b&&a.ts===b.ts&&(!a.op434&&!b.op434||a.op434===b.op434)&&JSON.stringify(a.r)===JSON.stringify(b.r);}

    const vd433Adotados=new Map();
    let vd433StorageTimer=0;
    function vd432Piso(k){
      const base=vd432Base.get(k)||0;
      return base>vd432Agora()+120000?0:base;
    }
    function vd432Agora(){
      // R4.8.34: Date.now() continua contando com a tela bloqueada (performance.now() pode parar no iPhone).
      // A diferença para o relógio do servidor é medida no login, então um relógio errado no aparelho continua corrigido.
      return vd432Tempo ? Math.round(vd432Tempo+Date.now()-vd432Inicio) : Date.now();
    }
    // Reserva para a sessão quando o armazenamento principal não aceita escrita.
    function vd432Banco(valor,chave='atual',listar=false){
      return new Promise(resolve=>{
        let db,tx,encerrado=false;
        const fim=v=>{if(encerrado)return;encerrado=true;clearTimeout(prazo);db?.close();resolve(v);};
        const prazo=setTimeout(()=>{try{tx?.abort();}catch(_){}fim(null);},1800);
        try{
          const req=window.indexedDB.open('VDIAS_Sessao432',1);
          req.onupgradeneeded=()=>req.result.createObjectStore('sessao');
          req.onerror=()=>fim(null);
          req.onsuccess=()=>{
            db=req.result;if(encerrado){db.close();return;}
            try{
              tx=db.transaction('sessao',valor===undefined?'readonly':'readwrite');
              const loja=tx.objectStore('sessao');
              let op;
              if(chave==='atual' && valor && valor!==undefined){
                op=loja.get(chave);op.onsuccess=()=>{const anterior=op.result;if(vd434MaisRecente(anterior,valor)===valor)loja.put(valor,chave);};
              }else op=listar?loja.getAll(IDBKeyRange.bound(chave,chave+'\uffff')):valor===undefined?loja.get(chave):valor===null?loja.delete(chave):loja.put(valor,chave);
              tx.oncomplete=()=>fim(valor===undefined?op.result:true);
              tx.onabort=()=>fim(null);
            }catch(_){fim(null);}
          };
        }catch(_){fim(null);}
      });
    }
    function vd434BancoLote(pares){
      return new Promise(resolve=>{let db,tx,fim=false;
        const fechar=ok=>{if(fim)return;fim=true;clearTimeout(timer);db?.close();resolve(ok);};
        const timer=setTimeout(()=>{try{tx?.abort();}catch(_){}fechar(false);},2500);
        try{const req=window.indexedDB.open('VDIAS_Sessao432',1);
          req.onupgradeneeded=()=>req.result.createObjectStore('sessao');req.onerror=()=>fechar(false);
          req.onsuccess=()=>{db=req.result;if(fim){db.close();return;}try{tx=db.transaction('sessao','readwrite');const loja=tx.objectStore('sessao');
            tx.oncomplete=()=>fechar(true);tx.onabort=()=>fechar(false);tx.onerror=()=>{};
            for(const [k,v] of pares)loja.put(v,k);
          }catch(_){try{tx?.abort();}catch(e){}fechar(false);}};
        }catch(_){fechar(false);}
      });
    }
    const vd432Reservas=new Set();
    function vd432Reserva(chave,valor,local){
      if(!/^vd4:(copia477|fila|revisao432):/.test(chave))return;
      if(valor===null){vd432Reservas.delete(chave);vd432Banco(null,chave);return;}
      // R4.8.36: manter também no IndexedDB cada edição ainda sem confirmação online.
      if(local && !chave.startsWith('vd4:copia477:') && !vd432Reservas.has(chave))return;
      if(valor){
        vd432Reservas.add(chave);
        vd432Banco(valor,chave);
      }else{
        vd432Reservas.delete(chave);
        vd432Banco(null,chave);
      }
    }
    async function vd432RestaurarReserva(sessao){
      const tipos=['fila','revisao432','copia477'];
      const listas=await Promise.all(tipos.map(tipo=>vd432Banco(undefined,vd4Chave(tipo,'',sessao.owner),true)));
      for(const tipo of tipos.slice(0,2)){
        const prefixo=vd4Chave(tipo,'',sessao.owner),lista=listas[tipos.indexOf(tipo)];
        if(vd4Sessao!==sessao)return;
        for(const item of Array.isArray(lista)?lista:[]){
          const id=tipo==='fila'?item?.envio:item?.id434;
          if(!id)continue;
          const k=prefixo+id;vd432Reservas.add(k);
          const local=vd4Ler(k);if(!local || item.revisaoNecessaria==='retido')vd429Mem.set(k,item);
        }
      }
      const prefixo=vd4Chave('copia477','',sessao.owner);
      const lista=listas[2];
      if(vd4Sessao!==sessao || !Array.isArray(lista))return;
      for(const item of lista){
        if(!item?.k || !Number.isSafeInteger(item.ts))continue;
        const chave=prefixo+item.k;
        vd432Reservas.add(chave);
        if(item.ts<vd432Agora()-604800000){
          vd432Reserva(chave,null,true);continue;
        }
        const local=vd4Ler(chave);
        if(local && local.ts===item.ts && !vd434IgualOp(local,item)){vd432Arquivar(item.k,item.r,'Outra cópia deste aparelho');}
        else if(!local || local.ts<item.ts)vd429Mem.set(chave,item);
      }
    }
    function vd434MaisRecente(...valores){
      return valores.filter(v=>v&&typeof v==='object').reduce((a,b)=>!a||Number(b._t||0)>Number(a._t||0)||(Number(b._t||0)===Number(a._t||0)&&b._sair434)?b:a,null);
    }
    function vd432Sessao(valor){
      vd432Geracao++;
      const s=vd4SessaoArm(),ant=vd434MaisRecente(vd429Mem.get(VD4_SESSAO),(()=>{try{return JSON.parse(vd4LerBruto(VD4_SESSAO));}catch(_){return null;}})());
      const t=Math.max(Date.now(),Number(ant?._t||0)+1);
      const novo=valor?{...valor,_t:t}:{_t:t,_sair434:true};
      const dado=JSON.stringify(novo);let local=false,aba=false;
      try{localStorage.setItem(VD4_SESSAO,dado);local=true;}catch(_){try{localStorage.removeItem(VD4_SESSAO);localStorage.setItem(VD4_SESSAO,dado);local=true;}catch(e){}}
      try{if(s){s.setItem(VD4_SESSAO,dado);aba=true;}}catch(_){}
      vd429Mem.set(VD4_SESSAO,novo);
      const geracao=vd432Geracao;
      vd432Banco(novo).then(ok=>{if(!local&&!ok&&valor&&geracao===vd432Geracao)vd4AvisoArmazenamento();});
      return local||aba;
    }
    // R4.8.30: camadas de armazenamento. O localStorage continua sendo a fonte principal.
    // O sessionStorage guarda uma copia do token da sessao e serve de reserva quando o
    // localStorage falha (Safari/iOS em iframe de terceiros, cookies bloqueados, cota cheia).
    var vd4AvisoArmEl = null;
    var vd4AvisoArmFechado = false;
    function vd4SessaoArm() {
      try { return window.sessionStorage; } catch (_) { return null; }
    }
    function vd4LerBruto(chave) {
      const s = vd4SessaoArm();
      if (chave === VD4_SESSAO) {
        // Token: entre localStorage e sessionStorage vale a copia gravada mais recentemente (_t).
        let a = null, b = null;
        try { a = localStorage.getItem(chave); } catch (_) {}
        try { if (s) b = s.getItem(chave); } catch (_) {}
        if (a === null) return b;
        if (b === null) return a;
        return vd4Carimbo(b) >= vd4Carimbo(a) ? b : a;
      }
      // Fora o token, uma copia no sessionStorage so existe se a gravacao no localStorage falhou: e a mais nova.
      if (s) {
        try { const v = s.getItem(chave); if (v !== null) return v; } catch (_) {}
      }
      try { const v = localStorage.getItem(chave); if (v !== null) return v; } catch (_) {}
      return null;
    }
    function vd4Carimbo(bruto) {
      try { return Number(JSON.parse(bruto)?._t) || 0; } catch (_) { return 0; }
    }
    function vd4ChavesArm() {
      const chaves = new Set();
      try { Object.keys(localStorage).forEach(k => chaves.add(k)); } catch (_) {}
      try { const s = vd4SessaoArm(); if (s) Object.keys(s).forEach(k => chaves.add(k)); } catch (_) {}
      vd429Mem.forEach((_, k) => chaves.add(k));
      return [...chaves];
    }
    function vd4Ler(chave) {
      if(chave===VD4_SESSAO){
        let bruto=null;try{bruto=JSON.parse(vd4LerBruto(chave));}catch(_){}
        const v=vd434MaisRecente(bruto,vd429Mem.get(chave));return v?._sair434?null:v;
      }
      if(vd429Mem.has(chave)) return vd429Mem.get(chave);
      try { return JSON.parse(vd4LerBruto(chave)); }
      catch (_) { return null; }
    }

    function vd4Gravar(chave, valor, semReserva=false) {
      if(chave===VD4_SESSAO)return vd432Sessao(valor);
      const s = vd4SessaoArm();
      const gravavel = valor;
      try {
        if (valor === null) localStorage.removeItem(chave);
        else localStorage.setItem(chave, JSON.stringify(gravavel));
        try {
          if (s) {
            s.removeItem(chave);
          }
        } catch (_) {}
        vd429Mem.delete(chave);
        if(!semReserva)vd432Reserva(chave,valor,true);
        return true;
      } catch (_) {
        if(!semReserva)vd432Reserva(chave,valor,false);
        let reserva = false;
        try {
          if (s) {
            if (valor === null) s.removeItem(chave);
            else s.setItem(chave, JSON.stringify(gravavel));
            reserva = true;
          }
        } catch (_) {}
        if(chave.startsWith("vd4:") && chave!==VD4_SESSAO) vd429Mem.set(chave,valor);
        vd4BloqueioArmazenamento = true;
        vd4Status('O navegador bloqueou o armazenamento. Mantenha esta aba aberta.', true);
        vd4AvisoArmazenamento();
        return reserva;
      }
    }

    // R4.8.30: aviso permanente (nao apenas um toast) quando o navegador nao guarda dados.
    function vd4AvisoArmazenamento() {
      try {
        if (vd4AvisoArmFechado || vd4AvisoArmEl || !document.body) return;
        const el = document.createElement('div');
        el.id = 'vd4-aviso-armazenamento';
        el.setAttribute('role', 'alert');
        el.style.cssText = 'margin:0;padding:10px 12px;background:#2a1d00;color:#FFC93C;border-bottom:1px solid #FFC93C;font-size:12.5px;line-height:1.45;position:relative;z-index:50';
        const texto = document.createElement('span');
        texto.textContent = 'Atenção: este navegador não está guardando seus dados de forma permanente. Se a página recarregar, você pode precisar entrar de novo e perder o treino que ainda não foi salvo. Salve ao terminar cada treino. No iPhone: Ajustes > Safari, desative "Bloquear todos os cookies" e não use navegação privada.';
        const fechar = document.createElement('button');
        fechar.type = 'button';
        fechar.textContent = 'Entendi';
        fechar.style.cssText = 'margin-left:8px;background:transparent;color:#FFC93C;border:1px solid #FFC93C;border-radius:8px;padding:2px 8px;font-size:12px';
        fechar.addEventListener('click', () => { vd4AvisoArmFechado = true; el.remove(); vd4AvisoArmEl = null; });
        el.append(texto, fechar);
        document.body.insertBefore(el, document.body.firstChild);
        vd4AvisoArmEl = el;
      } catch (_) {}
    }

    // Grava e le uma chave de teste ao abrir o app, antes de qualquer login.
    function vd4SondarArmazenamento() {
      let ok = false;
      try {
        const k = 'vd4:sonda';
        localStorage.setItem(k, String(Date.now()));
        ok = localStorage.getItem(k) !== null;
        localStorage.removeItem(k);
      } catch (_) { ok = false; }
      if (!ok) {
        vd4BloqueioArmazenamento = true;
        vd4AvisoArmazenamento();
        vd4DiagEnviar('armazenamento_bloqueado', 'sondagem_inicial');
      }
      return ok;
    }

    // R4.8.30: diagnostico leve. Cada evento sai no maximo 1 vez por carga da pagina; falha em silencio.
    const vd4DiagEnviados = new Set();
    function vd4DiagEnviar(ev, det) {
      try {
        if (vd4DiagEnviados.has(ev) || typeof google === 'undefined' || !google.script || !google.script.run) return;
        vd4DiagEnviados.add(ev);
        const standalone = window.navigator.standalone === true ||
          (!!window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
        const info = [det || '', 'standalone=' + standalone, 'online=' + navigator.onLine,
          'ua=' + String(navigator.userAgent || '').slice(0, 160)].join(' | ');
        const token = vd4Sessao?.token || vd4Ler(VD4_SESSAO)?.token || '';
        api({action:'vd4Diag', ev, det:info, tokenAluno:token, _vdBackground:true}).catch(() => {});
      } catch (_) {}
    }

    // R4.8.30: quando a retomada falha por rede/servidor, mostra um estado claro com botao de nova tentativa.
    var vd4RetomarWrap = null;
    function vd4EsconderRetomar() {
      try { if (vd4RetomarWrap) vd4RetomarWrap.hidden = true; } catch (_) {}
    }
    function vd4MostrarFalhaRetomada() {
      try {
        if (state.coachPin || state.aluno) return;
        const ativa = document.querySelector('.screen.active')?.id;
        if (ativa !== 'screen-home' && ativa !== 'screen-aluno-login') return;
        if (!vd4RetomarWrap) {
          const wrap = document.createElement('div');
          wrap.style.cssText = 'margin:8px 0';
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'btn-outline-gold';
          b.textContent = 'Tentar novamente';
          b.addEventListener('click', () => {
            wrap.hidden = true;
            alunoLoginError.style.display = 'none';
            vd4Retomar();
          });
          wrap.append(b);
          alunoLoginError.insertAdjacentElement('afterend', wrap);
          vd4RetomarWrap = wrap;
        }
        vd4RetomarWrap.hidden = false;
        navigateTo('screen-aluno-login');
        vd4ErroLogin('Não foi possível retomar seu treino agora. Seus dados continuam guardados neste aparelho. Toque em "Tentar novamente" ou digite seu código para entrar.');
      } catch (_) {}
    }
    document.getElementById('form-aluno-login')?.addEventListener('submit', vd4EsconderRetomar);

    // R4.8.31: relogio do aparelho muito diferente do servidor quebra datas e a cópia online (o servidor recusa horários fora de ±1 dia / 7 dias).
    function vd4VerificarRelogio(agoraServidor) {
      try {
        if (typeof agoraServidor !== 'number' || !(agoraServidor > 0)) return;
        const dif = Date.now() - agoraServidor;
        if (!Number.isFinite(dif) || Math.abs(dif) < 600000) return;
        const min = Math.round(Math.abs(dif) / 60000);
        const tempo = min >= 120 ? Math.round(min / 60) + ' h' : min + ' min';
        showToast('O relógio deste aparelho está ' + (dif > 0 ? 'adiantado' : 'atrasado') + ' (cerca de ' + tempo + '). Ajuste em Ajustes > Geral > Data e Hora > Ajustar Automaticamente.', 'warning');
        vd4Status('Relógio do aparelho fora do horário (' + tempo + '). Ajuste em Data e Hora para não perder registros.', true);
        vd4DiagEnviar('relogio_fora', 'dif_min=' + Math.round(dif / 60000));
      } catch (_) {}
    }

    function vd4Chave(tipo, id = '', owner = vd4Sessao?.owner) {
      return 'vd4:' + tipo + ':' + owner + ':' + id;
    }

    function vd4Status(texto, alerta = false) {
      const el = document.getElementById('vd4-sync-status');
      el.textContent = texto;
      el.style.color = alerta ? '#FFC93C' : '#B6B6B6';
    }

    function vd4Fila(owner, incluirRevisao = false) {
      try {
        const prefixo = vd4Chave('fila', '', owner);
        return vd4ChavesArm().filter(k => k.startsWith(prefixo)).map(k => {
          return {chave:k, dados:vd4Ler(k)};
        }).filter(x => x.dados?.envio && (incluirRevisao || x.dados.revisaoNecessaria !== 'retido')).sort((a,b) => a.dados.timestamp - b.dados.timestamp);
      } catch (_) { return [...vd429Mem.entries()].filter(([k,d])=>k.startsWith(vd4Chave('fila','',owner)) && d?.envio && (incluirRevisao || d.revisaoNecessaria!=='retido')).map(([chave,dados])=>({chave,dados})); }
    }

    function vd4EnviosEmRevisao(owner) {
      return vd4Fila(owner,true).filter(item=>item.dados.revisaoNecessaria);
    }

    function vd4RascunhoEmRevisao(chave,rascunho,revisoes,owner) {
      return revisoes.some(({dados:d})=>d.chaveCard && chave===vd4Chave('rascunho',d.chaveCard,owner) &&
        rascunho.timestamp===d.timestamp && rascunho.data===(d.dataRascunho||d.data));
    }

    function vd4ErroLogin(texto) {
      alunoCodigoInput.setAttribute('aria-invalid','true');
      alunoLoginError.textContent = texto;
      alunoLoginError.style.display = 'block';
    }

    function vd02Medir(nome, inicio) {
      if (typeof performance === 'undefined' || typeof performance.measure !== 'function') return;
      try {
        performance.clearMeasures('VDIAS ' + nome);
        performance.measure('VDIAS ' + nome, {start:inicio});
      } catch (_) {}
    }

    async function vd4Entrar(resp, retomada, inicio) {
      if (!resp?.ok || !resp.aluno?.codigo || !resp.sessaoAluno?.token) throw Error(resp?.erro || 'O acesso expirou. Entre novamente.');
      vd4Abrindo = true;
      vd4EsconderRetomar();
      try {

        vd434AjustarHora(Number(resp.agoraServidor)||Date.now());
        vd432Limpar();
        vd4EdicoesDaVisita.clear();
        vd4EnviosDaVisita.clear();
        vdTreinoLimparSessao();
        vd476Pendentes.clear();
        vd4Sessao = resp.sessaoAluno;
        const marcadorAnterior = !!vd4Ler('vd4:marcador');
        const loginPersistido = vd4Gravar(VD4_SESSAO, vd4Sessao);
        vd4Gravar('vd4:marcador', Date.now());
        try { navigator.storage?.persist?.().catch(() => {}); } catch (_) {}
        if(resp.checkinDia===vdTreinoData())vd46MarcarDia(resp.checkinDia);
        // R4.8.29: outro acesso não revoga automaticamente uma sessão válida.
        vd4VerificarRelogio(resp.agoraServidor);
        state.aluno = resp.aluno;
        state.prescricao = Array.isArray(resp.prescricao) ? resp.prescricao : [];
        state.ultimasCargas = resp.ultimas || {};
        state.piramideAtiva = {};
        vd4Progresso = Array.isArray(resp.progresso) ? resp.progresso : [];
        alunoCodigoInput.value = '';
        await vd432RestaurarReserva(resp.sessaoAluno);
        if(vd4Sessao!==resp.sessaoAluno)return;
        vd481Retomar(resp);
        vd432Falha=!!resp.rascunhos429Erro;
        vd477Retomar(resp.rascunhos476,resp.confirmados480);
        if(vd432Falha)vd432TentarLeitura(vd4Sessao);
        if(resp.rascunhos429Erro) vd4Status("Cópia online indisponível. Dados locais preservados.",true);
        await initAlunoPlano(vd4Progresso);
        const nav = vd4Ler(vd4Chave('nav'));
        const voltarTreino = vd4DeveRetomarTreino(nav) &&
          Array.from(selSemanaAluno.options).some(o => o.value === nav.semana);
        if (voltarTreino) {
          selSemanaAluno.value = nav.semana;
          updateAlunoSessoes(false);
          if (Array.from(selSessaoAluno.options).some(o => o.value === nav.sessao)) {
            selSessaoAluno.value = nav.sessao;
          }
          atualizarCorSemanaSelecionada();
          atualizarCorSessaoSelecionada();
          renderProximoTreino();
        }
        renderAlunoExercicios();
        atualizarProgressoSessao();
        navigateTo('screen-aluno-plano');
        vd83Ir(voltarTreino ? 'vd83-treinos' : 'screen-aluno-plano');
        if (voltarTreino) requestAnimationFrame(() => {
          if (state.aluno === resp.aluno && document.getElementById('screen-aluno-plano').classList.contains('active') &&
              !document.getElementById('vd83-workout').hidden) {
            window.scrollTo(0, Number(nav.scroll) || 0);
          }
        });
        if (!loginPersistido) showToast('Este navegador bloqueou o armazenamento. Salve o treino antes de fechar.', 'warning');
        else if (!retomada) showToast('Bem-vindo, ' + state.aluno.nome + '!', 'success');
        await verificarAceiteAluno(resp.aceite);
        vdTreinoNoInicio();
        if (typeof inicio === 'number') vd02Medir(retomada ? 'retomada do plano' : 'entrada até o plano', inicio);
        carregarAvisosAluno();
        vd95AtualizarAluno();
        vd4MigrarPendentes();
        vd4EnviarFila();
        if (!retomada) vd4DiagEnviar('login', 'marcador=' + (marcadorAnterior ? 'sim' : 'nao') +
          ' persistiu=' + (loginPersistido ? 'sim' : 'nao') + ' onboarding=' + (onboardingJaVisto() ? 'sim' : 'nao') +
          ' local=' + (vd4BloqueioArmazenamento ? 'bloqueado' : 'ok'));
      } finally {
        vd4Abrindo = false;
        document.getElementById('btn-aluno-entrar').disabled = false;
      }
    }

    function vd4LimparTela() {
      window.vd486FecharCalendario?.();
      vd476Pendentes.clear();
      vd432Limpar();vd432Tempo=0;
      vd481Datas.clear();
      vdTreinoLimparSessao();
      vd108Limpar();
      const planoDialog = document.getElementById('vd09-dialog');
      if (planoDialog&&planoDialog.open) planoDialog.close();
      document.getElementById('vd833-aluno-result')?.replaceChildren();
      vd44UI.reset();
      document.dispatchEvent(new Event('vd:sair'));
      vd4Sessao = null;
      vd4EdicoesDaVisita.clear();
      vd4EnviosDaVisita.clear();
      clearTimeout(vd4RetryTimer);
      state.aluno = null;
      state.prescricao = [];
      state.piramideAtiva = {};
      state.dicaAberta = {};
      state.ultimasCargas = {};
      vd4Progresso = [];
      Object.keys(descansoTimers).forEach(pararDescanso);
      Object.keys(seriesContador).forEach(k => delete seriesContador[k]);
      listAlunoExercicios.replaceChildren();
      fecharModalAceite();
      fecharCardConclusao();
      navigateTo('screen-home');
    }

    function vd4LimparEnviosConfirmados(owner) {
      const confirmados = new Map(vd4Progresso.filter(r => r.revisao).map(r => [r.revisao,r]));
      vd4Fila(owner,true).forEach(item => {
        const d = item.dados, recebido = confirmados.get(d.envio);
        if (!recebido || recebido.data !== d.data) return;
        vd4Gravar(item.chave,null);
        vd4ConcluirRascunho(d,owner);
      });
    }

    function vd4TemEnvioDaVisita(owner) {
      return vd4EnviosDaVisita.size > 0 && vd4Fila(owner).some(({dados}) => vd4EnviosDaVisita.has(dados.envio));
    }

    function vd4AvisoSaida(owner) {
      if (salvando) return 'Há um salvamento em andamento. Deseja sair agora?';
      if (vd4TemEnvioDaVisita(owner)) return 'Há registros aguardando sincronização neste aparelho. Deseja sair agora?';
      if (vd4EdicoesDaVisita.size) {
        return 'Há dados de treino ainda sem salvar. Deseja sair sem salvar agora?';
      }
      return '';
    }

    async function vd4Sair() {
      if(vd4Sessao?.espelho)return vd46Fechar();
      const sessao = vd4Sessao;
      const botao = document.getElementById('btn-aluno-sair');
      if (!sessao || botao.disabled) return;
      vd4LimparEnviosConfirmados(sessao.owner);
      if (navigator.onLine && vd4TemEnvioDaVisita(sessao.owner)) {
        const rotulo = botao.textContent;
        botao.disabled = true;
        botao.textContent = 'Conferindo…';
        let limite;
        try {
          await Promise.race([
            vd4EnviarFila(vd4EnviosDaVisita),
            new Promise(resolve => { limite = setTimeout(resolve,3500); })
          ]);
        } catch (_) {
          // Um envio sem confirmação fica na fila e continua gerando o aviso.
        } finally {
          clearTimeout(limite);
          botao.textContent = rotulo;
          botao.disabled = false;
        }
        if (vd4Sessao !== sessao) return;
        vd4LimparEnviosConfirmados(sessao.owner);
      }
      const aviso = vd4AvisoSaida(sessao.owner);
      if (aviso && !window.confirm(aviso)) return;
      vd4SalvarNavegacao();
      if (vd4Ler(VD4_SESSAO)?.token === sessao.token) vd4Gravar(VD4_SESSAO,null);
      else {try{vd4SessaoArm()?.removeItem(VD4_SESSAO);}catch(_){}}
      vd4LimparTela();
      try {
        const r = await api({action:'vd4Sair',tokenAluno:sessao.token,_vdBackground:true});
        if (r?.ok !== true) throw Error();
      } catch (_) {
        showToast('Saiu deste aparelho. A revogação no servidor não foi confirmada.', 'warning');
      }
    }

    async function vd4Retomar(tentativa = 0) {
      if(!vd4Sessao && !ANAMNESE_PUBLICA && !state.coachPin && !vd853Entrando){
        const geracao=vd432Geracao;
        vd853Entrando=true;
        try{
          const reserva=await vd432Banco();
          if(geracao!==vd432Geracao || vd4Sessao || state.coachPin)return;
          let bruto=null;try{bruto=JSON.parse(vd4LerBruto(VD4_SESSAO));}catch(_){}
          const recente=vd434MaisRecente(bruto,vd429Mem.get(VD4_SESSAO),reserva);
          if(recente)vd429Mem.set(VD4_SESSAO,recente);
        }finally{vd853Entrando=false;}
      }
      const salva = vd4Ler(VD4_SESSAO);
      if (state.coachPin || !salva?.token || ANAMNESE_PUBLICA || vd853Entrando || vd4Sessao) return;
      vd853Entrando = true;
      vd4EsconderRetomar();
      const inicio = performance.now();
      try {
        const r = await api({action:'vd4Retomar',tokenAluno:salva.token});
        vd02Medir('consulta de retomada', inicio);
        if (vd4Ler(VD4_SESSAO)?.token !== salva.token || state.coachPin) return;
        if (r?.expirada || /Sessão do aluno inválida/.test(r?.erro || '')) {
          vd4DiagEnviar('sessao_invalida', 'retomada_token_rejeitado');
          vd4Gravar(VD4_SESSAO,null);
          navigateTo('screen-aluno-login');
          vd4ErroLogin('Sua sessão terminou. Entre para recuperar seus treinos e preenchimentos.');
          return;
        }
        await vd4Entrar(r,true,inicio);
      } catch (_) {
        if (state.coachPin || state.aluno || vd4Ler(VD4_SESSAO)?.token !== salva.token) return;
        if (tentativa < 2 && navigator.onLine !== false) {
          setTimeout(() => {
            if (vd4Ler(VD4_SESSAO)?.token === salva.token) vd4Retomar(tentativa + 1);
          }, tentativa === 0 ? 1200 : 3500);
        } else {
          showToast('Confira a conexão para retomar o treino. Seus dados locais serão consultados ao entrar.', 'warning');
          vd4DiagEnviar('retomada_falhou', 'tentativas_esgotadas');
          vd4MostrarFalhaRetomada();
        }
      } finally { vd853Entrando = false; }
    }

    function vd4DeveRetomarTreino(nav) {
      if (!nav || nav.tela !== 'screen-aluno-plano' || nav.aba !== 'vd83-treinos') return false;
      const semana = Number(nav.semana);
      const sessao = String(nav.sessao || '').trim().toUpperCase();
      const itens = state.prescricao.filter(it => Number(it.semana) === semana &&
        String(it.sessao || '').trim().toUpperCase() === sessao);
      if (!itens.length) return false;
      const owner=vd4Sessao.owner, revisoes=vd4EnviosEmRevisao(owner);
      if (itens.some(it=>{
        const chave=vd4Chave('rascunho',chaveExercicio(vd4ExercicioAtivo(it)),owner);
        const r=vd4Ler(chave);
        return r && !vd4RascunhoEmRevisao(chave,r,revisoes,owner);
      })) return true;
      return vd4Fila(vd4Sessao.owner).some(({dados}) => Number(dados.semana) === semana &&
        String(dados.sessao || '').trim().toUpperCase() === sessao &&
        itens.some(it => dados.posicao ? dados.posicao === it.posicao : vd4ChaveLegada(dados) === vd4ChaveLegada(it)));
    }

    function vd4SalvarNavegacao() {
      if (!vd4Sessao || vd4Abrindo) return;
      const tela = document.querySelector('.screen.active')?.id;
      const chave = vd4Chave('nav');
      if (tela === 'screen-aluno-plano' && !document.getElementById('vd83-workout').hidden) {
        vd4Gravar(chave,{semana:selSemanaAluno.value,sessao:selSessaoAluno.value,
          aba:'vd83-treinos',tela,scroll:window.scrollY});
      } else if (vd4Ler(chave)) {
        vd4Gravar(chave,null);
      }
    }

    function vd4Conclusao(registros) {
      const ids = new Set();
      const legados = new Set();
      registros.forEach(r => {
        if (r.posicao) ids.add(r.posicao);
        else legados.add(vd4ChaveLegada(r));
      });
      const contagem = new Map();
      (state.prescricao || []).forEach(it => {
        const k = vd4ChaveLegada(it);
        contagem.set(k,(contagem.get(k) || 0) + 1);
      });
      return it => ids.has(it.posicao) || (contagem.get(vd4ChaveLegada(it)) === 1 && legados.has(vd4ChaveLegada(it)));
    }

    function vd4ChaveLegada(it) {
      return Number(it.semana) + '|' + normalizarTextoTreino(it.sessao) + '|' + normalizarTextoTreino(it.exercicio);
    }

    // Uma execução por aluno, semana e sessão. O emociograma usa o dia civil.
    const vd481Datas = new Map();
    function vd481Chave(it) {
      return JSON.stringify([vd4Sessao?.owner,Number(it.semana),String(it.sessao).trim().toUpperCase()]);
    }
    function vd481Data(it) {
      const hoje = getTodayFormatted();
      const inicio = vd481Datas.get(vd481Chave(it));
      if (!inicio || vd432Agora()-inicio.ts > 86400000 || inicio.data===hoje) return hoje;
      const anterior = Date.parse(inicio.data.split('/').reverse().join('-')+'T00:00:00Z');
      const agora = Date.parse(hoje.split('/').reverse().join('-')+'T00:00:00Z');
      return agora-anterior===86400000 ? inicio.data : hoje;
    }
    function vd481Atividade(it,data,ts) {
      if (!vd4Sessao || data!==getTodayFormatted() || !Number.isSafeInteger(ts) || ts<vd432Agora()-86400000) return;
      const chave = vd481Chave(it);
      const anterior = vd481Datas.get(chave);
      if (!anterior || anterior.ts<=ts) vd481Datas.set(chave,{data,ts});
    }
    // Ao desfazer a última edição, libere apenas a data da sessão vazia.
    function vd482ReavaliarData(it) {
      if (!vd4Sessao || !Array.isArray(state.prescricao)) return;
      const chave = vd481Chave(it);
      const inicio = vd481Datas.get(chave);
      if (!inicio) return;
      const dia = inicio.data;
      const itens = state.prescricao.filter(p => vd481Chave(p) === chave);
      if (!itens.length) return;
      if (vd4Fila(vd4Sessao.owner).some(({dados:d}) =>
          d.data === dia && vd481Chave(d) === chave)) return;
      let salvos = 0;
      for (const p of itens) {
        if (vd4RegistroDia(p,dia)) salvos++;
        const ids = [chaveExercicio(p), ...(p.opcoesAlternativas || []).map(a => p.posicao+'_'+a.id)];
        for (const k of ids) {
          const local = vd4Chave('rascunho',k);
          if (vd4EdicoesDaVisita.get(local)?.data === dia || vd4Ler(local)?.data === dia) return;
          const copia = vd476Pendentes.get(k);
          if (copia?.r && copia.dia === dia) return;
        }
      }
      if (salvos > 0 && salvos < itens.length) return;
      vd481Datas.delete(chave);
    }
    function vd481Retomar(resp) {
      vd481Datas.clear();
      const limites = new Map((resp.confirmados480||[]).map(c=>[c.k,c.ts]));
      const porData = new Map();
      for (const registro of vd4Progresso) {
        const ts = limites.get(registro.posicao+(registro.alternativa?'_'+registro.alternativa:''));
        if(!ts)continue;
        const chave=vd481Chave(registro)+'|'+registro.data;
        if(!porData.has(chave))porData.set(chave,{registro,ts,ids:new Set()});
        const grupo=porData.get(chave);
        grupo.ids.add(registro.posicao);
        grupo.ts=Math.max(grupo.ts,ts);
      }
      for(const {registro,ts,ids} of porData.values()){
        const lista=state.prescricao.filter(it=>vd481Chave(it)===vd481Chave(registro));
        if(lista.some(it=>ids.has(it.posicao)) && lista.some(it=>!ids.has(it.posicao))){
          vd481Atividade(registro,registro.data,ts);
        }
      }
      for(const {dados} of vd4Fila(vd4Sessao.owner))vd481Atividade(dados,dados.data,dados.timestamp);
    }
    function vd4RegistroDia(it, hoje = vd481Data(it)) {
      return vd4Progresso.find(r=>r.data===hoje && (r.posicao ? r.posicao===it.posicao :
        vd4ChaveLegada(r)===vd4ChaveLegada(it) && state.prescricao.filter(p=>vd4ChaveLegada(p)===vd4ChaveLegada(it)).length===1));
    }

    function vd4Selecao(item) {
      if (!vd4Sessao) return '';
      const registro = vd4RegistroDia(item);
      if (registro) return registro.alternativa || '';
      return vd4Ler(vd4Chave('escolha',item.posicao))?.id || '';
    }

    function vd4ExercicioAtivo(item) {
      const selecao = vd4Selecao(item);
      if (!selecao) return item;
      const outro = (item.opcoesAlternativas || []).find(x => x.id === selecao);
      const registro = vd4RegistroDia(item);
      if (outro && (outro.disponivel || registro)) {
        return {...item,...outro,alternativa:outro.id,biblioteca:null,principal:item.exercicio};
      }
      if (registro?.alternativa) {
        return {...item,exercicio:registro.exercicio,alternativa:registro.alternativa,principal:item.exercicio,
          indisponivel:true,video:'',dica:'',biblioteca:null};
      }
      return item;
    }

    function vd4Opcoes(item, ativo) {
      const opcoes = (item.opcoesAlternativas || []).filter(x => x.disponivel);
      if (!opcoes.length && !ativo.alternativa) return '';
      const realizado = vd4RegistroDia(item);
      const titulo = ativo.alternativa ? 'Alternativa de ' + item.exercicio : 'Equipamento ocupado ou indisponível?';
      if (realizado) return ativo.alternativa ? '<small>' + escapeHtml(titulo) + '</small>' : '';
      const botao = (id,texto) => '<button type="button" class="btn-ghost-sm vd4-escolher" data-alt="' + escapeHtml(id) + '">' + escapeHtml(texto) + '</button>';
      return '<details style="margin:6px 0"><summary>' + escapeHtml(titulo) + '</summary>' +
        (ativo.alternativa ? botao('',item.exercicio + ' (principal)') : '') +
        opcoes.map(x => {
          if (x.id === ativo.alternativa) return '';
          const resumo = [ (x.series || 3) + ' × ' + (x.reps || '—'),
            x.carga !== '' ? x.carga + ' kg' : '', x.rpe ? 'RPE ' + x.rpe : '',
            x.descanso ? 'Descanso ' + x.descanso : '', x.metodo ].filter(Boolean).join(' · ');
          const video = /^https:\/\//i.test(x.video) ? '<a target="_blank" rel="noopener noreferrer" href="' + escapeHtml(x.video) + '">Vídeo</a>' : '';
          return '<div style="padding:8px 0">' + botao(x.id,x.exercicio) + ' <small>' + escapeHtml(resumo) +
            '</small> ' + video + (x.obs ? '<p style="font-size:12px">' + escapeHtml(vdLerOrientacoes(x.obs).geral || x.obs) + '</p>' : '') + '</div>';
        }).join('') + '</details>';
    }

    const vd4EstadoConfirmado = new WeakMap();

    function vd4MesmoPreenchimento(a,b) {
      return a.feito === b.feito && a.series === b.series && a.piramide === b.piramide &&
        !!a.cargaManual===!!b.cargaManual && !!a.simples47===!!b.simples47 && (a.rev14||'')===(b.rev14||'') &&
        JSON.stringify(a.etapas||null)===JSON.stringify(b.etapas||null) && (a.repsFeitas || '') === (b.repsFeitas || '') &&
        Array.isArray(b.valores) && a.valores.length === b.valores.length &&
        a.valores.every((valor,i) => valor === b.valores[i]);
    }

    function vd4EncerrarEdicaoDaVisita(envio,owner) {
      if (vd4Sessao?.owner !== owner) return;
      vd4EnviosDaVisita.delete(envio.envio);
      const chave = vd4Chave('rascunho',envio.chaveCard,owner);
      const edicao = vd4EdicoesDaVisita.get(chave);
      if (edicao && edicao.timestamp === envio.timestamp && edicao.data === (envio.dataRascunho || envio.data)) {
        vd4EdicoesDaVisita.delete(chave);
      }
    }

    function vd4ConcluirRascunho(envio,owner) {
      vd4EncerrarEdicaoDaVisita(envio,owner);
      if (!envio.chaveCard) return;
      if(vd4Sessao?.owner===owner){
        vd432Base.set(envio.chaveCard,Math.max(envio.timestamp,vd432Base.get(envio.chaveCard)||0));
        if(vd434BaseOp.get(envio.chaveCard)===envio.opRascunho434)vd434BaseOp.delete(envio.chaveCard);
        const pend=vd476Pendentes.get(envio.chaveCard);
        if(pend && pend.ts>envio.timestamp && envio.opRascunho434 && (pend.linha434||vd434Linhas.get(pend.op434)||[]).includes(envio.opRascunho434)){pend.base432=envio.timestamp;pend.baseOp434='';vd4Gravar(vd4Chave('copia477',pend.k),pend);}
      }
      const copia = vd4Chave('copia477',envio.chaveCard,owner);
      const confirmada = item => item && item.ts <= envio.timestamp &&
        item.dia === (envio.dataRascunho || envio.data) && (!item.op434 || item.op434===envio.opRascunho434);
      if (confirmada(vd4Ler(copia))) vd4Gravar(copia,null);
      if (vd4Sessao?.owner === owner && confirmada(vd476Pendentes.get(envio.chaveCard))) {
        vd476Pendentes.delete(envio.chaveCard);
      }
      const chave = vd4Chave('rascunho',envio.chaveCard,owner);
      const rascunho = vd4Ler(chave);
      if (!rascunho || rascunho.timestamp !== envio.timestamp || rascunho.data !== (envio.dataRascunho || envio.data) || (rascunho.op434 && rascunho.op434!==envio.opRascunho434)) return;
      vd4Gravar(chave,null);
      if (vd4Ler(chave) || vd4Sessao?.owner !== owner) return;
      const card = Array.from(listAlunoExercicios.querySelectorAll('.exercise-card'))
        .find(card => card.dataset.chave === envio.chaveCard);
      if (!card || (card.rev14||'')!==(envio.revisao14||'')) return;
      if(descansoTimers[envio.chaveCard])pararDescanso(envio.chaveCard);
      const campos=Array.from(card.querySelectorAll('.input-feita,.input-rpe,.piramide-carga,.piramide-reps,.v14val,.vd4-obs-exec'));
      campos.forEach(el=>{if(!el.classList?.contains('v14val'))el.defaultValue='';el.value=el.defaultValue;});
      delete card.dataset.repsAnteriores;
      const boxEt=card.querySelector('.vdet');
      if(boxEt){boxEt.open=false;boxEt.restaurar(null);boxEt.atualizar();}
      delete seriesContador[envio.chaveCard];if(card.plano14)v14sync(card);
      const contador=card.querySelector('.descanso-btn');
      if (contador) atualizarContadorSeries(envio.chaveCard,Number(contador.dataset.series)||0);
      vd4EstadoConfirmado.set(card,{valores:campos.map(el=>el.value),feito:false,series:0,
        piramide:state.piramideAtiva[envio.chaveCard]===true});
      card.querySelector('.chk-exercicio').checked = false;
      card.classList.remove('done');
      card.querySelector('.rpe-wrap')?.classList.remove('destaque');
      card.dataset.registrado = envio.data === vd481Data(envio) ? '1' : card.dataset.registrado;
    }

    function vd4Rascunho(card, gravar = true) {
      if (!vd4Sessao || !card) return null;
      const k = card.dataset.chave;
      const campos = [...card.querySelectorAll('.input-feita,.input-rpe,.piramide-carga,.piramide-reps,.v14val,.vd4-obs-exec')];
      const valores = campos.map(el => el.value);
      const feito = card.querySelector('.chk-exercicio').checked;
      const series = Number(seriesContador[k] || 0);
      const piramide = state.piramideAtiva[k] === true;
      const repsFeitas = card.plano14?'':card.dataset.repsAnteriores || '';
      const dados = {simples47:!!card.plano14?.[0]?.simples,rev14:card.rev14||'',valores,feito,series,piramide,repsFeitas,cargaManual:!!card.querySelector('[data-carga-manual="1"]'),etapas:vdEtapasLer(card)};
      const chave = vd4Chave('rascunho',k);
      let anterior = vd4Ler(chave);
      if(anterior && (vd472Incompativel(anterior,card.plano14?.length)||(anterior.rev14||'')!==(card.rev14||''))){
        if(!gravar)return null;
        if(!vd4Gravar(vd4Chave('anterior14',k+'-'+anterior.timestamp),anterior))return null;anterior=null;
      }
      if(card.plano14?.[0]?.simples&&anterior&&!anterior.simples47){
        const p=card.plano14;
        anterior=vd471Migrar(anterior,p.length,p[0].r,p[0].k)||anterior;
      }
      if(card.plano14 && anterior && !anterior.simples47 && anterior.rev14===card.rev14 && Array.isArray(anterior.valores)){
        anterior={...anterior,valores:vd465Restaurar(campos,anterior.valores),repsFeitas:''};
      }
      const confirmado = vd4EstadoConfirmado.get(card);
      const mudou = confirmado ? !vd4MesmoPreenchimento(dados,confirmado) :
        feito || dados.etapas || repsFeitas || campos.some(el => el.value !== el.defaultValue) || series || piramide;
      if (mudou && anterior && vd4MesmoPreenchimento(dados,anterior)) return anterior;
      const snap = mudou ? {...dados,op434:vd434Id(),data:anterior?.data || vd481Data({semana:selSemanaAluno.value,sessao:selSessaoAluno.value}),
        timestamp:Math.max(vd432Agora(), (anterior?.timestamp<=vd432Agora()+120000?anterior.timestamp:0) + 1,vd432Piso(k)+1)} : null;
      if (gravar) {
        if (snap) vd4EdicoesDaVisita.set(chave,snap);
        else vd4EdicoesDaVisita.delete(chave);
        vd4Gravar(chave,snap);
        if(snap || anterior) vd476Agendar(card,snap);
        if(!snap && anterior) vd482ReavaliarData({semana:selSemanaAluno.value,sessao:selSessaoAluno.value});
      }
      return snap;
    }

    function vd4RestaurarCards() {
      if (!vd4Sessao) return;
      const owner = vd4Sessao.owner, revisoes = vd4EnviosEmRevisao(owner);
      listAlunoExercicios.querySelectorAll('.exercise-card').forEach(card => {
        const chave = vd4Chave('rascunho',card.dataset.chave,owner);
        const r = vd4Ler(chave);
        if (!r || vd472Incompativel(r,card.plano14?.length) || (r.rev14||"")!==(card.rev14||"") || !Array.isArray(r.valores) || vd4RascunhoEmRevisao(chave,r,revisoes,owner)) return;
        const campos = [...card.querySelectorAll('.input-feita,.input-rpe,.piramide-carga,.piramide-reps,.v14val,.vd4-obs-exec')];
        if(card.plano14?.[0]?.simples&&!r.simples47){
          const p=card.plano14,m=vd471Migrar(r,p.length,p[0].r,p[0].k);
          if(!m)return;
          Object.assign(r,m);
        }
        if(card.plano14&&!r.simples47)r.valores=vd465Restaurar(campos,r.valores);
        if (!card.querySelector('.piramide-box') && !r.piramide && r.valores.length>campos.length && campos.length===3) {
          r.valores=r.valores.slice(-3);
        }
        if (!r.piramide && campos.length>3 && r.valores.length===3) {
          const [carga,esforco,obs]=r.valores;
          r.valores=campos.map(x=>x.matches('.input-feita')?carga:x.matches('.input-rpe')?esforco:x.matches('.vd4-obs-exec')?obs:x.value);
        } else if (r.piramide && card.querySelector('[data-carga-manual="1"]') && !r.cargaManual && r.valores.length===campos.length) {
          const n=r.valores.length;
          r.valores=[r.valores[n-3],r.valores[n-2],...r.valores.slice(0,-3),r.valores[n-1]];
        }
        if (r.valores.length !== campos.length) {
          return;
        }
        campos.forEach((el,i) => { el.value = r.valores[i]; });
        if (/^[1-9]\d{0,2}$|^1000$/.test(String(r.repsFeitas||'')))card.dataset.repsAnteriores=String(r.repsFeitas);
        if(r.etapas)card.querySelector('.vdet')?.restaurar(r.etapas);
        const chk = card.querySelector('.chk-exercicio');
        chk.checked = r.feito;
        card.classList.toggle('done',r.feito);
        card.querySelector('.rpe-wrap')?.classList.toggle('destaque',r.feito);
        if (r.series) atualizarContadorSeries(card.dataset.chave,Number(card.querySelector('.descanso-btn')?.dataset.series) || 0);
        if (r.piramide) atualizarResumoPiramide(card.dataset.chave);
      });
    }

    function vd4MigrarPendentes() {
      const antigos = vd4Ler('vd_pendentes');
      if (!Array.isArray(antigos) || !state.aluno) return;
      const restantes = antigos.filter((p,i) => {
        if (String(p.codigo || '').toUpperCase().trim() !== state.aluno.codigo.toUpperCase().trim()) return true;
        const {action,codigo,aluno,...campos} = p;
        const registro = {...campos,timestamp:Date.now(),envio:crypto.randomUUID()};
        const anterior = vd4Fila(vd4Sessao.owner).some(x => x.dados.origem === i && x.dados.legado === JSON.stringify(campos));
        return !anterior && !vd4Gravar(vd4Chave('fila',registro.envio),
          {...registro,origem:i,legado:JSON.stringify(campos)});
      });
      if (restantes.length !== antigos.length) vd4Gravar('vd_pendentes',restantes.length ? restantes : null);
    }

    async function vd4GuardarExecucoes(payloads) {
      if (!vd4Sessao) return false;
      const gravadas = [];
      for (const d of payloads) {
        const k = vd4Chave('fila',d.envio);
        const gravou = vd4Gravar(k,d,true);
        gravadas.push(k);
        if (!gravou) {
          // Desfaz todos, inclusive o que falhou (pode ter ficado na memoria de reserva e seria enviado sozinho depois).
          gravadas.forEach(chave => vd4Gravar(chave,null,true));
          const sessao=vd4Sessao;
          const pares=payloads.map(d=>[vd4Chave('fila',d.envio,sessao.owner),d]);
          if(!await vd434BancoLote(pares))return false;
          for(const [chave,d] of pares){vd432Reservas.add(chave);vd429Mem.set(chave,d);}
          return vd4Sessao===sessao;
        }
      }
      if(vd4BloqueioArmazenamento){
        const pares=payloads.map(d=>[vd4Chave('fila',d.envio),d]);
        if(await vd434BancoLote(pares))for(const [k] of pares)vd432Reservas.add(k);
        else if(!navigator.onLine){gravadas.forEach(chave=>vd4Gravar(chave,null));return false;}
      }
      return true;
    }

    async function vd4EnviarFila(prioridade) {
      if (!state.aluno || !vd4Sessao) return null;
      const anterior = vd4EnvioAtual;
      if (anterior) {
        if (!prioridade) return anterior.sessao === vd4Sessao ? anterior.promessa : null;
        const sessaoAtual = vd4Sessao;
        try { await anterior.promessa; } catch (_) {}
        if (vd4Sessao !== sessaoAtual) return null;
        if (!vd4Fila(sessaoAtual.owner).some(item=>prioridade.has(item.dados.envio))) return null;
        return vd4EnviarFila(prioridade);
      }
      clearTimeout(vd4RetryTimer);
      const sessao = vd4Sessao, aluno = state.aluno;
      const processar = async () => {
        const fila = vd4Fila(sessao.owner).filter(item => !prioridade || prioridade.has(item.dados.envio));
        if (!fila.length) return {salvos:0,pendentes:0};
        if (!navigator.onLine) {
          vd4Status('Sem conexão · ' + fila.length + ' pendente(s)',true);
          return {salvos:0,pendentes:fila.length};
        }
        vd4Status('Salvando…');
        let salvos = 0, falha = '', falhaTransitoria = false;
        const erros = Object.create(null);
        for (let inicio=0;inicio<fila.length;inicio+=24) {
          if (vd4Sessao !== sessao || state.aluno !== aluno) break;
          const lote = fila.slice(inicio,inicio+24).filter(item=>vd4Ler(item.chave));
          if (!lote.length) continue;
          try {
            const itens = lote.map(({dados})=>{
              const {origem,legado,revisaoNecessaria,...payload}=dados;
              return payload;
            });
            const resp = await api({action:'vd4RegistrarLote',codigo:aluno.codigo,tokenAluno:sessao.token,itens,_vdBackground:true});
            if (resp?.ok !== true || !Array.isArray(resp.resultados) || resp.resultados.length !== lote.length) {
              falha = resp?.erro || 'O servidor ainda não confirmou o envio.';
              if (/Sessão do aluno inválida/.test(falha) && vd4Sessao === sessao) {
                if (vd4Ler(VD4_SESSAO)?.token === sessao.token) vd4Gravar(VD4_SESSAO,null);
                vd4LimparTela();
                navigateTo('screen-aluno-login');
                vd4ErroLogin(vd4BloqueioArmazenamento ?
                  'Sua sessão terminou. Entre novamente SEM fechar esta página: seus registros pendentes serão enviados.' :
                  'Sua sessão terminou. Entre novamente: seus registros pendentes estão guardados neste aparelho e serão enviados.');
                vd4DiagEnviar('sessao_invalida', 'no_salvamento');
              } else falhaTransitoria = true;
              for(const {dados} of lote) erros[dados.envio]=falha;
              break;
            }
            lote.forEach((item,i)=>{
              const d=item.dados, r=resp.resultados[i];
              if (r?.ok !== true || r.confirmado !== true || r.envio !== d.envio) {
                const prescricaoAlterada = r?.ok === false && r.envio === d.envio &&
                  (r.codigo === 'PRESCRICAO_ALTERADA' || r.codigo === 'SERIES_ALTERADAS' || r.codigo === 'REGISTRO_CONCORRENTE' || /posição do exercício mudou|posição está ambígua|registros antigos duplicados|O exercício foi alterado/.test(r.erro || ''));
                if (prescricaoAlterada && vd4Gravar(item.chave,{...d,revisaoNecessaria:'retido'})) {
                  vd4EncerrarEdicaoDaVisita(d,sessao.owner);
                  if(r.codigo==='SERIES_ALTERADAS'||r.codigo==='REGISTRO_CONCORRENTE')erros[d.envio]=r.erro;
                  return;
                }
                falha=r?.erro || 'Resposta de salvamento inválida.';
                erros[d.envio]=prescricaoAlterada ? 'O preenchimento ficou salvo neste aparelho.' : falha;
                if (r?.ok !== false || /Muitas requisi|Muitas consultas|Tempo esgotado/.test(falha)) falhaTransitoria=true;
                return;
              }
              vd4Gravar(item.chave,null);
              if (vd4Sessao === sessao && state.aluno === aluno) {
                const posicao = r.posicao || d.posicao;
                vd481Atividade(d,d.data,d.timestamp);
                vd4Progresso = vd4Progresso.filter(h => !(h.data === d.data && (posicao ? h.posicao === posicao || h.posicao === d.posicao : vd4ChaveLegada(h) === vd4ChaveLegada(d))));
                vd4Progresso.push({data:d.data,semana:d.semana,sessao:d.sessao,posicao,
                  alternativa:d.alternativa,exercicio:d.exercicio,revisao:r.revisao});
              }
              vd4ConcluirRascunho(d,sessao.owner);
              salvos++;
            });
          } catch (_) {
            falha = navigator.onLine ? 'A sincronização será tentada novamente.' : 'Sem conexão.';
            falhaTransitoria = navigator.onLine;
            for(const {dados} of lote) erros[dados.envio]=falha;
            break;
          }
        }
        const pendentes = vd4Fila(sessao.owner).length;
        if (vd4Sessao === sessao) {
          vd4Status(pendentes ? (falha || 'Sincronização pendente') + ' · ' + pendentes + ' pendente(s)' :
            salvos ? (vd4BloqueioArmazenamento ? 'Treino salvo. Armazenamento local indisponível.' : 'Salvo') : '', !!pendentes);
          if (!pendentes) vd4RetryDelay = 2500;
          if (pendentes && falhaTransitoria) {
            vd4RetryTimer = setTimeout(vd4EnviarFila,vd4RetryDelay);
            vd4RetryDelay = Math.min(60000,vd4RetryDelay * 2);
          }
          if (salvos) {
            atualizarProgressoSessao();
            carregarProximoTreino(vd4Progresso.slice());
            carregarUltimasCargas();
            if(!sessao.espelho) vd95AtualizarAluno();
          }
        }
        return {salvos,pendentes,erros};
      };
      const rodar = async () => {
        if (navigator.locks) {
          try { return await navigator.locks.request(vd4Chave('sync','',sessao.owner),processar); }
          catch (e) {
            if (e.name !== 'SecurityError' && e.name !== 'NotSupportedError') throw e;
          }
        }
        return processar();
      };
      const promessa = rodar();
      vd4EnvioAtual = {sessao,promessa};
      try { return await promessa; }
      finally { vd4EnvioAtual = null; }
    }

    function vd4AtualizarEstadoConexao() {
      if (!vd4Sessao) return;
      // A faixa de conexão é independente do estado de envio da sessão.
      if (navigator.onLine) vd4EnviarFila();
      else if (!document.getElementById('vd-conexao')) vd4Status('Sem conexão',true);
    }

    function vd4EditorAlternativas(iniciais, nomePrincipal) {
      const painel = document.createElement('details');
      painel.style.cssText = 'grid-column:1/-1;margin:8px 0';
      const titulo = document.createElement('summary');
      painel.append(titulo);
      const lista = document.createElement('div');
      painel.append(lista);
      const registros = [];
      function botao(rotulo, onClick) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn-ghost-sm';
        b.textContent = rotulo;
        b.onclick = onClick;
        return b;
      }
      function atualizar() {
        titulo.textContent = 'Alternativas (' + registros.length + ')';
        adicionar.disabled = registros.length >= 5;
        registros.forEach((r,i) => {
          r.acima.disabled = i === 0;
          r.abaixo.disabled = i === registros.length-1;
          lista.append(r.card);
        });
      }
      function mover(r, delta) {
        const i = registros.indexOf(r), j = i + delta;
        if (j < 0 || j >= registros.length) return;
        registros.splice(i,1);
        registros.splice(j,0,r);
        atualizar();
      }
      const adicionar = botao('Adicionar alternativa',() => montarAlternativa({}));
      painel.append(adicionar);
      function montarAlternativa(a) {
        if (registros.length >= 5) return;
        const card = document.createElement('div');
        card.className = 'vd-card';
        card.style.cssText = 'margin:8px 0;padding:10px';
        const nome = document.createElement('input');
        nome.type = 'text';
        nome.className = 'vd-input';
        nome.placeholder = 'Buscar exercício no catálogo';
        nome.setAttribute('aria-label','Exercício alternativo');
        nome.setAttribute('list','lista-exercicios');
        nome.maxLength = 120;
        nome.value = a.exercicio || '';
        card.append(nome);
        const marcar = document.createElement('small');
        marcar.style.color = '#FFC93C';
        card.append(marcar);
        function informar() {
          const norm = v => String(v || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
          const ex = exerciciosCache.find(x => norm(x.nome) === norm(nome.value));
          const principal = exerciciosCache.find(x => norm(x.nome) === norm(nomePrincipal()));
          const avisos = [];
          if (nome.value && !ex) avisos.push('Exercício fora da lista de ativos');
          if (ex && principal && ex.grupo && principal.grupo && ex.grupo !== principal.grupo) avisos.push('Grupo muscular principal diferente');
          if (ex) avisos.push(ex.temVideo ? 'Vídeo do catálogo disponível' : 'Sem vídeo no catálogo');
          marcar.textContent = avisos.join(' · ');
        }
        nome.addEventListener('input',informar);
        const grade = document.createElement('div');
        grade.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(124px,1fr));gap:5px;margin:5px 0';
        const campos = {};
        const rotulos = [['series','Séries'],['reps','Repetições'],['carga','Carga (kg)'],['rpe','RPE'],
          ['descanso','Descanso'],['metodo','Método'],['obs','Observações']];
        for (const [k,label] of rotulos) {
          const l = document.createElement('label');
          l.textContent = label;
          const input = document.createElement(k === 'obs' ? 'textarea' : 'input');
          input.className = 'vd-input';
          input.placeholder = k === 'carga' ? 'Sem carga prescrita' : 'Herdar da principal';
          input.maxLength = k === 'obs' ? 1000 : 100;
          input.value = a[k] ?? '';
          if(k==='metodo')input.setAttribute('list','vd-tec-opcoes');
          l.append(input);
          grade.append(l);
          campos[k] = input;
        }
        const r = {card,nome,campos,original:a};
        r.acima = botao('Subir',() => mover(r,-1));
        r.abaixo = botao('Descer',() => mover(r,1));
        const remover = botao('Remover',() => {
          registros.splice(registros.indexOf(r),1);
          card.remove();
          atualizar();
        });
        card.append(grade,r.acima,r.abaixo,remover);
        registros.push(r);
        atualizar();
        carregarListaExercicios().then(informar);
      }
      iniciais.forEach(montarAlternativa);
      atualizar();
      return {
        painel,
        ler() {
          return registros.map(r => {
            const exercicio = r.nome.value.trim();
            if (!exercicio) throw Error('Selecione o exercício de cada alternativa.');
            return {id:r.original.id || '',exercicio,...Object.fromEntries(
              Object.entries(r.campos).map(([k,el]) => [k,el.value.trim()]))};
          });
        },
        limpar() {
          registros.splice(0).forEach(r => r.card.remove());
          painel.open = false;
          atualizar();
        }
      };
    }

    let vdUltimoSinal=null;
    function vdSinalAtividade(){
      if(vd4Sessao?.espelho)return;
      if(!state.aluno||!vd4Sessao||salvando||!navigator.onLine)return;
      const d=vdTreinoDestino(selSemanaAluno.value,selSessaoAluno.value);
      if(!d||!vdTreinoJaIniciado(d)||vd481Data(d)!==d.data)return;
      const agora=Date.now();
      if(vdUltimoSinal?.chave===d.chave && agora-vdUltimoSinal.em<600000)return;
      vdUltimoSinal={chave:d.chave,em:agora};
      api({action:'vdTreinoCheckin',codigo:state.aluno.codigo,tokenAluno:vd4Sessao.token,
        id:crypto.randomUUID(),atividade:true,estado:'',recado:'',inicioEm:agora,data:d.data,
        semana:d.semana,sessao:d.sessao,_vdBackground:true}).catch(()=>{});
    }
    function vd4RegistrarEdicaoAluno(e) {
      if (e.isTrusted && e.target.matches('.vdet-val,.input-feita,.input-rpe,.piramide-carga,.piramide-reps,.v14val,.vd4-obs-exec,.chk-exercicio')) {
        vd4Rascunho(e.target.closest('.exercise-card'));
        if (!vd4Abrindo && vd4Sessao && !vd4Sessao.espelho) {
          const nav = vd4Ler(vd4Chave('nav'));
          if (nav?.semana !== selSemanaAluno.value || nav?.sessao !== selSessaoAluno.value) vd4SalvarNavegacao();
        }
        vdSinalAtividade();
      }
    }

    listAlunoExercicios.addEventListener('input', vd4RegistrarEdicaoAluno);
    listAlunoExercicios.addEventListener('change', vd4RegistrarEdicaoAluno);
    listAlunoExercicios.addEventListener('click', e => {
      const card = e.target.closest('.exercise-card');
      if (!card) return;
      const passo = e.target.closest('.vd-passo');
      if (passo && e.isTrusted && vd4Sessao && !vd4Sessao.espelho && !salvando) {
        const campo = passo.parentElement.querySelector('input');
        if (campo.matches(':disabled,[hidden],[readonly]')) return;
        campo.value = Math.min(Number(campo.max || Infinity), Math.max(0, Math.round(((campo.valueAsNumber || 0) + Number(passo.dataset.passo) * 0.5) * 100) / 100));
        campo.dispatchEvent(new Event('input', { bubbles: true }));
        vd4Rascunho(card);
        vdSinalAtividade();
      }
      if (e.isTrusted && e.target.closest('.piramide-toggle,.descanso-btn,.vdet button')) {vd4Rascunho(card);vdSinalAtividade();}
      const escolha = e.target.closest('.vd4-escolher');
      if (!escolha || !vd4Sessao || salvando) return;
      const sem = Number(selSemanaAluno.value), ses = selSessaoAluno.value;
      const item = state.prescricao.filter(it => Number(it.semana) === sem && String(it.sessao).trim().toUpperCase() === ses)[Number(card.dataset.idx)];
      if (!item || vd4RegistroDia(item) || vd4Rascunho(card,false) ||
          vd4Fila(vd4Sessao.owner).some(x => x.dados.posicao === item.posicao)) {
        showToast('O registro desta posição já começou. Sua execução foi preservada.','warning');
        return;
      }
      if (vd4Gravar(vd4Chave('escolha',item.posicao),{id:escolha.dataset.alt})) renderAlunoExercicios();
    });
    window.addEventListener('online', () => { if (vd4Sessao) vd4AtualizarEstadoConexao(); else vd4Retomar(); });
    window.addEventListener('offline', vd4AtualizarEstadoConexao);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        if (vd4Sessao) vd4AtualizarEstadoConexao();
        else if (!state.aluno) vd4Retomar();
      }
      else vd4SalvarNavegacao();
    });
    window.addEventListener('scroll', () => {
      clearTimeout(vd4SincronizarTimer);
      vd4SincronizarTimer = setTimeout(vd4SalvarNavegacao,180);
    }, {passive:true});
    window.addEventListener('pagehide', vd4SalvarNavegacao);
    window.addEventListener('pagehide',vd476Enviar);
    window.addEventListener('online',vd476Enviar);
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible' && vd4Sessao && !vd4Sessao.espelho){const forcar=performance.now()-vd434HoraEm>300000 || vd434RelogioMudou();vd434ConferirHora(forcar).then(()=>vd476Enviar());}else vd476Enviar();});
    window.addEventListener('storage', e => {
      if (!vd4Sessao?.espelho && e.key === VD4_SESSAO && vd4Sessao) {
        // R4.8.34: outra aba pode apagar e regravar o token em seguida (recuperação de cota).
        // Espera um instante e decide pelo valor final compartilhado, não pelo evento intermediário.
        const sessao=vd4Sessao;
        clearTimeout(vd433StorageTimer);
        vd433StorageTimer=setTimeout(()=>{
          if(vd4Sessao!==sessao || sessao.espelho)return;
          let outra=null;
          try{outra=JSON.parse(localStorage.getItem(VD4_SESSAO));}catch(_){return;}
          if(outra?.token===sessao.token)return;
          if(!outra || outra._sair434 || outra.owner!==sessao.owner){
            try{vd4SessaoArm()?.removeItem(VD4_SESSAO);}catch(_){}
            // A marca compartilhada impede que o IndexedDB restaure um token anterior.
            const marca=outra||{_sair434:true,_t:Math.max(Date.now(),(vd4Ler(VD4_SESSAO)?._t||0)+1)};
            vd432Geracao++;vd429Mem.set(VD4_SESSAO,marca);vd432Banco(marca);
            vd4LimparTela();
            navigateTo('screen-aluno-login');
          }
        }, e.newValue ? 0 : 700);
      }
      if (vd4Sessao && e.key?.startsWith(vd4Chave('fila'))) vd4AtualizarEstadoConexao();
    });
    document.addEventListener('DOMContentLoaded', function () {
      vd02Medir('abertura da interface', 0);
      try { vd4SondarArmazenamento(); } catch (_) {}
      vd4Retomar();
    }, {once:true});

    function vdConfirmarTreinoParcial(mensagem) {
      return new Promise(resolve => {
        const dialog = document.createElement('dialog');
        dialog.className = 'conclusao-card';
        dialog.style.cssText = 'width:min(92vw,420px);background:#161616;color:#fff;border:1px solid #695325;border-radius:14px;padding:20px';
        dialog.innerHTML = '<form method="dialog"><h3>Salvar treino incompleto?</h3><p></p><div style="display:flex;flex-wrap:wrap;gap:8px"><button class="btn-outline-gold" value="continuar" autofocus>Continuar treino</button><button class="btn-gold" value="salvar">Salvar parcial</button></div></form>';
        dialog.querySelector('p').textContent = mensagem;
        dialog.addEventListener('close', () => {
          const aceito = dialog.returnValue === 'salvar';
          dialog.remove();
          resolve(aceito);
        }, {once:true});
        document.body.append(dialog);
        dialog.showModal();
      });
    }

    document.getElementById('btn-salvar-treino').addEventListener('click', async () => {
      if (salvando) return;
      const checkboxes = Array.from(listAlunoExercicios.querySelectorAll('.chk-exercicio:checked'));
      if (checkboxes.length === 0) {
        showToast('Marque pelo menos um exercício como feito.', 'warning');
        return;
      }

      const semRpe = [];
      checkboxes.forEach(chk => {
        const chave = chk.dataset.chave;
        const inp = document.querySelector('.input-rpe[data-chave="' + chave + '"]');
        if (!inp || String(inp.value).trim() === '') {
          semRpe.push(chave);
        }
      });

      if (semRpe.length > 0) {
        showToast(semRpe.length === 1 ? 'Informe seu esforço para salvar o exercício.' : 'Informe seu esforço nos ' + semRpe.length + ' exercícios pendentes.', 'warning');
        const primeiro = document.querySelector('.input-rpe[data-chave="' + semRpe[0] + '"]');
        if (primeiro) {
          primeiro.dispatchEvent(new Event('vd:revelar', {bubbles:true}));
          primeiro.scrollIntoView({ block: 'center' });
          primeiro.focus();
          primeiro.style.borderColor = '#FF6B6B';
          setTimeout(function () { primeiro.style.borderColor = ''; }, 2000);
        }
        return;
      }
      salvando = true;
      const saveBtn = document.getElementById('btn-salvar-treino');
      saveBtn.disabled = true;
      saveBtn.textContent = 'SALVANDO...';
      saveBtn.style.opacity = '0.6';
      const inicioSalvamento = performance.now();
      try {
        const sem = Number(selSemanaAluno.value);
        const ses = String(selSessaoAluno.value).trim().toUpperCase();
        const currentItems = state.prescricao.filter(it =>
          Number(it.semana) === sem && String(it.sessao).trim().toUpperCase() === ses
        );
        const pendentes = vd4Fila(vd4Sessao.owner);
        const payloads = [], novos = [];
        const anteriores = new Map();
        const dia = vd481Data({semana:sem,sessao:ses});
        for (const chk of checkboxes) {
          const planejado = currentItems[Number(chk.dataset.idx)];
          if (!planejado) throw Error('A sessão foi atualizada. Confira os exercícios antes de salvar.');
          const item = vd4ExercicioAtivo(planejado);
          const chave = chaveExercicio(item);
          const card = chk.closest('.exercise-card');
          if (!card || card.dataset.chave!==chave) throw Error('A sessão mudou. Confira o exercício antes de salvar.');
          const rascunho = vd4Rascunho(card);
          if (!rascunho) throw Error('Confira o exercício marcado antes de salvar.');
          if(rascunho.data!==dia)throw Error('Este preenchimento é de '+rascunho.data+'. Entre novamente para consultar a cópia antes de iniciar outro dia.');
          const pendente = pendentes.find(({dados:d}) => d.data === dia &&
            (d.posicao ? d.posicao === item.posicao : vd4ChaveLegada(d) === vd4ChaveLegada(item)));
          if (pendente && !pendente.dados.posicao && currentItems.filter(x=>vd4ChaveLegada(x)===vd4ChaveLegada(item)).length!==1)
            throw Error('Existe um registro anterior em sincronização. Mantenha o treino aberto.');
          if (pendentes.some(({dados:d}) => d.data !== dia && d.chaveCard === chave && d.timestamp === rascunho.timestamp))
            throw Error('Este registro já aguarda confirmação de outro dia. Sincronize antes de reenviar.');
          if (pendente) {
            const p=pendente.dados;
            if(p.chaveCard===chave && p.timestamp===rascunho.timestamp && (!rascunho.op434||p.opRascunho434===rascunho.op434)){payloads.push(p);continue;}
            if(p.chaveCard!==chave || p.timestamp>=rascunho.timestamp)
              throw Error('Há outra edição deste exercício. Atualize a sessão antes de salvar.');
            anteriores.set(chave,p);
          }
          const rpe = card.querySelector('.input-rpe').value;
          if (!Number.isFinite(Number(rpe)) || Number(rpe) < 1 || Number(rpe) > 10) throw Error('Informe um esforço de 1 a 10.');
          let carga = card.querySelector('.input-feita').value || item.carga || 0;
          let series = Number(item.series) || 3;
          const repsFeitas = card.plano14?'':card.dataset.repsAnteriores || '';
          const reps = repsFeitas || item.reps || '';
          let cargas = '', repsPorSerie = '';
          if (state.piramideAtiva[chave]) {
            const p = coletarPiramide(chave,reps,repsFeitas);
            if(p.cargas.split('/').filter(Boolean).length!==series){
              const guiaTecnica = card.querySelector('.vd-tec-info');
              if(guiaTecnica)guiaTecnica.open=true;
              throw Error('Informe a carga em cada série da pirâmide. Para uma série sem carga, use 0.');
            }
            cargas = p.cargas;
            repsPorSerie = p.repsPorSerie;
            const lista = cargas.split('/').filter(v => v !== '');
            carga = lista.at(-1) ?? carga;
            series = lista.length || series;
          }
          let nota=card.querySelector('.vd4-obs-exec').value;
          if(rascunho.etapas){
            const box=card.querySelector('.vdet');
            if(state.piramideAtiva[chave])throw Error('Desative a pirâmide para usar as etapas.');
            let a;
            try {a=box.calcular();}catch(err){box.open=true;throw err;}
            cargas=a.cargas;repsPorSerie=a.repsPorSerie;
            if(cargas)carga=Number(cargas.split('/').at(-1));
            nota=[a.nota,nota].filter(Boolean).join(' | ');
            if(nota.length>1000)throw Error('Encurte a observação do exercício para salvar as etapas.');
          }
          if(card.plano14){
            [cargas,repsPorSerie]=v14ler(card);carga=Number(cargas.split('/').at(-1));series=card.plano14.length;
            if(card.plano14[0].simples){
              const m=item.metodo||vdSepararTec(item.obs).nome;
              if(!/^\d+$/.test(String(reps).trim()))repsPorSerie='';
              if(vd47Modos.includes(m))nota=[m+' · '+(m.startsWith('Pirâmide')?'Cargas por série':'Somente séries principais contabilizadas'),nota].filter(Boolean).join(' | ');
            }
          }
          if(nota.length>1000)throw Error('Encurte a observação para incluir os detalhes do exercício.');
          const anterior = vd4RegistroDia(planejado,dia);
          novos.push({revisao14:card.rev14||"",envio:crypto.randomUUID(), data:dia, dataRascunho:rascunho.data, posicao:item.posicao,
            alternativa:item.alternativa || '', exercicio:item.exercicio, revisao:anterior?.revisao || '',
            semana:sem, sessao:ses, series, reps, repsFeitas, baseReps464:String(item.reps || ""), tempo464:!reps && vd464Tempo_(item.obs), carga, cargas, repsPorSerie, rpe,
            obs:nota, timestamp:rascunho.timestamp, chaveCard:chave, opRascunho434:rascunho.op434||''});
        }
        payloads.push(...novos);
        if (!payloads.length) return;
        
        const contagem = (data, incluirEnvios) => currentItems.filter((it, idx) =>
          vd4RegistroDia(it, data) || (incluirEnvios && payloads.some(d =>
            d.data === data && (d.posicao ? d.posicao === it.posicao : vd4ChaveLegada(d) === vd4ChaveLegada(it))
          ))
        ).length;
        const previstos = contagem(dia,true);
        if (previstos < currentItems.length) {
          const mensagem = dia+' · '+previstos+' de '+currentItems.length+' exercícios ficarão registrados.';
          const sessaoAntes = vd4Sessao;
          if (!await vdConfirmarTreinoParcial(mensagem) || vd4Sessao !== sessaoAntes ||
              Number(selSemanaAluno.value) !== sem || String(selSessaoAluno.value).trim().toUpperCase() !== ses) return;
        }
        if (anteriores.size) {
          const origem=vd4Sessao;
          await vd4EnviarFila(new Set([...anteriores.values()].map(p=>p.envio)));
          if (origem!==vd4Sessao || Number(selSemanaAluno.value)!==sem || selSessaoAluno.value!==ses) return;
          for(const d of novos){
            const p=anteriores.get(d.chaveCard);
            if(!p)continue;
            const recebido=vd4RegistroDia(d,dia);
            if(vd4Ler(vd4Chave('fila',p.envio)) || recebido?.revisao!==p.envio)
              throw Error('A edição mais recente ficou neste aparelho. Assim que sincronizar, toque em Salvar novamente.');
            d.revisao=recebido.revisao;
          }
        }
        const sessaoAntesFila=vd4Sessao;
        const guardou=await vd4GuardarExecucoes(novos);
        if(vd4Sessao!==sessaoAntesFila)return;
        if (!guardou) {
          if(!navigator.onLine || !vd4Sessao || vd4Sessao.espelho)throw Error('Reconecte-se e tente salvar sem fechar a aba.');
          // A fila completa permanece em memória até a confirmação individual pelo servidor.
          for(const d of novos)vd429Mem.set(vd4Chave('fila',d.envio),d);
          vd4Status('Enviando direto ao servidor. Aguarde a confirmação sem fechar a aba.',true);
        }
        const sessaoDoEnvio = vd4Sessao;
        const idsEnvio = new Set(payloads.map(d=>d.envio));
        idsEnvio.forEach(id => vd4EnviosDaVisita.add(id));
        const retorno = await vd4EnviarFila(idsEnvio);
        vd02Medir('salvar treino',inicioSalvamento);
        if (sessaoDoEnvio !== vd4Sessao) return;
        const restantes = payloads.filter(d => vd4Ler(vd4Chave('fila',d.envio)));
        if (restantes.length) {
          const motivo = restantes.map(d=>retorno?.erros?.[d.envio]).find(Boolean);
          const revisar = restantes.some(d=>vd4Ler(vd4Chave('fila',d.envio))?.revisaoNecessaria);
          showToast(revisar ? (motivo||'Parte do preenchimento ficou guardada neste aparelho.') :
            motivo || 'Há registros aguardando confirmação. Mantenha esta aba aberta.', 'warning');
          return;
        }
        if (Number(selSemanaAluno.value)!==sem || selSessaoAluno.value!==ses) return;
        if (payloads.some(d=>vd4Ler(vd4Chave('rascunho',d.chaveCard))?.timestamp>d.timestamp)) {
          showToast('Há alterações mais recentes. Salve novamente para incluí-las.','warning');
          return;
        }
        const confirmados = contagem(dia,false);
        if (!currentItems.length || confirmados < currentItems.length) {
          showToast(confirmados+' de '+currentItems.length+' exercícios salvos. Você pode continuar a sessão.', 'success');
          renderAlunoExercicios();
          return;
        }
        vd481Datas.delete(vd481Chave({semana:sem,sessao:ses}));
        showToast('Sessão concluída. '+confirmados+(confirmados===1?' exercício salvo.':' exercícios salvos.'), 'success');
        let duracaoMin = 0;
        if (treinoInicioTs) {
          duracaoMin = Math.round((Date.now() - treinoInicioTs) / 60000);
        }
        treinoInicioTs = Date.now();
        if (document.getElementById('screen-aluno-plano').classList.contains('active') &&
            !document.getElementById('vd83-workout').hidden &&
            Number(selSemanaAluno.value) === sem && selSessaoAluno.value === ses) {
          vd83Ir('screen-aluno-plano');
          const totalVolume = payloads.reduce((soma,d)=>{
            const reps = vdRepsVolume_(d.reps);
            if (!d.cargas) return soma + (Number(d.carga) || 0) * reps * Number(d.series);
            const repeticoes = String(d.repsPorSerie || '').split('/').filter(Boolean);
            return d.cargas.split('/').filter(Boolean).reduce((v,c,i)=>
              v + (Number(c) || 0) * (repeticoes[i] === undefined ? reps : Number(repeticoes[i])),soma);
          },0);
          abrirCardConclusao({
            semana: sem,
            sessao: ses,
            series: payloads.reduce((soma,d)=>soma+Number(d.series),0),
            volume: totalVolume,
            resumoUltimoEnvio: payloads.length < confirmados,
            exercicios: confirmados,
            duracaoMin: duracaoMin,
            offline: false
          });
        }
        renderAlunoExercicios();
      } catch (err) {
        showToast(err.message || 'Falha ao salvar.', 'error');
      } finally {
        salvando = false;
        saveBtn.disabled = false;
        saveBtn.textContent = 'Salvar treino';
        saveBtn.style.opacity = '1';
      }
    });

    const coachPinInput = document.getElementById('coach-pin-input');
    const coachPinError = document.getElementById('coach-pin-error');

    coachPinInput.addEventListener('input', () => {
      coachPinError.style.display = 'none';
    });

    document.getElementById('form-coach-pin').addEventListener('submit', async (e) => {
      e.preventDefault();
      const pin = coachPinInput.value.trim();
      if (!pin) return;
      coachPinError.style.display = 'none';
      try {
        const resp = await api({ action: 'alunos', pin });
        if (resp && resp.ok) {
          state.coachPin = pin;
          state.coachAlunos = Array.isArray(resp.alunos || resp.dados) ? (resp.alunos || resp.dados) : [];
          renderCoachPainel();
          navigateTo('screen-coach-painel');
          showToast('Acesso autorizado', 'success');
          carregarNotificacoes();
          carregarDashboard();
        } else {
          coachPinError.textContent = (resp && resp.erro) ? resp.erro : 'PIN incorreto';
          coachPinError.style.display = 'block';
        }
      } catch (err) {
        coachPinError.textContent = err.message || 'Sem conexão com a planilha';
        coachPinError.style.display = 'block';
        showToast(err.message || 'Sem conexão com a planilha', 'error');
      }
    });

    const coachAlunosList = document.getElementById('coach-alunos-list');
    const vd8334Toggle = document.getElementById('btn-coach-recolher-alunos');
    vd8334Toggle.addEventListener('click', () => {
      const wrap = document.getElementById('coach-alunos-wrap');
      const aberto = vd8334Toggle.getAttribute('aria-expanded') === 'true';
      wrap.style.display = aberto ? 'none' : '';
      vd8334Toggle.setAttribute('aria-expanded', String(!aberto));
      vd8334Toggle.textContent = aberto ? 'Expandir ▾' : 'Recolher ▴';
    });
    const coachBuscaInput = document.getElementById('coach-busca-input');

    document.getElementById('btn-coach-sair').addEventListener('click', () => {
      const assinados = document.getElementById('vd142-assinados');
      if (assinados?.open) assinados.close();
      state.coachPin = null;
      clearTimeout(vd13TimerSino);
      window.vd1462LimparPerfil?.();
      state.coachAlunos = [];
      navigateTo('screen-home');
    });

    document.getElementById('btn-coach-recarregar').addEventListener('click', async () => {
      if (!state.coachPin) return;
      try {
        const resp = await api({ action: 'alunos', pin: state.coachPin });
        if (resp && resp.ok) {
          state.coachAlunos = Array.isArray(resp.alunos || resp.dados) ? (resp.alunos || resp.dados) : [];
          renderCoachPainel();
          carregarDashboard();
          showToast('Lista de alunos atualizada', 'success');
        } else {
          showToast(resp.erro || 'Erro ao recarregar alunos', 'error');
        }
      } catch (err) {
        showToast(err.message || 'Sem conexão com a planilha', 'error');
      }
    });

    coachBuscaInput.addEventListener('input', () => {
      renderCoachPainel();
    });

    document.querySelectorAll('#filtro-tipo button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('#filtro-tipo button').forEach(function (b) {
          b.classList.remove('on');
          b.setAttribute('aria-pressed','false');
        });
        btn.classList.add('on');
        btn.setAttribute('aria-pressed','true');
        state.filtroTipo = btn.dataset.tipo || '';
        renderCoachPainel();
      });
    });
    document.getElementById('btn-ver-mais-indicadores').addEventListener('click', function () {
      var wrap = document.getElementById('coach-dashboard-wrap');
      var btn = document.getElementById('btn-ver-mais-indicadores');
      if (!wrap) return;
      var aberto = wrap.style.display !== 'none' && wrap.style.display !== '';
      if (aberto) {
        wrap.style.display = 'none';
        btn.textContent = 'Ver indicadores ▾';
        btn.setAttribute('aria-expanded', 'false');
      } else {
        wrap.style.display = 'block';
        btn.textContent = 'Recolher indicadores ▴';
        btn.setAttribute('aria-expanded', 'true');
      }
    });
        var catalogoCache = [];
    var catalogoFiltro = '';
    var catalogoProblema = '';

    function atualizarSelectProblemas() {
      var sel = document.getElementById('catalogo-filtro-problema');
      if (!sel) return;
      var base = catalogoCache.filter(function (it) {
        return !catalogoFiltro || it.categoria === catalogoFiltro;
      });
      var problemas = base.map(function (it) { return it.problema; });
      problemas.sort(function (a, b) { return a.localeCompare(b, 'pt-BR'); });

      var atual = sel.value;
      sel.innerHTML = '<option value="">Todos os problemas (' + problemas.length + ')</option>' +
        problemas.map(function (p) {
          return '<option value="' + escapeHtml(p) + '">' + escapeHtml(p) + '</option>';
        }).join('');

      if (problemas.indexOf(atual) !== -1) {
        sel.value = atual;
      } else {
        catalogoProblema = '';
        sel.value = '';
      }
    }

function vdIlustracaoURL(valor) {
  var url = String(valor || '').trim();
  if (!urlBibliotecaValidaVD(url)) return '';
  try { return new URL(url).hostname ? url : ''; } catch (_) { return ''; }
}

function vdFiltraIlustracao(exercicio, filtro) {
  return !filtro || Boolean(vdIlustracaoURL(exercicio.ilustracao)) === (filtro === 'com');
}

function vdNomeIlustracao(nome) {
  return String(nome || '').trim().toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
}

function vdMiniaturaIlustracaoURL(url, ampla) {
  // A versão reduzida é usada somente para URLs comuns de upload do Cloudinary.
  var match = /^(https:\/\/res\.cloudinary\.com\/[\w-]+\/image\/upload\/)(v\d+\/.+)$/i.exec(url);
  return match ? match[1] + (ampla ? 'c_fit,w_408,h_184,f_png/' : 'c_fit,w_144,h_100,f_png/') + match[2] : url;
}

function vdAbrirIlustracao(nome, url) {
  var dialog = document.createElement('dialog');
  dialog.className = 'vd-il-dialog';
  var titulo = document.createElement('h3');
  titulo.id = 'vd-il-dialog-titulo';
  titulo.textContent = nome;
  dialog.setAttribute('aria-labelledby', titulo.id);
  var fechar = document.createElement('button');
  fechar.type = 'button';
  fechar.className = 'btn-ghost-sm';
  fechar.textContent = 'Fechar';
  fechar.onclick = function () { dialog.close(); };
  var status = document.createElement('p');
  status.setAttribute('role', 'status');
  status.textContent = 'Carregando ilustração…';
  var img = document.createElement('img');
  img.alt = 'Ilustração de ' + nome;
  img.referrerPolicy = 'no-referrer';
  img.hidden = true;
  img.onload = function () { img.hidden = false; status.textContent = ''; };
  img.onerror = function () { status.textContent = 'Não foi possível carregar a ilustração. Confira o link na Gestão de Exercícios.'; };
  dialog.addEventListener('close', function () { img.removeAttribute('src'); dialog.remove(); }, {once:true});
  dialog.append(titulo, fechar, status, img);
  document.body.appendChild(dialog);
  dialog.showModal();
  img.src = url;
}

function vdMiniaturaIlustracao(nome, url, ampla) {
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'vd-il-mini';
  btn.setAttribute('aria-label', 'Ampliar ilustração de ' + nome);
  btn.onclick = function () { vdAbrirIlustracao(nome, url); };
  var img = document.createElement('img');
  img.alt = '';
  img.loading = 'lazy';
  img.decoding = 'async';
  img.referrerPolicy = 'no-referrer';
  img.onerror = function () { btn.textContent = 'Prévia'; btn.title = 'Miniatura indisponível. Clique para tentar abrir a imagem.'; };
  btn.appendChild(img);
  img.src = vdMiniaturaIlustracaoURL(url, ampla);
  return btn;
}

function limparPreviewBibliotecaVD() {
  var img=document.getElementById('preview-biblioteca-vd');
  img.onload=null; img.onerror=null; img.style.display='none'; img.removeAttribute('src');
  document.getElementById('status-preview-biblioteca-vd').textContent='';
}
function urlBibliotecaValidaVD(v) { return /^https:\/\/[^\s<>"']+$/i.test(v); }
document.getElementById('cad-exercicio-ilustracao').addEventListener('input', limparPreviewBibliotecaVD);
document.getElementById('cad-exercicio-nome').addEventListener('input', limparPreviewBibliotecaVD);
document.getElementById('btn-preview-biblioteca-vd').addEventListener('click',function(){
  limparPreviewBibliotecaVD();
  var v=document.getElementById('cad-exercicio-ilustracao').value.trim();
  var msg=document.getElementById('status-preview-biblioteca-vd');
  if(!urlBibliotecaValidaVD(v)){msg.textContent='Informe um link HTTPS válido.';return;}
  var img=document.getElementById('preview-biblioteca-vd');
  var nome = document.getElementById('cad-exercicio-nome').value.trim() || 'exercício sem nome';
  img.alt = 'Ilustração de ' + nome;
  msg.textContent='Carregando ilustração de ' + nome + '…';
  img.onload=function(){img.style.display='block';msg.textContent='Prévia de ' + nome;};
  img.onerror=function(){img.style.display='none';msg.textContent='Não foi possível carregar a imagem. Confira o link.';};
  img.src=v;
});

(function(){
  var el=function(id){return document.getElementById('vd-lote-'+id);}, rows=[], busy=false;
  var norm=function(v){return v.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ');};
  function status(t){el('status').textContent=t;}
  function renumber(){rows.forEach(function(r,i){r.label.textContent='Exercício '+(i+1);});el('salvar').disabled=rows.every(function(r){return r.done;});}
  function add(n){for(var i=0;i<n&&rows.length<200;i++){
    var card=document.createElement('div');card.className='vd-lote-card';
    var head=document.createElement('div');head.className='vd-lote-head';var label=document.createElement('strong');head.append(label);
    var remove=document.createElement('button');remove.type='button';remove.className='btn-ghost-sm';remove.textContent='Remover';head.append(remove);card.append(head);
    var fields={};var grid=document.createElement('div');grid.className='vd-lote-fields';
    ['nome','video','grupo','grupoSec'].forEach(function(k,j){var wrap=document.createElement('label');if(j<2)wrap.className='vd-lote-full';var caption=document.createElement('span');caption.textContent=['Nome','Link do vídeo','Grupo principal','Grupo secundário'][j];wrap.append(caption);var input=document.createElement('input');input.className='vd-input';input.placeholder=['Nome do exercício','https://...','Principal','Opcional'][j];input.autocomplete='off';if(j===1)input.inputMode='url';if(j>=2)input.setAttribute('list','lista-grupos-exercicio');fields[k]=input;wrap.append(input);grid.append(wrap);});card.append(grid);
    var msg=document.createElement('div');msg.className='vd-lote-msg';card.append(msg);var r={fields:fields,msg:msg,done:false,card:card,label:label,remove:remove};rows.push(r);el('lista').append(card);
    (function(row){row.remove.onclick=function(){if(busy||row.done)return;if(Object.values(row.fields).some(function(f){return f.value.trim();})&&!confirm('Remover este cartão do lote?'))return;rows=rows.filter(function(x){return x!==row;});row.card.remove();renumber();};})(r);
  }renumber();}
  el('abrir').onclick=async function(){if(busy)return;el('painel').style.display='block';if(!rows.length)add(6);try{var r=await api({action:'listarGruposMusculares',pin:state.coachPin});if(r.ok){var dl=document.getElementById('lista-grupos-exercicio');dl.replaceChildren();r.grupos.forEach(function(g){var o=document.createElement('option');o.value=g;dl.append(o);});}}catch(e){status(e.message);}};
  el('adicionar').onclick=function(){if(!busy)add(3);};
  el('limpar').onclick=function(){
    if(busy)return;
    var concluidos=rows.filter(function(r){return r.done;});
    if(!concluidos.length){status('Nenhum exercício cadastrado para limpar.');return;}
    concluidos.forEach(function(r){r.card.remove();});
    rows=rows.filter(function(r){return !r.done;});
    if(rows.length<6)add(6-rows.length);else renumber();
    status(concluidos.length+' cartões cadastrados limpos. Exercícios salvos permanecem no catálogo.');
  };
  el('fechar').onclick=function(){if(!busy)el('painel').style.display='none';};
  el('salvar').onclick=async function(){if(busy)return;var pending=[],seen=new Set(),invalid=false;
    rows.forEach(function(r){if(r.done)return;var x={};Object.keys(r.fields).forEach(function(k){x[k]=r.fields[k].value.trim();});if(!Object.values(x).some(Boolean)){r.msg.textContent='';return;}var key=norm(x.nome);if(!key||!x.grupo||[x.nome,x.grupo,x.grupoSec].some(function(v){return /^[=+@-]/.test(v)||v.length>200;})||(x.video&&!/^https?:\/\/[^\s<>"']+$/i.test(x.video))||seen.has(key)){r.msg.textContent='Confira campos ou nome duplicado no lote.';invalid=true;}else{seen.add(key);pending.push({row:r,item:x});r.msg.textContent='';}});
    if(invalid||!pending.length){status(invalid?'Corrija as linhas indicadas.':'Nenhum item pendente.');return;}
    if(!confirm('Cadastrar '+pending.length+' exercícios?'))return;
    busy=true;var controls=el('painel').querySelectorAll('input,textarea,button');controls.forEach(function(c){c.disabled=true;});var saved=0,failed=0;
    try{for(var i=0;i<pending.length;i+=10){var chunk=pending.slice(i,i+10);status('Processando '+(i+1)+' a '+(i+chunk.length)+' de '+pending.length+'...');var resp=await api({action:'cadastrarExerciciosLoteVD',pin:state.coachPin,itens:chunk.map(function(x){return x.item;})});if(!resp||!resp.ok)throw Error(resp&&resp.erro||'Falha no lote');resp.resultados.forEach(function(r,j){var row=chunk[j].row;row.done=r.ok;if(r.ok)row.card.style.borderColor='var(--success)';row.msg.textContent=r.ok?'Cadastrado':r.erro;if(r.ok)saved++;else failed++;});if(resp.resultados.length!==chunk.length||resp.resultados.some(function(r){return !r.ok&&/Cadastro não concluído/i.test(r.erro||'');}))throw Error('Cadastro interrompido. Confira as abas antes de repetir.');}status(saved+' cadastrados; '+failed+' rejeitados nesta tentativa.');}catch(e){status(saved+' confirmados; operação interrompida: '+e.message+' Confira o catálogo antes de repetir.');}finally{vdInvalidarCatalogoPresc();busy=false;controls.forEach(function(c){c.disabled=false;});rows.forEach(function(r){if(r.done){Object.values(r.fields).forEach(function(f){f.disabled=true;});r.remove.disabled=true;}});el('salvar').disabled=rows.every(function(r){return r.done;});try{await carregarGerenciamentoVD();}catch(e){showToast('Reabra o catálogo para atualizar.','warning');}}
  };
})();

document.getElementById('btn-salvar-cadastro-exercicio').addEventListener('click', async function () {
  var botao = this;
  if (editandoExercicioVD && !protecaoExercicioConsultadaVD) {
    showToast('Aguarde a verificação do histórico do exercício.', 'warning');
    return;
  }

  var nome = document.getElementById('cad-exercicio-nome').value.trim();
  var grupo = document.getElementById('cad-exercicio-grupo').value.trim();
  var grupoSec = document.getElementById('cad-exercicio-grupo-sec').value.trim();
  var video = document.getElementById('cad-exercicio-video').value.trim();
  var ilustracao=document.getElementById('cad-exercicio-ilustracao').value.trim();
  var execucao=document.getElementById('cad-exercicio-execucao').value.trim();
  var cuidados=document.getElementById('cad-exercicio-cuidados').value.trim();
  if(ilustracao && !urlBibliotecaValidaVD(ilustracao)){showToast('Informe um link HTTPS de ilustração válido.','error');return;}
  if([execucao,cuidados].some(function(v){return /^=/.test(v);})) {showToast('Orientações não podem começar com =.','error');return;}
  if(editandoExercicioVD){
    var original=gerenciamentoExerciciosVD.find(function(e){return e.nome===editandoExercicioVD;});
    if(!original || !['ilustracao','execucao','cuidados'].every(function(k){return Object.prototype.hasOwnProperty.call(original,k);})) {showToast('Biblioteca não carregada. Reabra o catálogo antes de editar.','error');return;}
    if(['ilustracao','execucao','cuidados'].some(function(k){return original[k] && !({ilustracao:ilustracao,execucao:execucao,cuidados:cuidados})[k];}) && !confirm('Remover os conteúdos da biblioteca que foram deixados vazios?'))return;
  }

  if (!nome || !grupo) {
    showToast('Informe o nome e o grupo muscular principal.', 'error');
    return;
  }

  if (video && !/^https?:\/\/\S+$/i.test(video)) {
    showToast('Informe um link de vídeo válido.', 'error');
    return;
  }

  botao.disabled = true;
  botao.textContent = 'SALVANDO...';

  try {
    var resp = await api({
      action: editandoExercicioVD ? 'editarExercicio' : 'cadastrarExercicio',
      pin: state.coachPin,
      nomeOriginal: editandoExercicioVD || '',
      nome: nome,
      grupo: grupo,
      grupoSec: grupoSec,
      video: video,
      ilustracao: ilustracao,
      execucao: execucao,
      cuidados: cuidados
    });

    if (!resp || !resp.ok) {
      throw new Error((resp && resp.erro) || 'Falha ao cadastrar exercício.');
    }

    vdInvalidarCatalogoPresc();
    limparPreviewBibliotecaVD();
    showToast(editandoExercicioVD ? 'Exercício atualizado!' : 'Exercício cadastrado com sucesso!', 'success');
    editandoExercicioVD = null;

    document.getElementById('form-cadastro-exercicio').style.display = 'none';

    document.getElementById('btn-gerenciar-exercicios').click();

  } catch (erro) {
    showToast(erro.message || 'Erro ao salvar exercício.', 'error');
  } finally {
    botao.disabled = false;
    botao.textContent = editandoExercicioVD ? 'SALVAR ALTERAÇÕES' : 'SALVAR EXERCÍCIO';
  }
});


document.getElementById('btn-novo-exercicio').addEventListener('click', async function () {
  editandoExercicioVD = null;
  tokenProtecaoExercicioVD++;
  protecaoExercicioConsultadaVD = true;
  definirBloqueioCamposVD(false);
  document.querySelector('#form-cadastro-exercicio h3').textContent = 'Novo Exercício';
  limparPreviewBibliotecaVD();
  ['cad-exercicio-nome','cad-exercicio-grupo','cad-exercicio-grupo-sec','cad-exercicio-video','cad-exercicio-ilustracao','cad-exercicio-execucao','cad-exercicio-cuidados'].forEach(function(id){document.getElementById(id).value='';});
  document.getElementById('btn-salvar-cadastro-exercicio').textContent='SALVAR EXERCÍCIO';
  document.getElementById('btn-salvar-cadastro-exercicio').disabled=false;
  document.getElementById('aviso-protecao-exercicio-vd').textContent='';
  document.getElementById('form-cadastro-exercicio').style.display = 'block';
  document.getElementById('cad-exercicio-nome').focus();

  var listaGrupos = document.getElementById('lista-grupos-exercicio');
  listaGrupos.innerHTML = '';

  try {
    var resp = await api({
      action: 'listarGruposMusculares',
      pin: state.coachPin
    });

    if (!resp || !resp.ok) {
      throw new Error((resp && resp.erro) || 'Falha ao carregar grupos musculares.');
    }

    (resp.grupos || []).forEach(function (grupo) {
      var opcao = document.createElement('option');
      opcao.value = grupo;
      listaGrupos.appendChild(opcao);
    });

  } catch (erro) {
    showToast(erro.message || 'Erro ao carregar grupos musculares.', 'error');
  }
});


document.getElementById('btn-cancelar-cadastro-exercicio').addEventListener('click', function () {
  editandoExercicioVD = null;
  tokenProtecaoExercicioVD++;
  protecaoExercicioConsultadaVD = false;
  limparPreviewBibliotecaVD();
  definirBloqueioCamposVD(false);
  document.getElementById('form-cadastro-exercicio').style.display = 'none';
});

var gerenciamentoExerciciosVD = [];
var filtroGerenciamentoVD = '';
var editandoExercicioVD = null;
var tokenProtecaoExercicioVD = 0;
var protecaoExercicioConsultadaVD = false;
function definirBloqueioCamposVD(bloquear) {
  ['cad-exercicio-nome','cad-exercicio-grupo','cad-exercicio-grupo-sec'].forEach(function(id) {
    document.getElementById(id).disabled = bloquear;
  });
}


function renderizarGerenciamentoVD() {
  var lista = document.getElementById('lista-gerenciar-exercicios');
  lista.innerHTML = '';
  var termo = vdNomeIlustracao(filtroGerenciamentoVD);
  var filtro = document.getElementById('vd-il-gestao').value;
  var grupo = document.getElementById('vd-il-grupo').value;
  var visiveis = gerenciamentoExerciciosVD.filter(function(ex) {
    return vdFiltraIlustracao(ex, filtro) && (!grupo || vdNomeIlustracao(ex.grupo) === grupo ||
      vdNomeIlustracao(ex.grupoSec) === grupo) && vdNomeIlustracao(ex.nome).includes(termo);
  });
  if (!visiveis.length) {lista.textContent = 'Nenhum exercício encontrado.';return;}
  var cards = document.createDocumentFragment();
  visiveis.forEach(function(ex) {
    var card = document.createElement('div'); card.className = 'vd-card';
    var titulo = document.createElement('div'); titulo.style.fontWeight='700'; titulo.textContent=ex.nome;
    var info = document.createElement('div'); info.style.cssText='font-size:12px;color:#9A9A9A;margin:6px 0 12px';
    info.textContent=(ex.grupo||'Sem grupo')+(ex.grupoSec?' · '+ex.grupoSec:'')+' · '+(ex.video?'🎥 Vídeo':'Sem vídeo')+' · '+(ex.ativo?'Ativo':'Inativo');
    var ilustracao = vdIlustracaoURL(ex.ilustracao);
    info.textContent+=' · '+(ilustracao?'Com ilustração':'Sem ilustração')+' · '+(ex.execucao&&ex.cuidados?'Orientações completas':'Orientações pendentes');
    var botoes = document.createElement('div'); botoes.style.cssText='display:flex;gap:8px;flex-wrap:wrap';
    var editar=document.createElement('button');editar.type='button';editar.className='btn-ghost-sm';editar.textContent='✎ EDITAR';
    editar.addEventListener('click',function(){abrirEdicaoExercicioVD(ex);});
    var status=document.createElement('button');status.type='button';status.className='btn-ghost-sm';status.textContent=ex.ativo?'DESATIVAR':'REATIVAR';
    status.addEventListener('click',async function(){
      if(!confirm((ex.ativo?'Desativar':'Reativar')+' o exercício "'+ex.nome+'"? O histórico será preservado.'))return;
      status.disabled=true;
      try {
        var r=await api({action:'alterarStatusExercicio',pin:state.coachPin,nome:ex.nome,ativo:!ex.ativo});
        if(!r||!r.ok)throw new Error((r&&r.erro)||'Falha ao alterar status.');
        vdInvalidarCatalogoPresc();
        showToast('Status atualizado.','success');await carregarGerenciamentoVD();
      }catch(e){showToast(e.message||'Erro ao alterar status.','error');status.disabled=false;}
    });
    botoes.appendChild(editar);botoes.appendChild(status);
    var linha = document.createElement('div'); linha.className = 'vd-il-linha';
    if (ilustracao) linha.appendChild(vdMiniaturaIlustracao(ex.nome, ilustracao));
    linha.appendChild(titulo);
    card.append(linha, info, botoes); cards.appendChild(card);
  });
  lista.appendChild(cards);
}

async function carregarGerenciamentoVD() {
  var lista=document.getElementById('lista-gerenciar-exercicios');
  lista.textContent='Carregando exercícios...';
  try {
    var resp=await api({action:'listarGerenciamentoExercicios',pin:state.coachPin});
    if(!resp||!resp.ok)throw new Error((resp&&resp.erro)||'Falha ao carregar exercícios.');
    gerenciamentoExerciciosVD=resp.exercicios||[];
    var select = document.getElementById('vd-il-grupo');
    var atual = select.value;
    var grupos = new Map();
    gerenciamentoExerciciosVD.forEach(function(ex) {
      [ex.grupo, ex.grupoSec].filter(Boolean).forEach(function(grupo) {
        grupos.set(vdNomeIlustracao(grupo), grupo);
      });
    });
    select.replaceChildren(new Option('Todos os grupos musculares', ''));
    Array.from(grupos.entries()).sort(function(a,b){return a[1].localeCompare(b[1], 'pt-BR');})
      .forEach(function(g){select.add(new Option(g[1],g[0]));});
    select.value = grupos.has(atual) ? atual : '';
    renderizarGerenciamentoVD();
  }catch(e){lista.textContent='Não foi possível carregar os exercícios.';showToast(e.message,'error');}
}

async function abrirEdicaoExercicioVD(ex) {
  editandoExercicioVD=ex.nome;
  var tokenAtual = ++tokenProtecaoExercicioVD;
  protecaoExercicioConsultadaVD = false;
  definirBloqueioCamposVD(true);
  document.getElementById('btn-salvar-cadastro-exercicio').disabled = true;
  var avisoProtecao = document.getElementById('aviso-protecao-exercicio-vd');
  avisoProtecao.textContent = 'Verificando histórico do exercício...';
  var form=document.getElementById('form-cadastro-exercicio');
  form.style.display='block';
  form.querySelector('h3').textContent='Editar Exercício';
  document.getElementById('cad-exercicio-nome').value=ex.nome;
  document.getElementById('cad-exercicio-grupo').value=ex.grupo;
  document.getElementById('cad-exercicio-grupo-sec').value=ex.grupoSec;
  document.getElementById('cad-exercicio-video').value=ex.video;
  limparPreviewBibliotecaVD();
  ['ilustracao','execucao','cuidados'].forEach(function(k){document.getElementById('cad-exercicio-'+k).value=ex[k]||'';});
  document.getElementById('btn-salvar-cadastro-exercicio').textContent='SALVAR ALTERAÇÕES';
  try {
    var r=await api({action:'listarGruposMusculares',pin:state.coachPin});
    if(r&&r.ok){var dl=document.getElementById('lista-grupos-exercicio');dl.innerHTML='';(r.grupos||[]).forEach(function(g){var o=document.createElement('option');o.value=g;dl.appendChild(o);});}
  }catch(e){}
  try {
    var protecao = await api({action:'consultarProtecaoExercicio',pin:state.coachPin,nome:ex.nome});
    if (tokenAtual !== tokenProtecaoExercicioVD || editandoExercicioVD !== ex.nome) return;
    if (!protecao || !protecao.ok) throw new Error((protecao&&protecao.erro)||'Falha ao verificar histórico.');
    definirBloqueioCamposVD(!!protecao.temHistorico);
    avisoProtecao.textContent = protecao.temHistorico
      ? 'Este exercício já foi utilizado por alunos. Nome e grupos estão protegidos; vídeo, ilustração e orientações podem ser alterados.'
      : 'Sem histórico encontrado: todos os campos podem ser editados.';
    protecaoExercicioConsultadaVD = true;
    document.getElementById('btn-salvar-cadastro-exercicio').disabled = false;
  } catch (e) {
    if (tokenAtual !== tokenProtecaoExercicioVD) return;
    avisoProtecao.textContent = 'Não foi possível verificar o histórico. Edição bloqueada por segurança.';
    showToast(e.message || 'Erro ao verificar histórico.', 'error');
  }
  form.scrollIntoView({behavior:'smooth',block:'start'});
}

document.getElementById('btn-gerenciar-exercicios').addEventListener('click', async function () {
  navigateTo('screen-gerenciar-exercicios');
  filtroGerenciamentoVD='';
  document.getElementById('busca-gerenciar-exercicios').value='';
  await carregarGerenciamentoVD();
});
document.getElementById('busca-gerenciar-exercicios').addEventListener('input',function(){
  filtroGerenciamentoVD=this.value;renderizarGerenciamentoVD();
});
document.getElementById('vd-il-gestao').addEventListener('change', renderizarGerenciamentoVD);
document.getElementById('vd-il-grupo').addEventListener('change', renderizarGerenciamentoVD);


    document.getElementById('btn-goto-catalogo').addEventListener('click', function () {
      navigateTo('screen-catalogo');
      carregarCatalogo();
    });

    document.getElementById('btn-catalogo-voltar').addEventListener('click', function () {
      navigateTo('screen-coach-painel');
    });

    document.getElementById('catalogo-busca').addEventListener('input', renderCatalogo);

    document.getElementById('catalogo-filtro-problema').addEventListener('change', function () {
      catalogoProblema = this.value;
      renderCatalogo();
    });

    document.querySelectorAll('#catalogo-filtro button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('#catalogo-filtro button').forEach(function (b) {
          b.classList.remove('on');
        });
        btn.classList.add('on');
        catalogoFiltro = btn.dataset.cat || '';
        atualizarSelectProblemas();
        renderCatalogo();
      });
    });

    async function carregarCatalogo() {
      var lista = document.getElementById('catalogo-lista');
      lista.innerHTML = '<div class="vd-card" style="text-align:center;color:#9A9A9A;padding:28px 16px;">Carregando catálogo...</div>';
      try {
        var res = await api({ action: 'listarCatalogo', pin: state.coachPin });
        if (!res || !res.ok) {
          lista.innerHTML = '<div class="vd-card" style="text-align:center;color:#FF6B6B;padding:24px;">' + escapeHtml((res && res.erro) || 'Erro ao carregar') + '</div>';
          return;
        }
        catalogoCache = res.itens || [];
        atualizarSelectProblemas();
        renderCatalogo();
      } catch (err) {
        lista.innerHTML = '<div class="vd-card" style="text-align:center;color:#FF6B6B;padding:24px;">' + escapeHtml(err.message || 'Sem conexão') + '</div>';
      }
    }

    function renderCatalogo() {
      var lista = document.getElementById('catalogo-lista');
      var total = document.getElementById('catalogo-total');
      var q = String(document.getElementById('catalogo-busca').value || '').trim().toLowerCase();

      var filtrados = catalogoCache.filter(function (it) {
        var passaCat = !catalogoFiltro || it.categoria === catalogoFiltro;
        var passaProb = !catalogoProblema || it.problema === catalogoProblema;
        var passaBusca = !q
          || it.problema.toLowerCase().indexOf(q) !== -1
          || it.tratamento.toLowerCase().indexOf(q) !== -1;
        return passaCat && passaProb && passaBusca;
      });

      total.textContent = filtrados.length + ' de ' + catalogoCache.length + ' condições';

      if (!filtrados.length) {
        lista.innerHTML = '<div class="vd-card" style="text-align:center;color:#9A9A9A;padding:32px 16px;">Nenhuma condição encontrada.</div>';
        return;
      }

      var cores = {
        'Musculação': '#FFC93C',
        'Funcional': '#4A9EFF',
        'Preparação Física': '#3DDC84',
        'Fisioterapêutico': '#C77DFF'
      };

      lista.innerHTML = filtrados.map(function (it) {
        var cor = cores[it.categoria] || '#9A9A9A';
        return '<div class="vd-card" style="margin-bottom:10px;border-left:3px solid ' + cor + ';">' +
          '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:8px;">' +
            '<span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:20px;color:' + cor + ';border:1px solid ' + cor + '55;background:' + cor + '18;text-transform:uppercase;letter-spacing:0.4px;">' + escapeHtml(it.categoria) + '</span>' +
            '<div style="display:flex;gap:4px;">' +
              '<button type="button" class="btn-ghost-sm btn-cat-edit" data-id="' + escapeHtml(it.id) + '" style="padding:2px 6px;font-size:11px;">editar</button>' +
              '<button type="button" class="btn-ghost-sm btn-cat-del" data-id="' + escapeHtml(it.id) + '" style="padding:2px 6px;font-size:11px;color:#FF6B6B;">excluir</button>' +
            '</div>' +
          '</div>' +
          '<div style="font-size:13px;font-weight:700;color:#F5F5F5;line-height:1.4;margin-bottom:8px;">' + escapeHtml(it.problema) + '</div>' +
          '<div style="font-size:12px;line-height:1.6;color:#9A9A9A;">' + escapeHtml(it.tratamento) + '</div>' +
        '</div>';
      }).join('');

      document.querySelectorAll('.btn-cat-edit').forEach(function (btn) {
        btn.addEventListener('click', function () {
          abrirModalCatalogo(btn.dataset.id);
        });
      });
      document.querySelectorAll('.btn-cat-del').forEach(function (btn) {
        btn.addEventListener('click', function () {
          excluirItemCatalogo(btn.dataset.id);
        });
      });
    }

    function abrirModalCatalogo(id) {
      var overlay = document.getElementById('catalogo-modal-overlay');
      var titulo = document.getElementById('catalogo-modal-titulo');
      var erro = document.getElementById('catalogo-modal-erro');
      erro.style.display = 'none';

      if (id) {
        var item = catalogoCache.find(function (x) { return x.id === id; });
        if (!item) return;
        titulo.textContent = 'Editar condição';
        document.getElementById('catalogo-edit-id').value = item.id;
        document.getElementById('catalogo-categoria').value = item.categoria;
        document.getElementById('catalogo-problema').value = item.problema;
        document.getElementById('catalogo-tratamento').value = item.tratamento;
      } else {
        titulo.textContent = 'Nova condição';
        document.getElementById('catalogo-edit-id').value = '';
        document.getElementById('catalogo-categoria').value = 'Musculação';
        document.getElementById('catalogo-problema').value = '';
        document.getElementById('catalogo-tratamento').value = '';
      }
      overlay.style.display = 'flex';
    }

    function fecharModalCatalogo() {
      document.getElementById('catalogo-modal-overlay').style.display = 'none';
    }

    var prescCatalogoFiltro = '';
    var prescCatalogoProblema = '';

    function atualizarPrescProblemas() {
      var sel = document.getElementById('presc-catalogo-problema');
      if (!sel) return;
      var base = catalogoCache.filter(function (it) {
        return !prescCatalogoFiltro || it.categoria === prescCatalogoFiltro;
      });
      var problemas = base.map(function (it) { return it.problema; });
      problemas.sort(function (a, b) { return a.localeCompare(b, 'pt-BR'); });

      var atual = sel.value;
      sel.innerHTML = '<option value="">Todos os problemas (' + problemas.length + ')</option>' +
        problemas.map(function (p) {
          return '<option value="' + escapeHtml(p) + '">' + escapeHtml(p) + '</option>';
        }).join('');

      if (problemas.indexOf(atual) !== -1) {
        sel.value = atual;
      } else {
        prescCatalogoProblema = '';
        sel.value = '';
      }
    }

    document.getElementById('btn-presc-catalogo').addEventListener('click', function () {
      var overlay = document.getElementById('presc-catalogo-overlay');
      if (!overlay) return;
      overlay.style.display = 'flex';
      if (!catalogoCache.length) {
        api({ action: 'listarCatalogo', pin: state.coachPin }).then(function (r) {
          if (r && r.ok) {
            catalogoCache = r.itens || [];
            atualizarPrescProblemas();
            renderPrescCatalogo();
          }
        }).catch(function () {});
      } else {
        renderPrescCatalogo();
      }
    });

    document.getElementById('btn-presc-catalogo-fechar').addEventListener('click', function () {
      document.getElementById('presc-catalogo-overlay').style.display = 'none';
    });

    document.getElementById('presc-catalogo-busca').addEventListener('input', renderPrescCatalogo);

    document.getElementById('presc-catalogo-problema').addEventListener('change', function () {
      prescCatalogoProblema = this.value;
      renderPrescCatalogo();
    });

    document.querySelectorAll('#presc-catalogo-filtro button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('#presc-catalogo-filtro button').forEach(function (b) {
          b.classList.remove('on');
        });
        btn.classList.add('on');
        prescCatalogoFiltro = btn.dataset.cat || '';
        atualizarPrescProblemas();
        renderPrescCatalogo();
      });
    });

    function renderPrescCatalogo() {
      var lista = document.getElementById('presc-catalogo-lista');
      if (!lista) return;
      var q = String(document.getElementById('presc-catalogo-busca').value || '').trim().toLowerCase();

      if (!catalogoCache.length) {
        lista.innerHTML = '<div style="text-align:center;color:#9A9A9A;padding:32px 16px;font-size:13px;">Catálogo vazio. Sincronize na tela do catálogo.</div>';
        return;
      }

      var filtrados = catalogoCache.filter(function (it) {
        var passaCat = !prescCatalogoFiltro || it.categoria === prescCatalogoFiltro;
        var passaProb = !prescCatalogoProblema || it.problema === prescCatalogoProblema;
        var passaBusca = !q
          || it.problema.toLowerCase().indexOf(q) !== -1
          || it.tratamento.toLowerCase().indexOf(q) !== -1;
        return passaCat && passaProb && passaBusca;
      });

      if (!filtrados.length) {
        lista.innerHTML = '<div style="text-align:center;color:#9A9A9A;padding:32px 16px;font-size:13px;">Nenhuma condição encontrada.</div>';
        return;
      }

      var cores = {
        'Musculação': '#FFC93C',
        'Funcional': '#4A9EFF',
        'Preparação Física': '#3DDC84',
        'Fisioterapêutico': '#C77DFF'
      };

      lista.innerHTML = filtrados.map(function (it) {
        var cor = cores[it.categoria] || '#9A9A9A';
        return '<div style="background:#121212;border:1px solid #222;border-left:3px solid ' + cor + ';border-radius:12px;padding:14px;margin-bottom:10px;">' +
          '<div style="font-size:10px;font-weight:700;color:' + cor + ';text-transform:uppercase;letter-spacing:0.4px;margin-bottom:6px;">' + escapeHtml(it.categoria) + '</div>' +
          '<div style="font-size:13px;font-weight:700;color:#F5F5F5;line-height:1.4;margin-bottom:8px;">' + escapeHtml(it.problema) + '</div>' +
          '<div style="font-size:12px;line-height:1.6;color:#9A9A9A;margin-bottom:10px;">' + escapeHtml(it.tratamento) + '</div>' +
          '<div style="display:flex;gap:8px;">' +
            '<button type="button" class="btn-outline-gold btn-presc-usar" data-id="' + escapeHtml(it.id) + '" style="flex:1;font-size:11px;padding:8px;">USAR NA OBSERVAÇÃO</button>' +
            '<button type="button" class="btn-ghost-sm btn-presc-copiar" data-id="' + escapeHtml(it.id) + '" style="font-size:11px;padding:8px 12px;border:1px solid #2a2a2a;">copiar</button>' +
          '</div>' +
        '</div>';
      }).join('');

      document.querySelectorAll('.btn-presc-usar').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var item = catalogoCache.find(function (x) { return x.id === btn.dataset.id; });
          if (!item) return;
          var campo = document.getElementById('presc-obs');
          if (!campo) {
            showToast('Campo de observação não encontrado.', 'error');
            return;
          }
          var texto = item.problema + ': ' + item.tratamento;
          campo.value = campo.value.trim()
            ? campo.value.trim() + ' | ' + texto
            : texto;
          campo.style.borderColor = '#3DDC84';
          setTimeout(function () { campo.style.borderColor = ''; }, 1200);
          document.getElementById('presc-catalogo-overlay').style.display = 'none';
          showToast('Tratamento inserido na observação.', 'success');
        });
      });

      document.querySelectorAll('.btn-presc-copiar').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var item = catalogoCache.find(function (x) { return x.id === btn.dataset.id; });
          if (!item) return;
          copyToClipboard(item.problema + '\n\n' + item.tratamento);
          showToast('Tratamento copiado.', 'success');
        });
      });
    }
    document.getElementById('btn-catalogo-sync').addEventListener('click', async function () {
      var btn = this;
      var textoOriginal = btn.textContent;
      btn.disabled = true;
      btn.textContent = '⟳ ...';
      try {
        var res = await api({ action: 'sincronizarCatalogo', pin: state.coachPin });
        if (res && res.ok) {
          if (res.adicionados > 0) {
            showToast(res.adicionados + ' condições adicionadas.', 'success');
          } else {
            showToast('Catálogo já estava completo.', 'info');
          }
          carregarCatalogo();
        } else {
          showToast((res && res.erro) || 'Erro ao sincronizar', 'error');
        }
      } catch (err) {
        showToast(err.message || 'Sem conexão', 'error');
      }
      btn.disabled = false;
      btn.textContent = textoOriginal;
    });
    document.getElementById('btn-catalogo-novo').addEventListener('click', function () {
      abrirModalCatalogo(null);
    });
    document.getElementById('btn-catalogo-modal-fechar').addEventListener('click', fecharModalCatalogo);
    document.getElementById('btn-catalogo-cancelar').addEventListener('click', fecharModalCatalogo);
    document.getElementById('catalogo-modal-overlay').addEventListener('click', function (e) {
      if (e.target.id === 'catalogo-modal-overlay') fecharModalCatalogo();
    });

    document.getElementById('btn-catalogo-salvar').addEventListener('click', async function () {
      var btn = this;
      var erro = document.getElementById('catalogo-modal-erro');
      var id = document.getElementById('catalogo-edit-id').value;
      var categoria = document.getElementById('catalogo-categoria').value;
      var problema = document.getElementById('catalogo-problema').value.trim();
      var tratamento = document.getElementById('catalogo-tratamento').value.trim();

      if (!problema || !tratamento) {
        erro.textContent = 'Preencha problema e tratamento.';
        erro.style.display = 'block';
        return;
      }

      btn.disabled = true;
      btn.textContent = 'SALVANDO...';
      erro.style.display = 'none';

      try {
        var res = await api({
          action: 'salvarCatalogo',
          pin: state.coachPin,
          id: id,
          categoria: categoria,
          problema: problema,
          tratamento: tratamento
        });
        if (res && res.ok) {
          fecharModalCatalogo();
          showToast(id ? 'Condição atualizada.' : 'Condição adicionada.', 'success');
          carregarCatalogo();
        } else {
          erro.textContent = (res && res.erro) || 'Erro ao salvar.';
          erro.style.display = 'block';
        }
      } catch (err) {
        erro.textContent = err.message || 'Sem conexão.';
        erro.style.display = 'block';
      }
      btn.disabled = false;
      btn.textContent = 'SALVAR';
    });

    async function excluirItemCatalogo(id) {
      var item = catalogoCache.find(function (x) { return x.id === id; });
      if (!item) return;
      if (!confirm('Excluir esta condição do catálogo?\n\n' + item.problema)) return;
      try {
        var res = await api({ action: 'excluirCatalogo', pin: state.coachPin, id: id });
        if (res && res.ok) {
          showToast('Condição excluída.', 'success');
          carregarCatalogo();
        } else {
          showToast((res && res.erro) || 'Erro ao excluir', 'error');
        }
      } catch (err) {
        showToast(err.message || 'Sem conexão', 'error');
      }
    }
    document.getElementById('btn-adesao-voltar').addEventListener('click', () => navigateTo('screen-coach-painel'));
    document.getElementById('adesao-lista').addEventListener('click',vdIndicadorAcao);
    const vdIndicadores = {
      adesao:{lista:'risco',titulo:'Em risco ou parados',descricao:'Classificação pelo tempo desde o último treino registrado.'},
      semtreinar:{lista:'semTreinar',titulo:'Sem treinar há 7 dias ou mais',descricao:'Inclui alunos sem registro de treino no app.'},
      reavaliacao:{lista:'reavaliacao',titulo:'Reavaliações vencidas',descricao:'Alunos sem avaliação registrada ou há 90 dias ou mais sem reavaliar.'},
      novos:{lista:'novosMes',titulo:'Novos no mês',descricao:'Cadastros feitos nos últimos 30 dias.'},
      carteira:{lista:'carteira',titulo:'Adesão da carteira',descricao:'Proporção de alunos ativos com treino registrado nos últimos 7 dias.'},
      estagnado:{lista:'estagnados',titulo:'Carga estagnada',descricao:'Exercícios que mantiveram a mesma carga nos registros recentes, segundo o critério do indicador.'}
    };

    function vdAbrirIndicador(acao) {
      const indicador = vdIndicadores[acao];
      const dados = dashboardCache;
      if (!indicador || !dados?.listas || !state.coachPin) return;
      document.getElementById('vd-indicador-titulo').textContent = indicador.titulo;
      const lista = document.getElementById('adesao-lista');
      const itens = dados.listas[indicador.lista] || [];
      const resumo = document.getElementById('adesao-resumo');
      resumo.textContent = indicador.descricao;
      let html = '';
      itens.forEach(a => {
        let contexto;
        if (acao === 'reavaliacao') contexto = a.dias == null ? 'Sem avaliação registrada' : 'Última avaliação há '+a.dias+' dias';
        else if (acao === 'novos') contexto = 'Cadastro em '+a.inicio;
        else if (acao === 'estagnado') contexto = a.exercicio+' · '+a.carga+' kg · '+a.sessoes+' registros recentes';
        else contexto = [a.status, a.diasSemTreinar < 0 ? 'Sem treino registrado' : 'Último treino em '+a.ultimoTreino,
          a.treinosSemana+' dia(s) com treino nos últimos 7 dias'].filter(Boolean).join(' · ');
        html += '<article class="vd-card vd-indicador-aluno"><strong>'+escapeHtml(a.nome)+'</strong><p>'+
          escapeHtml(contexto)+'</p><div><button type="button" class="btn-outline-gold" data-indicador-acao="evolucao" data-codigo="'+escapeHtml(a.codigo)+
          '" data-nome="'+escapeHtml(a.nome)+'">Ver evolução</button>'+
          (acao === 'adesao' || acao === 'semtreinar' || acao === 'carteira' ? '<button type="button" class="btn-ghost-sm" data-indicador-acao="meta" data-codigo="'+
            escapeHtml(a.codigo)+'">Configurar meta</button>' : '')+'</div></article>';
      });
      if (acao === 'carteira') {
        const c = dados.crescimento;
        resumo.textContent += ' '+c.treinaramSemana+' de '+c.totalAtivos+' alunos ativos.';
      }
      lista.innerHTML = html || '<p class="vd-card">Nenhum registro para este indicador.</p>';
      navigateTo('screen-adesao');
    }

    function vdIndicadorAcao(e) {
      const botao = e.target.closest('[data-indicador-acao]');
      if (!botao) return;
      const {codigo,nome,indicadorAcao} = botao.dataset;
      if (indicadorAcao === 'meta') abrirEdicao(codigo);
      else abrirEvolucao(codigo,nome,'screen-adesao');
    }
    document.getElementById('btn-goto-novo-aluno').addEventListener('click', () => {
      document.getElementById('form-novo-aluno').reset();
      navigateTo('screen-novo-aluno');
    });

    var dashboardCache = null, dashboardSeq464=0;

    async function carregarDashboard() {
      var elRet = document.getElementById('coach-dashboard-retencao');
      if (!elRet) {
        console.warn('dashboard: elemento coach-dashboard-retencao nao encontrado');
        return;
      }
      const pin = state.coachPin;
      if (!pin) return;
      const seq=++dashboardSeq464;
      elRet.innerHTML = '<div class="vd-card" style="grid-column: 1 / -1; text-align: center; color: #9A9A9A; padding: 14px; font-size: 12px;">Carregando...</div>';
      try {
        var resp = await api({ action: 'dashboardTreinador', pin, _vdBackground: true });
        if (seq!==dashboardSeq464 || pin !== state.coachPin) return;
        if (!resp || !resp.ok) {
          var msgErro = (resp && resp.erro) ? resp.erro : 'Erro ao carregar indicadores';
          elRet.innerHTML = '<div class="vd-card" style="grid-column: 1 / -1; text-align: center; color: #FF6B6B; padding: 14px; font-size: 12px; line-height: 1.5;">' + escapeHtml(msgErro) + '</div>';
          return;
        }
        dashboardCache = resp;
        renderDashboard(resp);
      } catch (err) {
        if(seq!==dashboardSeq464 || pin!==state.coachPin)return;
        elRet.innerHTML = '<div class="vd-card" style="grid-column: 1 / -1; text-align: center; color: #FF6B6B; padding: 14px; font-size: 12px; line-height: 1.5;">' + escapeHtml(err.message || 'Sem conexão') + '</div>';
      }
    }

    function dashCard(valor, rotulo, cor, acao) {
      return '<button type="button" class="vd-card dash-card" data-acao="' + (acao || '') + '" ' +
        'style="padding: 12px 6px; text-align: center; margin: 0; cursor: ' + (acao ? 'pointer' : 'default') + '; border: 1px solid #2a2a2a; background: #121212;">' +
        '<div style="font-size: 22px; font-weight: 800; color: ' + cor + '; line-height: 1;">' + valor + '</div>' +
        '<div style="font-size: 9px; color: #9A9A9A; text-transform: uppercase; letter-spacing: 0.3px; margin-top: 5px; line-height: 1.25;">' + rotulo + '</div>' +
      '</button>';
    }

    function renderDashboard(d) {
      var elRet = document.getElementById('coach-dashboard-retencao');
      var elExt = document.getElementById('coach-dashboard-extra');
      if (!elRet) {
        console.warn('dashboard: area de retencao nao encontrada no DOM');
        return;
      }
      var ret = d.retencao || {};
      var cres = d.crescimento || {};
      var qual = d.qualidade || {};
      elRet.innerHTML =
        dashCard(ret.emRisco || 0, 'Em risco ou parados', '#FF6B6B', 'adesao') +
        dashCard(ret.semTreinar7 || 0, 'Sem treinar 7+ dias', '#FF9F1C', 'semtreinar') +
        dashCard(ret.reavaliacoesVencidas || 0, 'Reavaliações vencidas', '#4A9EFF', 'reavaliacao');
      if (elExt) {
        elExt.innerHTML =
          dashCard(cres.novosMes || 0, 'Novos no mês', '#3DDC84', 'novos') +
          dashCard((cres.taxaAdesao || 0) + '%', 'Adesão da carteira', '#FFC93C', 'carteira') +
          dashCard(qual.estagnados || 0, 'Carga estagnada', '#C77DFF', 'estagnado');
      }
    }

    function vdIndicadoresClick(e) {
      const botao = e.target.closest('.dash-card');
      if (botao) vdAbrirIndicador(botao.dataset.acao);
    }
    document.getElementById('coach-dashboard-retencao').addEventListener('click',vdIndicadoresClick);
    document.getElementById('coach-dashboard-extra').addEventListener('click',vdIndicadoresClick);

    function vd4814Telefone_(valor, estrito) {
  var s=String(valor==null?'':valor).trim();
  if(!s)return '';
  function invalido(){if(estrito)throw Error('Confira o WhatsApp: use DDD no Brasil ou + código do país e número completo no exterior.');return '';}
  if(!/^\+?[0-9\s().-]+$/.test(s))return invalido();
  var n=s.replace(/\D/g,''), internacional=s.charAt(0)==='+';
  if(!internacional && n.slice(0,2)==='00'){n=n.slice(2);internacional=true;}
  if(!internacional){
    if(/^55[1-9][0-9]{9,10}$/.test(n))internacional=true;
    else if(/^[1-9][0-9]{9,10}$/.test(n))n='55'+n;
    else return invalido();
  }
  if(/^610[234578][0-9]{8}$/.test(n))n='61'+n.slice(3);
  if(!/^[1-9][0-9]{6,14}$/.test(n))return invalido();
  if(n.slice(0,2)==='61' && !/^61[234578][0-9]{8}$/.test(n))return invalido();
  if(n.slice(0,2)==='55' && !/^55[1-9][0-9]{9,10}$/.test(n))return invalido();
  return '+'+n;
}

    function whatsappBtnAluno(a) {
      var wpp = vd4814Telefone_(a.whatsapp,false).replace(/^\+/, '');
      if (!wpp) {
        return '<span title="WhatsApp ausente ou inválido: confira o cadastro" style="display: inline-flex; align-items: center; gap: 4px; ' +
          'padding: 3px 8px; border-radius: 999px; background: #141414; border: 1px solid #2a2a2a; ' +
          'color: #555; font-size: 10px; font-weight: 700; cursor: not-allowed;">' +
          '<svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
          '<path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>' +
          '</svg>Sem WhatsApp</span>';
      }


      var ctx = (contextosWppCache && contextosWppCache[a.codigo]) || { contexto: 'neutro' };
      var cor = corDoContexto(ctx.contexto);

      return '<button type="button" class="btn-zap-menu" ' +
        'data-cod="' + escapeHtml(a.codigo || '') + '" ' +
        'data-wpp="' + escapeHtml(wpp) + '" ' +
        'data-nome="' + escapeHtml(a.nome || '') + '" ' +
        'title="Enviar mensagem para ' + escapeHtml(a.nome || '') + '" ' +
        'style="display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px; ' +
        'background: ' + cor + '1f; border: 1px solid ' + cor + '66; color: ' + cor + '; ' +
        'font-size: 10px; font-weight: 700; cursor: pointer; text-transform: uppercase; letter-spacing: 0.3px;">' +
        '<svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
        '<path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>' +
        '</svg>zap</button>';
    }

    function corDoContexto(c) {
      if (c === 'cobranca') return '#FF9F1C';
      if (c === 'avaliacao') return '#4A9EFF';
      if (c === 'parabens') return '#3DDC84';
      return '#25D366';
    }
        var contextosWppCache = null;

    async function carregarContextosWpp() {
      try {
        var res = await api({ action: 'contextosWhatsapp', pin: state.coachPin });
        if (res && res.ok) {
          contextosWppCache = res.contextos || {};
        }
      } catch (err) {
        console.warn('carregarContextosWpp falhou:', err);
        contextosWppCache = {};
      }
    }

    function corDoContexto(c) {
      if (c === 'cobranca') return '#FF9F1C';
      if (c === 'avaliacao') return '#4A9EFF';
      if (c === 'parabens') return '#3DDC84';
      return '#25D366';
    }

    function mensagemPorContexto(ctx, primeiroNome) {
      var c = ctx.contexto || 'neutro';
      var dias = ctx.diasSemTreinar;

      if (c === 'cobranca') {
        if (dias === null || dias === undefined) {
          return 'Fala, ' + primeiroNome + '! Como você tá? Ainda não vi nenhum treino seu aqui no app. ' +
            'Quer que eu te ajude a começar?';
        }
        if (dias >= 30) {
          return 'Fala, ' + primeiroNome + '! Tudo bem? Faz ' + dias + ' dias que não vejo você por aqui. ' +
            'Tô sentindo sua falta nos treinos. Como posso te ajudar a voltar?';
        }
        return 'Fala, ' + primeiroNome + '! Como você tá? Vi que faz ' + dias + ' dias desde seu último treino. ' +
          'Aconteceu alguma coisa? Vamos retomar essa semana?';
      }

      if (c === 'avaliacao') {
        var d = ctx.diasSemAval;
        if (d === null || d === undefined) {
          return 'Fala, ' + primeiroNome + '! Como você tá? Notei que ainda não fizemos sua avaliação física. ' +
            'Quer marcar? Assim consigo ajustar melhor seus treinos.';
        }
        return 'Fala, ' + primeiroNome + '! Tudo certo? Já faz ' + d + ' dias desde sua última avaliação. ' +
          'Tá na hora de medirmos seu progresso. Quando você consegue?';
      }

      if (c === 'parabens') {
        return 'Fala, ' + primeiroNome + '! Vi que você treinou essa semana. Boa! ' +
          'Tô acompanhando seu progresso aqui. Como você tá se sentindo?';
      }

      return 'Fala, ' + primeiroNome + '! Como você tá? Passando pra saber como andam os treinos.';
    }

    function abrirMenuZap(btn) {
      fecharMenuZap();

      var cod = btn.dataset.cod;
      var wpp = btn.dataset.wpp;
      var nome = btn.dataset.nome || '';
      var primeiroNome = nome.split(' ')[0];
      var ctx = (contextosWppCache && contextosWppCache[cod]) || { contexto: 'neutro' };

      var opcoes = [
        { id: 'cobranca', rotulo: 'Cobrança / retomada', cor: '#FF9F1C', icone: '🔔' },
        { id: 'avaliacao', rotulo: 'Aviso de avaliação', cor: '#4A9EFF', icone: '📏' },
        { id: 'parabens', rotulo: 'Parabéns pelo progresso', cor: '#3DDC84', icone: '🏆' },
        { id: 'neutro', rotulo: 'Conversa aberta', cor: '#25D366', icone: '💬' }
      ];

      opcoes.sort(function (x, y) {
        if (x.id === ctx.contexto) return -1;
        if (y.id === ctx.contexto) return 1;
        return 0;
      });

      var html = '<div class="zap-menu-overlay" id="zap-menu-overlay" ' +
        'style="position: fixed; inset: 0; background: rgba(0,0,0,0.72); z-index: 9999; ' +
        'display: flex; align-items: flex-end; justify-content: center; padding: 0;">' +
        '<div style="background: #111; border: 1px solid #2a2a2a; border-radius: 18px 18px 0 0; ' +
        'width: 100%; max-width: 480px; padding: 18px 16px 24px; max-height: 80vh; overflow-y: auto;">' +
        '<div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">' +
          '<div style="font-size: 15px; font-weight: 700; color: #F5F5F5;">Mensagem para ' + escapeHtml(primeiroNome) + '</div>' +
          '<button type="button" id="zap-menu-fechar" style="background: none; border: none; color: #7A7A7A; ' +
            'font-size: 22px; cursor: pointer; line-height: 1; padding: 0 4px;">×</button>' +
        '</div>' +
        '<div style="font-size: 11px; color: #7A7A7A; margin-bottom: 14px;">Escolha o tipo de mensagem</div>';

      opcoes.forEach(function (o) {
        var sugerida = (o.id === ctx.contexto);
        html += '<button type="button" class="zap-opcao" data-ctx="' + o.id + '" ' +
          'style="display: flex; align-items: center; gap: 10px; width: 100%; text-align: left; ' +
          'padding: 13px 14px; margin-bottom: 8px; border-radius: 12px; cursor: pointer; ' +
          'background: ' + (sugerida ? o.cor + '1f' : '#0d0d0d') + '; ' +
          'border: 1px solid ' + (sugerida ? o.cor + '66' : '#222') + ';">' +
          '<span style="font-size: 17px; line-height: 1;">' + o.icone + '</span>' +
          '<span style="flex: 1;">' +
            '<span style="display: block; font-size: 13px; font-weight: 700; color: ' +
              (sugerida ? o.cor : '#D0D0D0') + ';">' + o.rotulo + '</span>' +
            (sugerida ? '<span style="display: block; font-size: 10px; color: ' + o.cor +
              '; margin-top: 2px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.4px;">sugerida</span>' : '') +
          '</span>' +
          '<span style="color: ' + o.cor + '; font-size: 16px; line-height: 1;">›</span>' +
        '</button>';
      });

      html += '</div></div>';
      document.body.insertAdjacentHTML('beforeend', html);

      document.getElementById('zap-menu-fechar').addEventListener('click', fecharMenuZap);
      document.getElementById('zap-menu-overlay').addEventListener('click', function (e) {
        if (e.target.id === 'zap-menu-overlay') fecharMenuZap();
      });

      document.querySelectorAll('.zap-opcao').forEach(function (op) {
        op.addEventListener('click', function () {
          var tipo = op.dataset.ctx;
          var msg = mensagemPorContexto(
            { contexto: tipo, diasSemTreinar: ctx.diasSemTreinar, diasSemAval: ctx.diasSemAval },
            primeiroNome
          );
          fecharMenuZap();
          window.open('https://wa.me/' + wpp + '?text=' + encodeURIComponent(msg), '_blank');
        });
      });
    }

    function fecharMenuZap() {
      var el = document.getElementById('zap-menu-overlay');
      if (el) el.remove();
    }
    function renderCoachPainel() {
      const q = coachBuscaInput.value.trim().toLowerCase();
      const tipoFiltro = state.filtroTipo || '';
      const filtered = state.coachAlunos.filter(a => {
        const nome = String(a.nome || '').toLowerCase();
        const codigo = String(a.codigo || '').toLowerCase();
        const tipo = String(a.tipo || 'Consultoria').trim();
        const passaBusca = nome.includes(q) || codigo.includes(q);
        const passaTipo = !tipoFiltro || tipo.toLowerCase() === tipoFiltro.toLowerCase();
        return passaBusca && passaTipo;
      });
      const total = state.coachAlunos.length;
      const resultado = filtered.length;
      document.getElementById('coach-total-alunos').textContent =
        resultado === total ? `${total} aluno${total === 1 ? '' : 's'}` : `${resultado} de ${total} alunos`;
      if (filtered.length === 0) {
        coachAlunosList.innerHTML = `
          <div class="vd-card painel-sem-alunos">
            ${state.coachAlunos.length === 0 ? 'Nenhum aluno cadastrado ainda' : 'Nenhum aluno encontrado para este filtro'}
          </article>
        `;
        return;
      }
      coachAlunosList.innerHTML = filtered.map(a => {
        const status = (a.status || 'Ativo').trim();
        const statusClass = status.toLowerCase() === 'ativo' ? 'ativo' : (status.toLowerCase() === 'pausado' ? 'pausado' : 'encerrado');
        const freq = a.freq ? `${a.freq}x/sem` : '4x/sem';
        const objetivo = a.objetivo ? escapeHtml(a.objetivo) : 'Sem objetivo definido';
        const tipo = String(a.tipo || 'Consultoria').trim();
        const nome = String(a.nome || '').trim() || 'Sem nome';
        const iniciais = nome.split(/\s+/).slice(0,2).map(palavra => [...palavra][0]).join('').toLocaleUpperCase('pt-BR');
        const modalidade = tipo.toLowerCase() === 'presencial' ? 'presencial' : 'consultoria';
        const classeEmail = a.emailVerificado ? 'verificado' : a.email ? '' : 'ausente';
        const email = a.email ? escapeHtml(a.email) + (a.emailVerificado ? ' · Verificado' : ' · Não verificado') : 'E-mail não cadastrado';
        return `
          <article class="painel-aluno">
            <div class="painel-aluno-cabecalho">
              <span class="painel-iniciais" aria-hidden="true">${escapeHtml(iniciais)}</span>
              <div>
                <h3 class="painel-aluno-nome">${escapeHtml(nome)}</h3>
                <div class="painel-id-aluno">
                  <span class="mono-code">${escapeHtml(a.codigo || 'VD-0000')}</span>
                  <button type="button" class="btn-ghost-sm btn-copiar-cod" data-cod="${escapeHtml(a.codigo || '')}" aria-label="Copiar código de ${escapeHtml(nome)}">Copiar</button>
                </div>
                <div class="painel-identidade">
                  <span class="painel-modalidade ${modalidade}">${escapeHtml(tipo)}</span>
                  ${whatsappBtnAluno(a)}
                </div>
              </div>
              <div class="painel-situacao">
                <span class="tag-status ${statusClass}">${escapeHtml(status)}</span>
                <span class="painel-frequencia">${escapeHtml(freq)}</span>
              </div>
            </div>
            <div class="painel-detalhes">
              <p>${objetivo}</p>
              <p class="painel-email ${classeEmail}">${email}</p>
            </div>
            <div class="aluno-card-acoes">
              <button type="button" class="btn-acao-principal btn-prescrever-principal btn-card-prescrever"
                data-codigo="${escapeHtml(a.codigo)}" data-nome="${escapeHtml(a.nome)}">
                Prescrever
              </button>
              <button type="button" class="btn-acao-principal btn-evolucao-principal btn-card-evo"
                data-codigo="${escapeHtml(a.codigo)}" data-nome="${escapeHtml(a.nome)}">
                Evolução
              </button>
              <button type="button" class="btn-mais-acoes btn-card-mais"
                data-codigo="${escapeHtml(a.codigo)}" data-nome="${escapeHtml(a.nome)}"
                title="Mais ações" aria-label="Mais ações">
                ⋯
              </button>
            </div>
          </article>
        `;
      }).join('');

      document.querySelectorAll('.btn-zap-menu').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          e.stopPropagation();
          abrirMenuZap(btn);
        });
      });
      document.querySelectorAll('.btn-copiar-cod').forEach(btn => {
        btn.addEventListener('click', () => {
          copyToClipboard(btn.dataset.cod);
        });
      });
      document.querySelectorAll('.btn-card-prescrever').forEach(btn => {
        btn.addEventListener('click', () => {
          abrirPrescricao(btn.dataset.codigo, btn.dataset.nome);
        });
      });
      document.querySelectorAll('.btn-card-evo').forEach(btn => {
        btn.addEventListener('click', () => {
          abrirEvolucao(btn.dataset.codigo, btn.dataset.nome, 'screen-coach-painel');
        });
      });
      document.querySelectorAll('.btn-card-mais').forEach(btn => {
        btn.addEventListener('click', () => {
          abrirSheetAcoes(btn.dataset.codigo, btn.dataset.nome);
        });
      });
    }
        var sheetAlunoAtual = null;
    function abrirSheetAcoes(codigo, nome) {
      sheetAlunoAtual = { codigo: codigo, nome: nome };
      document.getElementById('sheet-titulo').textContent = nome || codigo;
      document.getElementById('sheet-acoes').classList.add('on');
      document.getElementById('sheet-acoes').showModal();
    }

    let vd46Abrindo=false;
    async function vd46Abrir(codigo){
      const pin=state.coachPin;
      if(!pin||vd4Sessao||vd46Abrindo)return;
      vd46Abrindo=true;
      try{
        const r=await api({action:'vd46Espelho',operacao:'abrir',codigo,pin});
        if(state.coachPin!==pin||vd4Sessao||!document.getElementById('screen-coach-painel').classList.contains('active'))return;
        if(!r?.ok||!r.espaco)throw Error(r?.erro||'Não foi possível abrir o treino.');
        vdTreinoLimparSessao();vd4EdicoesDaVisita.clear();vd4EnviosDaVisita.clear();
        vd4Sessao={espelho:true,owner:r.espaco};
        state.aluno=r.aluno;state.prescricao=r.prescricao;state.ultimasCargas=r.ultimas||{};
        state.piramideAtiva={};vd4Progresso=r.progresso||[];
        document.getElementById('screen-aluno-plano').classList.add('vd46-coach');
        document.getElementById('btn-aluno-sair').textContent='Voltar ao painel';
        await initAlunoPlano(vd4Progresso);
        document.getElementById('plano-aluno-codigo').textContent='ESPELHO · '+r.aluno.codigo;
        renderAlunoExercicios();atualizarProgressoSessao();
        navigateTo('screen-aluno-plano');vd83Ir('vd83-treinos',true);
        vd4EnviarFila();
      }catch(e){if(vd4Sessao?.espelho)vd46Fechar();showToast(e.message,'error');}
      finally{vd46Abrindo=false;}
    }
    function vd46Fechar(){
      if(salvando||vd4EnvioAtual)return showToast('Aguarde o envio terminar.','warning');
      const filaPendente=vd4Fila(vd4Sessao.owner).length;
      if(filaPendente && !confirm('Envio pendente. Voltar ao painel? Reabra o espelho deste aluno com internet neste aparelho para terminar o envio.'))return;
      if(!filaPendente && vd4EdicoesDaVisita.size&&!confirm('Voltar ao painel com alterações ainda não salvas?'))return;
      document.getElementById('screen-aluno-plano').classList.remove('vd46-coach');
      document.getElementById('btn-aluno-sair').textContent='Sair';
      vd4LimparTela();navigateTo('screen-coach-painel');carregarNotificacoes();
    }
    document.getElementById('sheet-acoes').addEventListener('cancel', fecharSheetAcoes);
    document.getElementById('sheet-acoes').addEventListener('click', e => {
      if (e.target !== e.currentTarget) return;
      const r = e.currentTarget.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) fecharSheetAcoes();
    });
    function fecharSheetAcoes() {
      document.getElementById('sheet-acoes').classList.remove('on');
      document.getElementById('sheet-acoes').close();
      sheetAlunoAtual = null;
    }
    document.getElementById('sheet-overlay').addEventListener('click', fecharSheetAcoes);
    document.querySelectorAll('#sheet-acoes .sheet-item').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!sheetAlunoAtual) return;
        var acao = btn.dataset.acao;
        var codigo = sheetAlunoAtual.codigo;
        var nome = sheetAlunoAtual.nome;
        fecharSheetAcoes();
        setTimeout(function () {
          if(acao==='espelho')return vd46Abrir(codigo);
          if (acao === 'volume') window.abrirVolume(codigo, nome);
          else if (acao === 'comparar') window.abrirComparar(codigo, nome);
          else if (acao === 'avaliacao') abrirAvaliacao(codigo, nome);
          else if (acao === 'anamnese') abrirAnamneseTreinador(codigo, nome);
          else if (acao === 'pdf') window.baixarPdfPlano(codigo, nome);
          else if (acao === 'entrega') enviarAcessoApp(codigo, nome);
          else if (acao === 'editar') abrirEdicao(codigo);
          else if (acao === 'excluir') abrirConfirmacaoExclusao(codigo, nome);
        }, 180);
      });
    });
    function copyToClipboard(text) {
      if (!text) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
          showToast('Código copiado!', 'success');
        }).catch(() => {
          fallbackCopyText(text);
        });
      } else {
        fallbackCopyText(text);
      }
    }

    function fallbackCopyText(text) {
      const textArea = document.createElement("textarea");
      textArea.value = text;
      textArea.style.position = "fixed";
      textArea.style.left = "-999999px";
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      try {
        document.execCommand('copy');
        showToast('Código copiado!', 'success');
      } catch (err) {
        showToast('Não foi possível copiar', 'error');
      }
      document.body.removeChild(textArea);
    }

    let lastGeneratedCode = '';
    let vd951Seq=0;
    async function vd951Carregar(codigo){
      const seq=++vd951Seq, sel=document.getElementById('vd951-meta'), btn=document.getElementById('vd951-salvar'), info=document.getElementById('vd951-info');
      sel.value=''; sel.disabled=true; btn.disabled=true; document.getElementById('edit-personalizar1463').disabled=true;info.textContent='Carregando meta...';
      try{
        const r=await api({action:'metaVD951',pin:state.coachPin,codigo});
        if(seq!==vd951Seq)return;
        if(!r||!r.ok)throw Error(r&&r.erro||'Falha ao carregar meta.');
        sel.value=r.meta===null?'':String(r.meta); sel.disabled=false; btn.disabled=false;
        const modo=document.getElementById('edit-personalizar1463');modo.checked=r.modo==='personalizada';modo.disabled=false;modo.dispatchEvent(new Event('change'));
        info.textContent=r.meta===null?'Meta ainda não definida.':'Meta vigente: '+r.meta+' sessões por semana.';
      }catch(e){if(seq===vd951Seq)info.textContent=e.message||'Falha ao carregar meta.';}
    }
    document.getElementById('vd951-gerado').addEventListener('click',()=>{if(lastGeneratedCode)abrirEdicao(lastGeneratedCode);});
    document.getElementById('vd951-salvar').addEventListener('click',async()=>{
      if(!state.editingAluno)return;
      const codigo=state.editingAluno.codigo, seq=vd951Seq, sel=document.getElementById('vd951-meta'), btn=document.getElementById('vd951-salvar'), info=document.getElementById('vd951-info');
      const personalizada=document.getElementById('edit-personalizar1463').checked;
      if(personalizada&&!sel.value){showToast('Selecione uma meta de 1 a 7 sessões.','warning');return;}
      btn.disabled=true;sel.disabled=true;
      try{const r=await api({action:'metaVD951',pin:state.coachPin,codigo,salvar:true,meta:Number(sel.value),modo:personalizada?'personalizada':'automatica'});
        if(seq!==vd951Seq)return;
        if(!r||!r.ok)throw Error(r&&r.erro||'Falha ao salvar meta.');
        info.textContent='Meta vigente: '+r.meta+' sessões por semana.';showToast('Meta semanal salva!','success');
      }catch(e){if(seq===vd951Seq)showToast(e.message||'Falha ao salvar meta.','error');}
      finally{if(seq===vd951Seq){btn.disabled=false;sel.disabled=!document.getElementById('edit-personalizar1463').checked;}}
    });


    document.getElementById('form-novo-aluno').addEventListener('submit', async (e) => {
      e.preventDefault();
      const nome = document.getElementById('novo-nome').value.trim();
      const email = document.getElementById('novo-email').value.trim().toLowerCase();
      const whatsapp = document.getElementById('novo-whatsapp').value.trim();
      const objetivo = document.getElementById('novo-objetivo').value.trim();
      const nivel = document.getElementById('novo-nivel').value;
      const freq = document.getElementById('novo-freq').value;
      const status = document.getElementById('novo-status').value;
      const obs = document.getElementById('novo-obs').value.trim();
      const tipo = document.getElementById('novo-tipo').value;
      const teste463=document.getElementById('novo-teste463').checked;
      const btnCadastrar = document.getElementById('btn-submit-novo-aluno');
      btnCadastrar.disabled = true;
      btnCadastrar.textContent = 'CADASTRANDO...';
      try {
        const resp = await api({
          action: 'cadastrar',
          codigo: document.getElementById('novo-codigo').value.trim(),
          metaInicial1462: document.getElementById('novo-meta1462').value,
          metaAutomatica1463: !document.getElementById('novo-personalizar1463').checked,
          ...vd1462PerfilEnvio('novo'),
          pin: state.coachPin,
          nome, whatsapp, objetivo, nivel, freq, status, obs, tipo, email, teste463
        });
        btnCadastrar.disabled = false;
        btnCadastrar.textContent = 'CADASTRAR';
        if (resp && resp.ok) {
          const cod = resp.codigo || resp.cod || 'VD-' + Math.random().toString(36).substring(2, 6).toUpperCase();
          lastGeneratedCode = cod;
          document.getElementById('gerado-codigo-val').textContent = cod;
          state.coachAlunos.unshift({ codigo: cod, nome, whatsapp:resp.whatsapp??whatsapp, objetivo, nivel, freq, status, obs, tipo, email, teste463 });
          navigateTo('screen-aluno-gerado');
          showToast(resp.metaAviso || 'Aluno cadastrado com sucesso!', resp.metaAviso ? 'error' : 'success');
        } else {
          showToast(resp.erro || 'Falha ao cadastrar aluno', 'error');
        }
      } catch (err) {
        btnCadastrar.disabled = false;
        btnCadastrar.textContent = 'CADASTRAR';
        showToast(err.message || 'Sem conexão com a planilha', 'error');
      }
    });

    document.getElementById('btn-copiar-codigo-gerado').addEventListener('click', () => {
      copyToClipboard(lastGeneratedCode);
    });

    document.getElementById('btn-enviar-anamnese-gerado').addEventListener('click', async () => {
      if (!lastGeneratedCode) return;
      await enviarAnamneseWhatsApp(lastGeneratedCode);
    });

    document.getElementById('btn-gerado-outro').addEventListener('click', () => {
      document.getElementById('form-novo-aluno').reset();
      navigateTo('screen-novo-aluno');
    });

    document.getElementById('btn-gerado-painel').addEventListener('click', () => {
      renderCoachPainel();
      navigateTo('screen-coach-painel');
    });



var filaPrescricao = [];
var salvandoFilaPrescricao = false;
var filaIdEnvio = null;

function gerarIdEnvioPrescricao() {
  return 'LOTE_' + Date.now() + '_' +
    Math.random().toString(36).slice(2, 12);
}


function atualizarFilaPrescricao() {
  var painel = document.getElementById('painel-prescricao-lote');
  var lista = document.getElementById('lista-fila-prescricao');

  painel.style.display = filaPrescricao.length ? 'block' : 'none';

  lista.replaceChildren();

  filaPrescricao.forEach(function(item, i) {
    var linha = document.createElement('div');
    linha.style.cssText =
      'padding:12px 0;border-bottom:1px solid #333;';

    var titulo = document.createElement('div');
    titulo.style.cssText = 'font-weight:700;color:#F5F5F5;';
    titulo.textContent = (i + 1) + '. ' + item.exercicio;

    var detalhes = document.createElement('div');
    detalhes.style.cssText =
      'font-size:12px;color:#AAA;margin:5px 0;';
    detalhes.textContent =
      'Semana ' + item.semana +
      ' · Sessão ' + item.sessao +
      ' · ' + item.series + ' séries' +
      ' · ' + item.reps + ' reps' +
      ' · ' + (item.carga || '—') + ' kg' + (item.alternativas?.length ? ' · ' + item.alternativas.length + ' alternativa(s)' : '');

    var remover = document.createElement('button');
    remover.type = 'button';
    remover.className = 'btn-ghost-sm';
    remover.textContent = 'Remover';
    remover.disabled = salvandoFilaPrescricao;

remover.addEventListener('click', function() {
  filaPrescricao.splice(i, 1);
  filaIdEnvio = null;
  atualizarFilaPrescricao();
});

    linha.appendChild(titulo);
    linha.appendChild(detalhes);
    linha.appendChild(remover);
    lista.appendChild(linha);
  });

  document.getElementById('btn-salvar-fila').disabled =
    salvandoFilaPrescricao;
  document.getElementById('btn-limpar-fila').disabled =
    salvandoFilaPrescricao;
  document.getElementById('btn-adicionar-fila').disabled =
    salvandoFilaPrescricao;
}

document.getElementById('btn-adicionar-fila')
  .addEventListener('click', async function() {

    if (!state.activePrescAluno || salvandoFilaPrescricao) return;

    var campo = function(id) {
      return document.getElementById(id).value.trim();
    };

    var exercicio = campo('presc-exercicio');

    if (!exercicio) {
      showToast('Informe o exercício.', 'warning');
      return;
    }

    if (filaPrescricao.length >= 200) {
      showToast('Limite de 200 exercícios por lote.', 'warning');
      return;
    }

    let alternativas;
    try { vdValidarTec(vdTec.value,campo('presc-reps')); alternativas = vd4NovasAlternativas.ler(); }
    catch (err) { showToast(err.message,'warning'); return; }
    const novo47={
      alternativas,
      semana: Number(campo('presc-semana')),
      sessao: campo('presc-sessao'),
      exercicio: exercicio,
      series: campo('presc-series'),
      reps: campo('presc-reps'),
      carga: campo('presc-carga'),
      rpe: campo('presc-rpe'),
      descanso: campo('presc-descanso'),
      obs: vdMontarOrientacoes(campo('presc-obs'), campo('presc-como-executar'), campo('presc-dicas-treinador'))
    };
    const dono47=state.activePrescAluno;
    novo47.plano14=await vd47Pedir(novo47);
    if(novo47.plano14===false||dono47!==state.activePrescAluno)return;
    filaIdEnvio=null;filaPrescricao.push(novo47);

    vd4NovasAlternativas.limpar();
    vdLimparTec(); document.getElementById('presc-exercicio').value = '';
    document.getElementById('presc-exercicio').dispatchEvent(new Event('input'));
    document.getElementById('presc-exercicio').focus();

    atualizarFilaPrescricao();
    showToast('Exercício adicionado à fila.', 'success');
  });

document.getElementById('btn-limpar-fila')
  .addEventListener('click', function() {

    if (salvandoFilaPrescricao) return;

    if (confirm('Deseja limpar toda a fila?')) {
  filaPrescricao = [];
  filaIdEnvio = null;
  atualizarFilaPrescricao();
}
  });


 
(function(){
  var btn=document.getElementById('vd-pdf-ler');
  var confirmar=document.getElementById('vd-pdf-confirmar');
  var linhas=[];
  function status(msg){document.getElementById('vd-pdf-status').textContent=msg;}
  function normalizar(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();}
  function campo(el, nome, val, largo){
    var wrap=document.createElement('label');wrap.style.cssText='display:block;min-width:90px;flex:'+(largo?'2':'1')+';font-size:11px;color:#aaa;';wrap.textContent=nome;
    var inp=document.createElement('input');inp.type='text';inp.value=val==null?'':String(val);inp.dataset.campo=nome;
    inp.style.cssText='display:block;width:100%;box-sizing:border-box;background:#171717;color:#fff;border:1px solid #555;border-radius:5px;padding:8px;margin-top:4px;';
    wrap.appendChild(inp);el.appendChild(wrap);return inp;
  }
  function exibir(itens){
    var raiz=document.getElementById('vd-pdf-rows');raiz.replaceChildren();linhas=[];
    itens.forEach(function(item,i){
      var div=document.createElement('div');div.style.cssText='padding:10px;margin:8px 0;border:1px solid #444;border-radius:8px;';
      var titulo=document.createElement('div');titulo.style.cssText='color:#ffc93c;font-weight:bold;margin-bottom:8px;';titulo.textContent='Exercício '+(i+1);div.appendChild(titulo);
      var linha=document.createElement('div');linha.style.cssText='display:flex;gap:8px;flex-wrap:wrap;';div.appendChild(linha);
      var obj={};
      [['exercicio','Exercício',item.exercicio,true],['series','Séries',item.series,false],['reps','Reps',item.reps,false],['carga','Carga',item.carga,false],['descanso','Descanso',item.descanso,false]].forEach(function(x){obj[x[0]]=campo(linha,x[1],x[2],x[3]);});
      var obs=document.createElement('div');obs.style.marginTop='8px';div.appendChild(obs);
      var obsLabel=document.createElement('label');obsLabel.style.cssText='display:block;font-size:11px;color:#aaa;';obsLabel.textContent='Observações';
      var obsArea=document.createElement('textarea');obsArea.value=item.obs||'';obsArea.rows=4;obsArea.dataset.campo='Observações';
      obsArea.style.cssText='display:block;width:100%;min-height:104px;box-sizing:border-box;background:#171717;color:#fff;border:1px solid #555;border-radius:5px;padding:8px;margin-top:4px;line-height:1.5;resize:vertical;white-space:pre-wrap;overflow-wrap:anywhere;';
      obsLabel.appendChild(obsArea);obs.appendChild(obsLabel);obj.obs=obsArea;
      var remover=document.createElement('button');remover.type='button';remover.className='btn-ghost-sm';remover.textContent='Retirar da prévia';remover.style.marginTop='8px';remover.addEventListener('click',function(){div.remove();obj.removido=true;});div.appendChild(remover);
      raiz.appendChild(div);linhas.push(obj);
    });
    document.getElementById('vd-pdf-preview').style.display='block';
  }
  function extrair(texto){
    var ls=texto.split(/\r?\n/).map(function(x){return x.trim();}).filter(Boolean), itens=[], atual=null, emObs=false;
    function fecha(){if(atual&&atual.exercicio&&atual.series&&atual.reps)itens.push(atual);atual=null;emObs=false;}
    for(var i=0;i<ls.length;i++){
      var t=ls[i], n=normalizar(t);
      var m=n.match(/^series\s*:\s*(\d+)\s*[x×]\s*(.+)$/);
      if(m){if(!atual)continue;atual.series=m[1];atual.reps=m[2].trim();emObs=false;continue;}
      m=n.match(/^carga\s*:\s*(.*)$/);if(m){if(atual)atual.carga=m[1].replace(/\s*kg\b/i,'').trim();continue;}
      m=n.match(/^(intervalo|descanso)\s*:\s*(.*)$/);if(m){if(atual)atual.descanso=m[2].trim();continue;}
      if(/^instrucoes\s*:/.test(n)){emObs=true;continue;}
      if(/^(rotina\s*:|hipertrofia$|iniciante$|inferiores$|superiores$|treino\s+[a-z0-9]+$)/.test(n))continue;
      if(n.length<3||/^[\d\W]+$/.test(n))continue;
       
      var prox=(i+1<ls.length) && /^s[eé]ries\s*:/i.test(ls[i+1]);
      if(prox){fecha();atual={exercicio:t,series:'',reps:'',carga:'',descanso:'',obs:''};continue;}
      if(emObs&&atual){atual.obs+=(atual.obs?'\n':'')+t;}
    }
    fecha();return itens;
  }
  btn.addEventListener('click',async function(){
    var file=document.getElementById('vd-pdf-file').files[0];
    if(!file){status('Selecione um PDF.');return;}
    if(file.size>8*1024*1024){status('Limite de 8 MB por PDF.');return;}
    btn.disabled=true;document.getElementById('vd-pdf-preview').style.display='none';status('Lendo texto do PDF...');
    try{
      if(!window.pdfjsLib){
        status('Carregando leitor de PDF...');
        await new Promise(function(resolve,reject){
          var script=document.createElement('script');
          script.src='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
          var timer=setTimeout(function(){script.remove();reject(new Error('Tempo esgotado ao carregar leitor de PDF.'));},20000);
          script.onload=function(){clearTimeout(timer);window.pdfjsLib?resolve():reject(new Error('Leitor indisponível.'));};
          script.onerror=function(){clearTimeout(timer);script.remove();reject(new Error('Falha ao carregar leitor de PDF.'));};
          document.head.appendChild(script);
        });
      }
      status('Lendo texto do PDF...');
      var bytes=new Uint8Array(await file.arrayBuffer());
      var pdf=await window.pdfjsLib.getDocument({data:bytes,disableFontFace:true,disableWorker:true}).promise;
      if(pdf.numPages>30)throw new Error('Limite de 30 páginas por arquivo.');
      var partes=[];
      for(var i=1;i<=pdf.numPages;i++){
        var pg=await pdf.getPage(i), cont=await pg.getTextContent(), linhasPagina=[];
         
        cont.items.forEach(function(item){
          var y=Math.round((item.transform&&item.transform[5]||0)*2)/2;
          var grupo=linhasPagina.find(function(g){return Math.abs(g.y-y)<2.5;});
          if(!grupo){grupo={y:y,itens:[]};linhasPagina.push(grupo);}
          grupo.itens.push({x:item.transform&&item.transform[4]||0,t:item.str||''});
        });
        linhasPagina.sort(function(a,b){return b.y-a.y;});
        partes.push(linhasPagina.map(function(g){return g.itens.sort(function(a,b){return a.x-b.x;}).map(function(v){return v.t;}).join(' ').trim();}).join('\n'));
      }
      var itens=extrair(partes.join('\n'));
      if(!itens.length)throw new Error('Não identifiquei exercícios. Confirme que o PDF tem texto selecionável e usa o formato Nome / Séries / Carga / Intervalo.');
      if(itens.length>200)throw new Error('Mais de 200 exercícios identificados. Divida o PDF.');
      exibir(itens);status(itens.length+' exercícios identificados. Revise nomes, séries, repetições e observações.');
    }catch(e){status('Não foi possível ler: '+(e.message||e));}finally{btn.disabled=false;}
  });
  confirmar.addEventListener('click',async function(){
    var itens=linhas.filter(function(x){return !x.removido;}).map(function(x){var o={};Object.keys(x).forEach(function(k){if(k!=='removido')o[k]=x[k].value.trim();});return o;});
    if(!itens.length){status('Nenhum exercício na prévia.');return;}
    if(itens.some(function(x){return !x.exercicio||!/^\d+$/.test(x.series)||!x.reps})){status('Revise os nomes, séries (número inteiro) e repetições.');return;}
    if(filaPrescricao.length+itens.length>200){status('A fila excederia 200 exercícios.');return;}
    var semana=Number(document.getElementById('presc-semana').value);
    var sessao=document.getElementById('presc-sessao').value;
    var novos=itens.map(function(x){return {semana:semana,sessao:sessao,exercicio:x.exercicio,series:x.series,reps:x.reps,carga:x.carga,rpe:'',descanso:x.descanso,obs:x.obs};});
    var destino=document.getElementById('vd-pdf-destino').value;
    if(destino==='fila'){
      if(!state.activePrescAluno){status('Selecione primeiro um aluno no Painel do Treinador.');return;}
      if(!confirm('Adicionar '+novos.length+' exercícios à FILA (sem salvar ainda)?\nSemana '+semana+' / Sessão '+sessao+'\nConfira duplicidades antes de salvar.'))return;
      filaPrescricao=filaPrescricao.concat(novos);filaIdEnvio=null;atualizarFilaPrescricao();status('Exercícios adicionados à fila. Revise e use SALVAR TODOS OS EXERCÍCIOS para gravar a prescrição.');
    }else{
      var nome=prompt('Nome do modelo importado:');if(nome===null)return;nome=nome.trim();if(!nome||nome.length>100){status('Nome inválido (1 a 100 caracteres).');return;}
      if(!confirm('Salvar '+novos.length+' exercícios na BIBLIOTECA DE MODELOS como "'+nome+'"?'))return;
      confirmar.disabled=true;
      try{
        var resposta=await api({action:'salvarTemplate',pin:state.coachPin,nome:nome,tipo:'sessao',itens:novos});
        if(!resposta||!resposta.ok)throw new Error(resposta&&resposta.erro||'Falha ao salvar modelo.');
        status('Modelo salvo na biblioteca. Use VER MEUS MODELOS para conferir.');
      }catch(e){status('Erro ao salvar modelo: '+(e.message||e));}finally{confirmar.disabled=false;}
    }
  });
})();

document.getElementById('btn-criar-modelo')
  .addEventListener('click', async function() {

    if (salvandoFilaPrescricao) return;

    if (!filaPrescricao.length) {
      showToast('Adicione exercícios à fila primeiro.', 'warning');
      return;
    }

    var nome = prompt('Qual será o nome deste modelo de treino?');

    if (nome === null) return;

    nome = nome.trim();

    if (!nome) {
      showToast('Informe um nome para o modelo.', 'warning');
      return;
    }

    if (nome.length > 100) {
      showToast('Use um nome com até 100 caracteres.', 'warning');
      return;
    }

    var semanasModelo = Array.from(new Set(filaPrescricao.map(function(item) {
      return Number(item.semana);
    })));
    var sessoesModelo = Array.from(new Set(filaPrescricao.map(function(item) {
      return String(item.sessao || '').trim().toUpperCase();
    })));
    var tipoModelo = (semanasModelo.length > 1 || sessoesModelo.length > 1) ? 'programa' : 'sessao';
    if (tipoModelo === 'programa' && !confirm(
      'A fila contém várias semanas ou sessões.\nSalvar como PROGRAMA COMPLETO?\n\n' +
      'As semanas e sessões serão preservadas ao aplicar o modelo.'
    )) return;

    var botao = document.getElementById('btn-criar-modelo');
    botao.disabled = true;

    try {
      
var resposta = await api({
  action: 'salvarTemplate',
  pin: state.coachPin,
  nome: nome,
  tipo: tipoModelo,
  itens: filaPrescricao
});


      if (!resposta || !resposta.ok) {
        throw new Error(
          (resposta && resposta.erro) ||
          'Não foi possível salvar o modelo.'
        );
      }

      showToast(tipoModelo === 'programa' ? 'Programa completo salvo na biblioteca!' : 'Modelo de sessão salvo!', 'success');

    } catch (erro) {
      showToast(
        erro.message || 'Erro ao salvar modelo.',
        'error'
      );
    } finally {
      botao.disabled = false;
    }
  });


document.getElementById('btn-listar-modelos')
  .addEventListener('click', async function() {

    var lista = document.getElementById('lista-modelos-treino');
    var botao = document.getElementById('btn-listar-modelos');

    if (lista.style.display !== 'none') {
      lista.style.display = 'none';
      return;
    }

    botao.disabled = true;
    lista.style.display = 'block';
    lista.textContent = 'Carregando modelos...';

    try {
      var resposta = await api({
        action: 'listarTemplates',
        pin: state.coachPin
      });

      if (!resposta || !resposta.ok) {
        throw new Error(
          (resposta && resposta.erro) ||
          'Não foi possível carregar os modelos.'
        );
      }

      
var modelos = resposta.templates || [];


      lista.replaceChildren();

      if (!modelos.length) {
        lista.textContent = 'Nenhum modelo salvo.';
        return;
      }

      modelos.forEach(function(modelo) {
        var card = document.createElement('div');
        card.style.cssText =
          'padding:12px; margin-bottom:8px;' +
          'background:#1A1A1A; border:1px solid #333;' +
          'border-radius:10px;';

        var titulo = document.createElement('div');
        titulo.style.cssText =
          'color:#F5F5F5; font-weight:700;';
        titulo.textContent = modelo.nome;

        var detalhe = document.createElement('div');
        detalhe.style.cssText =
          'font-size:12px; color:#AAA; margin-top:5px;';
        detalhe.textContent =
          modelo.tipo === 'programa'
            ? 'Programa de treinamento'
            : 'Sessão de treino';

        
card.appendChild(titulo);
card.appendChild(detalhe);

var botaoVer = document.createElement('button');
botaoVer.type = 'button';
botaoVer.className = 'btn-ghost-sm';
botaoVer.textContent = 'VER EXERCÍCIOS';
botaoVer.style.cssText =
  'color:#FFC93C;margin-top:10px;padding-left:0;';

var painelExercicios = document.createElement('div');
painelExercicios.style.cssText =
  'display:none;margin-top:10px;border-top:1px solid #333;' +
  'padding-top:10px;';

var exercicios = Array.isArray(modelo.itens)
  ? modelo.itens
  : [];

exercicios.forEach(function(ex, indice) {
  var linha = document.createElement('div');
  linha.style.cssText =
    'padding:8px 0;border-bottom:1px solid #252525;';

  var nome = document.createElement('div');
  nome.style.cssText =
    'font-size:13px;font-weight:700;color:#F5F5F5;';
  nome.textContent =
    (indice + 1) + '. ' + (ex.exercicio || 'Exercício');

  var detalhes = document.createElement('div');
  detalhes.style.cssText =
    'font-size:12px;color:#AAA;margin-top:4px;';
  detalhes.textContent =
    'Semana ' + ex.semana +
    ' · Sessão ' + ex.sessao +
    ' · ' + ex.series + ' séries' +
    ' × ' + ex.reps + ' reps' +
    ' · ' + (ex.carga || '—') + ' kg';

  linha.appendChild(nome);
  linha.appendChild(detalhes);
  painelExercicios.appendChild(linha);
});

if (!exercicios.length) {
  painelExercicios.textContent =
    'Nenhum exercício encontrado neste modelo.';
}

botaoVer.addEventListener('click', function() {
  var aberto = painelExercicios.style.display !== 'none';

  painelExercicios.style.display = aberto ? 'none' : 'block';
  botaoVer.textContent =
    aberto ? 'VER EXERCÍCIOS' : 'OCULTAR EXERCÍCIOS';
});

card.appendChild(botaoVer);
card.appendChild(painelExercicios);

var botaoAplicar = document.createElement('button');
botaoAplicar.type = 'button';
botaoAplicar.className = 'btn-gold';
botaoAplicar.textContent = 'APLICAR AO ALUNO';
botaoAplicar.style.marginTop = '12px';

var aplicando = false;
var envioPendente = null;

botaoAplicar.addEventListener('click', async function() {
  if (aplicando || salvandoFilaPrescricao) return;

  var aluno = state.activePrescAluno;

  if (!aluno || !aluno.codigo) {
    showToast('Selecione um aluno primeiro.', 'warning');
    return;
  }

  var semana = 1;
  var sessao = 'A';

  if (modelo.tipo === 'sessao') {
    var semanaDigitada = prompt('Semana do treino:', '1');
    if (semanaDigitada === null) return;

    semana = Number(semanaDigitada);

    if (!Number.isInteger(semana) || semana < 1) {
      showToast('Informe uma semana válida.', 'warning');
      return;
    }

    var sessaoDigitada = prompt('Sessão do treino:', 'A');
    if (sessaoDigitada === null) return;

    sessao = sessaoDigitada.trim().toUpperCase();

    if (!sessao) {
      showToast('Informe a sessão.', 'warning');
      return;
    }
  }

  var chave = aluno.codigo + '|' + modelo.id +
    '|' + semana + '|' + sessao;

   
   
  var itensAplicar = (Array.isArray(modelo.itens) ? modelo.itens : []).map(function(item) {
    return {
      semana: modelo.tipo === 'sessao' ? semana : Number(item.semana),
      sessao: String(modelo.tipo === 'sessao' ? sessao : item.sessao || '').trim().toUpperCase(),
      exercicio: String(item.exercicio || '').trim()
    };
  });
  var prescricaoAtual;
  try {
    var consulta = await api({ action: 'vdPrescricaoCoachV3', codigo: aluno.codigo, pin:state.coachPin });
    if (!consulta || !consulta.ok) {
      throw new Error((consulta && consulta.erro) || 'Não foi possível consultar a prescrição atual.');
    }
    prescricaoAtual = consulta.itens || consulta.prescricao || consulta.dados || [];
    if (!Array.isArray(prescricaoAtual)) {
      throw new Error('A consulta retornou uma prescrição inválida.');
    }
  } catch (erroConsulta) {
    showToast('Aplicação cancelada: ' + (erroConsulta.message || 'falha ao verificar duplicidades.'), 'error');
    return;
  }

  function chaveExercicioVD(item) {
    return String(Number(item.semana)) + '|' +
      String(item.sessao || '').trim().toUpperCase() + '|' +
      String(item.exercicio || '').trim().toLocaleLowerCase('pt-BR').replace(/\s+/g, ' ');
  }
  var existentes = new Set(prescricaoAtual.map(chaveExercicioVD));
  var encontrados = [];
  var jaNoModelo = new Set();
  itensAplicar.forEach(function(item) {
    var chaveItem = chaveExercicioVD(item);
    if (existentes.has(chaveItem) && !jaNoModelo.has(chaveItem)) {
      encontrados.push('Semana ' + item.semana + ' · Sessão ' + item.sessao + ' · ' + item.exercicio);
      jaNoModelo.add(chaveItem);
    }
  });
  if (encontrados.length) {
    var limite = 12;
    var detalhes = encontrados.slice(0, limite).join('\n');
    if (encontrados.length > limite) detalhes += '\n... e mais ' + (encontrados.length - limite) + ' exercício(s).';
    var continuarDuplicados = confirm(
      'ATENÇÃO: EXERCÍCIOS JÁ PRESCRITOS\n\n' + detalhes +
      '\n\nEstes exercícios já existem nas mesmas semanas e sessões.' +
      '\nDeseja ADICIONAR mesmo assim?\n\nOK = adicionar | Cancelar = não alterar'
    );
    if (!continuarDuplicados) return;
  }

  var confirmado = confirm(
    'Aluno: ' + aluno.nome +
    '\nModelo: ' + modelo.nome +
    '\nExercícios: ' + modelo.itens.length +
    (modelo.tipo === 'sessao'
      ? '\nSemana: ' + semana + '\nSessão: ' + sessao
      : '\nPrograma completo') +
    '\n\nOs exercícios serão acrescentados à prescrição existente.' +
    '\n\nConfirmar aplicação?'
  );

  if (!confirmado) return;

  if (!envioPendente || envioPendente.chave !== chave) {
    envioPendente = {
      chave: chave,
      id: gerarIdEnvioPrescricao()
    };
  }

  aplicando = true;
  botaoAplicar.disabled = true;
  botaoAplicar.textContent = 'APLICANDO...';

  try {
    var resposta = await api({
      action: 'aplicarTemplate',
      pin: state.coachPin,
      codigo: aluno.codigo,
      id: modelo.id,
      semana: semana,
      sessao: sessao,
      idEnvio: envioPendente.id
    });

    if (!resposta || !resposta.ok) {
      throw new Error(
        (resposta && resposta.erro) ||
        'Não foi possível aplicar o modelo.'
      );
    }

    envioPendente = null;

    showToast(
      resposta.duplicado
        ? 'Este envio já havia sido processado.'
        : resposta.total + ' exercícios aplicados!',
      'success'
    );

    if (state.activePrescAluno &&
        state.activePrescAluno.codigo === aluno.codigo) {
      await carregarPrescricaoCoach();
    }

  } catch (erro) {
    showToast(
      erro.message || 'Erro ao aplicar modelo.',
      'error'
    );
  } finally {
    aplicando = false;
    botaoAplicar.disabled = false;
    botaoAplicar.textContent = 'APLICAR AO ALUNO';
  }
});

card.appendChild(botaoAplicar);

var botaoExcluir = document.createElement('button');
botaoExcluir.type = 'button';
botaoExcluir.className = 'btn-ghost-sm';
botaoExcluir.textContent = 'EXCLUIR MODELO';
botaoExcluir.style.cssText =
  'margin-top:10px; color:#FF7777;';

botaoExcluir.addEventListener('click', async function() {
  if (botaoExcluir.disabled || aplicando) return;

  var confirmado = confirm(
    'Deseja excluir o modelo "' + modelo.nome + '"?' +
    '\n\nEsta ação não poderá ser desfeita.' +
    '\nOs exercícios já prescritos aos alunos serão mantidos.'
  );

  if (!confirmado) return;

  botaoExcluir.disabled = true;
  botaoExcluir.textContent = 'EXCLUINDO...';

  try {
    var resposta = await api({
      action: 'excluirTemplate',
      pin: state.coachPin,
      id: modelo.id
    });

    if (!resposta || !resposta.ok) {
      throw new Error(
        (resposta && resposta.erro) ||
        'Não foi possível excluir o modelo.'
      );
    }

    card.remove();
    showToast('Modelo excluído da biblioteca.', 'success');

  } catch (erro) {
    showToast(
      erro.message || 'Erro ao excluir modelo.',
      'error'
    );

    botaoExcluir.disabled = false;
    botaoExcluir.textContent = 'EXCLUIR MODELO';
  }
});

card.appendChild(botaoExcluir);


lista.appendChild(card);

      });

    } catch (erro) {
      lista.textContent =
        erro.message || 'Erro ao carregar modelos.';
      showToast(lista.textContent, 'error');

    } finally {
      botao.disabled = false;
    }
  });

document.getElementById('btn-salvar-fila')
  .addEventListener('click', async function() {

    if (!state.activePrescAluno ||
        !filaPrescricao.length ||
        salvandoFilaPrescricao) return;

    var aluno = state.activePrescAluno;

    var resumo = filaPrescricao.map(function(item) {
      return 'Semana ' + item.semana +
        ' / Sessão ' + item.sessao +
        ' — ' + item.exercicio;
    }).join('\n');

    var confirmado = confirm(
      'Aluno: ' + aluno.nome +
      '\nCódigo: ' + aluno.codigo +
      '\n\nExercícios a acrescentar:\n\n' +
      resumo +
      '\n\nATENÇÃO: os exercícios serão acrescentados' +
      ' à prescrição existente.\n\nConfirmar?'
    );

    if (!confirmado) return;


salvandoFilaPrescricao = true;

if (!filaIdEnvio) {
  filaIdEnvio = gerarIdEnvioPrescricao();
}

atualizarFilaPrescricao();

try {


var resposta = await api({
  action: 'prescreverLote',
  pin: state.coachPin,
  codigo: aluno.codigo,
  idEnvio: filaIdEnvio,
  itens: filaPrescricao
});


      if (!resposta || !resposta.ok) {
        throw new Error(
          (resposta && resposta.erro) ||
          'Não foi possível salvar a fila.'
        );
      }

      filaPrescricao = [];

      filaPrescricao = [];
filaIdEnvio = null;

if (resposta.duplicado) {
  showToast(
    'Este lote já havia sido salvo. Nenhum exercício duplicado.',
    'success'
  );
} else {
  showToast(
    resposta.total + ' exercícios salvos!',
    'success'
  );
}

      await carregarPrescricaoCoach();

    } catch (erro) {
      showToast(
        erro.message || 'Erro ao salvar a fila.',
        'error'
      );
    } finally {
      salvandoFilaPrescricao = false;
      atualizarFilaPrescricao();
    }
  });

    const prescSemana = document.getElementById('presc-semana');
    const prescSessao = document.getElementById('presc-sessao');
    const prescExerciciosList = document.getElementById('presc-exercicios-list');
    const prescTotalPlano = document.getElementById('presc-total-plano');
    const prescSessaoCount = document.getElementById('presc-sessao-count');

    var exerciciosCache = [];
    var vdCatalogoPresc = null;

    function vdInvalidarCatalogoPresc() {
      vdCatalogoPresc = null;
      exerciciosCache = [];
      document.getElementById('lista-exercicios').replaceChildren();
      vdRenderizarSugestoesPresc();
      if (document.getElementById('screen-prescrever').classList.contains('active')) vdAtualizarPreviaPresc();
    }

    function vdRenderizarSugestoesPresc() {
      var filtro = document.getElementById('vd-il-presc').value;
      var lista = document.getElementById('vd-il-lista-presc');
      lista.innerHTML = exerciciosCache.filter(function(ex) { return vdFiltraIlustracao(ex, filtro); })
        .map(function(ex) { return '<option value="' + escapeHtml(ex.nome) + '">'; }).join('');
    }

    function vdAtualizarPreviaPresc() {
      var painel = document.getElementById('vd-il-previa-presc');
      var chave = vdNomeIlustracao(document.getElementById('presc-exercicio').value);
      var encontrados = chave ? exerciciosCache.filter(function(ex) { return vdNomeIlustracao(ex.nome) === chave; }) : [];
      painel.replaceChildren();
      painel.hidden = !encontrados.length;
      if (!encontrados.length) return;
      if (encontrados.length > 1) {
        painel.textContent = 'Há nomes duplicados no catálogo. Confira o cadastro antes de usar a prévia.';
        return;
      }
      var ex = encontrados[0];
      var url = vdIlustracaoURL(ex.ilustracao);
      if (url) painel.appendChild(vdMiniaturaIlustracao(ex.nome, url, true));
      else painel.append('Sem ilustração');
    }

    function carregarListaExercicios() {
      var pin = state.coachPin;
      if (vdCatalogoPresc && vdCatalogoPresc.pin === pin) return vdCatalogoPresc.promessa;
      vdInvalidarCatalogoPresc();
      var pedido = {pin:pin};
      vdCatalogoPresc = pedido;
      pedido.promessa = api({action:'listarExercicios', pin:pin, _vdBackground:true}).then(function(resp) {
        if (vdCatalogoPresc !== pedido || state.coachPin !== pin) return;
        if (!resp || !resp.ok) { vdCatalogoPresc = null; return; }
        exerciciosCache = resp.exercicios || [];
        document.getElementById('lista-exercicios').innerHTML = exerciciosCache.map(function(ex) {
          return '<option value="' + escapeHtml(ex.nome) + '">';
        }).join('');
        vdRenderizarSugestoesPresc();
        if (document.getElementById('screen-prescrever').classList.contains('active')) vdAtualizarPreviaPresc();
      }).catch(function(err) {
        if (vdCatalogoPresc === pedido) vdCatalogoPresc = null;
        console.warn('carregarListaExercicios falhou:', err);
      });
      return pedido.promessa;
    }

    document.getElementById('vd-il-presc').addEventListener('change', vdRenderizarSugestoesPresc);

    async function abrirPrescricao(codigo, nome) { vdLimparTec();
      if (salvandoFilaPrescricao) {
  showToast('Aguarde o salvamento da fila.', 'warning');
  return;
}

filaPrescricao = [];
filaIdEnvio = null;
atualizarFilaPrescricao();
state.activePrescAluno = { codigo, nome };
      state.activePrescList=[]; renderPrescricaoSessao();
      carregarListaExercicios();
      if (!catalogoCache.length) {
        api({ action: 'listarCatalogo', pin: state.coachPin }).then(function (r) {
          if (r && r.ok) catalogoCache = r.itens || [];
        }).catch(function () {});
      }
      document.getElementById('presc-aluno-nome').textContent = nome;
      document.getElementById('presc-aluno-codigo').textContent = codigo;
      vd4NovasAlternativas.limpar();
      navigateTo('screen-prescrever');
      vdAtualizarPreviaPresc();
      await carregarPrescricaoCoach();
    }

    document.getElementById('btn-coach-ver-evolucao').addEventListener('click', () => {
      if (!state.activePrescAluno) return;
      abrirEvolucao(state.activePrescAluno.codigo, state.activePrescAluno.nome, 'screen-prescrever');
    });

     
    async function abrirVersoesPrescricaoVD() {
      if (!state.activePrescAluno) return;
      try {
        const r = await api({action:'versoesPrescricao', pin:state.coachPin, codigo:state.activePrescAluno.codigo});
        if (!r || !r.ok) { showToast((r && r.erro) || 'Nao foi possivel consultar versoes.', 'error'); return; }
        const versoes = r.versoes || [];
        const old = document.getElementById('vd-versoes-overlay');
        if (old) old.remove();
        const overlay = document.createElement('div');
        overlay.id = 'vd-versoes-overlay';
        overlay.style.cssText = 'position:fixed;inset:0;z-index:9998;background:rgba(0,0,0,.9);padding:18px;overflow-y:auto';
        const itensHtml = versoes.map((v,idx) => '<details style="border:1px solid #333;border-radius:12px;padding:12px;margin:10px 0">' +
          '<summary style="cursor:pointer;color:#FFC93C;font-weight:700">Versao '+(versoes.length-idx)+' · '+escapeHtml(v.data)+' · '+v.total+' exercicios</summary>'+
          '<div style="color:#aaa;font-size:12px;margin:8px 0">'+escapeHtml(v.motivo)+'</div>'+
          (v.itens||[]).map(it => '<div style="padding:9px 0;border-top:1px solid #292929;font-size:13px">'+
            '<strong>'+escapeHtml(it.exercicio)+'</strong><div style="color:#bbb">Semana '+escapeHtml(String(it.semana))+' · '+escapeHtml(String(it.sessao))+
            ' · '+escapeHtml(String(it.series))+' series · '+escapeHtml(String(it.reps))+' reps · '+escapeHtml(String(it.carga))+' kg</div></div>').join('')+
          '</details>').join('');
        overlay.innerHTML = '<div style="max-width:540px;margin:auto;background:#121212;border:1px solid #444;border-radius:16px;padding:18px;color:#fff">'+
          '<button id="vd-fechar-versoes" style="float:right;background:#FFC93C;color:#000;border:0;padding:9px 14px;border-radius:9px;font-weight:700">Fechar</button>'+
          '<h3 style="color:#FFC93C;margin:0 0 8px">Versoes das prescricoes</h3>'+
          '<p style="font-size:12px;color:#aaa">Copias salvas antes de alteracoes feitas a partir da versao 6.66. Somente leitura.</p>'+
          (versoes.length ? itensHtml : '<p>Nenhuma versao arquivada ainda. As proximas alteracoes serao registradas.</p>')+'</div>';
        document.body.appendChild(overlay);
        document.getElementById('vd-fechar-versoes').onclick = () => overlay.remove();
      } catch(e) { showToast(e.message || 'Erro ao consultar versoes.', 'error'); }
    }
    (function instalarBotaoVersoesVD() {
      const btnEvo = document.getElementById('btn-coach-ver-evolucao');
      if (!btnEvo || document.getElementById('btn-coach-versoes-vd')) return;
      const btn = document.createElement('button');
      btn.id = 'btn-coach-versoes-vd';
      btn.type = 'button';
      btn.className = 'btn-outline-gold';
      btn.style.marginTop = '10px';
      btn.textContent = 'Consultar versoes anteriores';
      btn.onclick = abrirVersoesPrescricaoVD;
      btnEvo.insertAdjacentElement('afterend', btn);
    })();

    async function carregarPrescricaoCoach() {
      if (!state.activePrescAluno) return;
      try {
        const alunoPedido = state.activePrescAluno;
        const resp = await api({ action: 'vdPrescricaoCoachV3', pin:state.coachPin, codigo: alunoPedido.codigo });
        if(state.activePrescAluno !== alunoPedido) return;
        if (resp && resp.ok) {
          state.activePrescList = Array.isArray(resp.itens || resp.prescricao || resp.dados) ? (resp.itens || resp.prescricao || resp.dados) : [];
          renderPrescricaoSessao();
        } else {
          state.activePrescList = [];
          renderPrescricaoSessao();
        }
      } catch (err) {
        showToast(err.message || 'Sem conexão com a planilha', 'error');
        renderPrescricaoSessao();
      }
    }

    function vd44Letras(lista,sem) {
      const itens=lista.filter(x=>Number(x.semana)===Number(sem));
      const letras=[...new Set(itens.map(x=>String(x.sessao||'').trim().toUpperCase()).filter(Boolean))].sort();
      const pref=itens.find(x=>x.sequenciaVD);
      return pref?[...new Set([...pref.sequenciaVD].filter(x=>letras.includes(x)).concat(letras))]:letras;
    }
    function vd44LetraExibida(lista, semana, sessao) {
      const letra = String(sessao || '').trim().toUpperCase();
      if (!/^[A-G]$/.test(letra) ||
          !lista.some(item => Number(item.semana) === Number(semana) && item.sequenciaVD)) return letra;
      const codigos = [...new Set(vd44Letras(lista, semana).filter(c => /^[A-G]$/.test(c)).concat([... 'ABCDEFG']))];
      return 'ABCDEFG'.charAt(codigos.indexOf(letra)) || letra;
    }
    function vd44LetraAluno(semana, sessao) {
      return vd44LetraExibida(state.prescricao, semana, sessao);
    }
    function vd44LetraTreinador(semana, sessao) {
      return vd44LetraExibida(state.activePrescList, semana, sessao);
    }
    function vd44Pendente(sem,ignorar) {
      if(!state.prescricao.some(x=>Number(x.semana)===sem && x.sequenciaVD))return null;
      const letra=sessoesDaSemana(sem).find(x=>x!==ignorar && !sessoesConcluidasAluno[sem+'|'+x]);
      return letra?{semana:sem,sessao:letra}:null;
    }
    function vd44Painel(){
      const box=document.getElementById('vd44box'), aluno=state.activePrescAluno, sem=Number(prescSemana.value);
      const original=vd44Letras(state.activePrescList,sem), ordem=original.slice(), atual=prescSessao.value;
      const opcoes=[...prescSessao.options];
      const seq=state.activePrescList.some(x=>Number(x.semana)===sem && x.sequenciaVD)?ordem:[];
      for(const letra of new Set(seq.concat(opcoes.map(o=>o.value).sort()))){
        const op = opcoes.find(o => o.value === letra);
        if (op) {
          op.textContent = 'Sessão ' + vd44LetraTreinador(sem, letra);
          prescSessao.append(op);
        }
      }
      prescSessao.value=atual;
      box.replaceChildren();
      if(!aluno||ordem.length<2||ordem.some(x=>!/^[A-G]$/.test(x)))return;
      const abrir=document.createElement('button');
      abrir.type='button'; abrir.className='btn-outline-gold';
      abrir.textContent='Ordenar sessões';
      box.append(abrir);
      abrir.onclick=()=>{
        const form=document.createElement('div');
        box.replaceChildren(form);
        const titulo=document.createElement('strong');
        titulo.textContent='Ordem das sessões · Semana '+sem;
        const info=document.createElement('p');info.textContent='Use as setas para mover os treinos. A letra acompanha a posição.';
        const lista=document.createElement('div'), barra=document.createElement('div');
        barra.className='vd44barra';form.append(titulo,info,lista,barra);
        function botao(parent,label,fn){
          const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;parent.append(b);return b;
        }
        botao(barra,'Cancelar',()=>box.replaceChildren(abrir));
        botao(barra,'Restaurar ordem original',()=>{ordem.sort();desenhar();});
        const salvar=botao(barra,'Salvar ordem',async()=>{
          if(!form.isConnected||aluno!==state.activePrescAluno||sem!==Number(prescSemana.value))return;
          form.querySelectorAll('button').forEach(b=>b.disabled=true);
          try{
            const r=await api({action:'vd44SalvarOrdem',pin:state.coachPin,codigo:aluno.codigo,semana:sem,anterior:original.join(''),ordem:ordem.join('')});
            if(!r||!r.ok)throw Error(r?.erro||'Não foi possível confirmar a ordem.');
            if(state.activePrescAluno!==aluno)return;
            state.activePrescList.filter(x=>Number(x.semana)===sem).forEach(x=>x.sequenciaVD=r.ordem===[...ordem].sort().join('')?'':r.ordem);
            if(sem===Number(prescSemana.value))vd44Painel();
            showToast('Ordem salva na semana '+sem,'success');
          }catch(e){
            if(form.isConnected){barra.querySelectorAll('button').forEach(b=>b.disabled=false);desenhar();}
            showToast(e.message||'Confira a conexão e recarregue a prescrição.','error');
          }
        });
        function desenhar(){
          lista.replaceChildren();
          ordem.forEach((letra,i)=>{
            const row=document.createElement('div');row.className='vd44row';
            const label = document.createElement('span');
            const antes = vd44LetraTreinador(sem, letra);
            const depois = ordem.join('') === [...ordem].sort().join('') ? letra : 'ABCDEFG'.charAt(i);
            const primeiro = state.activePrescList.find(item => Number(item.semana) === sem && String(item.sessao).trim().toUpperCase() === letra);
            label.textContent = 'Sessão ' + depois + (antes !== depois ? ' (era ' + antes + ')' : '') +
              (primeiro && primeiro.exercicio ? ' · ' + primeiro.exercicio : '');
            row.append(label);
            for(const d of [-1,1]){
              const j=i+d;
              const b=botao(row,d<0?'↑':'↓',()=>{
                [ordem[i],ordem[j]]=[ordem[j],ordem[i]];desenhar();
                const buttons=lista.children[j].querySelectorAll('button');
                (buttons[d<0?0:1].disabled?buttons[d<0?1:0]:buttons[d<0?0:1]).focus();
              });
              b.disabled=j<0||j>=ordem.length;
              b.setAttribute('aria-label',(d<0?'Subir':'Descer')+' sessão '+depois);
            }
            lista.append(row);
          });
          salvar.disabled=original.join('')===ordem.join('');
        }
        desenhar();
      };
    }
    function renderPrescricaoSessao() {
      vd44Painel();
      const sem = Number(prescSemana.value);
      const ses = prescSessao.value.trim().toUpperCase();
      const filtered = state.activePrescList.filter(item =>
        Number(item.semana) === sem && String(item.sessao).trim().toUpperCase() === ses
      );
      prescSessaoCount.textContent = `${filtered.length} ite${filtered.length === 1 ? 'm' : 'ns'}`;
      prescTotalPlano.textContent = `Total no plano: ${state.activePrescList.length} exercícios`;
      if (filtered.length === 0) {
        prescExerciciosList.innerHTML = `
          <div class="vd-card" style="text-align: center; color: #9A9A9A; padding: 24px 16px;">
            Nenhum exercício prescrito nesta sessão.
          </div>
        `;
        return;
      }
      const semVideo = filtered.filter(item => !item.video || String(item.video).trim() === '');
      const alertaSemVideo = semVideo.length > 0
        ? `<div style="margin-bottom: 10px; padding: 10px 12px; border-radius: 10px; background: rgba(255,201,60,0.1); border: 1px solid rgba(255,201,60,0.35); font-size: 12px; color: #FFC93C; line-height: 1.5;">
             ⚠️ <strong>${semVideo.length} ${semVideo.length === 1 ? 'exercício sem vídeo' : 'exercícios sem vídeo'}:</strong>
             ${semVideo.map(i => escapeHtml(i.exercicio || 'Exercício')).join(', ')}
           </div>`
        : '';
      prescExerciciosList.innerHTML = alertaSemVideo + `<div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-bottom:10px"><label style="font-size:13px"><input type="checkbox" id="vd-lote-todos" style="accent-color:#FFC93C"> Selecionar todos</label><button type="button" id="vd-lote-excluir" class="btn-ghost-sm" style="color:#FF6B6B" disabled>Excluir selecionados (0)</button></div>` + filtered.map((item, idx) => {
        const cargaTxt = item.carga ? `${item.carga} kg` : '—';
        const tag47=/^\[Grupo ([A-Z0-9]{1,8})\]/.exec(vdSepararTec(item.obs).texto);
        const repsTxt = item.plano14 ? item.plano14.length+" séries personalizadas" : `${item.series || '—'}×${item.reps || '—'} · ${cargaTxt}`;
        return `
          <div class="vd-card" style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; padding: 12px 14px;">
            <div style="display: flex; align-items: center; gap: 12px; flex: 1; overflow: hidden;">
              <input type="checkbox" class="vd-lote-item" data-index="${idx}" aria-label="Selecionar exercício ${idx+1}" style="accent-color:#FFC93C;width:18px;height:18px;flex-shrink:0"><span style="font-weight: 700; color: #FFC93C; font-size: 14px; min-width: 18px;">${idx + 1}</span>
              <div style="overflow: hidden;">
                <div style="font-weight: 700; font-size: 14px; color: #F5F5F5; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                  ${escapeHtml(item.exercicio || 'Exercício')}
                </div>
                <div style="font-size: 12px; color: #9A9A9A; margin-top: 2px;">
                  ${escapeHtml(repsTxt)}${tag47?' · Grupo '+tag47[1]:''}${!item.plano14&&vd47Modos.includes(vdSepararTec(item.obs).nome)?' · Configurar séries':''}${vdSepararTec(item.obs).nome ? ' · '+escapeHtml(vdSepararTec(item.obs).nome) : ''}${item.alternativas?.length ? ' · ' + item.alternativas.length + ' alternativa(s)' : ''}
                </div>
              </div>
            </div>
            <button type="button" class="v14btn14" style="flex-shrink:0;margin-right:4px" title="Personalizar séries do exercício principal" data-v14="${idx}">${item.plano14?"✓ ":""}Séries</button><button type="button" class="btn-icon-circle btn-editar-presc-vd" data-index="${idx}" title="Editar exercício" aria-label="Editar exercício" style="flex-shrink:0;color:#FFC93C;margin-right:6px;">✎</button>
            <button type="button" class="btn-icon-circle btn-remover-exercicio"
              data-index="${idx}" title="Remover exercício" aria-label="Remover exercício"
              style="width: 28px; height: 28px; font-size: 13px; color: #FF6B6B; border-color: rgba(255,107,107,0.3); background: rgba(255,107,107,0.1);">
              ✕
            </button>
          </div>
        `;
      }).join('');
      prescExerciciosList.querySelectorAll('[data-v14]').forEach(b=>b.onclick=()=>editarSessaoLoteVD([filtered[+b.dataset.v14]],true));
      const checks=Array.from(prescExerciciosList.querySelectorAll('.vd-lote-item')), todos=document.getElementById('vd-lote-todos'), excluir=document.getElementById('vd-lote-excluir'), aluno=state.activePrescAluno;
      const atualizarLote=()=>{const n=checks.filter(c=>c.checked).length;todos.checked=n===checks.length;todos.indeterminate=n>0&&n<checks.length;excluir.disabled=!n;excluir.textContent=`Excluir selecionados (${n})`;};
      checks.forEach(c=>c.onchange=atualizarLote);todos.onchange=()=>{checks.forEach(c=>c.checked=todos.checked);atualizarLote();};
      excluir.onclick=async()=>{const itens=checks.filter(c=>c.checked).map(c=>filtered[Number(c.dataset.index)]);if(!itens.length||!aluno||state.activePrescAluno!==aluno)return;if(!confirm(`Excluir ${itens.length} exercício(s) de ${aluno.nome}, semana ${sem}, sessão ${ses}?`))return;const controls=Array.from(prescExerciciosList.querySelectorAll('button,input'));controls.forEach(c=>c.disabled=true);try{const r=await api({action:'vdRemoverLote',pin:state.coachPin,codigo:aluno.codigo,semana:sem,sessao:ses,itens,confirmado:true});if(!r||!r.ok)throw Error(r?.erro||'Falha na exclusão');showToast(`${r.total} exercícios removidos`,'success');if(state.activePrescAluno===aluno)await carregarPrescricaoCoach();}catch(e){showToast(e.message,'error');if(state.activePrescAluno===aluno)await carregarPrescricaoCoach();}finally{controls.forEach(c=>c.disabled=false);atualizarLote();}};
      const editLote=document.createElement('button');editLote.type='button';editLote.className='btn-outline-gold';editLote.style.marginBottom='10px';editLote.textContent='Editar sessão em lote';editLote.onclick=()=>editarSessaoLoteVD(filtered);prescExerciciosList.prepend(editLote);
      prescExerciciosList.querySelectorAll('.btn-editar-presc-vd').forEach(btn => btn.onclick = () => editarPrescVD(filtered[Number(btn.dataset.index)]));
      prescExerciciosList.querySelectorAll('.btn-remover-exercicio').forEach(btn => {
        btn.onclick = () => removerExercicio(filtered[Number(btn.dataset.index)], aluno, sem, ses);
      });
    }

    function editarPrescVD(item) { if(item) editarSessaoLoteVD([item]); }
    function editarSessaoLoteVD(items,abrirSeries=false) {
      if(!items.length||!state.activePrescAluno||document.getElementById('vd-edit-presc'))return;
      const aluno=state.activePrescAluno, semana=Number(items[0].semana), sessao=String(items[0].sessao).trim().toUpperCase();
      const snapshot=state.activePrescList.filter(x=>String(x.sessao).trim().toUpperCase()===sessao).map(x=>({...x}));
      const overlay=document.createElement('div');overlay.id='vd-edit-presc';overlay.className='conclusao-overlay on';
      const form=document.createElement('form');form.className='conclusao-card';form.style.cssText='width:100%;max-width:1100px;max-height:90vh;overflow:auto';overlay.append(form);
      const title=document.createElement('h3');title.textContent='Editar '+(items.length===1?'exercício':'sessão em lote')+' · Semana '+semana+' / '+sessao;form.append(title);
      const grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:10px';form.append(grid);
      const keys=[['exercicio','Exercício'],['ordem','Ordem'],['series','Séries'],['reps','Repetições'],['carga','Carga (kg)'],['rpe','RPE'],['descanso','Descanso'],['obs','Observações']];
      const editors=items.map(item=>{const card=document.createElement('div');card.className='vd-card';card.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:10px;margin:0';grid.append(card);const fields={};keys.forEach(([k,label])=>{const l=document.createElement('label');if(k==='exercicio'||k==='obs')l.style.gridColumn='1 / -1';const c=document.createElement('span');c.className='form-label';c.textContent=label;const input=document.createElement(k==='obs'?'textarea':'input');input.className='vd-input';input.style.padding='7px';input.value=item[k]??'';input.required=['exercicio','ordem','series','reps'].includes(k);l.append(c,input);card.append(l);fields[k]=input;});const alternativas = vd4EditorAlternativas(item.alternativas || [],()=>fields.exercicio.value);card.append(alternativas.painel);const info=vdSepararTec(item.obs);
 fields.obs.value=info.texto;
 const tec=vdTec.cloneNode(true);tec.removeAttribute('id');tec.value=info.nome;
 const wrap=document.createElement('label');wrap.className='form-label';wrap.style.gridColumn='1/-1';wrap.append('Técnica de treino',tec);card.insertBefore(wrap,fields.obs.parentNode);
 const edit={item,fields,alternativas,tec};
 const box=document.createElement('div');box.style.gridColumn='1/-1';
 const btn=document.createElement('button'), resumo=document.createElement('small');
 btn.type='button';btn.className='btn-outline-gold';btn.textContent='Personalizar séries';
 resumo.style.cssText='display:block;margin:5px 0;color:#edc56f';
 const escolha=document.createElement('label'),tipos=document.createElement('input');
 tipos.type='checkbox';escolha.hidden=true;escolha.append(tipos,' Aplicar só os tipos de série, mantendo os valores de cada semana');
 edit.tipos=tipos;box.append(btn,resumo,escolha);card.insertBefore(box,fields.obs.parentNode);
 function mostrar(){
  const plano=edit.aplicar?edit.plano:item.plano14;
  resumo.textContent=plano? v14tipos.map((t,i)=>[plano.filter(s=>s.t===i).length,t]).filter(a=>a[0]).map(a=>a.join(' × ')).join(' · '):'Prescrição geral';
  if(edit.aplicar)resumo.textContent+=' · Aplicar às semanas marcadas';
 }
 mostrar();
 edit.abrir=btn.onclick=async()=>{
  const n=Number(fields.series.value);
  if(!Number.isInteger(n)||n<1||n>100){fields.series.focus();return showToast('Informe de 1 a 100 séries.','warning')}
  const obs=vdJuntarTec(tec.value,fields.obs.value);
  const dados={...item,...Object.fromEntries(keys.map(([k])=>[k,fields[k].value])),obs,series:n,carga:String(fields.carga.value).replace(',','.')};
  const modelo=edit.aplicar?edit.plano:item.plano14;
  if(modelo && (edit.aplicar?edit.modo:info.nome)===tec.value){
    dados.plano14=Array.from({length:n},(_,i)=>modelo[i]||modelo[modelo.length-1]);
  }else dados.plano14=null;
  const plano=await new Promise(resolve=>v14editar(dados,resolve));
  if(plano===false)return;
  escolha.hidden=!plano;tipos.checked=false;edit.aplicar=true;edit.plano=plano;edit.modo=tec.value;mostrar();
  resumo.scrollIntoView({block:'nearest'});
 };
 return edit;});
      const list=document.createElement('datalist');list.id='vd-edit-lote-nomes';form.append(list);editors.forEach(e=>e.fields.exercicio.setAttribute('list',list.id));carregarListaExercicios().then(()=>{if(!overlay.isConnected)return;exerciciosCache.forEach(x=>{const o=document.createElement('option');o.value=x.nome;list.append(o);});});
      const caption=document.createElement('p');caption.textContent='Nas semanas selecionadas: atualizar exercícios existentes e incluir os ausentes ao final da sessão. Somente campos alterados serão replicados nos existentes.';form.append(caption);
      const weeks=document.createElement('div');weeks.style.cssText='display:flex;flex-wrap:wrap;gap:12px';form.append(weeks);const checks=[];
      Array.from({length:9},(_,i)=>i+1).forEach(w=>{const l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.checked=w===semana;c.value=w;l.append(c,document.createTextNode(' Semana '+w));weeks.append(l);checks.push(c);});
      const actions=document.createElement('div');actions.style.cssText='position:static;background:#121212;padding:10px 0;display:flex;gap:8px;flex-wrap:wrap';form.append(actions);
      function button(label,fn){const b=document.createElement('button');b.type='button';b.className='btn-ghost-sm';b.textContent=label;b.onclick=fn;actions.append(b);return b;}
      button('Todas',()=>{let n=0;checks.forEach(c=>c.checked=!c.disabled&&n++<40);});button('Da atual em diante',()=>checks.forEach(c=>c.checked=Number(c.value)>=semana));button('Somente atual',()=>checks.forEach(c=>c.checked=Number(c.value)===semana));button('Cancelar',()=>overlay.remove());
      const save=document.createElement('button');save.type='submit';save.className='btn-gold';save.textContent='Salvar todas as alterações';actions.append(save);
      const norm=v=>String(v??'').trim();form.onsubmit=async ev=>{ev.preventDefault();if(state.activePrescAluno!==aluno)return;const selected=checks.filter(c=>c.checked).map(c=>Number(c.value));if(!selected.length)return showToast('Selecione as semanas.','error');const lote=[],missing=[];
      const assinaturaAlternativas = lista => JSON.stringify((lista || []).map(a =>
        ['id','exercicio','series','reps','carga','rpe','descanso','metodo','obs'].map(k => norm(a[k]))));
      const preview = [];
      try {
      for(const e of editors){const patch={};
        if(e.aplicar){
          if(e.plano && (e.modo!==e.tec.value||e.plano.length!==Number(e.fields.series.value)))throw Error('Reabra Personalizar séries para conferir a técnica e a quantidade.');
          patch.plano14=e.plano;
          if(e.plano)patch.series=e.plano.length;
          preview.push(e.item.exercicio+(e.tipos.checked?' · Somente tipos de série. Dados gerais editados também serão aplicados.':e.plano?' · Substituir o modelo completo, inclusive cargas, repetições e descansos.':' · Remover a personalização das séries.'));
        }
        const alternativas = e.alternativas.ler();
        if (assinaturaAlternativas(alternativas) !== assinaturaAlternativas(e.item.alternativas)) {
          patch.alternativas = alternativas;
          preview.push(e.item.exercicio + ' · ' + alternativas.length + ' alternativa(s)');
        }keys.forEach(([k])=>{if(k!=='obs' && norm(e.fields[k].value)!==norm(e.item[k]))patch[k]=norm(e.fields[k].value);});for(const w of selected){const matches=snapshot.filter(x=>Number(x.semana)===w&&norm(x.exercicio).toLowerCase()===norm(e.item.exercicio).toLowerCase());if(matches.length>1){missing.push(e.item.exercicio+' / semana '+w);continue;}const base=matches[0]||e.item;
 let nota=vdCombinarTec(e.item.obs,base.obs,e.tec.value,e.fields.obs.value);
 if(e.aplicar && e.plano && vdSepararTec(nota).nome!==e.modo)throw Error('Técnica diferente na semana '+w+'. Edite essa semana separadamente.');
 delete patch.obs;
 if(nota!==norm(base.obs))patch.obs=nota;
 if(e.aplicar){
   patch.alterarPlano483=true;
   if(e.tipos.checked){
     const n=Number(e.fields.series.value);
     if((base.plano14&&base.plano14.length!==n)||(!base.plano14&&Number(base.series)!==n&&Number(e.item.series)===n))throw Error('Semana '+w+' com outro número de séries. Confira o modelo completo.');
     const baseDados={...base,...patch};
     const valores=base.plano14||vd47Simples({...baseDados,obs:nota},null);
     if(!valores||valores.length!==n||valores.some(s=>!/^\d+$/.test(String(s.r))||!s.p))throw Error('Confira repetições e descanso da semana '+w+' ou use o modelo completo.');
     patch.plano14=valores.map((s,i)=>({...s,r:Number(s.r),t:e.plano[i].t}));
   }
 }
 if(e.tec.value!==vdSepararTec(e.item.obs).nome || patch.reps!==undefined)vdValidarTec(vdSepararTec(nota).nome,patch.reps??base.reps);
 if(!matches.length){lote.push({semana:w,incluir:true,origemSemana:semana,original:e.item,novo:{...e.item,...patch}});continue;}if(!Object.keys(patch).length)continue;const original=matches[0];lote.push({semana:w,original,novo:{...original,...patch}});}}
      } catch (err) { showToast(err.message,'warning'); return; }
      if(missing.length)return showToast('Correspondência ausente ou ambígua: '+missing.join('; '),'error');if(!lote.length)return showToast('Nenhuma alteração.','warning');if(!confirm('Confirmar '+lote.filter(x=>!x.incluir).length+' atualizações e '+lote.filter(x=>x.incluir).length+' inclusões nas semanas '+selected.join(', ')+'?'+(preview.length?'\n\n'+preview.join('\n'):'')))return;const controls=[...form.querySelectorAll('input,textarea,button,select')].filter(c=>!c.disabled);controls.forEach(c=>c.disabled=true);try{const r=await api({action:'editarPrescLoteVD',pin:state.coachPin,codigo:aluno.codigo,sessao,itens:lote,series483:true});if(!r?.ok)throw Error(r?.erro||'Falha ao salvar');overlay.remove();showToast(r.atualizados+' atualizados e '+r.incluidos+' incluídos!','success');if(state.activePrescAluno===aluno)await carregarPrescricaoCoach();}catch(err){showToast(err.message,'error');}finally{controls.forEach(c=>c.disabled=false);}};document.body.append(overlay);if(abrirSeries===true)editors[0].abrir();
    }

    prescSemana.addEventListener('change', renderPrescricaoSessao);
    prescSessao.addEventListener('change', renderPrescricaoSessao);

    document.getElementById('presc-exercicio').addEventListener('input', function () {
      vdAtualizarPreviaPresc();
      var status = document.getElementById('presc-exercicio-status');
      if (!status) return;
      var digitado = String(this.value || '').trim().toLowerCase();

      if (!digitado) {
        status.style.display = 'none';
        return;
      }

      if (!exerciciosCache.length) {
        status.style.display = 'none';
        return;
      }

      var exato = exerciciosCache.find(function (ex) {
        return ex.nome.toLowerCase() === digitado;
      });

      if (exato) {
        status.style.display = 'block';
        status.style.color = exato.temVideo ? '#3DDC84' : '#FFC93C';
        status.textContent = exato.temVideo
          ? '✓ Exercício cadastrado com vídeo'
          : '⚠ Exercício cadastrado, mas sem vídeo';
        return;
      }

      var parecidos = exerciciosCache.filter(function (ex) {
        return ex.nome.toLowerCase().indexOf(digitado) !== -1;
      });

      if (parecidos.length) {
        status.style.display = 'block';
        status.style.color = '#FF9F1C';
        status.textContent = 'Não encontrado exato. Parecidos: ' +
          parecidos.slice(0, 3).map(function (ex) { return ex.nome; }).join(' · ');
        return;
      }

      status.style.display = 'block';
      status.style.color = '#FF6B6B';
      status.textContent = '✕ Não cadastrado. O vídeo não aparecerá para o aluno.';
    });
    const vd4NovasAlternativas = vd4EditorAlternativas([],()=>document.getElementById('presc-exercicio').value);
    document.getElementById('form-add-exercicio').append(vd4NovasAlternativas.painel);
    document.getElementById('form-add-exercicio').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!state.activePrescAluno) return;
      const exercicioInput = document.getElementById('presc-exercicio');
      const exercicio = exercicioInput.value.trim();
      const series = document.getElementById('presc-series').value.trim();
      const reps = document.getElementById('presc-reps').value.trim();
      const carga = document.getElementById('presc-carga').value.trim();
      const rpe = document.getElementById('presc-rpe').value.trim();
      const descanso = document.getElementById('presc-descanso').value.trim();
      try { vdValidarTec(vdTec.value,reps); } catch(err){showToast(err.message,'warning');return;}
      const obs = vdMontarOrientacoes(document.getElementById('presc-obs').value.trim(), document.getElementById('presc-como-executar').value.trim(), document.getElementById('presc-dicas-treinador').value.trim());
      const semana = prescSemana.value;
      const sessao = prescSessao.value;
      const dono47=state.activePrescAluno;
      const plano14=await vd47Pedir({exercicio,series,reps,carga,descanso,obs});
      if(plano14===false||dono47!==state.activePrescAluno)return;
      const envio47=e.currentTarget||document.getElementById('form-add-exercicio');
      if(envio47.dataset.gravando47)return;
      envio47.dataset.gravando47='1';
      try {
        const resp = await api({
          action: 'prescrever',plano14,
          pin: state.coachPin,
          codigo: state.activePrescAluno.codigo,
          semana, sessao, exercicio, series, reps, carga, rpe, descanso, obs, alternativas:vd4NovasAlternativas.ler()
        });
        if (resp?.ok === true) {
          vd4NovasAlternativas.limpar();
          vdLimparTec(); exercicioInput.value = '';
          exercicioInput.dispatchEvent(new Event('input'));
          exercicioInput.focus();
          showToast('Exercício adicionado!', 'success');
          await carregarPrescricaoCoach();
        } else {
          showToast(resp.erro || 'Erro ao prescrever exercício', 'error');
        }
      } catch (err) {
        showToast(err.message || 'Sem conexão com a planilha', 'error');
      } finally { delete envio47.dataset.gravando47; }
    });

    async function removerExercicio(item, aluno, semana, sessao) {
      if (!item || !aluno || state.activePrescAluno !== aluno || Number(prescSemana.value)!==semana || prescSessao.value.trim().toUpperCase()!==sessao) return;
      if (!confirm(`Excluir ${item.exercicio} da semana ${semana}, sessão ${sessao}?`)) return;
      const controls=Array.from(prescExerciciosList.querySelectorAll('button,input'));
      controls.forEach(c=>c.disabled=true);
      try {
        const resp=await api({action:'vdRemoverLote',pin:state.coachPin,codigo:aluno.codigo,semana,sessao,itens:[item],confirmado:true});
        if (!resp || !resp.ok) throw Error(resp?.erro || 'Falha ao remover item');
        showToast('Exercício removido','success');
      } catch(err) { showToast(err.message || 'Falha ao remover item','error'); }
      finally {
        if(state.activePrescAluno===aluno) await carregarPrescricaoCoach();
        controls.forEach(c=>c.disabled=false);
      }
    }

    function abrirConfirmacaoExclusao(codigo, nome) {
      fecharModalExclusao();

      var html = '<div id="modal-exclusao-overlay" ' +
        'style="position: fixed; inset: 0; background: rgba(0,0,0,0.85); z-index: 9999; ' +
        'display: flex; align-items: center; justify-content: center; padding: 20px;">' +
        '<div style="background: #121212; border: 1px solid #2a2a2a; border-radius: 18px; ' +
        'width: 100%; max-width: 400px; padding: 24px 20px;">' +

          '<div style="text-align: center; font-size: 38px; margin-bottom: 10px;">🗑️</div>' +

          '<h2 style="font-size: 19px; font-weight: 700; color: #FF6B6B; text-align: center; margin: 0 0 8px 0;">' +
            'Excluir aluno' +
          '</h2>' +

          '<div style="font-size: 14px; color: #F5F5F5; text-align: center; margin-bottom: 6px; font-weight: 600;">' +
            escapeHtml(nome || codigo) +
          '</div>' +

          '<div style="font-size: 12px; color: #9A9A9A; text-align: center; margin-bottom: 18px; font-family: ui-monospace, monospace;">' +
            escapeHtml(codigo) +
          '</div>' +

          '<div style="background: #0d0d0d; border: 1px solid #222; border-left: 3px solid #FF6B6B; ' +
            'border-radius: 10px; padding: 14px; margin-bottom: 18px;">' +
            '<div style="font-size: 12px; color: #FF6B6B; font-weight: 700; margin-bottom: 8px;">' +
              'O que será apagado' +
            '</div>' +
            '<div style="font-size: 12px; color: #C9C9C9; line-height: 1.6;">' +
              '• Cadastro do aluno<br>' +
              '• Todos os treinos prescritos' +
            '</div>' +
            '<div style="font-size: 12px; color: #3DDC84; font-weight: 700; margin-top: 12px; margin-bottom: 8px;">' +
              'O que será preservado' +
            '</div>' +
            '<div style="font-size: 12px; color: #C9C9C9; line-height: 1.6;">' +
              '• Histórico de treinos executados<br>' +
              '• Avaliações físicas<br>' +
              '• Anamnese e histórico de versões<br>' +
              '• Termo de aceite assinado' +
            '</div>' +
          '</div>' +

          '<div style="display: flex; flex-direction: column; gap: 10px;">' +
            '<button type="button" class="btn-gold" id="btn-confirmar-exclusao" ' +
              'style="background: #FF6B6B; color: #070707;">' +
              'EXCLUIR ALUNO' +
            '</button>' +
            '<button type="button" class="btn-outline-gold" id="btn-cancelar-exclusao">' +
              'CANCELAR' +
            '</button>' +
          '</div>' +

        '</div></div>';

      document.body.insertAdjacentHTML('beforeend', html);

      document.getElementById('btn-cancelar-exclusao').addEventListener('click', fecharModalExclusao);
      document.getElementById('modal-exclusao-overlay').addEventListener('click', function (e) {
        if (e.target.id === 'modal-exclusao-overlay') fecharModalExclusao();
      });
      document.getElementById('btn-confirmar-exclusao').addEventListener('click', function () {
        executarExclusao(codigo, nome);
      });
    }

    function fecharModalExclusao() {
      var el = document.getElementById('modal-exclusao-overlay');
      if (el) el.remove();
    }

    async function executarExclusao(codigo, nome) {
      var btn = document.getElementById('btn-confirmar-exclusao');
      if (btn) {
        btn.disabled = true;
        btn.textContent = 'EXCLUINDO...';
        btn.style.opacity = '0.6';
      }
      try {
        var resp = await api({
          action: 'excluirAluno',
          pin: state.coachPin,
          codigo: codigo
        });
        if (resp && resp.ok) {
          fecharModalExclusao();
          showToast('Aluno excluído com sucesso.', 'success');
          try {
            var respList = await api({ action: 'alunos', pin: state.coachPin });
            if (respList && respList.ok && respList.alunos) {
              state.coachAlunos = respList.alunos;
            }
          } catch (ign) {}
          renderCoachPainel();
          carregarDashboard();
        } else {
          showToast((resp && resp.erro) || 'Erro ao excluir aluno', 'error');
          if (btn) {
            btn.disabled = false;
            btn.textContent = 'EXCLUIR ALUNO';
            btn.style.opacity = '1';
          }
        }
      } catch (err) {
        showToast(err.message || 'Sem conexão com a planilha', 'error');
        if (btn) {
          btn.disabled = false;
          btn.textContent = 'EXCLUIR ALUNO';
          btn.style.opacity = '1';
        }
      }
    }
    function vd109EmailStatus(){const a=state.editingAluno||{},v=document.getElementById('edit-email').value.trim().toLowerCase(),e=document.getElementById('edit-email-status');const verified=!!v&&v===String(a.email||'').toLowerCase()&&a.emailVerificado===true;e.textContent=!v?'E-mail não cadastrado':verified?'E-mail verificado':v!==String(a.email||'').toLowerCase()?'Novo endereço — confirmação necessária após salvar':'E-mail cadastrado — aguardando confirmação';e.style.color=verified?'#65D69A':'#FFC93C';}
    document.getElementById('edit-email').addEventListener('input',vd109EmailStatus);
    function abrirEdicao(codigo) {
      const aluno = state.coachAlunos.find(a => String(a.codigo) === String(codigo));
      if (!aluno) return;
      state.editingAluno = aluno;
      document.getElementById('edit-teste463').checked=aluno.teste463===true;
      document.getElementById('edit-tipo').value = aluno.tipo || 'Consultoria';
      document.getElementById('edit-nome').value = aluno.nome || '';
      document.getElementById('edit-codigo').value = aluno.codigo || '';
      document.getElementById('edit-whatsapp').value = aluno.whatsapp || '';
      document.getElementById('edit-email').value = aluno.email || '';
      vd109EmailStatus();
      document.getElementById('edit-objetivo').value = aluno.objetivo || '';
      document.getElementById('edit-nivel').value = aluno.nivel || 'Intermediário';
      document.getElementById('edit-freq').value = aluno.freq || '4';
      document.getElementById('edit-status').value = aluno.status || 'Ativo';
      document.getElementById('edit-obs').value = aluno.obs || '';
      navigateTo('screen-editar-aluno');
      document.getElementById('edit-freq').dispatchEvent(new Event('change'));
      vd951Carregar(codigo);
      vd1462CargaPerfil(aluno.codigo);
    }

    document.getElementById('form-editar-aluno').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!state.editingAluno) return;
      const nome = document.getElementById('edit-nome').value.trim();
      const codigo = document.getElementById('edit-codigo').value.trim();
      const email = document.getElementById('edit-email').value.trim().toLowerCase();
      const whatsapp = document.getElementById('edit-whatsapp').value.trim();
      const objetivo = document.getElementById('edit-objetivo').value.trim();
      const nivel = document.getElementById('edit-nivel').value;
      const freq = document.getElementById('edit-freq').value;
      const status = document.getElementById('edit-status').value;
      const obs = document.getElementById('edit-obs').value.trim();
      const tipo = document.getElementById('edit-tipo').value;
      const teste463=document.getElementById('edit-teste463').checked;
      const btnSalvar = document.getElementById('btn-submit-edit-aluno');
      btnSalvar.disabled = true;
      btnSalvar.textContent = 'SALVANDO...';
      try {
        const resp = await api({
          action: 'atualizar',
          ...vd1462PerfilEnvio('edit'),
          pin: state.coachPin,
          codigo, nome, whatsapp, objetivo, nivel, freq, status, obs, tipo, email, teste463
        });
        btnSalvar.disabled = false;
        btnSalvar.textContent = 'SALVAR ALTERAÇÕES';
        if (resp && resp.ok) {
          showToast(resp.metaAviso || 'Aluno atualizado com sucesso!', resp.metaAviso ? 'warning' : 'success');
          const idx = state.coachAlunos.findIndex(a => String(a.codigo) === String(codigo));
          if (idx !== -1) {
            state.coachAlunos[idx] = {
              ...state.coachAlunos[idx],
              emailVerificado: state.coachAlunos[idx].email===email && state.coachAlunos[idx].emailVerificado===true,
              nome, whatsapp:resp.whatsapp??whatsapp, objetivo, nivel, freq, status, obs, tipo, email, teste463
            };
          }
          try {
            const respList = await api({ action: 'alunos', pin: state.coachPin });
            if (respList && respList.ok && respList.alunos) {
              state.coachAlunos = respList.alunos;
            }
          } catch (ign) {}
          renderCoachPainel();
          navigateTo('screen-coach-painel');
          carregarDashboard();
        } else {
          showToast(resp.erro || 'Falha ao atualizar dados', 'error');
        }
      } catch (err) {
        btnSalvar.disabled = false;
        btnSalvar.textContent = 'SALVAR ALTERAÇÕES';
        showToast(err.message || 'Sem conexão com a planilha', 'error');
      }
    });

    const vd08Painel = document.getElementById('vd08-feedback');
    const vd08Form = document.getElementById('vd08-form');
    const vd08Texto = document.getElementById('vd08-texto');
    const vd08Lista = document.getElementById('vd08-lista');
    const vd08Mais = document.getElementById('vd08-mais');
    const vd08StatusLista = document.getElementById('vd08-status-lista');
    const vd08StatusEnvio = document.getElementById('vd08-status-envio');
    const vd08Enviar = document.getElementById('vd08-enviar');
    let vd08Contexto = null;

    function vd08Fechar() {
      if (!vd08Contexto) return;
      vd08Contexto = null;
      vd08Painel.open = false;
      vd08Painel.hidden = true;
      vd08Lista.replaceChildren();
      vd08Texto.value = '';
    }

    function vd08Preparar(codigo,nome,origin) {
      vd08Fechar();
      const treinador = ['screen-coach-painel','screen-prescrever','screen-adesao'].includes(origin);
      const credenciais = treinador ? {pin:state.coachPin} : {tokenAluno:vd4Sessao?.token};
      if (treinador ? !credenciais.pin :
          (!credenciais.tokenAluno || state.aluno?.codigo !== codigo || state.vd83ModoEvolucao === 'frequencia')) return;
      vd08Contexto = {codigo,credenciais,treinador,antes:null,lido:false,lendo:false,envio:null,ids:new Set()};
      vd08Form.hidden = !treinador;
      if (treinador) {
        vd13CarregarModelos();
        vd13Modelo.value = '';
        vdFeedbackTom.disabled = vd13Modelo.disabled = false;
      }
      vd08Texto.disabled = vd08Enviar.disabled = false;
      document.getElementById('vd08-destinatario').textContent = nome || codigo;
      vd08StatusLista.textContent = vd08StatusEnvio.textContent = '';
      vd08Mais.hidden = true;
      vd08Painel.hidden = false;
      if (!treinador) { vd08Painel.open = true; vd08Carregar(); }
    }

    function vd08Mostrar(item,contexto,novo = false) {
      if (contexto.ids.has(item.id)) return;
      const card = document.createElement('article');
      const data = document.createElement('time');
      const texto = document.createElement('p');
      data.dateTime = new Date(item.enviadoEm).toISOString();
      data.textContent = item.data;
      texto.textContent = item.mensagem;
      card.append(data,texto);
      const leitura = document.createElement('small');
      leitura.textContent = item.lidoEm ? 'Leitura confirmada' : (contexto.treinador ? 'Aguardando confirmação' : 'Nova mensagem');
      card.append(leitura);
      if (!contexto.treinador && !item.lidoEm) {
        const btn = document.createElement('button'); btn.type='button'; btn.className='btn-outline-gold'; btn.textContent='Confirmar leitura'; card.append(btn);
        btn.onclick=async()=>{btn.disabled=true;try{const r=await api({action:'vd43LerFeedback',codigo:contexto.codigo,...contexto.credenciais,id:item.id,_vdBackground:true});if(vd08Contexto!==contexto)return;if(!r?.ok)throw Error(r?.erro||'Falha');leitura.textContent='Leitura confirmada';btn.remove();}catch(e){btn.disabled=false;showToast(e.message,'error');}};
      }
      if (novo) vd08Lista.prepend(card);
      else vd08Lista.append(card);
      contexto.ids.add(item.id);
    }

    async function vd08Carregar() {
      const contexto = vd08Contexto;
      if (!contexto || contexto.lendo || (contexto.lido && !contexto.antes)) return;
      contexto.lendo = true;
      vd08Mais.hidden = true;
      vd08StatusLista.textContent = 'Carregando feedback…';
      try {
        const r = await api({action:contexto.treinador ? 'vd08LerTreinador' : 'vd08LerAluno',
          codigo:contexto.codigo, ...contexto.credenciais, antes:contexto.antes, _vdBackground:true});
        if (vd08Contexto !== contexto) return;
        if (!r?.ok || !Array.isArray(r.itens)) throw Error();
        r.itens.forEach(item => vd08Mostrar(item,contexto));
        contexto.antes = r.antes;
        contexto.lido = true;
        vd08StatusLista.textContent = contexto.ids.size ? '' : (contexto.treinador ? 'Nenhum feedback enviado ainda.' : 'Nenhum feedback recebido ainda.');
        vd08Mais.textContent = 'Ver anteriores';
        vd08Mais.hidden = !contexto.antes;
      } catch (_) {
        if (vd08Contexto !== contexto) return;
        vd08StatusLista.textContent = 'Não foi possível carregar o feedback agora.';
        vd08Mais.textContent = 'Tentar novamente';
        vd08Mais.hidden = false;
      } finally {
        contexto.lendo = false;
      }
    }

    vd08Painel.addEventListener('toggle', () => {
      if (vd08Painel.open && !vd08Contexto?.lido) return vd08Carregar();
    });
    vd08Mais.addEventListener('click',vd08Carregar);
    vd08Form.addEventListener('submit', async e => {
      e.preventDefault();
      const contexto = vd08Contexto;
      const mensagem = vd08Texto.value.trim();
      if (!contexto?.treinador || !mensagem || vd08Enviar.disabled) return;
      if (contexto.envio?.mensagem !== mensagem) contexto.envio = {mensagem,id:crypto.randomUUID()};
      vdFeedbackTom.disabled = vd13Modelo.disabled = vd08Texto.disabled = vd08Enviar.disabled = true;
      vd08StatusEnvio.textContent = 'Enviando…';
      try {
        const r = await api({action:'vd08Enviar', codigo:contexto.codigo, ...contexto.credenciais,
          ...contexto.envio, _vdBackground:true});
        if (vd08Contexto !== contexto) return;
        if (!r?.ok || !r.item) throw Error(r?.erro || 'O envio ainda não foi confirmado. Tente novamente.');
        vd08Mostrar(r.item,contexto,true);
        contexto.envio = null;
        vd13Modelo.value = '';
        vd08Texto.value = '';
        if (contexto.lido) vd08StatusLista.textContent = '';
        vd08StatusEnvio.textContent = 'Feedback enviado.';
      } catch (erro) {
        if (vd08Contexto === contexto) vd08StatusEnvio.textContent = erro.message || 'Tente enviar novamente.';
      } finally {
        if (vd08Contexto === contexto) vdFeedbackTom.disabled = vd13Modelo.disabled = vd08Texto.disabled = vd08Enviar.disabled = false;
      }
    });

    const vd13Relatorio = document.getElementById('vd13-relatorio');

    function vd13ChaveRelatorio(data,semana,sessao) {
      const br = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(data);
      const dia = br ? [br[3],br[2],br[1]].join('-') : data;
      return [dia,Number(semana),sessao.toUpperCase()].join('|');
    }

    function vd13RelatorioTreinador(items,referencia,emocoes) {
      const grupos = new Map();
      items.forEach(item => {
        const data = String(item.data || '').trim();
        const sessao = String(item.sessao || '').trim().toUpperCase();
        if (!item.exercicio) return;
        const chave = vd13ChaveRelatorio(data,item.semana,sessao);
        if (!grupos.has(chave)) grupos.set(chave,{data,sessao,semana:item.semana,itens:[]});
        grupos.get(chave).itens.push(item);
      });
      const chaves = Array.from(grupos.keys()).sort().reverse();
      vd13Relatorio.hidden = false;
      const seletor = document.getElementById('vd13-sessao');
      const detalhe = document.getElementById('vd13-detalhe');
      document.getElementById('vd13-feedback-atalho').hidden = !vd08Contexto?.treinador;
      seletor.hidden = !chaves.length;
      document.getElementById('vd13-sessao-label').hidden = !chaves.length;
      const rotulo = g => [g.data, g.semana ? 'Semana '+g.semana : '', g.sessao ? 'Sessão '+(g.itens.find(x=>x.letraExec)?.letraExec || g.sessao) : ''].filter(Boolean).join(' · ');
      seletor.replaceChildren(...chaves.map(k => new Option(rotulo(grupos.get(k)),k)));
      if (referencia && !grupos.has(referencia)) {
        seletor.selectedIndex = -1;
        detalhe.textContent = 'O registro indicado no aviso não está disponível. Selecione outra sessão para consultar.';
      } else if (chaves.length) {
        seletor.value = referencia || chaves[0];
        desenharSessao();
      } else detalhe.textContent = 'Nenhuma sessão registrada.';
      seletor.onchange = desenharSessao;

      function desenharSessao() {
        const grupo = grupos.get(seletor.value);
        if (!grupo) return;
        const series = grupo.itens.reduce((total,item) => total + (Number(item.series) || 0),0);
        const linhas = grupo.itens.map(item => {
          const mostrarEtapas=v=>v.replaceAll('//',' + ').replaceAll('/',' / ');
          const cargas = item.cargas ? mostrarEtapas(String(item.cargas)) : item.carga;
          const repeticoes = item.porTempo463 ? 'Por tempo' : item.repsInvalidas && !item.repsPorSerie ? 'Sem dado confiável' : /^Isometria · S1 /.test(item.obs||'') && /^0(?:\/0)*$/.test(item.repsPorSerie||'') ? 'Tempo na observação' : item.repsPorSerie ? mostrarEtapas(String(item.repsPorSerie)) : item.reps || 'Sem registro';
          return '<tr><th scope="row">'+escapeHtml(item.exercicio)+(item.obs ?
            '<small class="vd13-observacao">'+escapeHtml(item.obs)+'</small>' : '')+
            '</th><td>'+escapeHtml(String(item.series || '—'))+'</td><td>'+escapeHtml(String(repeticoes || '—'))+
            '</td><td>'+escapeHtml(String(cargas ?? '—'))+'</td><td>'+escapeHtml(String(item.rpe || '—'))+'</td></tr>';
        }).join('');
        const dia437 = seletor.value.split('|')[0];
        const estado437 = emocoes?.[dia437];
        const rotulo437 = Object.prototype.hasOwnProperty.call(vdTreinoEmocoes,estado437) ? vdTreinoEmocoes[estado437] : '';
        const bloco437 = vd08Contexto?.treinador ?
          '<div class="vd437-emocao" role="status"><span>Emociograma do dia</span>'+
          (rotulo437 ? '<strong>'+escapeHtml(rotulo437)+'</strong>' :
            '<small>'+(emocoes ? 'Sem resposta registrada' : 'Consulta indisponível')+'</small>')+'</div>' : '';
        detalhe.innerHTML = bloco437 + '<div class="vd13-resumo"><div><strong>'+grupo.itens.length+
          '</strong><span>Exercícios salvos</span></div><div><strong>'+series+'</strong><span>Séries registradas</span></div></div>'+
          '<small>Volume com carga'+(grupo.itens.some(x=>x.repsInvalidas || !Number.isFinite(x.volumeKg))?' (parcial)':'')+' · '+grupo.itens.reduce((v,x)=>v+(Number(x.volumeKg)||0),0).toLocaleString('pt-BR')+' kg'+(grupo.itens.some(x=>x.estimado463)?' · Estimativa com base na prescrição. Para faixas, usamos o mínimo.':'')+'</small>'+
          '<div class="vd13-tabela" tabindex="0" role="region" aria-label="Exercícios desta sessão">'+
          '<table><thead><tr><th>Exercício</th><th>Séries</th><th>Reps</th><th>Carga (kg)</th><th>Esforço</th></tr></thead>'+
          '<tbody>'+linhas+'</tbody></table></div>';
      }
    }

    document.getElementById('vd13-feedback-atalho').addEventListener('click', () => {
      if (!vd08Contexto?.treinador) return;
      vd08Painel.open = true;
      vd08Painel.scrollIntoView({block:'nearest',behavior:'smooth'});
      vd08Texto.focus({preventScroll:true});
    });

    function vd13AbrirAviso(e) {
      const btn = e.target.closest('.vd13-ver-treino');
      if (!btn || !state.coachPin) return;
      fecharPainelNotificacoes();
      abrirEvolucao(btn.dataset.codigo,btn.dataset.aluno,'screen-coach-painel',null,btn.dataset.referencia);
    }

    function vd13ReferenciaAviso(id) {
      const partes = /^VT13:(\d{4}-\d{2}-\d{2}):(\d+):([A-G]):[A-Za-z0-9_-]+$/.exec(id || '');
      return partes ? vd13ChaveRelatorio(partes[1],partes[2],partes[3]) : '';
    }


    const vd13Modelos = {"Direto e intenso": {"Meta atingida": ["Você cumpriu a meta que combinamos. Mantenha o compromisso com as sessões combinadas. O que você pode melhorar na próxima?", "Seu compromisso apareceu nos resultados desta semana. Quero atenção à qualidade do trabalho, sem atalhos. Me conte o que mais exigiu de você.", "Você conseguiu concluir as sessões previstas. Assuma a responsabilidade pelo que está ao seu alcance. Qual dificuldade precisamos enfrentar juntos?"], "Abaixo da meta": ["Ficamos abaixo da meta semanal. Mantenha o compromisso com as sessões combinadas. O que você pode melhorar na próxima?", "A frequência desta semana ficou aquém do combinado. Quero atenção à qualidade do trabalho, sem atalhos. Me conte o que mais exigiu de você.", "Ainda temos espaço para melhorar a regularidade. Assuma a responsabilidade pelo que está ao seu alcance. Qual dificuldade precisamos enfrentar juntos?"], "Aumento de carga": ["Sua carga avançou. Mantenha o compromisso com as sessões combinadas. O que você pode melhorar na próxima?", "Temos um novo patamar de carga para consolidar. Quero atenção à qualidade do trabalho, sem atalhos. Me conte o que mais exigiu de você.", "O registro mostra progresso na carga. Assuma a responsabilidade pelo que está ao seu alcance. Qual dificuldade precisamos enfrentar juntos?"], "Melhora técnica": ["Sua execução apresentou melhora. Mantenha o compromisso com as sessões combinadas. O que você pode melhorar na próxima?", "O controle do movimento está evoluindo. Quero atenção à qualidade do trabalho, sem atalhos. Me conte o que mais exigiu de você.", "A qualidade das repetições merece destaque. Assuma a responsabilidade pelo que está ao seu alcance. Qual dificuldade precisamos enfrentar juntos?"], "Constância": ["Você vem mantendo a regularidade. Mantenha o compromisso com as sessões combinadas. O que você pode melhorar na próxima?", "Sua presença nos treinos está fazendo diferença. Quero atenção à qualidade do trabalho, sem atalhos. Me conte o que mais exigiu de você.", "O compromisso com a rotina merece reconhecimento. Assuma a responsabilidade pelo que está ao seu alcance. Qual dificuldade precisamos enfrentar juntos?"], "Retomada": ["Estamos retomando o ritmo. Mantenha o compromisso com as sessões combinadas. O que você pode melhorar na próxima?", "Este retorno é uma oportunidade de reconstruir a rotina. Quero atenção à qualidade do trabalho, sem atalhos. Me conte o que mais exigiu de você.", "Vamos avançar a partir desta retomada. Assuma a responsabilidade pelo que está ao seu alcance. Qual dificuldade precisamos enfrentar juntos?"], "Carga e técnica": ["Precisamos ajustar a relação entre carga e execução. Mantenha o compromisso com as sessões combinadas. O que você pode melhorar na próxima?", "O controle do movimento deve orientar a carga. Quero atenção à qualidade do trabalho, sem atalhos. Me conte o que mais exigiu de você.", "Vamos priorizar a técnica antes de progredir o peso. Assuma a responsabilidade pelo que está ao seu alcance. Qual dificuldade precisamos enfrentar juntos?"], "Esforço elevado": ["O esforço registrado merece atenção. Mantenha o compromisso com as sessões combinadas. O que você pode melhorar na próxima?", "A sessão parece ter exigido bastante de você. Quero atenção à qualidade do trabalho, sem atalhos. Me conte o que mais exigiu de você.", "Vamos observar como você responde às séries mais exigentes. Assuma a responsabilidade pelo que está ao seu alcance. Qual dificuldade precisamos enfrentar juntos?"], "Recuperação": ["A recuperação também faz parte do treinamento. Mantenha o compromisso com as sessões combinadas. O que você pode melhorar na próxima?", "Precisamos observar sua disposição entre as sessões. Quero atenção à qualidade do trabalho, sem atalhos. Me conte o que mais exigiu de você.", "Seu descanso merece a mesma atenção que o treino. Assuma a responsabilidade pelo que está ao seu alcance. Qual dificuldade precisamos enfrentar juntos?"], "Registros incompletos": ["Alguns dados do treino ficaram sem registro. Mantenha o compromisso com as sessões combinadas. O que você pode melhorar na próxima?", "Precisamos melhorar a qualidade dos registros. Quero atenção à qualidade do trabalho, sem atalhos. Me conte o que mais exigiu de você.", "Seu histórico depende das informações que você salva. Assuma a responsabilidade pelo que está ao seu alcance. Qual dificuldade precisamos enfrentar juntos?"], "Dificuldades na rotina": ["Quero entender como a rotina está interferindo no treino. Mantenha o compromisso com as sessões combinadas. O que você pode melhorar na próxima?", "Os desafios do dia a dia podem afetar sua disposição. Quero atenção à qualidade do trabalho, sem atalhos. Me conte o que mais exigiu de você.", "Precisamos conversar sobre as dificuldades que você encontrou. Assuma a responsabilidade pelo que está ao seu alcance. Qual dificuldade precisamos enfrentar juntos?"], "Evolução geral": ["Vamos observar seu progresso como um todo. Mantenha o compromisso com as sessões combinadas. O que você pode melhorar na próxima?", "Sua evolução vai além do peso utilizado. Quero atenção à qualidade do trabalho, sem atalhos. Me conte o que mais exigiu de você.", "Cada etapa do processo merece atenção. Assuma a responsabilidade pelo que está ao seu alcance. Qual dificuldade precisamos enfrentar juntos?"]}, "Acolhedor e próximo": {"Meta atingida": ["Você cumpriu a meta que combinamos. Quero ouvir como você está se sentindo. Conte comigo para ajustar o que for necessário.", "Seu compromisso apareceu nos resultados desta semana. Sei que cada pessoa enfrenta desafios diferentes. O que posso fazer para ajudar você nesta etapa?", "Você conseguiu concluir as sessões previstas. Vamos respeitar seu momento sem perder de vista nosso objetivo. Como tem sido essa experiência para você?"], "Abaixo da meta": ["Ficamos abaixo da meta semanal. Quero ouvir como você está se sentindo. Conte comigo para ajustar o que for necessário.", "A frequência desta semana ficou aquém do combinado. Sei que cada pessoa enfrenta desafios diferentes. O que posso fazer para ajudar você nesta etapa?", "Ainda temos espaço para melhorar a regularidade. Vamos respeitar seu momento sem perder de vista nosso objetivo. Como tem sido essa experiência para você?"], "Aumento de carga": ["Sua carga avançou. Quero ouvir como você está se sentindo. Conte comigo para ajustar o que for necessário.", "Temos um novo patamar de carga para consolidar. Sei que cada pessoa enfrenta desafios diferentes. O que posso fazer para ajudar você nesta etapa?", "O registro mostra progresso na carga. Vamos respeitar seu momento sem perder de vista nosso objetivo. Como tem sido essa experiência para você?"], "Melhora técnica": ["Sua execução apresentou melhora. Quero ouvir como você está se sentindo. Conte comigo para ajustar o que for necessário.", "O controle do movimento está evoluindo. Sei que cada pessoa enfrenta desafios diferentes. O que posso fazer para ajudar você nesta etapa?", "A qualidade das repetições merece destaque. Vamos respeitar seu momento sem perder de vista nosso objetivo. Como tem sido essa experiência para você?"], "Constância": ["Você vem mantendo a regularidade. Quero ouvir como você está se sentindo. Conte comigo para ajustar o que for necessário.", "Sua presença nos treinos está fazendo diferença. Sei que cada pessoa enfrenta desafios diferentes. O que posso fazer para ajudar você nesta etapa?", "O compromisso com a rotina merece reconhecimento. Vamos respeitar seu momento sem perder de vista nosso objetivo. Como tem sido essa experiência para você?"], "Retomada": ["Estamos retomando o ritmo. Quero ouvir como você está se sentindo. Conte comigo para ajustar o que for necessário.", "Este retorno é uma oportunidade de reconstruir a rotina. Sei que cada pessoa enfrenta desafios diferentes. O que posso fazer para ajudar você nesta etapa?", "Vamos avançar a partir desta retomada. Vamos respeitar seu momento sem perder de vista nosso objetivo. Como tem sido essa experiência para você?"], "Carga e técnica": ["Precisamos ajustar a relação entre carga e execução. Quero ouvir como você está se sentindo. Conte comigo para ajustar o que for necessário.", "O controle do movimento deve orientar a carga. Sei que cada pessoa enfrenta desafios diferentes. O que posso fazer para ajudar você nesta etapa?", "Vamos priorizar a técnica antes de progredir o peso. Vamos respeitar seu momento sem perder de vista nosso objetivo. Como tem sido essa experiência para você?"], "Esforço elevado": ["O esforço registrado merece atenção. Quero ouvir como você está se sentindo. Conte comigo para ajustar o que for necessário.", "A sessão parece ter exigido bastante de você. Sei que cada pessoa enfrenta desafios diferentes. O que posso fazer para ajudar você nesta etapa?", "Vamos observar como você responde às séries mais exigentes. Vamos respeitar seu momento sem perder de vista nosso objetivo. Como tem sido essa experiência para você?"], "Recuperação": ["A recuperação também faz parte do treinamento. Quero ouvir como você está se sentindo. Conte comigo para ajustar o que for necessário.", "Precisamos observar sua disposição entre as sessões. Sei que cada pessoa enfrenta desafios diferentes. O que posso fazer para ajudar você nesta etapa?", "Seu descanso merece a mesma atenção que o treino. Vamos respeitar seu momento sem perder de vista nosso objetivo. Como tem sido essa experiência para você?"], "Registros incompletos": ["Alguns dados do treino ficaram sem registro. Quero ouvir como você está se sentindo. Conte comigo para ajustar o que for necessário.", "Precisamos melhorar a qualidade dos registros. Sei que cada pessoa enfrenta desafios diferentes. O que posso fazer para ajudar você nesta etapa?", "Seu histórico depende das informações que você salva. Vamos respeitar seu momento sem perder de vista nosso objetivo. Como tem sido essa experiência para você?"], "Dificuldades na rotina": ["Quero entender como a rotina está interferindo no treino. Quero ouvir como você está se sentindo. Conte comigo para ajustar o que for necessário.", "Os desafios do dia a dia podem afetar sua disposição. Sei que cada pessoa enfrenta desafios diferentes. O que posso fazer para ajudar você nesta etapa?", "Precisamos conversar sobre as dificuldades que você encontrou. Vamos respeitar seu momento sem perder de vista nosso objetivo. Como tem sido essa experiência para você?"], "Evolução geral": ["Vamos observar seu progresso como um todo. Quero ouvir como você está se sentindo. Conte comigo para ajustar o que for necessário.", "Sua evolução vai além do peso utilizado. Sei que cada pessoa enfrenta desafios diferentes. O que posso fazer para ajudar você nesta etapa?", "Cada etapa do processo merece atenção. Vamos respeitar seu momento sem perder de vista nosso objetivo. Como tem sido essa experiência para você?"]}, "Técnico e educativo": {"Meta atingida": ["Você cumpriu a meta que combinamos. Registre a carga, as repetições e o esforço real quando aplicável. Esses dados orientam meus ajustes.", "Seu compromisso apareceu nos resultados desta semana. Priorize a execução prescrita e respeite os intervalos. Me conte como respondeu às últimas séries.", "Você conseguiu concluir as sessões previstas. Vamos avaliar a resposta ao treinamento antes de mudar a prescrição. Houve alguma dificuldade ou desconforto?"], "Abaixo da meta": ["Ficamos abaixo da meta semanal. Registre a carga, as repetições e o esforço real quando aplicável. Esses dados orientam meus ajustes.", "A frequência desta semana ficou aquém do combinado. Priorize a execução prescrita e respeite os intervalos. Me conte como respondeu às últimas séries.", "Ainda temos espaço para melhorar a regularidade. Vamos avaliar a resposta ao treinamento antes de mudar a prescrição. Houve alguma dificuldade ou desconforto?"], "Aumento de carga": ["Sua carga avançou. Registre a carga, as repetições e o esforço real quando aplicável. Esses dados orientam meus ajustes.", "Temos um novo patamar de carga para consolidar. Priorize a execução prescrita e respeite os intervalos. Me conte como respondeu às últimas séries.", "O registro mostra progresso na carga. Vamos avaliar a resposta ao treinamento antes de mudar a prescrição. Houve alguma dificuldade ou desconforto?"], "Melhora técnica": ["Sua execução apresentou melhora. Registre a carga, as repetições e o esforço real quando aplicável. Esses dados orientam meus ajustes.", "O controle do movimento está evoluindo. Priorize a execução prescrita e respeite os intervalos. Me conte como respondeu às últimas séries.", "A qualidade das repetições merece destaque. Vamos avaliar a resposta ao treinamento antes de mudar a prescrição. Houve alguma dificuldade ou desconforto?"], "Constância": ["Você vem mantendo a regularidade. Registre a carga, as repetições e o esforço real quando aplicável. Esses dados orientam meus ajustes.", "Sua presença nos treinos está fazendo diferença. Priorize a execução prescrita e respeite os intervalos. Me conte como respondeu às últimas séries.", "O compromisso com a rotina merece reconhecimento. Vamos avaliar a resposta ao treinamento antes de mudar a prescrição. Houve alguma dificuldade ou desconforto?"], "Retomada": ["Estamos retomando o ritmo. Registre a carga, as repetições e o esforço real quando aplicável. Esses dados orientam meus ajustes.", "Este retorno é uma oportunidade de reconstruir a rotina. Priorize a execução prescrita e respeite os intervalos. Me conte como respondeu às últimas séries.", "Vamos avançar a partir desta retomada. Vamos avaliar a resposta ao treinamento antes de mudar a prescrição. Houve alguma dificuldade ou desconforto?"], "Carga e técnica": ["Precisamos ajustar a relação entre carga e execução. Registre a carga, as repetições e o esforço real quando aplicável. Esses dados orientam meus ajustes.", "O controle do movimento deve orientar a carga. Priorize a execução prescrita e respeite os intervalos. Me conte como respondeu às últimas séries.", "Vamos priorizar a técnica antes de progredir o peso. Vamos avaliar a resposta ao treinamento antes de mudar a prescrição. Houve alguma dificuldade ou desconforto?"], "Esforço elevado": ["O esforço registrado merece atenção. Registre a carga, as repetições e o esforço real quando aplicável. Esses dados orientam meus ajustes.", "A sessão parece ter exigido bastante de você. Priorize a execução prescrita e respeite os intervalos. Me conte como respondeu às últimas séries.", "Vamos observar como você responde às séries mais exigentes. Vamos avaliar a resposta ao treinamento antes de mudar a prescrição. Houve alguma dificuldade ou desconforto?"], "Recuperação": ["A recuperação também faz parte do treinamento. Registre a carga, as repetições e o esforço real quando aplicável. Esses dados orientam meus ajustes.", "Precisamos observar sua disposição entre as sessões. Priorize a execução prescrita e respeite os intervalos. Me conte como respondeu às últimas séries.", "Seu descanso merece a mesma atenção que o treino. Vamos avaliar a resposta ao treinamento antes de mudar a prescrição. Houve alguma dificuldade ou desconforto?"], "Registros incompletos": ["Alguns dados do treino ficaram sem registro. Registre a carga, as repetições e o esforço real quando aplicável. Esses dados orientam meus ajustes.", "Precisamos melhorar a qualidade dos registros. Priorize a execução prescrita e respeite os intervalos. Me conte como respondeu às últimas séries.", "Seu histórico depende das informações que você salva. Vamos avaliar a resposta ao treinamento antes de mudar a prescrição. Houve alguma dificuldade ou desconforto?"], "Dificuldades na rotina": ["Quero entender como a rotina está interferindo no treino. Registre a carga, as repetições e o esforço real quando aplicável. Esses dados orientam meus ajustes.", "Os desafios do dia a dia podem afetar sua disposição. Priorize a execução prescrita e respeite os intervalos. Me conte como respondeu às últimas séries.", "Precisamos conversar sobre as dificuldades que você encontrou. Vamos avaliar a resposta ao treinamento antes de mudar a prescrição. Houve alguma dificuldade ou desconforto?"], "Evolução geral": ["Vamos observar seu progresso como um todo. Registre a carga, as repetições e o esforço real quando aplicável. Esses dados orientam meus ajustes.", "Sua evolução vai além do peso utilizado. Priorize a execução prescrita e respeite os intervalos. Me conte como respondeu às últimas séries.", "Cada etapa do processo merece atenção. Vamos avaliar a resposta ao treinamento antes de mudar a prescrição. Houve alguma dificuldade ou desconforto?"]}, "Reconhecimento e incentivo": {"Meta atingida": ["Você cumpriu a meta que combinamos. Valorize o esforço que você vem dedicando ao processo. Qual avanço você percebe em si?", "Seu compromisso apareceu nos resultados desta semana. Cada oportunidade de aprender conta. Vamos construir o próximo passo juntos.", "Você conseguiu concluir as sessões previstas. Reconheça o que já conseguiu fazer e mantenha o foco no processo. O que gostaria de melhorar?"], "Abaixo da meta": ["Ficamos abaixo da meta semanal. Valorize o esforço que você vem dedicando ao processo. Qual avanço você percebe em si?", "A frequência desta semana ficou aquém do combinado. Cada oportunidade de aprender conta. Vamos construir o próximo passo juntos.", "Ainda temos espaço para melhorar a regularidade. Reconheça o que já conseguiu fazer e mantenha o foco no processo. O que gostaria de melhorar?"], "Aumento de carga": ["Sua carga avançou. Valorize o esforço que você vem dedicando ao processo. Qual avanço você percebe em si?", "Temos um novo patamar de carga para consolidar. Cada oportunidade de aprender conta. Vamos construir o próximo passo juntos.", "O registro mostra progresso na carga. Reconheça o que já conseguiu fazer e mantenha o foco no processo. O que gostaria de melhorar?"], "Melhora técnica": ["Sua execução apresentou melhora. Valorize o esforço que você vem dedicando ao processo. Qual avanço você percebe em si?", "O controle do movimento está evoluindo. Cada oportunidade de aprender conta. Vamos construir o próximo passo juntos.", "A qualidade das repetições merece destaque. Reconheça o que já conseguiu fazer e mantenha o foco no processo. O que gostaria de melhorar?"], "Constância": ["Você vem mantendo a regularidade. Valorize o esforço que você vem dedicando ao processo. Qual avanço você percebe em si?", "Sua presença nos treinos está fazendo diferença. Cada oportunidade de aprender conta. Vamos construir o próximo passo juntos.", "O compromisso com a rotina merece reconhecimento. Reconheça o que já conseguiu fazer e mantenha o foco no processo. O que gostaria de melhorar?"], "Retomada": ["Estamos retomando o ritmo. Valorize o esforço que você vem dedicando ao processo. Qual avanço você percebe em si?", "Este retorno é uma oportunidade de reconstruir a rotina. Cada oportunidade de aprender conta. Vamos construir o próximo passo juntos.", "Vamos avançar a partir desta retomada. Reconheça o que já conseguiu fazer e mantenha o foco no processo. O que gostaria de melhorar?"], "Carga e técnica": ["Precisamos ajustar a relação entre carga e execução. Valorize o esforço que você vem dedicando ao processo. Qual avanço você percebe em si?", "O controle do movimento deve orientar a carga. Cada oportunidade de aprender conta. Vamos construir o próximo passo juntos.", "Vamos priorizar a técnica antes de progredir o peso. Reconheça o que já conseguiu fazer e mantenha o foco no processo. O que gostaria de melhorar?"], "Esforço elevado": ["O esforço registrado merece atenção. Valorize o esforço que você vem dedicando ao processo. Qual avanço você percebe em si?", "A sessão parece ter exigido bastante de você. Cada oportunidade de aprender conta. Vamos construir o próximo passo juntos.", "Vamos observar como você responde às séries mais exigentes. Reconheça o que já conseguiu fazer e mantenha o foco no processo. O que gostaria de melhorar?"], "Recuperação": ["A recuperação também faz parte do treinamento. Valorize o esforço que você vem dedicando ao processo. Qual avanço você percebe em si?", "Precisamos observar sua disposição entre as sessões. Cada oportunidade de aprender conta. Vamos construir o próximo passo juntos.", "Seu descanso merece a mesma atenção que o treino. Reconheça o que já conseguiu fazer e mantenha o foco no processo. O que gostaria de melhorar?"], "Registros incompletos": ["Alguns dados do treino ficaram sem registro. Valorize o esforço que você vem dedicando ao processo. Qual avanço você percebe em si?", "Precisamos melhorar a qualidade dos registros. Cada oportunidade de aprender conta. Vamos construir o próximo passo juntos.", "Seu histórico depende das informações que você salva. Reconheça o que já conseguiu fazer e mantenha o foco no processo. O que gostaria de melhorar?"], "Dificuldades na rotina": ["Quero entender como a rotina está interferindo no treino. Valorize o esforço que você vem dedicando ao processo. Qual avanço você percebe em si?", "Os desafios do dia a dia podem afetar sua disposição. Cada oportunidade de aprender conta. Vamos construir o próximo passo juntos.", "Precisamos conversar sobre as dificuldades que você encontrou. Reconheça o que já conseguiu fazer e mantenha o foco no processo. O que gostaria de melhorar?"], "Evolução geral": ["Vamos observar seu progresso como um todo. Valorize o esforço que você vem dedicando ao processo. Qual avanço você percebe em si?", "Sua evolução vai além do peso utilizado. Cada oportunidade de aprender conta. Vamos construir o próximo passo juntos.", "Cada etapa do processo merece atenção. Reconheça o que já conseguiu fazer e mantenha o foco no processo. O que gostaria de melhorar?"]}};
    const vd13Modelo = document.getElementById('vd13-modelo');
    const vdFeedbackTom = document.getElementById('vd-feedback-tom');

    function vd13CarregarModelos() {
      vd13Modelo.replaceChildren(new Option('Escolher modelo',''));
      const grupos = vd13Modelos[vdFeedbackTom.value] || vd13Modelos['Direto e intenso'];
      Object.entries(grupos).forEach(([situacao,textos]) => {
        const grupo = document.createElement('optgroup');
        grupo.label = situacao;
        textos.forEach(texto => grupo.append(new Option(texto.split('. ')[0],texto)));
        vd13Modelo.append(grupo);
      });
    }
    vdFeedbackTom.addEventListener('change',vd13CarregarModelos);

    vd13Modelo.addEventListener('change', () => {
      if (!vd13Modelo.value || vd08Texto.disabled) return;
      vd08Texto.value = vd13Modelo.value;
      vd08Texto.focus();
    });

    const vdTreinoEmocoes = {
      animado:'😃 Animado', tranquilo:'😌 Tranquilo', cansado:'😴 Cansado', desanimado:'😕 Desanimado'
    };
    const vdTreinoModelos = {
      bem:'Você vem mantendo uma boa qualidade nos treinos. Hoje, mantenha a atenção à execução do início ao fim e faça força!',
      ajuste:'No treino de hoje, respeite os intervalos e registre de verdade seu esforço feito. Isso me ajuda a ajustar as próximas sessões.',
      retomada:'Hoje, concentre-se em retomar o ritmo. Faça a sessão com calma e registre o que conseguiu concluir. Se bater o desânimo, valorize cada pequeno passo. É assim que você volta ao ritmo, dia após dia.'
    };
    const vdTreinoDialogo = document.getElementById('vd-treino-dialogo');
    const vdTreinoForm = document.getElementById('vd-treino-checkin');
    const vdTreinoMensagem = document.getElementById('vd-treino-mensagem');
    const vdTreinoComecar = document.getElementById('vd-treino-comecar');
    const vdTreinoIniciarManual = document.getElementById('vd-treino-iniciar-manual');
    const vdTreinoPainel = document.getElementById('vd-treino-painel');
    const vdTreinoFormCoach = document.getElementById('vd-treino-form-coach');
    const vdTreinoTexto = document.getElementById('vd-treino-texto');
    const vdTreinoEnviar = document.getElementById('vd-treino-enviar');
    const vdTreinoStatus = document.getElementById('vd-treino-status');
    const vdTreinoUltimo = document.getElementById('vd-treino-ultimo');
    const vdTreinoMarcados = new Map();
    const vdTreinoVistos = new Set();
    const vdTreinoFilaMemoria = new Map();
    let vdTreinoRecado = null, vdTreinoProximo = null, vdTreinoContexto = null;
    let vdTreinoConsulta = null, vdTreinoUltimaConsulta = 0, vdTreinoEnvioAtual = null;
    let vdTreinoTentarNovamente;

    function vdTreinoData() {
      return new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date(vd432Agora()));
    }

    function vdTreinoDestino(semana,sessao) {
      const n = Number(semana);
      const s = String(sessao || '').trim().toUpperCase();
      if (!vd4Sessao || !state.prescricao.some(item => Number(item.semana) === n && String(item.sessao).trim().toUpperCase() === s)) return null;
      const data = vdTreinoData();
      return {semana:n,sessao:s,data,chave:vd4Chave('checkin',n+'|'+s)};
    }

    function vdTreinoJaIniciado(destino) {
      if(vd4Sessao?.espelho)return true;
      const k=vd4Chave('emocao-dia');
      if(vdTreinoMarcados.get(k)===destino.data||vd4Ler(k)===destino.data)return true;
      if(vdTreinoMarcados.has(k+'|checado|'+destino.data))return false;
      vdTreinoMarcados.set(k+'|checado|'+destino.data,true);
      try{
        if(Object.keys(localStorage).some(x=>x.startsWith(vd4Chave('checkin'))&&vd4Ler(x)===destino.data)){
          vd46MarcarDia(destino.data);return true;
        }
      }catch(_){}
      return false;
    }
    function vd46MarcarDia(data){
      const k=vd4Chave('emocao-dia');
      vdTreinoMarcados.set(k,data);
      vdTreinoGuardar(k,data);
    }

    function vdTreinoAtualizarBotao() {
      const destino = vdTreinoDestino(selSemanaAluno.value,selSessaoAluno.value);
      vdTreinoIniciarManual.hidden = true;
    }

    function vdTreinoLerFila(owner) {
      const prefixo = vd4Chave('checkin-envio','',owner);
      const itens = new Map([...vdTreinoFilaMemoria].filter(([chave]) => chave.startsWith(prefixo)));
      try {
        Object.keys(localStorage).filter(chave => chave.startsWith(prefixo)).forEach(chave => {
          const valor = vd4Ler(chave);
          if (valor?.id) itens.set(chave,valor);
        });
      } catch (_) {}
      return itens;
    }

    function vdTreinoGuardar(chave,dados) {
      try {
        if (dados === null) localStorage.removeItem(chave);
        else localStorage.setItem(chave,JSON.stringify(dados));
      } catch (_) {}
    }

    async function vdTreinoSincronizar() {
      if(vd4Sessao?.espelho)return;
      if (!vd4Sessao || !state.aluno || !navigator.onLine || vdTreinoEnvioAtual) return;
      const aluno = state.aluno, sessao = vd4Sessao;
      const itens = vdTreinoLerFila(sessao.owner);
      if (!itens.size) return;
      vdTreinoEnvioAtual = sessao;
      clearTimeout(vdTreinoTentarNovamente);
      let falhou = false;
      try {
        for (const [chave,dados] of itens) {
          if (vd4Sessao !== sessao) return;
          try {
            const r = await api({action:'vdTreinoCheckin',codigo:aluno.codigo,tokenAluno:sessao.token,
              ...dados,_vdBackground:true});
            if (!r?.ok) { falhou = true; break; }
            vdTreinoFilaMemoria.delete(chave);
            vdTreinoGuardar(chave,null);
          } catch (_) { falhou = true; break; }
        }
      } finally {
        vdTreinoEnvioAtual = null;
        if (vd4Sessao !== sessao) vdTreinoSincronizar();
        else if (falhou) vdTreinoTentarNovamente = setTimeout(vdTreinoSincronizar,60000);
        else if ([...vdTreinoFilaMemoria.keys()].some(chave => chave.startsWith(vd4Chave('checkin-envio','',sessao.owner)))) vdTreinoSincronizar();
      }
    }

    function vdTreinoMostrarRecado() {
      const id = vdTreinoRecado?.id;
      vdTreinoMensagem.textContent = id ? vdTreinoRecado.mensagem : '';
      vdTreinoMensagem.hidden = !id;
      document.getElementById('vd-treino-titulo').textContent = id ? 'Recado para o treino de hoje' : 'Antes de começar';
      if (vdTreinoProximo) vdTreinoProximo.recado = id || '';
    }

    async function vdTreinoBuscarRecado() {
      if(vd4Sessao?.espelho)return;
      const sessao = vd4Sessao;
      const aluno = state.aluno;
      if (!sessao || !aluno || !navigator.onLine || vdTreinoConsulta === sessao ||
          Date.now()-vdTreinoUltimaConsulta < 30000) return;
      vdTreinoConsulta = sessao;
      vdTreinoUltimaConsulta = Date.now();
      try {
        const r = await api({action:'vdTreinoLerRecado',codigo:aluno.codigo,tokenAluno:sessao.token,_vdBackground:true});
        if (!r?.ok || vd4Sessao !== sessao) return;
        const recado = r.recado;
        const jaVisto = recado && (vdTreinoVistos.has(recado.id) ||
          Array.from(vdTreinoLerFila(sessao.owner).values()).some(item => item.recado === recado.id));
        vdTreinoRecado = jaVisto ? null : recado;
        if (vdTreinoDialogo.open) vdTreinoMostrarRecado();
      } catch (_) {
        // O check-in continua disponível com a conexão instável.
      } finally {
        if (vdTreinoConsulta === sessao) vdTreinoConsulta = null;
      }
    }

    function vdTreinoNoInicio() {
      if(vd4Sessao?.espelho)return;
      if (!vd4Sessao) return;
      setTimeout(vdTreinoBuscarRecado,0);
      setTimeout(vdTreinoSincronizar,0);
    }

    function vdTreinoLimparSessao() {
      vdTreinoProximo = vdTreinoRecado = null;
      vdTreinoConsulta = null;
      vdTreinoUltimaConsulta = 0;
      vdUltimoSinal=null;
      vdTreinoMarcados.clear();
      vdTreinoVistos.clear();
      clearTimeout(vdTreinoTentarNovamente);
      if (vdTreinoDialogo.open) vdTreinoDialogo.close();
      vdTreinoMensagem.textContent = '';
    }

    function vdTreinoIniciar(semana,sessao,iniciar) {
      if(vdTreinoDialogo.open)return;
      const destino = vdTreinoDestino(semana,sessao);
      if (!destino || vdTreinoJaIniciado(destino)) { iniciar(); return; }

      vdTreinoProximo = {...destino,iniciar,owner:vd4Sessao.owner};
      vdTreinoForm.reset();
      vdTreinoComecar.disabled = true;
      vdTreinoMostrarRecado();
      vdTreinoDialogo.showModal();
      vd46MarcarDia(destino.data);
      vdTreinoNoInicio();
    }

    vdTreinoForm.addEventListener('change', () => {
      vdTreinoComecar.disabled = !vdTreinoForm.querySelector('input[name="vd-treino-estado"]:checked');
    });

    vdTreinoForm.addEventListener('submit', e => {
      e.preventDefault();
      const resposta = vdTreinoForm.querySelector('input[name="vd-treino-estado"]:checked');
      const destino = vdTreinoProximo;
      if (!resposta || !destino || vd4Sessao?.owner !== destino.owner) return;
      vdUltimoSinal=null;
      destino.data=vdTreinoData();vd46MarcarDia(destino.data);

      { // O início independe do compartilhamento do estado emocional.
        const id = crypto.randomUUID();
        const dados = {id,somenteEmocao:true,estado:resposta.value,recado:destino.recado,data:destino.data,semana:destino.semana,sessao:destino.sessao,inicioEm:Date.now()};
        const chave = vd4Chave('checkin-envio',id,destino.owner);
        vdTreinoFilaMemoria.set(chave,dados);
        vdTreinoGuardar(chave,dados);
        if (destino.recado) {
          vdTreinoVistos.add(destino.recado);
          if (vdTreinoRecado?.id === destino.recado) vdTreinoRecado = null;
        }
      }
      vdTreinoProximo = null;
      vdTreinoDialogo.close();
      treinoInicioTs = Date.now();
      destino.iniciar();
      vdTreinoAtualizarBotao();
      setTimeout(vdTreinoSincronizar,0);
    });

    document.getElementById('vd-treino-cancelar').addEventListener('click',() => vdTreinoDialogo.close());
    vdTreinoDialogo.addEventListener('close',()=>{
      if (vdTreinoDialogo.open) return;
      const cancelado=vdTreinoProximo;
      if(cancelado && vd4Sessao?.owner===cancelado.owner && state.aluno)
        api({action:'vd46Dispensou',codigo:state.aluno.codigo,data:cancelado.data,_vdBackground:true}).catch(()=>{});
      vdTreinoProximo=null;
      if(cancelado && vd4Sessao?.owner===cancelado.owner && !document.getElementById('vd83-workout').hidden)
        vd83Ir('screen-aluno-plano');
    });















    window.addEventListener('online',vdTreinoNoInicio);
    document.addEventListener('visibilitychange',() => {
      if (document.visibilityState === 'visible' && !document.getElementById('vd83-home').hidden) vdTreinoNoInicio();
    });

function n46el(root,tag,text='',cl=''){
 const e=document.createElement(tag);e.className=cl;e.textContent=text;root.append(e);return e
}
function n46date(){let d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function n46render(root,plan,date,mark,opened=[]){
 root.classList.add('nwrap');
 const items=plan.texto.split(/^---$/m).map((s,i)=>{
 const lines=s.trim().split('\n'),title=lines.shift(),norm=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const meal=/^(?:(?:\d{1,2}[:h]\d{0,2})\s*[-–—:]?\s*)?(cafe|desjejum|lanche|colacao|almoco|jantar|ceia|pre[- ]?treino|pos[- ]?treino|refeicao|merenda|brunch|desjejum|\d{1,2}[:h]\d{0,2})\b/.test(norm(title));
 const note=!meal&&(/^(orienta|introducao|planejamento alimentar|plano alimentar|observac|hidratacao|suplementacao|lista de|receitas|campos do formulario|informacoes|recomendac|notas)/.test(norm(title))||/orientacao nutricional|planejamento alimentar/.test(norm(lines.slice(0,5).join(' '))));
 return {title,lines,i,note}
 });
 const meals=items.filter(a=>!a.note),notes=items.filter(a=>a.note),done=plan.dias[date]||[],count=meals.filter(x=>done.includes(x.i)).length;
 const stat=n46el(root,'div','','nstat'),left=n46el(stat,'div');
 n46el(left,'div',(n46date()===date?'HOJE  ·  ':'')+date.split('-').reverse().join('/'),'ntag');
 n46el(left,'b',meals.length?count+' de '+meals.length+' refeições':'Confira o plano');
 n46el(left,'small',mark?'Toque em ✓ para registrar.':done.length&&count?'Marcadas pelo aluno':'Sem refeições marcadas');
 if(meals.length){
 const pct=Math.round(count*100/meals.length),ring=n46el(stat,'div','','ncircle');ring.style.setProperty('--pct',pct+'%');n46el(ring,'span',pct+'%');
 }
 function fold(parent,item,num){
 const yes=done.includes(item.i),card=n46el(parent,'details','',item.note?'nnotes':yes?'nyes':'');
 card.dataset.meal=item.i;card.open=opened.includes(String(item.i));
 const head=n46el(card,'summary');
 n46el(head,'span',item.note?'ⓘ':yes?'✓':String(num+1).padStart(2,'0'),'nidx');
 const label=n46el(head,'span',item.note?'Orientações do plano':item.title);
 if(!mark&&!item.note)n46el(label,'small',yes?'Marcada':'Sem marcação');
 const body=item.note?[item.title,...item.lines]:item.lines;
 n46el(card,'div',body.join('\n')||item.title,'ntext');
 }
 meals.forEach((item,i)=>{
 const row=n46el(root,'div','','nrow');fold(row,item,i);
 if(mark){const b=n46el(row,'button','✓');b.type='button';b.setAttribute('aria-pressed',String(done.includes(item.i)));b.setAttribute('aria-label','Registrar '+item.title);b.onclick=()=>mark(item.i)}
 });
 notes.forEach(item=>fold(root,item,0));
 if(notes.length)n46el(root,'small','Orientações ficam fora da contagem de refeições.');
}
const n46manager=(()=>{
 const q=id=>document.getElementById(id),dlg=q('nut46'),report=q('nreport'),list=q('nlist'),search=q('nsearch');
 let seq=0,pin='',people=[],selected='';
 function close(){seq++;pin='';selected='';people=[];list.replaceChildren();report.replaceChildren();search.value='';if(dlg.open)dlg.close()}
 q('nclose').onclick=close;dlg.oncancel=e=>{e.preventDefault();close()};
 function draw(){
 list.replaceChildren();const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const rows=people.filter(a=>norm(a.nome+' '+a.codigo).includes(norm(search.value.trim())));
 rows.forEach(a=>{const b=n46el(list,'button',a.nome||a.codigo);b.type='button';n46el(b,'small',a.codigo);b.setAttribute('aria-pressed',String(a.codigo===selected));b.onclick=()=>load(a)});
 if(!rows.length)n46el(list,'small','Nenhum aluno encontrado.');
 }
 search.oninput=()=>{seq++;selected='';report.replaceChildren();draw()};
 async function load(a){
 const id=++seq,code=a.codigo;selected=code;draw();list.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
 report.replaceChildren();n46el(report,'h3',a.nome||code);n46el(report,'small',code+'   ·   Somente leitura');
 const status=n46el(report,'p','Consultando plano…');
 const live=()=>id===seq&&dlg.open&&pin===state.coachPin&&selected===code;
 try{
 const r=await api({action:'vd45DietaCoach',pin,codigo:code,_vdBackground:true});
 if(!live())return;
 if(!r?.ok||String(r.codigo)!==code)throw Error();
 if(!r.plano.texto){status.textContent='Nenhum plano alimentar salvo.';return}
 status.remove();
 const pick=n46el(report,'select');pick.setAttribute('aria-label','Dia do registro');
 const today=n46date(),days=Object.keys(r.plano.dias).filter(k=>k!==today).sort().reverse();
 pick.add(new Option('Hoje · '+today.split('-').reverse().join('/'),today));
 days.forEach(d=>pick.add(new Option('Registros de '+d.split('-').reverse().join('/'),d)));
 const view=n46el(report,'div');pick.onchange=()=>{view.replaceChildren();n46render(view,r.plano,pick.value)};pick.onchange();
 n46el(report,'small','As marcações são do aluno. Um item sem marcação não confirma que a refeição foi pulada.');
 }catch(e){if(live())status.textContent='Falha na consulta. Selecione o aluno para tentar novamente.'}
 }
 function open(a){
 close();pin=state.coachPin;if(!pin)return;
 people=(state.coachAlunos||[]).filter(p=>p.codigo).map(p=>({nome:p.nome,codigo:String(p.codigo)}));
 if(a&&!people.some(x=>x.codigo===String(a.codigo)))people.unshift({nome:a.nome,codigo:String(a.codigo)});
 dlg.showModal();draw();
 if(a)load(people.find(x=>x.codigo===String(a.codigo)));else{n46el(report,'h3','Selecione um aluno');n46el(report,'p','Consulte o plano e as marcações por data.');search.focus()}
 }
 return {open,close}
})();
function vd45LimparDieta(){n46manager.close();const b=document.getElementById('vd45-consulta');b.hidden=true;b.replaceChildren()}
function vd45PrepararDieta(ctx,nome){
 const box=document.getElementById('vd45-consulta');box.hidden=false;
 const b=n46el(box,'button','Alimentação','btn-outline-gold');b.type='button';
 b.onclick=()=>{if(ctx===vdTreinoContexto&&state.coachPin===ctx.pin)n46manager.open({codigo:ctx.codigo,nome})}
}

    function vdTreinoFecharPainel() {
      vd45LimparDieta();
      vdTreinoContexto = null;
      vdTreinoPainel.open = false;
      vdTreinoPainel.hidden = true;
      vdTreinoTexto.value = '';
    }

    function vdTreinoPrepararPainel(codigo,nome) {
      vdTreinoFecharPainel();
      if (!vd08Contexto?.treinador) return;
      vdTreinoContexto = {codigo,pin:state.coachPin,carregado:false,carregando:false,anterior:'',envio:null};
      document.getElementById('vd-treino-destinatario').textContent = nome || codigo;
      vdTreinoStatus.textContent = vdTreinoUltimo.textContent = '';
      vdTreinoTexto.disabled = false;
      vdTreinoEnviar.disabled = true;
      vdTreinoPainel.hidden = false;
      vd45PrepararDieta(vdTreinoContexto,nome);
    }

    function vdTreinoEstadoRecado(recado) {
      return recado ? (recado.lido ? 'Último recado lido.' : 'Recado disponível para o próximo treino.') : '';
    }

    async function vdTreinoCarregarPainel() {
      const c = vdTreinoContexto;
      if (!c || c.carregando || c.carregado || !vdTreinoPainel.open) return;
      c.carregando = true;
      vdTreinoStatus.textContent = 'Carregando…';
      try {
        const r = await api({action:'vdTreinoPainel',codigo:c.codigo,pin:c.pin,_vdBackground:true});
        if (vdTreinoContexto !== c) return;
        if (!r?.ok) throw Error();
        c.anterior = r.recado?.id || '';
        c.carregado = true;
        const u = r.ultimo;
        vdTreinoUltimo.textContent = u ?
          [vdTreinoEmocoes[u.estado],u.data,'Semana '+u.semana,'Sessão '+u.sessao].join(' · ') : 'Nenhuma resposta registrada.';
        vdTreinoStatus.textContent = vdTreinoEstadoRecado(r.recado);
        vdTreinoEnviar.disabled = false;
      } catch (_) {
        if (vdTreinoContexto === c) vdTreinoStatus.textContent = 'Feche e reabra o painel para tentar novamente.';
      } finally { c.carregando = false; }
    }

    vdTreinoPainel.addEventListener('toggle',vdTreinoCarregarPainel);
    document.getElementById('vd-treino-modelos').addEventListener('click', e => {
      const botao = e.target.closest('[data-modelo]');
      if (!botao || vdTreinoTexto.disabled) return;
      vdTreinoTexto.value = vdTreinoModelos[botao.dataset.modelo];
      vdTreinoTexto.focus();
    });
    vdTreinoFormCoach.addEventListener('submit',async e => {
      e.preventDefault();
      const c = vdTreinoContexto;
      const mensagem = vdTreinoTexto.value.trim();
      if (!c?.carregado || !mensagem || vdTreinoEnviar.disabled) return;
      if (c.envio?.mensagem !== mensagem) c.envio = {id:crypto.randomUUID(),mensagem};
      vdTreinoTexto.disabled = vdTreinoEnviar.disabled = true;
      vdTreinoStatus.textContent = 'Enviando…';
      try {
        const r = await api({action:'vdTreinoEnviarRecado',codigo:c.codigo,pin:c.pin,
          anterior:c.anterior,...c.envio,_vdBackground:true});
        if (vdTreinoContexto !== c) return;
        if (!r?.ok || !r.recado) throw Error(r?.erro || 'Envio ainda sem confirmação. Tente novamente.');
        c.anterior = r.recado.id;
        c.envio = null;
        vdTreinoTexto.value = '';
        vdTreinoStatus.textContent = vdTreinoEstadoRecado(r.recado);
      } catch (erro) {
        if (vdTreinoContexto === c) {
          if (erro.message.includes('O recado mudou.')) c.carregado = false;
          vdTreinoStatus.textContent = erro.message;
        }
      } finally {
        if (vdTreinoContexto === c) {
          vdTreinoTexto.disabled = false;
          vdTreinoEnviar.disabled = !c.carregado;
        }
      }
    });

    const evolucaoContent = document.getElementById('evolucao-content');

    document.getElementById('btn-evolucao-voltar').addEventListener('click', () => {
      navigateTo(state.evolucaoOrigin || 'screen-home');
    });

    function vd83AbrirFrequencia() {
      if (state.aluno) abrirEvolucao(state.aluno.codigo,state.aluno.nome,'screen-aluno-plano','frequencia');
    }
    function abrirEvolucao(codigo, nome, origin, modo, referencia) {
      state.vd83ModoEvolucao = origin === 'screen-aluno-plano' ? (modo || 'evolucao') : 'ambos';
      document.getElementById('screen-evolucao').dataset.vdVisao = state.vd83ModoEvolucao;
      const titulos = {frequencia:'Frequência e meta semanal',evolucao:'Minha evolução',ambos:'Acompanhamento do aluno'};
      document.querySelector('#screen-evolucao .nav-title').textContent = titulos[state.vd83ModoEvolucao];
      vd13Relatorio.hidden = true;
      evolucaoContent.hidden = false;
      state.evolucaoOrigin = origin || 'screen-home';
      state.evolucaoTarget = { codigo, nome, referencia };
      const subEl = document.getElementById('evolucao-subtitulo');
      const infoEl = document.getElementById('evolucao-header-info');
      if (['screen-coach-painel','screen-prescrever','screen-adesao'].includes(origin)) {
        subEl.textContent = nome || codigo;
        subEl.style.display = 'block';
        infoEl.style.display = 'none';
      } else {
        subEl.textContent = '';
        subEl.style.display = 'none';
        infoEl.style.display = 'none';
      }
      document.getElementById('evolucao-aluno-nome').textContent = nome || codigo;
      document.getElementById('evolucao-aluno-codigo').textContent = codigo;
      navigateTo('screen-evolucao');
      vd08Preparar(codigo,nome,origin);
      vdTreinoPrepararPainel(codigo,nome);
      carregarHistoricoEvolucao();
    }

    async function carregarHistoricoEvolucao() {
      const alvo = state.evolucaoTarget;
      if (!alvo?.codigo) return;
      const codigo = alvo.codigo;
      const visivel = () => state.evolucaoTarget === alvo &&
        document.getElementById('screen-evolucao').classList.contains('active');
      evolucaoContent.hidden = false;
      document.getElementById("vd-calendario-frequencia").style.display = "none";
      evolucaoContent.innerHTML = `
        <div class="vd-card" style="text-align: center; color: #9A9A9A; padding: 36px 16px;">
          Buscando histórico de treinos...
        </div>
      `;
      try {
        const resp = await api({ action: 'historico', codigo: codigo, pin:state.evolucaoOrigin === 'screen-aluno-plano' ? '' : state.coachPin, incluirMetaVD95: true, emociograma437: !!vd08Contexto?.treinador });
        if (!visivel()) return;
        if (resp && resp.ok) {
          const rawItems = Array.isArray(resp.registros || resp.itens || resp.historico || resp.dados)
            ? (resp.registros || resp.itens || resp.historico || resp.dados)
            : [];
          if (state.vd83ModoEvolucao !== 'evolucao') renderCalendarioFrequencia(rawItems, resp.meta95);
          if (state.vd83ModoEvolucao === 'ambos') vd13RelatorioTreinador(rawItems,alvo.referencia,resp.emociograma437);
          if (state.vd83ModoEvolucao !== 'frequencia') renderEvolucao(rawItems, resp.meta95);
          else { evolucaoContent.innerHTML = ''; evolucaoContent.hidden = true; }
        } else {
          const errMsg = (resp && resp.erro) ? resp.erro : 'Erro ao carregar histórico';
          renderEvolucaoErro(errMsg);
        }
      } catch (err) {
        if (visivel()) renderEvolucaoErro(err.message || 'Sem conexão com a planilha');
      }
    }

     
     
    function renderCalendarioFrequencia(registros, meta95) {
      const painel = document.getElementById('vd-calendario-frequencia');
      if (!painel) return;
      const datas = new Set();
      (Array.isArray(registros) ? registros : []).forEach(function(item) {
        const texto = String(item.data || item.Data || '').trim();
        let ano, mes, dia;
        let m = texto.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
        if (m) { dia=+m[1]; mes=+m[2]; ano=+m[3]; }
        else {
          m = texto.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|T)/);
          if (!m) return;
          ano=+m[1]; mes=+m[2]; dia=+m[3];
        }
        const d = new Date(ano, mes-1, dia);
        if (d.getFullYear()===ano && d.getMonth()===mes-1 && d.getDate()===dia) {
          datas.add(ano+'-'+String(mes).padStart(2,'0')+'-'+String(dia).padStart(2,'0'));
        }
      });
      const hoje = new Date();
      let ano = hoje.getFullYear(), mes = hoje.getMonth();
      const meses = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
      painel.style.display = 'block';
      const anos = Array.from(new Set([hoje.getFullYear(), ...Array.from(datas, d => Number(d.slice(0,4)))])).sort((a,b)=>b-a);
      let anual = false, anoAnual = ano;

      function desenharAnual() {
        // O mesmo conjunto de dias que alimenta a visão mensal é a fonte da visão anual.
        const prefixo = anoAnual + '-';
        const contagem = Array(12).fill(0);
        datas.forEach(data => {
          if (data.startsWith(prefixo)) contagem[Number(data.slice(5,7))-1]++;
        });
        const diasNoAno = contagem.reduce((soma,n)=>soma+n,0);
        const opcoes = anos.includes(anoAnual) ? anos : [...anos,anoAnual].sort((a,b)=>b-a);
        const seletor = opcoes.map(y=>'<option value="'+y+'"'+(y===anoAnual?' selected':'')+'>'+y+'</option>').join('');
        const cards = meses.map((nome,i)=>{
          const inicio = new Date(anoAnual,i,1).getDay();
          const ultimo = new Date(anoAnual,i+1,0).getDate();
          const mesChave = prefixo+String(i+1).padStart(2,'0')+'-';
          let mini = '<span class="vd10-cal-vazio"></span>'.repeat(inicio);
          for(let dia=1;dia<=ultimo;dia++){
            const feito=datas.has(mesChave+String(dia).padStart(2,'0'));
            mini+='<span'+(feito?' class="vd10-cal-treino"':'')+'>'+dia+'</span>';
          }
          return '<button type="button" class="vd10-cal-mes" data-mes="'+i+'" aria-label="Ver '+nome+' de '+anoAnual+', '+contagem[i]+' dias com treino registrado">'+
            '<strong>'+nome.charAt(0).toUpperCase()+nome.slice(1)+'</strong><small>'+contagem[i]+' '+(contagem[i]===1?'dia de treino':'dias de treino')+
            '</small><span class="vd10-cal-dias" aria-hidden="true">'+mini+'</span></button>';
        }).join('');
        return '<div class="vd10-cal-resumo"><strong>'+diasNoAno+' '+(diasNoAno===1?'dia com treino registrado':'dias com treino registrado')+
          ' · '+contagem.filter(Boolean).length+' de 12 meses com registro</strong>'+
          '<label>Ano <select class="vd-select" id="vd10-cal-ano">'+seletor+'</select></label></div>'+
          '<div class="vd10-cal-grade">'+cards+'</div>'+
          '<p class="vd10-cal-legenda">Verde indica dia com treino registrado. Toque em um mês para ver os detalhes.</p>';
      }

      function desenhar() {
        const primeiro = new Date(ano,mes,1).getDay();
        const total = new Date(ano,mes+1,0).getDate();
        let diasHtml = '';
        for (let i=0;i<primeiro;i++) diasHtml += '<span></span>';
        let realizados=0;
        for (let d=1;d<=total;d++) {
          const chave=ano+'-'+String(mes+1).padStart(2,'0')+'-'+String(d).padStart(2,'0');
          const fez=datas.has(chave);
          if (fez) realizados++;
          diasHtml += '<span class="vd10-cal-dia'+(fez?' vd10-cal-feito':'')+'" title="'+(fez?'Treino registrado':'Sem registro de treino')+'">'+d+'</span>';
        }
        const painelMeta = '<div style="margin-bottom:16px">'+vd95HTML(meta95)+'</div>';
        const controle = '<div class="vd10-cal-acoes" role="group" aria-label="Visualização do calendário">'+
          '<button type="button" class="btn-ghost-sm" id="vd10-cal-mensal" aria-pressed="'+!anual+'">Mensal</button>'+
          '<button type="button" class="btn-ghost-sm" id="vd10-cal-anual" aria-pressed="'+anual+'">Anual</button></div>';
        painel.innerHTML = painelMeta + controle + (anual ? desenharAnual() : '<div class="vd10-cal-mensal">'+
          '<h3>Calendário de frequência</h3><div class="vd10-cal-mesnav"><button type="button" id="vd-cal-ant" aria-label="Mês anterior">◀</button>'+
          '<time datetime="'+ano+'-'+String(mes+1).padStart(2,'0')+'">'+meses[mes]+' '+ano+'</time>'+
          '<button type="button" id="vd-cal-prox" aria-label="Próximo mês">▶</button></div>'+
          '<div class="vd10-cal-mensalgrade vd10-cal-semana">'+
          ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].map(x=>'<span>'+x+'</span>').join('')+'</div>'+
          '<div class="vd10-cal-mensalgrade">'+diasHtml+'</div>'+
          '<p class="vd10-cal-legenda"><b>'+realizados+'</b> '+(realizados===1?'dia com treino registrado':'dias com treino registrado')+' neste mês.</p>'+
          '<p class="vd10-cal-legenda">Os dias sublinhados têm treino registrado. Cada dia conta uma vez.</p></div>');
        const mensalBtn=painel.querySelector('#vd10-cal-mensal');
        const anualBtn=painel.querySelector('#vd10-cal-anual');
        mensalBtn.onclick=()=>{if(anual){anual=false;desenhar();painel.querySelector('#vd10-cal-mensal').focus();}};
        anualBtn.onclick=()=>{if(!anual){anual=true;anoAnual=ano;desenhar();painel.querySelector('#vd10-cal-anual').focus();}};
        if(anual){
          painel.querySelector('#vd10-cal-ano').onchange=function(){
            anoAnual=Number(this.value);desenhar();painel.querySelector('#vd10-cal-ano').focus();
          };
          painel.querySelectorAll('[data-mes]').forEach(btn=>btn.onclick=()=>{
            ano=anoAnual;mes=Number(btn.dataset.mes);anual=false;desenhar();
            painel.querySelector('#vd10-cal-mensal').focus();
          });
          return;
        }
        painel.querySelector('#vd-cal-ant').addEventListener('click',function(){mes--;if(mes<0){mes=11;ano--;}desenhar();});
        painel.querySelector('#vd-cal-prox').addEventListener('click',function(){mes++;if(mes>11){mes=0;ano++;}desenhar();});
      }
      desenhar();
    }

    function renderEvolucaoErro(msg) {
      evolucaoContent.innerHTML = `
        <div class="vd-card" style="text-align: center; padding: 24px 16px;">
          <div style="color: #FF6B6B; font-weight: 600; font-size: 14px; margin-bottom: 14px;">
            ${escapeHtml(msg)}
          </div>
          <button type="button" class="btn-outline-gold" id="btn-tentar-novamente-evolucao" style="max-width: 200px; margin: 0 auto; padding: 10px;">
            Tentar novamente
          </button>
        </div>
      `;
      document.getElementById('btn-tentar-novamente-evolucao').addEventListener('click', carregarHistoricoEvolucao);
    }

    function renderEvolucao(items, meta) {
      if (state.vd83ModoEvolucao === 'evolucao') return vd43Aluno(items || [],meta);
      if (!items || items.length === 0) {
        renderEvolucaoVazia();
        return;
      }
      const mapExercicios = {};
      items.forEach(it => {
        const rawNome = (it.exercicio || it.Exercicio || '').trim();
        if (!rawNome) return;
        const key = rawNome.toLowerCase();
        if (!mapExercicios[key]) {
          mapExercicios[key] = { nomeOriginal: rawNome, registros: [] };
        }
        const cargaNum = parseFloat(String(it.carga || it.Carga || 0).replace(',', '.'));
        const cargaPrimeira = parseFloat(String(it.cargaPrimeira !== undefined ? it.cargaPrimeira : it.carga || 0).replace(',', '.'));
        const cargaUltima = parseFloat(String(it.cargaUltima !== undefined ? it.cargaUltima : it.carga || 0).replace(',', '.'));
        const semanaVal = it.semana || it.Semana || '';
        const dataVal = it.data || it.Data || '';
        mapExercicios[key].registros.push({
          semana: semanaVal,
          data: dataVal,
          carga: isNaN(cargaNum) ? 0 : cargaNum,
          cargaPrimeira: isNaN(cargaPrimeira) ? 0 : cargaPrimeira,
          cargaUltima: isNaN(cargaUltima) ? 0 : cargaUltima,
          cargas: it.cargas || '',
          reps: it.reps || it.Reps || '',
          series: it.series || it.Series || '',
          rpe: it.rpe || it.Rpe || ''
        });
      });
      const exerciciosList = Object.values(mapExercicios);
      if (exerciciosList.length === 0) {
        if (state.vd83ModoEvolucao === 'ambos') evolucaoContent.innerHTML = '';
        else renderEvolucaoVazia();
        return;
      }
      exerciciosList.sort((a, b) => {
        if (b.registros.length !== a.registros.length) {
          return b.registros.length - a.registros.length;
        }
        return a.nomeOriginal.localeCompare(b.nomeOriginal, 'pt-BR');
      });
       
       
      const historicoCronologico = items.map((it, indice) => {
        const data = String(it.data || it.Data || '').trim();
        const nome = String(it.exercicio || it.Exercicio || '').trim();
        if (!nome) return null;
        const cargas = String(it.cargas || '').trim();
        const repsPorSerie = String(it.repsPorSerie || '').trim();
        const carga = it.cargaUltima !== undefined ? it.cargaUltima : (it.carga !== undefined ? it.carga : (it.Carga || 0));
        const serie = it.series !== undefined ? it.series : (it.Series || '');
        const reps = it.reps !== undefined ? it.reps : (it.Reps || '');
        const sessao = String(it.sessao || it.Sessao || '').trim();
        const semana = it.semana !== undefined ? it.semana : (it.Semana || '');
        const partes = data.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
        const ordem = partes ? Number(partes[3] + partes[2].padStart(2, '0') + partes[1].padStart(2, '0')) : 0;
        return { data, nome, cargas, repsPorSerie, carga, serie, reps, sessao, semana, ordem, indice };
      }).filter(Boolean).sort((a, b) => b.ordem - a.ordem || b.indice - a.indice);
      const historicoDetalhadoHtml = `<div class="vd-card" style="border-color:rgba(255,201,60,.35)">
        <div style="font-size:17px;font-weight:800;color:#FFC93C;margin-bottom:5px">Histórico de treinos executados</div>
        <div style="font-size:12px;color:#9A9A9A;margin-bottom:14px">${historicoCronologico.length} registro(s) salvos. Independente da prescrição atual.</div>
        <div style="max-height:480px;overflow-y:auto">${historicoCronologico.map(reg => `
          <div style="padding:12px 0;border-top:1px solid #292929">
            <div style="font-size:12px;color:#FFC93C;font-weight:700">${escapeHtml(reg.data || 'Data não informada')}${reg.sessao ? ' · Treino ' + escapeHtml(reg.sessao) : ''}${reg.semana !== '' ? ' · Semana ' + escapeHtml(String(reg.semana)) : ''}</div>
            <div style="font-size:14px;font-weight:700;margin:5px 0">${escapeHtml(reg.nome)}</div>
            <div style="font-size:12px;color:#C9C9C9">${escapeHtml(String(reg.serie))} séries · ${escapeHtml(String(reg.reps))} repetições · ${escapeHtml(String(reg.carga))} kg${reg.cargas ? ' · Cargas por série: ' + escapeHtml(reg.cargas.replaceAll('//',' + ')) : ''}${reg.repsPorSerie ? ' · Repetições por série: ' + escapeHtml(reg.repsPorSerie) : ''}</div>
          </div>`).join('')}</div>
      </div>`;
      const painelTreinador = state.vd83ModoEvolucao === 'ambos';
      const graficos = exerciciosList.map(ex => {
        const regs = ex.registros;
        const primeira = regs[0].cargaPrimeira;
        const ultima = regs[regs.length - 1].cargaUltima;
        let varPct = 0;
        let deltaHtml = '<span style="color: #9A9A9A; font-weight: 700;">0%</span>';
        if (primeira > 0) {
          varPct = ((ultima - primeira) / primeira) * 100;
          if (varPct > 0) {
            deltaHtml = `<span style="color: #3DDC84; font-weight: 700;">+${varPct.toFixed(1)}%</span>`;
          } else if (varPct < 0) {
            deltaHtml = `<span style="color: #FF6B6B; font-weight: 700;">${varPct.toFixed(1)}%</span>`;
          }
        } else if (ultima > 0) {
          deltaHtml = `<span style="color: #3DDC84; font-weight: 700;">+${ultima} kg</span>`;
        }
        const maxCargaEx = Math.max(...regs.map(r => r.cargaUltima), 1);
        const barsHtml = regs.map((reg, idx) => {
          const pct = Math.max(4, Math.round((reg.cargaUltima / maxCargaEx) * 100));
          const semanaLabel = reg.semana ? `S${reg.semana}` : (reg.data ? escapeHtml(reg.data) : `#${idx + 1}`);
          const piramideTxt = reg.cargas ? `<div style="font-size: 10px; color: #7A7A7A; margin-top: 2px;">${escapeHtml(reg.cargas.replaceAll('//',' + '))} kg</div>` : '';
          return `
            <div class="evolucao-row">
              <div class="evolucao-label-col" title="${escapeHtml(reg.data || '')}">${escapeHtml(semanaLabel)}</div>
              <div class="evolucao-bar-track">
                <div class="evolucao-bar-fill" style="width: ${pct}%;"></div>
              </div>
              <div class="evolucao-val-col">
                ${reg.cargaPrimeira !== reg.cargaUltima
                  ? `${reg.cargaPrimeira}→${reg.cargaUltima} kg`
                  : `${reg.cargaUltima} kg`}
              </div>
            </div>
            ${piramideTxt}
          `;
        }).join('');
        return `
          <div class="vd-card">
            <div style="font-weight: 700; font-size: 16px; color: #F5F5F5; line-height: 1.3; margin-bottom: 4px;">
              ${escapeHtml(ex.nomeOriginal)}
            </div>
            <div style="font-size: 13px; color: #9A9A9A; margin-bottom: 14px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 6px;">
              <span>Primeira: <b style="color: #F5F5F5;">${primeira} kg</b> → Última: <b style="color: #F5F5F5;">${ultima} kg</b></span>
              <span>${deltaHtml}</span>
            </div>
            <div style="padding-top: 4px;">
              ${barsHtml}
            </div>
          </div>
        `;
      }).join('');
      evolucaoContent.innerHTML = painelTreinador ?
        '<details class="vd-card vd13-cargas"><summary>Evolução de carga por exercício</summary><div>' + graficos + '</div></details>' :
        historicoDetalhadoHtml + graficos;
    }

    function renderEvolucaoVazia() {
      evolucaoContent.innerHTML = `
        <div class="vd-card" style="text-align: center; padding: 42px 24px;">
          <div style="font-size: 46px; opacity: 0.35; margin-bottom: 12px; filter: grayscale(1);">📊</div>
          <div style="font-size: 17px; font-weight: 700; color: #F5F5F5; margin-bottom: 8px;">
            Nenhum treino registrado ainda
          </div>
          <div style="font-size: 13px; color: #9A9A9A; line-height: 1.5; max-width: 320px; margin: 0 auto;">
            A evolução aparece aqui assim que o aluno salvar o primeiro treino executado.
          </div>
        </div>
      `;
    }

    var VERSAO_TERMO_CLIENT = '1.0';

    async function verificarAceiteAluno(aceiteInicial) {
      if (!state.aluno || !state.aluno.codigo) return;
      try {
        var resp = aceiteInicial || await api({ action: 'verificarAceite', codigo: state.aluno.codigo });
        if (resp && resp.aceito) {
          talvezMostrarOnboarding();
          return;
        }
        abrirModalAceite();
      } catch (err) {
        console.warn('verificarAceite falhou, abrindo modal por seguranca:', err);
        abrirModalAceite();
      }
    }

    function abrirModalAceite() {
      var dlg = document.getElementById('dialog-aceite');
      if (!dlg) {
        console.warn('dialog-aceite nao encontrado no DOM');
        return;
      }
      if (dlg.showModal && !dlg.open) dlg.showModal();
    }

    function fecharModalAceite() {
      var dlg = document.getElementById('dialog-aceite');
      if (!dlg) return;
      if (dlg.open) dlg.close();
    }

    async function aceitarTermo() {
      if (!state.aluno || !state.aluno.codigo) return;
      var btn = document.getElementById('btn-aceitar-termo');
      var erroEl = document.getElementById('aceite-erro');
      btn.disabled = true;
      btn.textContent = 'REGISTRANDO...';
      erroEl.style.display = 'none';
      try {
        var resp = await api({
          action: 'registrarAceite',
          codigo: state.aluno.codigo,
          userAgent: navigator.userAgent || ''
        });
        if (resp && (resp.ok || resp.jaAceitou)) {
          fecharModalAceite();
          showToast('Aceite registrado. Bom treino!', 'success');
          btn.disabled = false;
          btn.textContent = 'LI E ACEITO AS CONDIÇÕES';
          talvezMostrarOnboarding();
          return;
        }
        erroEl.textContent = (resp && resp.erro) || 'Não foi possível registrar o aceite.';
        erroEl.style.display = 'block';
      } catch (err) {
        erroEl.textContent = err.message || 'Sem conexão com a planilha.';
        erroEl.style.display = 'block';
      }
      btn.disabled = false;
      btn.textContent = 'LI E ACEITO AS CONDIÇÕES';
    }

    (function registrarBotaoAceite() {
      function ligar() {
        var btnAceite = document.getElementById('btn-aceitar-termo');
        if (btnAceite) {
          btnAceite.addEventListener('click', aceitarTermo);
        }
      }
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', ligar);
      } else {
        ligar();
      }
    })();

     
     
     
    let cmpDados = null;

    function initComparar() {
      const selA = document.getElementById('cmp-semana-a');
      const selB = document.getElementById('cmp-semana-b');
      const selBase = document.getElementById('cmp-base');
      const selAba = document.getElementById('cmp-aba');
      if (!selA || !selB) return;

      window.carregarComparacao = async function () {
        if (!state.activePrescAluno) return;
        const params = {
          action: 'compararSemanas',
          codigo: state.activePrescAluno.codigo,
          semanaA: selA.value,
          semanaB: selB.value,
          base: selBase.value,
          pin: state.coachPin
        };
        try {
          const resp = await api(params);
          if (resp && resp.ok) {
            cmpDados = resp;
            renderComparacao();
          } else {
            showToast((resp && resp.erro) || 'Erro ao comparar semanas', 'error');
          }
        } catch (err) {
          showToast(err.message || 'Sem conexão com a planilha', 'error');
        }
      };

      function fmtVar(v) {
        if (v === 0) return '<span style="color:#9A9A9A; font-weight:700;">0%</span>';
        if (v > 0) return `<span style="color:#3DDC84; font-weight:700;">+${v}%</span>`;
        return `<span style="color:#FF6B6B; font-weight:700;">${v}%</span>`;
      }

      function fmtNum(n) {
        return Math.round(n).toLocaleString('pt-BR');
      }

      window.renderComparacao = function () {
        if (!cmpDados) return;
        const t = cmpDados.totais;
        const elTot = document.getElementById('cmp-totais');
        const elCon = document.getElementById('cmp-conteudo');
        elTot.innerHTML = `
          <div class="vd-card" style="border-left: 3px solid #FFC93C;">
            <div style="font-size: 12px; color: #9A9A9A; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 10px;">
              Totais · Semana ${cmpDados.semanaA} → Semana ${cmpDados.semanaB}
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
              <div>
                <div style="font-size: 11px; color: #9A9A9A;">Séries</div>
                <div style="font-size: 18px; font-weight: 700; color: #F5F5F5;">
                  ${t.seriesA.toFixed(1)} → ${t.seriesB.toFixed(1)}
                </div>
                <div style="font-size: 12px; margin-top: 2px;">${fmtVar(t.varSeries)}</div>
              </div>
              <div>
                <div style="font-size: 11px; color: #9A9A9A;">Volume</div>
                <div style="font-size: 18px; font-weight: 700; color: #F5F5F5;">
                  ${fmtNum(t.volumeA)} → ${fmtNum(t.volumeB)} kg
                </div>
                <div style="font-size: 12px; margin-top: 2px;">${fmtVar(t.varVolume)}</div>
              </div>
            </div>
          </div>
        `;
        const aba = selAba.value;
        if (aba === 'grupo') {
          const lista = cmpDados.porGrupo || [];
          if (!lista.length) {
            elCon.innerHTML = '<div class="vd-card" style="text-align:center; color:#9A9A9A; padding:24px;">Sem dados de grupo nas semanas selecionadas.</div>';
            return;
          }
          let html = `<div class="vd-card" style="padding: 0; overflow: hidden;">
            <table style="width:100%; border-collapse:collapse; font-size:13px;">
              <thead>
                <tr style="border-bottom:1px solid #333; background:#0d0d0d;">
                  <th style="text-align:left; padding:10px 12px; color:#9A9A9A; font-size:11px; text-transform:uppercase;">Grupo</th>
                  <th style="text-align:right; padding:10px 8px; color:#9A9A9A; font-size:11px; text-transform:uppercase;">S${cmpDados.semanaA}</th>
                  <th style="text-align:right; padding:10px 8px; color:#9A9A9A; font-size:11px; text-transform:uppercase;">S${cmpDados.semanaB}</th>
                  <th style="text-align:right; padding:10px 12px; color:#9A9A9A; font-size:11px; text-transform:uppercase;">Var.</th>
                </tr>
              </thead>
              <tbody>`;
          lista.forEach(g => {
            html += `<tr style="border-bottom:1px solid #1f1f1f;">
              <td style="padding:10px 12px; color:#F5F5F5; font-weight:600;">${escapeHtml(g.grupo)}</td>
              <td style="text-align:right; padding:10px 8px; color:#F5F5F5;">${g.seriesA.toFixed(1)}</td>
              <td style="text-align:right; padding:10px 8px; color:#F5F5F5;">${g.seriesB.toFixed(1)}</td>
              <td style="text-align:right; padding:10px 12px;">${fmtVar(g.varSeries)}</td>
            </tr>`;
            if (g.temCarga) {
              html += `<tr style="border-bottom:1px solid #1f1f1f; background:#0a0a0a;">
                <td style="padding:4px 12px 10px 12px; color:#7A7A7A; font-size:11px;">volume</td>
                <td style="text-align:right; padding:4px 8px 10px 8px; color:#7A7A7A; font-size:11px;">${fmtNum(g.volumeA)}</td>
                <td style="text-align:right; padding:4px 8px 10px 8px; color:#7A7A7A; font-size:11px;">${fmtNum(g.volumeB)}</td>
                <td style="text-align:right; padding:4px 12px 10px 12px; font-size:11px;">${fmtVar(g.varVolume)}</td>
              </tr>`;
            }
          });
          html += `</tbody></table></div>`;
          elCon.innerHTML = html;
          return;
        }
        const listaEx = cmpDados.porExercicio || [];
        if (!listaEx.length) {
          elCon.innerHTML = '<div class="vd-card" style="text-align:center; color:#9A9A9A; padding:24px;">Sem dados de exercício nas semanas selecionadas.</div>';
          return;
        }
        function corLeitura(l) {
          if (l === 'Progressão limpa') return '#3DDC84';
          if (l === 'Sinal de fadiga' || l === 'Recuperação comprometida') return '#FF6B6B';
          if (l === 'Atenção: carga e esforço subiram') return '#FFC93C';
          if (l === 'RPE não registrado') return '#7A7A7A';
          return '#9A9A9A';
        }
        let html = `<div class="vd-card" style="padding: 0; overflow: hidden;">
          <table style="width:100%; border-collapse:collapse; font-size:13px;">
            <thead>
              <tr style="border-bottom:1px solid #333; background:#0d0d0d;">
                <th style="text-align:left; padding:10px 12px; color:#9A9A9A; font-size:11px; text-transform:uppercase;">Exercício</th>
                <th style="text-align:right; padding:10px 8px; color:#9A9A9A; font-size:11px; text-transform:uppercase;">S${cmpDados.semanaA}</th>
                <th style="text-align:right; padding:10px 8px; color:#9A9A9A; font-size:11px; text-transform:uppercase;">S${cmpDados.semanaB}</th>
                <th style="text-align:right; padding:10px 12px; color:#9A9A9A; font-size:11px; text-transform:uppercase;">Var.</th>
              </tr>
            </thead>
            <tbody>`;
        listaEx.forEach(e => {
          const rpeA = (e.rpeA && e.rpeA > 0) ? e.rpeA.toFixed(1) : '—';
          const rpeB = (e.rpeB && e.rpeB > 0) ? e.rpeB.toFixed(1) : '—';
          const temRpe = (e.rpeA > 0 || e.rpeB > 0);
          html += `<tr style="border-bottom:1px solid #1f1f1f;">
            <td style="padding:10px 12px; color:#F5F5F5; font-weight:600;">${escapeHtml(e.exercicio)}</td>
            <td style="text-align:right; padding:10px 8px; color:#F5F5F5;">${e.cargaA} kg</td>
            <td style="text-align:right; padding:10px 8px; color:#F5F5F5;">${e.cargaB} kg</td>
            <td style="text-align:right; padding:10px 12px;">${fmtVar(e.varCarga)}</td>
          </tr>`;
          if (temRpe) {
            html += `<tr style="border-bottom:1px solid #1f1f1f; background:#0a0a0a;">
              <td style="padding:4px 12px 10px 12px; color:#7A7A7A; font-size:11px;">RPE</td>
              <td style="text-align:right; padding:4px 8px 10px 8px; color:#7A7A7A; font-size:11px;">${rpeA}</td>
              <td style="text-align:right; padding:4px 8px 10px 8px; color:#7A7A7A; font-size:11px;">${rpeB}</td>
              <td style="text-align:right; padding:4px 12px 10px 12px; font-size:11px;">${fmtVar(e.varRpe)}</td>
            </tr>`;
          }
          if (e.leitura) {
            html += `<tr style="border-bottom:1px solid #1f1f1f;">
              <td colspan="4" style="padding:6px 12px 10px 12px; font-size:11px; font-weight:700; color:${corLeitura(e.leitura)};">
                ${escapeHtml(e.leitura)}
              </td>
            </tr>`;
          }
        });
        html += `</tbody></table></div>`;
        elCon.innerHTML = html;
      };

      selA.addEventListener('change', window.carregarComparacao);
      selB.addEventListener('change', window.carregarComparacao);
      selBase.addEventListener('change', window.carregarComparacao);
      selAba.addEventListener('change', window.renderComparacao);
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initComparar);
    } else {
      initComparar();
    }

    let volDados = null;

    function initVolume() {
      const volSemana = document.getElementById('vol-semana');
      const volSessao = document.getElementById('vol-sessao');
      const volBase = document.getElementById('vol-base');
      const volView = document.getElementById('vol-view');
      if (!volSemana || !volSessao || !volBase || !volView) return;

      window.carregarVolume = async function () {
        if (!state.activePrescAluno) return;
        const params = {
          action: 'volume',
          codigo: state.activePrescAluno.codigo,
          base: volBase.value,
          pin: state.coachPin
        };
        if (volSemana.value) params.semana = volSemana.value;
        if (volSessao.value) params.sessao = volSessao.value;
        try {
          const resp = await api(params);
          if (resp && resp.ok) {
            volDados = resp;
            renderVolume();
          } else {
            showToast((resp && resp.erro) || 'Erro ao carregar volume', 'error');
          }
        } catch (err) {
          showToast(err.message || 'Sem conexão com a planilha', 'error');
        }
      };

      window.renderVolume = function () {
        if (!volDados) return;
        const bloco = volBase.value === 'executado' ? volDados.executado : volDados.prescrito;
        const grupos = Object.keys(bloco.grupos || {})
          .filter(g => g !== 'Não classificado' && bloco.grupos[g].series > 0)
          .map(g => ({
            nome: g,
            series: bloco.grupos[g].series,
            volume: bloco.grupos[g].volumeCarga ?? bloco.grupos[g].volume,
            temCarga: bloco.grupos[g].temCarga
          }))
          .sort((a, b) => b.series - a.series);
        renderVolAlertas(volDados.alertas || []);
        renderVolGrafico(grupos);
        renderVolCards(grupos);
        renderVolTabela(grupos, bloco);
        const modo = volView.value;
        document.getElementById('vol-grafico').style.display = modo === 'grafico' ? 'block' : 'none';
        document.getElementById('vol-cards').style.display = modo === 'cards' ? 'grid' : 'none';
      };

      function renderVolAlertas(alertas) {
        const el = document.getElementById('vol-alertas');
        if (!alertas.length) { el.innerHTML = ''; return; }
        el.innerHTML = alertas.map(a => `
          <div class="vd-card" style="border-left: 3px solid #E8A33D; padding: 12px 16px;">
            <div style="font-weight: 700; font-size: 13px; color: #E8A33D;">⚠ Desequilíbrio detectado</div>
            <div style="font-size: 13px; color: #C9C9C9; margin-top: 4px;">${escapeHtml(a.mensagem)}</div>
          </div>
        `).join('');
      }

      function renderVolGrafico(grupos) {
        const el = document.getElementById('vol-grafico');
        if (!grupos.length) {
          el.innerHTML = '<div style="text-align:center; color:#9A9A9A; padding:24px; font-size:13px;">Sem dados para exibir.</div>';
          return;
        }
        const W = 640, H = Math.max(200, grupos.length * 42 + 40);
        const padL = 110, padR = 90, padT = 20;
        const plotW = W - padL - padR;
        const barH = 26;
        const gap = 16;
        const maxSeries = Math.max(...grupos.map(g => g.series));
        let svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%; height:auto;">`;
        grupos.forEach((g, i) => {
          const y = padT + i * (barH + gap);
          const w = Math.max(2, (g.series / maxSeries) * plotW);
          const cor = g.temCarga ? '#FFC93C' : '#7A7A7A';
          svg += `<text x="${padL - 10}" y="${y + barH/2 + 4}" text-anchor="end" font-size="12" fill="#C9C9C9">${escapeHtml(g.nome)}</text>`;
          svg += `<rect x="${padL}" y="${y}" width="${w}" height="${barH}" rx="4" fill="${cor}" opacity="0.85"/>`;
          svg += `<text x="${padL + w + 8}" y="${y + barH/2 + 4}" font-size="12" fill="#F5F5F5" font-weight="600">${g.series.toFixed(1)}</text>`;
        });
        svg += `</svg>`;
        el.innerHTML = svg;
      }

      function renderVolCards(grupos) {
        const el = document.getElementById('vol-cards');
        if (!grupos.length) {
          el.innerHTML = '<div style="text-align:center; color:#9A9A9A; padding:24px; font-size:13px;">Sem dados para exibir.</div>';
          return;
        }
        el.innerHTML = grupos.map(g => `
          <div class="vd-card" style="padding:14px; text-align:center;">
            <div style="font-size:11px; color:#9A9A9A; text-transform:uppercase; letter-spacing:0.05em;">${escapeHtml(g.nome)}</div>
            <div style="font-size:26px; font-weight:700; margin-top:6px; color:#FFC93C;">${g.series.toFixed(1)}</div>
            <div style="font-size:11px; color:#9A9A9A;">séries</div>
            ${g.temCarga ? `<div style="font-size:11px; color:#4A9EFF; margin-top:4px;">${Math.round(g.volume).toLocaleString('pt-BR')} kg</div>` : ''}
          </div>
        `).join('');
      }

      function renderVolTabela(grupos, bloco) {
        const el = document.getElementById('vol-tabela');
        if (!grupos.length) {
          el.innerHTML = '<div style="text-align:center; color:#9A9A9A; padding:16px; font-size:13px;">Sem dados.</div>';
          return;
        }
        const totalSeries = grupos.reduce((s, g) => s + g.series, 0);
        let html = `<table style="width:100%; border-collapse:collapse; font-size:13px;">
          <thead>
            <tr style="border-bottom:1px solid #333;">
              <th style="text-align:left; padding:8px 0; color:#9A9A9A; font-size:11px; text-transform:uppercase;">Grupo</th>
              <th style="text-align:right; padding:8px 0; color:#9A9A9A; font-size:11px; text-transform:uppercase;">Séries</th>
              <th style="text-align:right; padding:8px 0; color:#9A9A9A; font-size:11px; text-transform:uppercase;">%</th>
              <th style="text-align:right; padding:8px 0; color:#9A9A9A; font-size:11px; text-transform:uppercase;">Volume</th>
            </tr>
          </thead>
          <tbody>`;
        grupos.forEach(g => {
          const pct = totalSeries > 0 ? (g.series / totalSeries * 100).toFixed(1) : '0.0';
          html += `<tr style="border-bottom:1px solid #1f1f1f;">
            <td style="padding:8px 0; color:#F5F5F5;">${escapeHtml(g.nome)}</td>
            <td style="text-align:right; padding:8px 0; color:#F5F5F5;">${g.series.toFixed(1)}</td>
            <td style="text-align:right; padding:8px 0; color:#9A9A9A;">${pct}%</td>
            <td style="text-align:right; padding:8px 0; color:#F5F5F5;">${g.temCarga ? Math.round(g.volume).toLocaleString('pt-BR') + ' kg' : '—'}</td>
          </tr>`;
        });
        html += `<tr style="font-weight:700; border-top:1px solid #333;">
            <td style="padding:10px 0; color:#FFC93C;">Total</td>
            <td style="text-align:right; padding:10px 0; color:#FFC93C;">${totalSeries.toFixed(1)}</td>
            <td style="text-align:right; padding:10px 0; color:#FFC93C;">100%</td>
            <td style="text-align:right; padding:10px 0; color:#FFC93C;">${(bloco.totalCarga ?? bloco.total) ? Math.round(bloco.totalCarga ?? bloco.total).toLocaleString('pt-BR') + ' kg' : '—'}</td>
          </tr>`;
        html += `</tbody></table>
          <p style="font-size:12px;color:#aaa">${Number(bloco.totalRepeticoes || 0).toLocaleString('pt-BR')} repetições contabilizadas.
          Nas faixas, usamos o menor valor se as repetições feitas estiverem em branco.</p>`;
        el.innerHTML = html;
      }

      volSemana.addEventListener('change', window.carregarVolume);
      volSessao.addEventListener('change', window.carregarVolume);
      volBase.addEventListener('change', window.carregarVolume);
      volView.addEventListener('change', window.renderVolume);
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initVolume);
    } else {
      initVolume();
    }

     
     
     
    var SILHUETA_SEGMENTOS = {
      masculino: {
        pescoco:     { base: 20, campo: 'circ_pescoco' },
        ombros:      { base: 68, campo: 'circ_ombros' },
        torax:       { base: 64, campo: 'circ_torax' },
        cintura:     { base: 56, campo: 'circ_cintura' },
        abdomen:     { base: 52, campo: 'circ_abdomen' },
        quadril:     { base: 56, campo: 'circ_quadril' },
        braco:       { base: 14, campo: 'circ_braco_dir' },
        coxa:        { base: 20, campo: 'circ_coxa_dir' },
        panturrilha: { base: 16, campo: 'circ_panturrilha_dir' }
      },
      feminino: {
        pescoco:     { base: 18, campo: 'circ_pescoco' },
        ombros:      { base: 58, campo: 'circ_ombros' },
        torax:       { base: 58, campo: 'circ_torax' },
        cintura:     { base: 46, campo: 'circ_cintura' },
        abdomen:     { base: 50, campo: 'circ_abdomen' },
        quadril:     { base: 64, campo: 'circ_quadril' },
        braco:       { base: 12, campo: 'circ_braco_dir' },
        coxa:        { base: 22, campo: 'circ_coxa_dir' },
        panturrilha: { base: 15, campo: 'circ_panturrilha_dir' }
      }
    };

    function silhuetaSexo(avaliacoes) {
      for (var i = 0; i < avaliacoes.length; i++) {
        var s = String(avaliacoes[i].sexo || '').trim().toUpperCase();
        if (s === 'F' || s.indexOf('FEM') === 0) return 'feminino';
        if (s === 'M' || s.indexOf('MASC') === 0) return 'masculino';
      }
      return 'masculino';
    }

    function silhuetaTemMedidas(av) {
      if (!av) return false;
      var campos = ['circ_cintura', 'circ_abdomen', 'circ_quadril', 'circ_braco_dir', 'circ_coxa_dir'];
      for (var i = 0; i < campos.length; i++) {
        if (Number(av[campos[i]]) > 0) return true;
      }
      return false;
    }

    function silhuetaProporcao(avBase, avAtual, campo) {
      var a = Number(avBase[campo]) || 0;
      var b = Number(avAtual[campo]) || 0;
      if (a <= 0 || b <= 0) return 1;
      var p = b / a;
      if (p < 0.7) p = 0.7;
      if (p > 1.3) p = 1.3;
      return p;
    }

    function silhuetaSvg(sexo, avBase, avAtual, cor, tracejado, offsetX) {
      var seg = SILHUETA_SEGMENTOS[sexo] || SILHUETA_SEGMENTOS.masculino;
      var fill = tracejado ? 'rgba(122,122,122,0.08)' : 'rgba(255,201,60,0.08)';
      var dash = tracejado ? ' stroke-dasharray="6 4"' : '';
      var sw = tracejado ? 1.4 : 1.8;
      var cx = offsetX + 80;

      var p = {};
      Object.keys(seg).forEach(function (k) {
        p[k] = silhuetaProporcao(avBase, avAtual, seg[k].campo);
      });

      var wPescoco = seg.pescoco.base * p.pescoco;
      var wOmbros  = seg.ombros.base * p.ombros;
      var wTorax   = seg.torax.base * p.torax;
      var wCintura = seg.cintura.base * p.cintura;
      var wAbdomen = seg.abdomen.base * p.abdomen;
      var wQuadril = seg.quadril.base * p.quadril;
      var wBraco   = seg.braco.base * p.braco;
      var wCoxa    = seg.coxa.base * p.coxa;
      var wPant    = seg.panturrilha.base * p.panturrilha;

      function r(w) { return w / 2; }
      var s = '';

       
      s += '<path d="'
        + 'M ' + cx + ' 14 '
        + 'C ' + (cx + 11) + ' 14, ' + (cx + 14) + ' 24, ' + (cx + 13.5) + ' 34 '
        + 'C ' + (cx + 13) + ' 44, ' + (cx + 9) + ' 50, ' + (cx + 5) + ' 53 '
        + 'L ' + (cx + r(wPescoco) * 0.75) + ' 56 '
        + 'L ' + (cx + r(wPescoco)) + ' 74 '
        + 'L ' + (cx - r(wPescoco)) + ' 74 '
        + 'L ' + (cx - r(wPescoco) * 0.75) + ' 56 '
        + 'L ' + (cx - 5) + ' 53 '
        + 'C ' + (cx - 9) + ' 50, ' + (cx - 13) + ' 44, ' + (cx - 13.5) + ' 34 '
        + 'C ' + (cx - 14) + ' 24, ' + (cx - 11) + ' 14, ' + cx + ' 14 Z" '
        + 'fill="' + fill + '" stroke="' + cor + '" stroke-width="' + sw + '"' + dash + '/>';

       
      var yOmbro   = 78;
      var yPeitoral = 96;
      var yAxila   = 112;
      var yCintura = 152;
      var yQuadril = 200;

      s += '<path d="'
        + 'M ' + (cx - r(wPescoco)) + ' 74 '
        + 'C ' + (cx - r(wPescoco) - 4) + ' 76, ' + (cx - r(wOmbros) * 0.7) + ' 76, ' + (cx - r(wOmbros)) + ' ' + yOmbro + ' '
        + 'C ' + (cx - r(wOmbros) - 1) + ' ' + (yOmbro + 6) + ', ' + (cx - r(wTorax) * 1.02) + ' ' + yPeitoral + ', ' + (cx - r(wTorax)) + ' ' + yAxila + ' '
        + 'C ' + (cx - r(wTorax) * 0.98) + ' ' + (yAxila + 12) + ', ' + (cx - r(wCintura) * 1.04) + ' ' + (yCintura - 16) + ', ' + (cx - r(wCintura)) + ' ' + yCintura + ' '
        + 'C ' + (cx - r(wCintura) * 1.02) + ' ' + (yCintura + 14) + ', ' + (cx - r(wQuadril) * 1.02) + ' ' + (yQuadril - 18) + ', ' + (cx - r(wQuadril)) + ' ' + yQuadril + ' '
        + 'C ' + (cx - r(wQuadril) * 0.98) + ' ' + (yQuadril + 8) + ', ' + (cx - r(wQuadril) * 0.7) + ' ' + (yQuadril + 12) + ', ' + (cx - r(wQuadril) * 0.45) + ' ' + (yQuadril + 12) + ' '
        + 'L ' + (cx + r(wQuadril) * 0.45) + ' ' + (yQuadril + 12) + ' '
        + 'C ' + (cx + r(wQuadril) * 0.7) + ' ' + (yQuadril + 12) + ', ' + (cx + r(wQuadril) * 0.98) + ' ' + (yQuadril + 8) + ', ' + (cx + r(wQuadril)) + ' ' + yQuadril + ' '
        + 'C ' + (cx + r(wQuadril) * 1.02) + ' ' + (yQuadril - 18) + ', ' + (cx + r(wCintura) * 1.02) + ' ' + (yCintura + 14) + ', ' + (cx + r(wCintura)) + ' ' + yCintura + ' '
        + 'C ' + (cx + r(wCintura) * 1.04) + ' ' + (yCintura - 16) + ', ' + (cx + r(wTorax) * 0.98) + ' ' + (yAxila + 12) + ', ' + (cx + r(wTorax)) + ' ' + yAxila + ' '
        + 'C ' + (cx + r(wTorax) * 1.02) + ' ' + yPeitoral + ', ' + (cx + r(wOmbros) + 1) + ' ' + (yOmbro + 6) + ', ' + (cx + r(wOmbros)) + ' ' + yOmbro + ' '
        + 'C ' + (cx + r(wOmbros) * 0.7) + ' 76, ' + (cx + r(wPescoco) + 4) + ' 76, ' + (cx + r(wPescoco)) + ' 74 '
        + 'Z" '
        + 'fill="' + fill + '" stroke="' + cor + '" stroke-width="' + sw + '"' + dash + '/>';

       
      var xBE = cx - r(wOmbros) - wBraco * 0.05;
      s += '<path d="'
        + 'M ' + xBE + ' 80 '
        + 'C ' + (xBE - wBraco * 0.42) + ' 84, ' + (xBE - wBraco * 0.5) + ' 100, ' + (xBE - wBraco * 0.48) + ' 118 '
        + 'C ' + (xBE - wBraco * 0.46) + ' 136, ' + (xBE - wBraco * 0.4) + ' 152, ' + (xBE - wBraco * 0.36) + ' 168 '
        + 'C ' + (xBE - wBraco * 0.34) + ' 178, ' + (xBE - wBraco * 0.3) + ' 186, ' + (xBE - wBraco * 0.24) + ' 190 '
        + 'C ' + (xBE - wBraco * 0.08) + ' 192, ' + (xBE + wBraco * 0.08) + ' 192, ' + (xBE + wBraco * 0.22) + ' 190 '
        + 'C ' + (xBE + wBraco * 0.28) + ' 186, ' + (xBE + wBraco * 0.32) + ' 178, ' + (xBE + wBraco * 0.34) + ' 168 '
        + 'C ' + (xBE + wBraco * 0.38) + ' 152, ' + (xBE + wBraco * 0.44) + ' 136, ' + (xBE + wBraco * 0.46) + ' 118 '
        + 'C ' + (xBE + wBraco * 0.48) + ' 100, ' + (xBE + wBraco * 0.4) + ' 84, ' + xBE + ' 80 Z" '
        + 'fill="' + fill + '" stroke="' + cor + '" stroke-width="' + sw + '"' + dash + '/>';

       
      var xBD = cx + r(wOmbros) + wBraco * 0.05;
      s += '<path d="'
        + 'M ' + xBD + ' 80 '
        + 'C ' + (xBD + wBraco * 0.42) + ' 84, ' + (xBD + wBraco * 0.5) + ' 100, ' + (xBD + wBraco * 0.48) + ' 118 '
        + 'C ' + (xBD + wBraco * 0.46) + ' 136, ' + (xBD + wBraco * 0.4) + ' 152, ' + (xBD + wBraco * 0.36) + ' 168 '
        + 'C ' + (xBD + wBraco * 0.34) + ' 178, ' + (xBD + wBraco * 0.3) + ' 186, ' + (xBD + wBraco * 0.24) + ' 190 '
        + 'C ' + (xBD + wBraco * 0.08) + ' 192, ' + (xBD - wBraco * 0.08) + ' 192, ' + (xBD - wBraco * 0.22) + ' 190 '
        + 'C ' + (xBD - wBraco * 0.28) + ' 186, ' + (xBD - wBraco * 0.32) + ' 178, ' + (xBD - wBraco * 0.34) + ' 168 '
        + 'C ' + (xBD - wBraco * 0.38) + ' 152, ' + (xBD - wBraco * 0.44) + ' 136, ' + (xBD - wBraco * 0.46) + ' 118 '
        + 'C ' + (xBD - wBraco * 0.48) + ' 100, ' + (xBD - wBraco * 0.4) + ' 84, ' + xBD + ' 80 Z" '
        + 'fill="' + fill + '" stroke="' + cor + '" stroke-width="' + sw + '"' + dash + '/>';

       
      var xPE = cx - r(wQuadril) * 0.46;
      s += '<path d="'
        + 'M ' + (xPE - wCoxa * 0.46) + ' 208 '
        + 'C ' + (xPE - wCoxa * 0.52) + ' 232, ' + (xPE - wCoxa * 0.5) + ' 262, ' + (xPE - wCoxa * 0.42) + ' 288 '
        + 'C ' + (xPE - wCoxa * 0.36) + ' 306, ' + (xPE - wPant * 0.5) + ' 318, ' + (xPE - wPant * 0.52) + ' 340 '
        + 'C ' + (xPE - wPant * 0.54) + ' 362, ' + (xPE - wPant * 0.46) + ' 382, ' + (xPE - wPant * 0.36) + ' 396 '
        + 'C ' + (xPE - wPant * 0.24) + ' 402, ' + (xPE + wPant * 0.24) + ' 402, ' + (xPE + wPant * 0.36) + ' 396 '
        + 'C ' + (xPE + wPant * 0.46) + ' 382, ' + (xPE + wPant * 0.54) + ' 362, ' + (xPE + wPant * 0.52) + ' 340 '
        + 'C ' + (xPE + wPant * 0.5) + ' 318, ' + (xPE + wCoxa * 0.36) + ' 306, ' + (xPE + wCoxa * 0.42) + ' 288 '
        + 'C ' + (xPE + wCoxa * 0.5) + ' 262, ' + (xPE + wCoxa * 0.52) + ' 232, ' + (xPE + wCoxa * 0.46) + ' 208 Z" '
        + 'fill="' + fill + '" stroke="' + cor + '" stroke-width="' + sw + '"' + dash + '/>';

       
      var xPD = cx + r(wQuadril) * 0.46;
      s += '<path d="'
        + 'M ' + (xPD - wCoxa * 0.46) + ' 208 '
        + 'C ' + (xPD - wCoxa * 0.52) + ' 232, ' + (xPD - wCoxa * 0.5) + ' 262, ' + (xPD - wCoxa * 0.42) + ' 288 '
        + 'C ' + (xPD - wCoxa * 0.36) + ' 306, ' + (xPD - wPant * 0.5) + ' 318, ' + (xPD - wPant * 0.52) + ' 340 '
        + 'C ' + (xPD - wPant * 0.54) + ' 362, ' + (xPD - wPant * 0.46) + ' 382, ' + (xPD - wPant * 0.36) + ' 396 '
        + 'C ' + (xPD - wPant * 0.24) + ' 402, ' + (xPD + wPant * 0.24) + ' 402, ' + (xPD + wPant * 0.36) + ' 396 '
        + 'C ' + (xPD + wPant * 0.46) + ' 382, ' + (xPD + wPant * 0.54) + ' 362, ' + (xPD + wPant * 0.52) + ' 340 '
        + 'C ' + (xPD + wPant * 0.5) + ' 318, ' + (xPD + wCoxa * 0.36) + ' 306, ' + (xPD + wCoxa * 0.42) + ' 288 '
        + 'C ' + (xPD + wCoxa * 0.5) + ' 262, ' + (xPD + wCoxa * 0.52) + ' 232, ' + (xPD + wCoxa * 0.46) + ' 208 Z" '
        + 'fill="' + fill + '" stroke="' + cor + '" stroke-width="' + sw + '"' + dash + '/>';

      return s;
    }

 
let vd11AssetPromise=null;
const vd11Images=Object.create(null);
function vd11Assets(){
 if(!vd11AssetPromise) vd11AssetPromise=new Promise((resolve,reject)=>{
  google.script.run.withSuccessHandler(a=>{if(Array.isArray(a)&&a.length===6)resolve(a);else reject(new Error('Modelos indisponíveis'));}).withFailureHandler(reject).obterModelosAnatomicosVD11();
 }).catch(e=>{vd11AssetPromise=null;throw e;});
 return vd11AssetPromise;
}
function vd11Image(k){
 if(!vd11Images[k])vd11Images[k]=vd11Assets().then(a=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(new Error('Falha ao carregar modelo'));im.src=a[k];})).catch(e=>{delete vd11Images[k];throw e;});
 return vd11Images[k];
}
const vd104Regions=[['Pescoço',40,33,.15,.035],['Ombros',119,100,.20,.04],['Tórax',101.5,94,.26,.055],['Cintura',89.5,75,.37,.045],['Abdômen',94.5,84,.42,.045],['Quadril',100,102,.49,.055],['Braço direito',30,28,.29,.045],['Braço esquerdo',30,28,.29,.045],['Antebraço direito',28,24,.40,.045],['Antebraço esquerdo',28,24,.40,.045],['Coxa direita',51,57,.59,.065],['Coxa esquerda',51,57,.59,.065],['Panturrilha direita',38,36,.79,.065],['Panturrilha esquerda',38,36,.79,.065]],vd104Keys=["circ_pescoco", "circ_ombros", "circ_torax", "circ_cintura", "circ_abdomen", "circ_quadril", "circ_braco_dir", "circ_braco_esq", "circ_antebraco_dir", "circ_antebraco_esq", "circ_coxa_dir", "circ_coxa_esq", "circ_panturrilha_dir", "circ_panturrilha_esq"];
const vd109Pixels=new WeakMap();
 
function vd177Asset(sex,v){return sex*3+(v===3?1:v);}
function vd177Rotate(canvas,frame,scroll){
 const select=()=>canvas.closest('.vd1010-models')?.parentElement.querySelector('.vd1010-view')||document.getElementById(canvas.closest('.vd106-models')?'vd106-view':'vd104-view');
 const step=d=>{const s=select();if(!s)return;s.value=String((Number(s.value)+d+4)%4);s.dispatchEvent(new Event('change',{bubbles:true}));};
 const bar=document.createElement('div');bar.className='vd177-rotate';
 for(const [label,d] of [['↶',-1],['↷',1]]){const b=document.createElement('button');b.type='button';b.textContent=label;b.title=d<0?'Girar 90° para trás':'Girar 90° para frente';b.setAttribute('aria-label',b.title);b.onclick=()=>step(d);bar.append(b);}
 frame.querySelector('.vd1011-toolbar').prepend(bar);let start=null;
 const finish=e=>{if(start&&start.id===e.pointerId)start=null;};
 scroll.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0||scroll.classList.contains('vd-zoomed'))return;const sel=select();if(!sel)return;start={x:e.clientX,y:e.clientY,id:e.pointerId,angle:Number(sel.value)*90,drag:false};scroll.setPointerCapture(e.pointerId);});
 scroll.addEventListener('pointermove',e=>{if(!start||start.id!==e.pointerId)return;const dx=e.clientX-start.x,dy=e.clientY-start.y;if(!start.drag){if(Math.abs(dx)<8||Math.abs(dx)<Math.abs(dy)*1.3)return;start.drag=true;}const angle=start.angle-dx*360/Math.max(120,scroll.clientWidth*.8),next=((Math.round(angle/90)%4)+4)%4;const sel=select();if(sel&&Number(sel.value)!==next){sel.value=String(next);sel.dispatchEvent(new Event('change',{bubbles:true}));}});
 scroll.addEventListener('pointerup',finish);scroll.addEventListener('pointercancel',finish);scroll.addEventListener('lostpointercapture',finish);
}

 
function vd110Zoom(canvas){
 if(!canvas.isConnected||!canvas.closest('.vd106-models,.vd104-grid,.vd1010-models')||canvas.parentElement.classList.contains('vd110-scroll'))return;
 const frame=document.createElement('div'),scroll=document.createElement('div'),bar=document.createElement('div');
 frame.className='vd110-frame';scroll.className='vd110-scroll';bar.className='vd110-controls';
 const toolbar=document.createElement('div');toolbar.className='vd1011-toolbar';canvas.before(frame);frame.append(toolbar,scroll);toolbar.append(bar);scroll.append(canvas);vd177Rotate(canvas,frame,scroll);let zoom=1;
 const update=()=>{scroll.style.setProperty('--vd-zoom',zoom);scroll.classList.toggle('vd-zoomed',zoom>1);scroll.scrollLeft=(scroll.scrollWidth-scroll.clientWidth)/2;};
 for(const [label,desc,action] of [['−','Reduzir zoom',()=>zoom=Math.max(1,zoom-.25)],['+','Aproximar manequim',()=>zoom=Math.min(3,zoom+.25)],['1×','Restaurar zoom',()=>{zoom=1;scroll.scrollTop=0;}]]){const btn=document.createElement('button');btn.type='button';btn.textContent=label;btn.title=desc;btn.setAttribute('aria-label',desc);btn.onclick=()=>{action();update();};bar.append(btn);}update();
}
function vd110Height(av,sex){const h=Number(av&&av.altura);return h>=100&&h<=250?h:(sex?165:178);}
 
const vd117Dobras=['peitoral','axilar','triceps','subescapular','abdominal','suprailiaca','coxa'];
function vd117Num(x){const n=Number(String(x??'').replace(',','.'));return Number.isFinite(n)&&n>0?n:0;}
function vd117Fat(a,sex){const n=vd117Num(a.percentual_gordura);if(n>0&&n<75)return n;if(a.metodo!=='dobras')return 0;const d=vd117Dobras.map(k=>vd117Num(a['dobra_'+k])),age=vd117Num(a.idade);if(!d.every(x=>x>0&&x<=100)||age<18||age>80)return 0;const sum=d.reduce((x,y)=>x+y,0),density=sex?1.097-.00046971*sum+.00000056*sum*sum-.00012828*age:1.112-.00043499*sum+.00000055*sum*sum-.00028826*age;const f=(4.95/density-4.5)*100;return f>0&&f<75?f:0;}
function vd117Draft(){const el=k=>document.getElementById('aval-'+k).value,a={};['altura','peso','idade','metodo','sexo'].forEach(k=>a[k]=el(k));a.percentual_gordura=a.metodo==='dobras'?'':el('bio-percentual');vd117Dobras.forEach(k=>a['dobra_'+k]=a.metodo==='dobras'?el('d-'+k):'');vd106Fields.forEach((k,i)=>a[vd104Keys[i]]=el('c-'+k));a.massa_muscular_pct=document.getElementById('aval-muscular-pct').value;a.porte_muscular=document.getElementById('aval-porte-muscular').value;a.nivel_atividade=document.getElementById('aval-nivel-atividade').value;a.projecao_abdominal=document.getElementById('aval-projecao-abdominal').value;a.postura=vd39ReadForm();return a;}
// R4.8.39: neutral templates, explicit circumference takes precedence over estimates.
function vd117Composition(a,sex,v){
 const clamp=(x,l,h)=>Math.max(l,Math.min(h,x)),fat=vd117Fat(a,sex),baseFat=sex?27:19,h=vd110Height(a,sex)/100,p=vd117Num(a.peso),bmi=p/(h*h);
 const volume=p?clamp(Math.sqrt(bmi/(sex?24:24.2)),.72,1.40):1,delta=fat?clamp((fat-baseFat)/40,-.45,.8):0;
 const folds=vd117Dobras.map(k=>vd117Num(a['dobra_'+k])),mean=folds.filter(Boolean).reduce((x,y)=>x+y,0)/(folds.filter(Boolean).length||1);
 const local=j=>folds[j]?clamp((folds[j]-mean)/55,-.35,.55):0;
 const porte=Number(a.porte_muscular),profile=Number.isInteger(porte)&&porte>=1&&porte<=5?[-1,-.45,0,.5,1][porte-1]:0;
 const ratio=vd104Regions.map((r,j)=>{
  const n=vd117Num(a[vd104Keys[j]]);
  if(n)return clamp(n/r[1+sex],.48,1.75);
  // Estimate missing regions using BMI and optional explicit physical profile only.
  return clamp(1+(volume-1)*(j===0?.35:.85)+delta*(j>=2&&j<=5?.16:.05)+([1,2,6,7,8,9,10,11,12,13].includes(j)?profile*.10:0),.55,1.6);
 });
 const waist=vd117Num(a.circ_cintura),abd=vd117Num(a.circ_abdomen),projection=Number(a.projecao_abdominal);
 // Perimeters give no unique depth: this is a conservative estimate, with optional trainer override.
 const relation=waist&&abd?clamp((abd/waist-(sex?1.12:1.056))*.33,-.09,.12):0;
 const automatic=clamp(relation+(folds[4]?clamp((folds[4]-(sex?24:28))/200,-.06,.07):delta*.07),-.12,.15);
 const belly=Number.isInteger(projection)&&projection>=1&&projection<=5?clamp((projection-3)*.07+relation*.35,-.15,.17):automatic;
 const soft=fat?clamp((fat-baseFat)/38+.14,0,.70):.12;
 // Muscle percentage alone cannot determine muscle definition.
 const relief=clamp(profile*.24-(fat?Math.max(0,fat-baseFat)*.012:0),-.32,.24);
 return {ratio,fat,soft,local,belly,relief,profile};
}
function vd104Draw(canvas,av,sex,v,img,referenceHeight){
 vd110Zoom(canvas);
 const mirror=v===3;if(mirror)v=1;
 const ctx=canvas.getContext('2d'),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const sm=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
 const g=(t,c,b)=>Math.exp(-.5*((t-c)/b)**2);
 const composition=vd117Composition(av,sex,v),ratio=composition.ratio;
 const height=vd110Height(av,sex),ref=Math.max(height,Number(referenceHeight)||height),scale=Math.min((canvas.height-24)/ref,(canvas.width-16)/Math.max(108,ref*.59)),h=Math.max(1,Math.round(height*scale)),w=img.width/img.height*(sex?165:175.3)*scale;
 ctx.fillStyle='#000';ctx.fillRect(0,0,canvas.width,canvas.height);
 let cache=vd109Pixels.get(img);if(!cache){const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const q=c.getContext('2d');q.drawImage(img,0,0);cache=q.getImageData(0,0,c.width,c.height);vd109Pixels.set(img,cache);}
 const W=cache.width,H=cache.height, cx=canvas.width/2;
 if(!cache.vdRuns)cache.vdRuns=new Array(H);
 const rows=[];
 for(let y=0;y<h;y++){
  const sy=Math.min(H-1,Math.floor(y*H/h)),t=(sy+.5)/H;let rr=cache.vdRuns[sy];if(!rr){let runs=[],a=-1;
  for(let x=0;x<=W;x++){const k=(sy*W+x)*4,on=x<W&&Math.max(cache.data[k],cache.data[k+1],cache.data[k+2])>24;if(on&&a<0)a=x;if(!on&&a>=0){if(x-a>=3)runs.push([a/W,x/W]);a=-1;}}
   
  rr=[];for(const r of runs){let z=rr[rr.length-1];if(z&&r[0]-z[1]<.025)z[1]=r[1];else rr.push(r.slice());}cache.vdRuns[sy]=rr;}
  const curve=(points)=>{if(t<=points[0][0])return points[0][1];for(let j=1;j<points.length;j++){const a=points[j-1],b=points[j];if(t<=b[0]){const k=sm((t-a[0])/(b[0]-a[0]));return a[1]*(1-k)+b[1]*k;}}return points[points.length-1][1];};
  const torso=curve([[.10,1],[.15,ratio[0]],[.20,ratio[1]],[.275,ratio[2]],[.365,ratio[3]],[.415,ratio[4]],[.485,ratio[5]],[.58,1]]);
  let knots=[[0,0],[1,1]];const add=(x,z)=>knots.push([x,z]);
  const maps=[];
  if(v===1){
   if(rr.length&&t>.10&&t<.95){
    const lo=rr[0][0],hi=rr[rr.length-1][1],c=(lo+hi)/2,half=(hi-lo)/2;
    const f=clamp(curve([[.10,1],[.15,ratio[0]],[.20,ratio[2]],[.275,ratio[2]],[.365,ratio[3]],[.415,ratio[4]],[.485,ratio[5]],[.59,(ratio[10]+ratio[11])/2],[.70,1],[.79,(ratio[12]+ratio[13])/2],[.91,1],[.95,1]]),.48,1.75);
    const shift=composition.belly*g(t,.415,.065)*half;
    add(lo,c-half*f+shift*.22);add(hi,c+half*f+shift);
   }
  }
  else {
    
   // Continuous control points avoid jumping between connected/split silhouette rows.
   const tw=clamp(torso,.48,1.75),halfTorso=curve(sex?
    [[.10,.06],[.15,.061],[.20,.20],[.275,.145],[.365,.145],[.415,.18],[.485,.202],[.58,.19]]:
    [[.10,.062],[.15,.081],[.20,.208],[.275,.157],[.365,.150],[.415,.155],[.485,.178],[.58,.183]]);
   if(t>.10&&t<.63){
    const torsoShift=halfTorso*(tw-1);
    add(.5-halfTorso,.5-halfTorso*tw);add(.5+halfTorso,.5+halfTorso*tw);
    // Arms move with the torso, hands translate without changing size.
    if(t>.18){
     const centerArm=curve([[.18,.23],[.28,.205],[.36,.235],[.42,.26],[.49,.275],[.55,.263],[.63,.263]]);
     const armHalf=curve([[.18,.041],[.28,.045],[.36,.049],[.42,.039],[.49,.029],[.55,.034],[.63,.03]]);
     for(let side=0;side<2;side++){
      const sign=side?1:-1,idx=v===2?1-side:side;
      const arm=curve([[.18,1],[.25,ratio[6+idx]],[.31,ratio[6+idx]],[.39,ratio[8+idx]],[.43,ratio[8+idx]],[.49,1],[.57,1]]);
      const move=clamp(curve([[.18,0],[.24,torsoShift],[.43,torsoShift],[.49,Math.max(0,(ratio[5]-1)*.15)],[.58,Math.max(0,(ratio[5]-1)*.15)],[.63,0]]),-.045,.09);
      const c=.5+sign*centerArm,z=c+sign*move;
      add(c-armHalf,z-armHalf*arm);add(c+armHalf,z+armHalf*arm);
     }
    }
   }
   const upperKnots=knots;knots=[[0,0],[1,1]];
   if(t>.48&&t<.99){
    const centerLeg=curve(sex?[[.48,.10],[.56,.095],[.62,.090],[.70,.075],[.79,.101],[.90,.097],[.99,.102]]:[[.48,.09],[.56,.10],[.62,.10],[.70,.10],[.79,.12],[.90,.123],[.99,.125]]);
    const halfLeg=curve(sex?[[.48,.101],[.56,.09],[.62,.074],[.70,.059],[.79,.064],[.90,.031],[.99,.027]]:[[.48,.088],[.56,.087],[.62,.078],[.70,.062],[.79,.064],[.90,.030],[.99,.026]]);
    const shift=clamp((ratio[5]-1)*.09,-.045,.075)*curve([[.48,1],[.61,.85],[.72,.55],[.85,.30],[.99,.30]]);
    for(let side=0;side<2;side++){
     const sign=side?1:-1,idx=v===2?1-side:side;
     const f=curve([[.48,ratio[5]],[.55,ratio[10+idx]],[.61,ratio[10+idx]],[.70,1+(ratio[10+idx]-1)*.25],[.79,ratio[12+idx]],[.91,1],[.99,1]]);
     const c=.5+sign*centerLeg,z=c+sign*(shift+Math.max(0,(f-1)*halfLeg*.5));
     add(c-halfLeg,z-halfLeg*f);add(c+halfLeg,z+halfLeg*f);
     // Keep hands coherent while upper/lower maps crossfade.
     if(t<.62){const hand=.5+sign*.267,delta=sign*clamp((ratio[5]-1)*.15,0,.09);add(hand-.04,hand-.04+delta);add(hand+.04,hand+.04+delta);}
    }
   }
   const lowerKnots=knots;const mix=sm((t-.50)/.12);
   maps.push([upperKnots,1-mix],[lowerKnots,mix]);
  }
  if(maps.length){
   const normalize=k=>{k.sort((a,b)=>a[0]-b[0]);return k.filter((p,i)=>!i||p[0]-k[i-1][0]>.001);};
   maps.forEach(m=>m[0]=normalize(m[0]));
   const sample=(k,x)=>{let j=1;while(j<k.length-1&&k[j][0]<x)j++;const a=k[j-1],b=k[j];return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);};
   const xs=[...new Set(maps.flatMap(m=>m[0].map(p=>p[0])))].sort((a,b)=>a-b);
   knots=xs.map(x=>[x,maps.reduce((z,m)=>z+m[1]*sample(m[0],x),0)]);
  }
  knots.sort((a,b)=>a[0]-b[0]);let clean=[];for(const k of knots){if(clean.length&&k[0]-clean[clean.length-1][0]<.002)continue;clean.push(k);}
   
  clean[0][1]=0;clean[clean.length-1][1]=1;
  for(let j=1;j<clean.length-1;j++){const dx=clean[j][0]-clean[j-1][0];clean[j][1]=clamp(clean[j][1],clean[j][0]-.18,clean[j][0]+.18);clean[j][1]=Math.max(clean[j-1][1]+dx*.22,Math.min(1-(1-clean[j][0])*.22,clean[j][1]));}
   
  const N=64, row=new Float32Array(N+1);let j=1;for(let i=0;i<=N;i++){const x=i/N;while(j<clean.length-1&&clean[j][0]<x)j++;const a=clean[j-1],b=clean[j];row[i]=a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);}rows.push(row);
 }
 const N=64,radius=Math.max(2,Math.round(h*.022));
  
 if(!cache.vdSoft){const c=document.createElement('canvas');c.width=W;c.height=H;const q=c.getContext('2d');q.filter='blur('+Math.max(3,W*.027)+'px)';q.drawImage(img,0,0);cache.vdSoft=c;cache.vdSoftPixels=q.getImageData(0,0,W,H).data;}
  
 const out=ctx.createImageData(canvas.width,h),dst=out.data,src=cache.data,blur=cache.vdSoftPixels,CW=canvas.width;
 const row=new Float32Array(N+1);
 for(let y=0;y<h;y++){
  row.fill(0);let total=0;for(let k=-radius;k<=radius;k++){const weight=radius+1-Math.abs(k),r=rows[clamp(y+k,0,h-1)];total+=weight;for(let i=0;i<=N;i++)row[i]+=r[i]*weight;}for(let i=0;i<=N;i++)row[i]/=total;
  const sy=clamp((y+.5)*H/h-.5,0,H-1),iy=Math.floor(sy),jy=Math.min(H-1,iy+1),fy=sy-iy,t=(sy+.5)/H;
  const local=v===2?composition.local(3)*g(t,.25,.06)+composition.local(2)*g(t,.29,.07):composition.local(0)*g(t,.25,.05)+composition.local(4)*g(t,.42,.06)+composition.local(6)*g(t,.59,.08);const soft=clamp(composition.soft+local*.25,0,1)*sm((t-.16)/.07)*(1-sm((t-.86)/.08));
   
  const lowerMask=clamp(.6*g(t,.59,.075)+.6*g(t,.78,.055),0,1);
  const lean=0;
  const regionalRelief=clamp(composition.relief*(1-soft)*sm((t-.17)/.07)*(1-sm((t-.84)/.09))+lowerMask*(.65*lean+.18*Math.max(0,composition.profile))*(1-soft)*(1-composition.soft),-.65,2.1);
  let j=1;for(let x=0;x<CW;x++){const d=(y*CW+x)*4;dst[d+3]=255;const u=(x+.5-cx)/w+.5;if(u<row[0]||u>row[N])continue;while(j<N&&row[j]<u)j++;const q=(j-1+(u-row[j-1])/Math.max(1e-8,row[j]-row[j-1]))/N;const sx=clamp(q*W-.5,0,W-1),ix=Math.floor(sx),jx=Math.min(W-1,ix+1),fx=sx-ix;const a=(iy*W+ix)*4,b=(iy*W+jx)*4,c=(jy*W+ix)*4,e=(jy*W+jx)*4;
   for(let ch=0;ch<3;ch++){const val=(src[a+ch]*(1-fx)+src[b+ch]*fx)*(1-fy)+(src[c+ch]*(1-fx)+src[e+ch]*fx)*fy;const smooth=(soft>.015||Math.abs(regionalRelief)>.015)?((blur[a+ch]*(1-fx)+blur[b+ch]*fx)*(1-fy)+(blur[c+ch]*(1-fx)+blur[e+ch]*fx)*fy):val;const edge=sm((val-20)/55)*sm((smooth-20)/55)*(1-sm(Math.abs(val-smooth)/100));
   const bellySoft=v===0||v===1?Math.max(0,composition.belly)*g(t,.415,.065):0;const tone=128+(smooth-128)*(1-.36*soft); const relief=regionalRelief;
   dst[d+ch]=clamp(val+(tone-val)*soft*edge*1.0+(val-smooth)*(relief-bellySoft*1.8)*edge*1.35,0,255);}
  }
 }
 if(mirror){const tmp=new Uint8ClampedArray(4);for(let y=0;y<h;y++)for(let x=0;x<Math.floor(CW/2);x++){const a=(y*CW+x)*4,b=(y*CW+CW-1-x)*4;tmp.set(dst.subarray(a,a+4));dst.copyWithin(a,b,b+4);dst.set(tmp,b);}}
 ctx.putImageData(out,0,canvas.height-10-h);
}
const vd106Fields=['pescoco','ombros','torax','cintura','abdomen','quadril','braco-dir','braco-esq','antebraco-dir','antebraco-esq','coxa-dir','coxa-esq','pant-dir','pant-esq'];
let vd106History=[];
function vd106Historico(lista){const sel=document.getElementById('vd106-reference'),old=sel.value===''?null:vd106History[Number(sel.value)]?.timestamp;vd106History=(lista||[]).slice();sel.replaceChildren(new Option('Sem comparação',''));vd106History.forEach((a,i)=>sel.add(new Option(a.data+' · '+(a.peso||'—')+' kg',String(i))));const idx=old==null?-1:vd106History.findIndex(a=>String(a.timestamp)===String(old));sel.value=idx<0?'':String(idx);vd106Atualizar();}
const vd106Cache={};let vd106Frame=0,vd106Seq=0,vd106Timer=0;
function vd106Atualizar(){
 const seq=++vd106Seq;clearTimeout(vd106Timer);cancelAnimationFrame(vd106Frame);
 vd106Timer=setTimeout(()=>{vd106Frame=requestAnimationFrame(async()=>{
 const screen=document.getElementById('screen-avaliacao'),canvas=document.getElementById('vd106-canvas'),msg=document.getElementById('vd106-status');
 if(!screen.classList.contains('active')||!state.avalAluno)return;
 const aluno=state.avalAluno,sex=document.getElementById('aval-sexo').value,v=Number(document.getElementById('vd106-view').value);
 const oldBox=document.getElementById('vd106-old');oldBox.hidden=true;
 if(sex!=='M'&&sex!=='F'){canvas.hidden=true;msg.textContent='Selecione o sexo na avaliação.';return;}
 const n=sex==='F'?1:0,k=vd177Asset(n,v),av=vd117Draft();
 try{canvas.hidden=true;msg.textContent='Carregando modelo…';const im=await vd11Image(k,av,v);if(seq!==vd106Seq||state.avalAluno!==aluno||!screen.classList.contains('active'))return;const ref=document.getElementById('vd106-reference').value,prior=ref===''?null:vd106History[Number(ref)];const common=Math.max(vd110Height(av,n),prior&&(!prior.sexo||prior.sexo===sex)?vd110Height(prior,n):0);vd104Draw(canvas,av,n,v,im,common);canvas.hidden=false;if(prior){if(prior.sexo&&prior.sexo!==sex){msg.textContent='Sexo da avaliação anterior diferente do modelo atual.';return;}const oldCanvas=document.getElementById('vd106-old-canvas'),key=JSON.stringify([aluno.codigo||aluno,prior,n,v,common]);if(oldCanvas._vd72Key!==key){const imPrior=await vd11Image(k,prior,v);if(seq!==vd106Seq||state.avalAluno!==aluno||!screen.classList.contains("active"))return;vd104Draw(oldCanvas,prior,n,v,imPrior,common);oldCanvas._vd72Key=key;}document.getElementById('vd106-old-label').textContent=prior.data;oldBox.hidden=false;}msg.textContent='Estimativa visual das medidas atuais • não salva';}catch(e){delete vd106Cache[k];if(seq===vd106Seq){canvas.hidden=true;msg.textContent='Modelo indisponível. Altere a vista para tentar novamente.';}}
 });},180);
}
document.getElementById('vd106-form').addEventListener('input',e=>{if(/^aval-(?:c-|d-|sexo$|altura$|peso$|idade$|bio-percentual$|metodo$|muscular-pct$|porte-muscular$|nivel-atividade$|projecao-abdominal$)/.test(e.target.id))vd106Atualizar();});
document.getElementById('aval-sexo').addEventListener('change',vd106Atualizar);
document.getElementById('vd106-view').addEventListener('change',vd106Atualizar);
document.getElementById('vd106-reference').addEventListener('change',vd106Atualizar);

function renderSilhueta(lista){
 const cont=document.getElementById('silhueta-conteudo'),a=document.getElementById('silhueta-data-a'),b=document.getElementById('silhueta-data-b');
 const aluno=state.avalAluno; const date=x=>String(x.data||'').split('/').reverse().join('-');
 lista=(lista||[]).slice().sort((x,y)=>date(x).localeCompare(date(y))||Number(x.timestamp)-Number(y.timestamp));
 a.replaceChildren();b.replaceChildren();cont.replaceChildren();
 if(!lista.length){cont.textContent='Registre uma avaliação para visualizar a evolução.';return;}
 for(const [i,av] of lista.entries()){a.add(new Option(av.data,i));b.add(new Option(av.data,i));}b.value=String(lista.length-1);
 cont.innerHTML='<button type="button" class="btn-outline-gold" id="vd104-open">ABRIR COMPARAÇÃO ANATÔMICA</button><div id="vd104-panel" hidden><div class="aval-linha"><select id="vd104-sex" class="vd-select" aria-label="Modelo"><option value="">Selecione o modelo</option><option value="0">Masculino</option><option value="1">Feminino</option></select><select id="vd104-view" class="vd-select" aria-label="Vista"><option value="0">Frontal</option><option value="1">Lateral</option><option value="2">Posterior</option><option value="3">Lateral esquerda</option></select></div><div class="vd104-grid"><div><canvas width="360" height="650"></canvas><p>Inicial</p></div><div><canvas width="360" height="650"></canvas><p>Comparativa</p></div></div><p style="font-size:12px;color:#aaa">Simulação proporcional ilustrativa. Medidas ausentes mantêm a base; deformações limitadas a evitar distorções extremas. Vista lateral: média das pernas, braços sem ajuste.</p><div id="vd104-table"></div></div>';
 const panel=cont.querySelector('#vd104-panel'),sex=cont.querySelector('#vd104-sex'),view=cont.querySelector('#vd104-view');let token=0;const cache={};
 function model(){let s=String(lista[+b.value].sexo||'').toUpperCase();sex.value=s==='F'||s.startsWith('FEM')?'1':s==='M'||s.startsWith('MASC')?'0':'';}
 async function draw(){if(panel.hidden||state.avalAluno!==aluno)return;let t=++token,x=lista[+a.value],y=lista[+b.value];let table=cont.querySelector('#vd104-table');table.replaceChildren();for(let i=0;i<vd104Keys.length;i++){let k=vd104Keys[i],p=document.createElement('p'),u=Number(x[k]),w=Number(y[k]);p.textContent=vd104Regions[i][0]+': '+(u>0?u+' cm':'—')+' → '+(w>0?w+' cm':'—')+(u>0&&w>0?' | Δ '+(w-u).toFixed(1)+' cm':'');table.appendChild(p);}let canv=panel.querySelectorAll('canvas');canv.forEach(c=>c.getContext('2d').clearRect(0,0,360,650));if(sex.value==='')return;let s=+sex.value,v=+view.value,k=vd177Asset(s,v);try{const [im,im2]=await Promise.all([vd11Image(k,x,v),vd11Image(k,y,v)]);if(t!==token||state.avalAluno!==aluno||!panel.isConnected)return;const common=Math.max(vd110Height(x,s),vd110Height(y,s));vd104Draw(canv[0],x,s,v,im,common);vd104Draw(canv[1],y,s,v,im2,common);}catch(e){table.append('Não foi possível carregar o modelo.');}}
 model();cont.querySelector('#vd104-open').onclick=function(){panel.hidden=!panel.hidden;this.textContent=panel.hidden?'ABRIR COMPARAÇÃO ANATÔMICA':'FECHAR COMPARAÇÃO ANATÔMICA';draw();};a.onchange=draw;b.onchange=()=>{model();draw();};sex.onchange=draw;view.onchange=draw;
}
     
     
     
function vd10Extrair(texto){
 var t=texto.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 var out={}; var campos={'idade':'idade','altura':'estatura|altura','peso':'peso','c-pescoco':'pescoco','c-ombros':'ombros?','c-torax':'torax','c-cintura':'cintura','c-abdomen':'abdomen','c-quadril':'quadril','c-coxa-esq':'coxa esquerda','c-coxa-dir':'coxa direita','c-pant-esq':'perna esquerda|panturrilha esquerda','c-pant-dir':'perna direita|panturrilha direita','c-braco-esq':'braco esquerdo','c-braco-dir':'braco direito'};
 Object.keys(campos).forEach(function(k){var m=t.match(new RegExp('(?:^|\\n)\\s*(?:'+campos[k]+')\\s*[: ]*\\s*(\\d+(?:[.,]\\d+)?)','m'));if(m)out[k]=m[1].replace(',','.');});
 var d=t.match(/data da avaliacao\s*[: ]*\s*(\d{2})\/(\d{2})\/(\d{4})/);if(d)out.data=d[3]+'-'+d[2]+'-'+d[1];
 var f=t.match(/massa magra\s+gordura\s+(\d+[.,]?\d*)\s*%\s+(\d+[.,]?\d*)\s*%/);if(f)out['bio-percentual']=f[2].replace(',','.');else{f=t.match(/(?:^|\n)\s*(?:percentual de gordura|gordura corporal|% de gordura)\s*[: ]*\s*(\d+[.,]?\d*)\s*%/m);if(f)out['bio-percentual']=f[1].replace(',','.');}
 var obs=['Origem: '+(/mfit personal/i.test(texto)?'MFIT Personal':'PDF externo')+'; método não especificado.'];
 [['Próxima avaliação',/proxima avaliacao\s*(\d{2}\/\d{2}\/\d{4})/],['Meta de gordura (%)',/% proposta\s*(\d+[.,]?\d*)/],['RCQ original',/rcq\s*(\d+[.,]?\d*)/],['IMC original',/imc\s*(\d+[.,]?\d*)/],['Soma perimetria (cm)',/soma perimetria\s*:\s*(\d+[.,]?\d*)/]].forEach(function(x){var m=t.match(x[1]);if(m)obs.push(x[0]+': '+m[1]);});
 var mm=t.match(/massa magra\s+massa gorda\s+(\d+[.,]?\d*)\s*kg\s+(\d+[.,]?\d*)\s*kg/);if(mm)obs.push('Massa magra original: '+mm[1]+' kg; massa gorda original: '+mm[2]+' kg.');out.observacoes=obs.join('\n');return out;
}
document.getElementById('vd10-read').addEventListener('click',async function(){var btn=this, st=document.getElementById('vd10-status'),file=document.getElementById('vd10-file').files[0],aluno=state.avalAluno;if(!file||!aluno){st.textContent='Selecione um PDF.';return;}if(file.size>8*1024*1024){st.textContent='Limite de 8 MB.';return;}btn.disabled=true;var pdf;try{st.textContent='Lendo PDF...';if(!window.pdfjsLib)await new Promise(function(resolve,reject){var s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';s.onload=resolve;s.onerror=reject;document.head.appendChild(s);});window.pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';pdf=await window.pdfjsLib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,disableFontFace:true}).promise;if(pdf.numPages>30)throw new Error('Limite de 30 páginas.');var linhas=[];for(var i=1;i<=pdf.numPages;i++){var pg=await pdf.getPage(i),ct=await pg.getTextContent(),rows=[];ct.items.forEach(function(it){var y=it.transform[5],r=rows.find(function(a){return Math.abs(a.y-y)<2.5;});if(!r){r={y:y,items:[]};rows.push(r);}r.items.push(it);});rows.sort(function(a,b){return b.y-a.y;});rows.forEach(function(r){linhas.push(r.items.sort(function(a,b){return a.transform[4]-b.transform[4];}).map(function(it){return it.str;}).join(' '));});}var texto=linhas.join('\n'),d=vd10Extrair(texto);if(!d.peso||!d.altura||!d.data)throw new Error('Não identifiquei peso, altura e data. Use cadastro manual.');if(state.avalAluno!==aluno)return;var norm=function(s){return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();};if(!confirm('Importar para '+aluno.nome+'? '+(norm(texto).includes(norm(aluno.nome))?'Nome localizado no PDF.':'ATENÇÃO: nome do aluno não localizado no PDF. Confira o titular.')+' Os campos atuais serão substituídos, sem salvar.'))return;limparFormAvaliacao();state.avalEditando=null;document.getElementById('btn-salvar-avaliacao').textContent='SALVAR AVALIAÇÃO';document.getElementById('aval-metodo').value='importada';alternarMetodoAvaliacao();Object.keys(d).forEach(function(k){var el=document.getElementById('aval-'+k);if(el)el.value=d[k];});vd106Atualizar();st.textContent='PDF lido. Confira data, medidas, percentual e titular. Nada foi salvo.';}catch(e){st.textContent='Falha: '+(e.message||'leitor indisponível');}finally{btn.disabled=false;if(pdf)pdf.destroy();}});

    function abrirAvaliacao(codigo, nome) {
      document.getElementById("vd105-card")?.remove();
      state.avalAluno = { codigo, nome };
      vdGestAval('overview');document.getElementById('vd10-comparar')?.remove();['aval-resumo','aval-graficos','aval-historico'].forEach(id=>document.getElementById(id).replaceChildren());document.getElementById('vdGestEmpty').textContent='Carregando avaliações…';document.getElementById('vdGestEmpty').hidden=false;document.getElementById('vd106-reference').value='';vd106Historico([]);
      state.avalEditando = null;
      document.getElementById('btn-salvar-avaliacao').textContent = 'SALVAR AVALIAÇÃO';
      document.getElementById('aval-aluno-nome').textContent = nome || codigo;
      document.getElementById('aval-aluno-codigo').textContent = codigo;
      document.getElementById('aval-msg').textContent = '';
      document.getElementById('aval-data').value = new Date().toISOString().slice(0, 10);
      limparFormAvaliacao();
      alternarMetodoAvaliacao();
      navigateTo('screen-avaliacao');
      document.getElementById('vd106-view').value='0';vd106Atualizar();
      carregarAvaliacoesUI(codigo);
    }

    document.getElementById('btn-aval-voltar').addEventListener('click', () => {
      document.getElementById('vd105-card')?.remove();
      state.avalAluno = null;
      navigateTo('screen-coach-painel');
    });

    function limparFormAvaliacao() {
      document.getElementById('vd10-file').value=''; document.getElementById('vd10-status').textContent=''; document.getElementById('aval-metodo').value='dobras'; document.getElementById('aval-sexo').value=''; alternarMetodoAvaliacao();
      var ids = ['aval-idade','aval-peso','aval-altura','aval-bio-percentual',
        'aval-d-peitoral','aval-d-axilar','aval-d-triceps','aval-d-subescapular',
        'aval-d-abdominal','aval-d-suprailiaca','aval-d-coxa',
        'aval-c-pescoco','aval-c-ombros','aval-c-torax','aval-c-braco-esq','aval-c-antebraco-esq','aval-c-braco-dir','aval-c-antebraco-dir',
        'aval-c-cintura','aval-c-abdomen','aval-c-quadril','aval-c-coxa-esq','aval-c-coxa-dir',
        'aval-c-pant-esq','aval-c-pant-dir','aval-observacoes','aval-muscular-pct','aval-porte-muscular','aval-nivel-atividade','aval-projecao-abdominal'];
      ids.forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.value = '';
      });
      vd39SetForm({});vd106Atualizar();
    }

    function alternarMetodoAvaliacao() {
      var m = document.getElementById('aval-metodo').value;
      document.getElementById('aval-bloco-dobras').style.display = (m === 'dobras') ? 'block' : 'none';
      document.getElementById('aval-bloco-bio').style.display = (m !== 'dobras') ? 'block' : 'none';
    }

    document.getElementById('aval-metodo').addEventListener('change',()=>{alternarMetodoAvaliacao();vd106Atualizar();});

    document.getElementById('btn-salvar-avaliacao').addEventListener('click', async () => {
      if (!state.avalAluno) return;
      var metodo = document.getElementById('aval-metodo').value;
      var dados = {
        pin: state.coachPin,
        codigo: state.avalAluno.codigo,
        data: document.getElementById('aval-data').value,
        metodo: metodo,
        idade: document.getElementById('aval-idade').value,
        sexo: document.getElementById('aval-sexo').value,
        peso: document.getElementById('aval-peso').value,
        altura: document.getElementById('aval-altura').value,
        percentual_gordura: document.getElementById('aval-bio-percentual').value,
        dobra_peitoral: document.getElementById('aval-d-peitoral').value,
        dobra_axilar: document.getElementById('aval-d-axilar').value,
        dobra_triceps: document.getElementById('aval-d-triceps').value,
        dobra_subescapular: document.getElementById('aval-d-subescapular').value,
        dobra_abdominal: document.getElementById('aval-d-abdominal').value,
        dobra_suprailiaca: document.getElementById('aval-d-suprailiaca').value,
        dobra_coxa: document.getElementById('aval-d-coxa').value,
        circ_pescoco: document.getElementById('aval-c-pescoco').value,
        circ_ombros: document.getElementById('aval-c-ombros').value,
        circ_torax: document.getElementById('aval-c-torax').value,
        circ_braco_esq: document.getElementById('aval-c-braco-esq').value,
        circ_antebraco_esq: document.getElementById('aval-c-antebraco-esq').value,
        circ_braco_dir: document.getElementById('aval-c-braco-dir').value,
        circ_antebraco_dir: document.getElementById('aval-c-antebraco-dir').value,
        circ_cintura: document.getElementById('aval-c-cintura').value,
        circ_abdomen: document.getElementById('aval-c-abdomen').value,
        circ_quadril: document.getElementById('aval-c-quadril').value,
        circ_coxa_esq: document.getElementById('aval-c-coxa-esq').value,
        circ_coxa_dir: document.getElementById('aval-c-coxa-dir').value,
        circ_panturrilha_esq: document.getElementById('aval-c-pant-esq').value,
        circ_panturrilha_dir: document.getElementById('aval-c-pant-dir').value,
        massa_muscular_pct: document.getElementById('aval-muscular-pct').value,
        porte_muscular: document.getElementById('aval-porte-muscular').value,
        nivel_atividade: document.getElementById('aval-nivel-atividade').value,
        projecao_abdominal: document.getElementById('aval-projecao-abdominal').value,
        postura:vd39ReadForm(),
        observacoes: document.getElementById('aval-observacoes').value
      };

      var msgEl = document.getElementById('aval-msg');

      if (!dados.peso || !dados.altura) {
        msgEl.textContent = 'Preencha peso e altura.';
        msgEl.style.color = '#FF6B6B';
        return;
      }
      if (metodo === 'dobras') {
        if(!dados.sexo || !dados.idade){msgEl.textContent='Informe idade e sexo para JP7.';return;}
        var faltando = ['dobra_peitoral','dobra_axilar','dobra_triceps','dobra_subescapular',
          'dobra_abdominal','dobra_suprailiaca','dobra_coxa'].filter(function (k) { return !dados[k]; });
        if (faltando.length) {
          msgEl.textContent = 'Preencha as 7 dobras.';
          msgEl.style.color = '#FF6B6B';
          return;
        }
      } else if (!dados.percentual_gordura) {
        msgEl.textContent = 'Informe o % de gordura informado.';
        msgEl.style.color = '#FF6B6B';
        return;
      }

      var editando = state.avalEditando;
      msgEl.textContent = editando ? 'Salvando alteração...' : 'Salvando...';
      msgEl.style.color = '#9A9A9A';

      try {
        var res;
        if (editando) {
          dados.action = 'atualizarAvaliacao';
          dados.timestamp = editando.timestamp;
          res = await api(dados);
        } else {
          dados.action = 'salvarAvaliacao';
          res = await api(dados);
        }

        if (!res || !res.ok) {
          msgEl.textContent = 'Erro: ' + (res && res.erro ? res.erro : 'desconhecido');
          msgEl.style.color = '#FF6B6B';
          return;
        }

        msgEl.textContent = (editando ? 'Alteração salva. ' : 'Salvo. ')
          + '% gordura: ' + res.percentual + '% | Massa magra: ' + res.massaMagra
          + ' kg | IMC: ' + res.imc;
        msgEl.style.color = '#3DDC84';

        state.avalEditando = null;
        document.getElementById('btn-salvar-avaliacao').textContent = 'SALVAR AVALIAÇÃO';
        limparFormAvaliacao();
        carregarAvaliacoesUI(state.avalAluno.codigo);
      } catch (err) {
        msgEl.textContent = 'Erro: ' + (err.message || 'sem conexão');
        msgEl.style.color = '#FF6B6B';
      }
    });

    async function carregarAvaliacoesUI(codigo) {
      try {
        var res = await api({ action: 'listarAvaliacoes', pin: state.coachPin, codigo: codigo });
        if (!res || !res.ok || !state.avalAluno || state.avalAluno.codigo!==codigo) return;
        vd106Historico(res.avaliacoes); if(!document.getElementById("vd1010-present").hidden)vd1010Tab(true); renderizarHistoricoAvaliacao(res.avaliacoes); vd10Comparar(res.avaliacoes); vd105Montar(res.avaliacoes); document.getElementById('vdGestEmpty').textContent='Nenhuma comparação disponível. Registre duas avaliações.';document.getElementById('vdGestEmpty').hidden=res.avaliacoes.length>=2;
        carregarGraficosAvaliacao(codigo);
                renderSilhueta(res.avaliacoes);
      } catch (err) {
        console.warn('carregarAvaliacoesUI falhou:', err);
      }
    }

function vd10Comparar(lista){
 const old=document.getElementById('vd10-comparar');if(old)old.remove();if(!lista||lista.length<2)return;
 const el=document.createElement('div');el.id='vd10-comparar';el.className='aval-card';
 const add=(p,t,txt='',cls='')=>{const n=document.createElement(t);n.textContent=txt;n.className=cls;p.appendChild(n);return n;};
 add(el,'h3','Evolução corporal');const controls=add(el,'div','','vdEvoGrid');const sels=[];
 ['Avaliação inicial','Avaliação final','Objetivo da comparação'].forEach((label,i)=>{const wrap=add(controls,'div');add(wrap,'label',label);const sel=add(wrap,'select','','vd-select');sel.setAttribute('aria-label',label);if(i<2)lista.forEach((a,j)=>sel.add(new Option(a.data,j)));else [['neutral','Análise neutra'],['fat','Redução de gordura / cintura'],['muscle','Ganho de massa magra']].forEach(([v,l])=>sel.add(new Option(l,v)));sels.push(sel);});
 sels[0].value=String(lista.length-1);sels[1].value='0';const dest=add(el,'div');
 const owner=state.avalAluno;
 const printButton=add(el,'button','IMPRIMIR / SALVAR PDF','btn-outline-gold');printButton.type='button';printButton.style.margin='12px 0';
 printButton.onclick=()=>{
  if(state.avalAluno!==owner||!el.isConnected||!dest.querySelector('table'))return;
  const report=document.createElement('section');report.id='vdEvoPrintReport';
  add(report,'h1','V.DIAS — Evolução corporal');add(report,'p','Aluno: '+(owner.nome||owner.codigo));
  add(report,'p','Período: '+lista[+sels[0].value].data+' → '+lista[+sels[1].value].data);
  add(report,'p','Objetivo: '+sels[2].selectedOptions[0].textContent);
  report.appendChild(dest.cloneNode(true));add(report,'p','V.DIAS · CREF 054511-G/MG');
  document.getElementById(report.id)?.remove();document.body.appendChild(report);
  const cleanup=()=>{report.remove();window.removeEventListener('afterprint',cleanup);};
  window.addEventListener('afterprint',cleanup);try{window.print();}catch(e){cleanup();alert('Impressão indisponível neste navegador.');}
 };

 const fields=[['peso','Peso','kg'],['percentual_gordura','Gordura','%'],['massa_magra','Massa magra','kg'],['massa_muscular_pct','Músculo','%'],['imc','IMC',''],['circ_pescoco','Pescoço','cm'],['circ_ombros','Ombros','cm'],['circ_torax','Tórax','cm'],['circ_cintura','Cintura','cm'],['circ_abdomen','Abdômen','cm'],['circ_quadril','Quadril','cm'],['circ_braco_esq','Braço E','cm'],['circ_braco_dir','Braço D','cm'],['circ_antebraco_esq','Antebraço E','cm'],['circ_antebraco_dir','Antebraço D','cm'],['circ_coxa_esq','Coxa E','cm'],['circ_coxa_dir','Coxa D','cm'],['circ_panturrilha_esq','Panturrilha E','cm'],['circ_panturrilha_dir','Panturrilha D','cm']];
 const num=v=>v==null||String(v).trim()===''||!/^[-+]?\d+(?:[.,]\d+)?$/.test(String(v).trim())?NaN:Number(String(v).replace(',','.'));const fmt=v=>Number.isFinite(v)?v.toLocaleString('pt-BR',{maximumFractionDigits:2}):'—';
 function render(){dest.replaceChildren();const a=lista[+sels[0].value],b=lista[+sels[1].value],goal=sels[2].value;if(!a||!b)return;const rows=fields.map(([k,l,u])=>{const x=num(a[k]),y=num(b[k]),d=Math.round((y-x)*100)/100;let status='neutral';if(Number.isFinite(d)&&d!==0){status=vdGestDelta(k,d,goal,a,b);}return {k,l,u,x,y,d,status};});
 add(dest,'p','Composição corporal: métodos diferentes ou não especificados podem limitar a comparação. Alterações isoladas não comprovam ganho ou perda muscular.','vdEvoNote');
 const cards=add(dest,'div','','vdEvoCards');rows.filter(r=>['peso','percentual_gordura','massa_magra','circ_cintura'].includes(r.k)).forEach(r=>{const c=add(cards,'div','','vdEvoCard');add(c,'span',r.l);add(c,'strong',fmt(r.y)+' '+r.u);add(c,'span',delta(r),'vdEvo-'+r.status);});
 function delta(r){return Number.isFinite(r.d)?(r.d>0?'+':'')+fmt(r.d)+' '+(r.u==='%'?'p.p.':r.u):'Sem dados comparáveis';}
 const groups=add(dest,'div','','vdEvoGroups');[['good','Potenciais resultados positivos'],['watch','Pontos de observação']].forEach(([key,title])=>{const g=add(groups,'div','','vdEvoCard');add(g,'h3',title,'vdEvo-'+key);const matches=rows.filter(r=>r.status===key);if(!matches.length)add(g,'p',goal==='neutral'?'Selecione um objetivo para contextualizar.':'Nenhum indicador classificado nesta comparação.');matches.forEach(r=>add(g,'p',r.l+': '+delta(r),'vdEvo-'+key));});
 add(dest,'h3','Todas as medidas');const table=add(dest,'table','','vdEvoTable');const head=add(table,'tr');['Indicador','Inicial','Final','Variação'].forEach(t=>add(head,'th',t));rows.forEach(r=>{if(!Number.isFinite(r.x)&&!Number.isFinite(r.y))return;const tr=add(table,'tr');add(tr,'td',r.l+(r.u?' ('+r.u+')':''));add(tr,'td',fmt(r.x));add(tr,'td',fmt(r.y));add(tr,'td',delta(r),'vdEvo-'+r.status);});}
 sels.forEach(s=>s.onchange=render);document.getElementById('vd106-history').before(el);render();
}
    function renderizarHistoricoAvaliacao(lista) {
      var el = document.getElementById('aval-historico');
      if (!lista || !lista.length) {
        el.innerHTML = '<p style="color:var(--text-muted);font-size:13px;">Nenhuma avaliação registrada ainda.</p>';
        document.getElementById('aval-resumo').innerHTML = '';
        return;
      }

      var ultima = lista[0];
      document.getElementById('aval-resumo').innerHTML =
        kpiAval('Peso', ultima.peso + ' kg') +
        kpiAval('Gordura', ultima.percentual_gordura + '%') +
        kpiAval('Massa magra', ultima.massa_magra + ' kg') +
        kpiAval('IMC', ultima.imc);

      var html = '<h4>Histórico</h4>';
      lista.forEach(function (a, idx) {
        var ts = a.timestamp || '';
        html += '<div class="aval-hist-item" style="flex-direction: column; align-items: stretch; gap: 8px;">' +
          '<div style="display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap;">' +
            '<span class="data">' + escapeHtml(a.data || '') + '</span>' +
            '<span class="dados">' + a.peso + 'kg · ' + a.percentual_gordura + '% · ' +
            a.massa_magra + 'kg magra · ' + (a.metodo === 'importada' ? 'Importada' : a.metodo === 'bioimpedancia' ? 'Bio' : 'Dobras') + '</span>' +
          '</div>' +
          '<div style="display: flex; gap: 6px;">' +
            '<button type="button" class="btn-card-edit-gray btn-aval-editar" data-idx="' + idx + '" ' +
              'style="flex: 1; padding: 7px 4px; font-size: 11px;">Editar</button>' +
            '<button type="button" class="btn-card-edit-gray btn-aval-excluir" data-idx="' + idx + '" ' +
              'style="flex: 1; padding: 7px 4px; font-size: 11px; color: #FF6B6B; border-color: rgba(255,107,107,0.3);">Excluir</button>' +
          '</div>' +
        '</div>';
      });
      el.innerHTML = html;

      el.querySelectorAll('.btn-aval-editar').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var a = lista[Number(btn.dataset.idx)];
          if (a) preencherFormAvaliacao(a);
        });
      });

      el.querySelectorAll('.btn-aval-excluir').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var a = lista[Number(btn.dataset.idx)];
          if (a) confirmarExclusaoAvaliacao(a);
        });
      });
    }

    function preencherFormAvaliacao(a) {
      vdGestAval('form');
      state.avalEditando = { timestamp: a.timestamp };

      var dataIso = '';
      if (a.data) {
        var p = String(a.data).split('/'); if(/^\d{4}-\d{2}-\d{2}$/.test(a.data)) dataIso=a.data;
        if (p.length === 3) dataIso = p[2] + '-' + p[1] + '-' + p[0];
      }
      document.getElementById('aval-data').value = dataIso;
      document.getElementById('aval-metodo').value = a.metodo === 'importada' ? 'importada' : (a.metodo === 'bioimpedancia' ? 'bioimpedancia' : 'dobras');
      alternarMetodoAvaliacao();

      document.getElementById('aval-idade').value = a.idade || '';
      document.getElementById('aval-sexo').value = a.sexo || '';
      document.getElementById('aval-peso').value = a.peso || '';
      document.getElementById('aval-altura').value = a.altura || '';
      document.getElementById('aval-bio-percentual').value = a.percentual_gordura || '';

      document.getElementById('aval-d-peitoral').value = a.dobra_peitoral || '';
      document.getElementById('aval-d-axilar').value = a.dobra_axilar || '';
      document.getElementById('aval-d-triceps').value = a.dobra_triceps || '';
      document.getElementById('aval-d-subescapular').value = a.dobra_subescapular || '';
      document.getElementById('aval-d-abdominal').value = a.dobra_abdominal || '';
      document.getElementById('aval-d-suprailiaca').value = a.dobra_suprailiaca || '';
      document.getElementById('aval-d-coxa').value = a.dobra_coxa || '';

      document.getElementById('aval-c-pescoco').value = a.circ_pescoco || '';
      document.getElementById('aval-c-ombros').value = a.circ_ombros || '';
      document.getElementById('aval-c-torax').value = a.circ_torax || '';
      document.getElementById('aval-c-braco-esq').value = a.circ_braco_esq || '';
      document.getElementById('aval-c-antebraco-esq').value = a.circ_antebraco_esq || '';
      document.getElementById('aval-c-braco-dir').value = a.circ_braco_dir || '';
      document.getElementById('aval-c-antebraco-dir').value = a.circ_antebraco_dir || '';
      document.getElementById('aval-c-cintura').value = a.circ_cintura || '';
      document.getElementById('aval-c-abdomen').value = a.circ_abdomen || '';
      document.getElementById('aval-c-quadril').value = a.circ_quadril || '';
      document.getElementById('aval-c-coxa-esq').value = a.circ_coxa_esq || '';
      document.getElementById('aval-c-coxa-dir').value = a.circ_coxa_dir || '';
      document.getElementById('aval-c-pant-esq').value = a.circ_panturrilha_esq || '';
      document.getElementById('aval-c-pant-dir').value = a.circ_panturrilha_dir || '';

      document.getElementById('aval-observacoes').value = a.observacoes || '';
document.getElementById('aval-muscular-pct').value=a.massa_muscular_pct??'';
document.getElementById('aval-porte-muscular').value=a.porte_muscular??'';
document.getElementById('aval-nivel-atividade').value=a.nivel_atividade??'';
document.getElementById('aval-projecao-abdominal').value=a.projecao_abdominal??'';vd39SetForm(a.postura);


      document.getElementById('btn-salvar-avaliacao').textContent = 'SALVAR ALTERAÇÃO';

      var msgEl = document.getElementById('aval-msg');
      msgEl.textContent = 'Editando avaliação de ' + (a.data || '') + '. Altere e salve.';
      msgEl.style.color = '#FFC93C';

      vd106Atualizar();document.getElementById('aval-peso').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    async function confirmarExclusaoAvaliacao(a) {
      var ok = confirm('Excluir a avaliação de ' + (a.data || '') + '?\n\nEssa ação não pode ser desfeita.');
      if (!ok) return;

      try {
        var res = await api({
          action: 'excluirAvaliacao',
          pin: state.coachPin,
          codigo: state.avalAluno.codigo,
          timestamp: a.timestamp
        });
        if (res && res.ok) {
          showToast('Avaliação excluída', 'success');
          if (state.avalEditando && state.avalEditando.timestamp === a.timestamp) {
            state.avalEditando = null;
            document.getElementById('btn-salvar-avaliacao').textContent = 'SALVAR AVALIAÇÃO';
            limparFormAvaliacao();
          }
          carregarAvaliacoesUI(state.avalAluno.codigo);
        } else {
          showToast((res && res.erro) || 'Erro ao excluir', 'error');
        }
      } catch (err) {
        showToast(err.message || 'Sem conexão', 'error');
      }
    }

    function kpiAval(rotulo, valor) {
      return '<div class="aval-kpi"><div class="valor">' + valor + '</div>' +
             '<div class="rotulo">' + rotulo + '</div></div>';
    }

    async function carregarGraficosAvaliacao(codigo) {
      try {
        var res = await api({ action: 'dadosGraficosEvolucao', pin: state.coachPin, codigo: codigo });
        if (!res || !res.ok || !state.avalAluno || state.avalAluno.codigo!==codigo) return;
        renderizarGraficosAval(res.series);
      } catch (err) {
        console.warn('carregarGraficosAvaliacao falhou:', err);
      }
    }

    function renderizarGraficosAval(series) {
      var el = document.getElementById('aval-graficos');
      if (!series || !series.datas || series.datas.length < 2) {
        el.innerHTML = '<p style="color:var(--text-muted);font-size:13px;">Registre ao menos 2 avaliações para ver os gráficos.</p>';
        return;
      }
      var html = '';
      html += graficoLinhaAval('Percentual de gordura (%)', series.datas, series.percentual_gordura, '#FF6B6B');
      html += graficoLinhaAval('Massa magra (kg)', series.datas, series.massa_magra, '#3DDC84');
      html += graficoLinhaAval('Peso (kg)', series.datas, series.peso, '#FFC93C');

      if (series.variacao) {
        var v = series.variacao;
        html += '<div class="aval-resumo" style="margin-top:12px;">' +
          kpiDeltaAval('Peso', v.peso, 'kg', false) +
          kpiDeltaAval('Gordura', v.percentual_gordura, '%', true) +
          kpiDeltaAval('Massa magra', v.massa_magra, 'kg', false) +
          '</div>' +
          '<p style="color:var(--text-muted);font-size:11px;text-align:center;">' + escapeHtml(v.periodo) + '</p>';
      }
      el.innerHTML = html;
    }

    function kpiDeltaAval(rotulo, valor, unidade, inverter) {
      var classe = '';
      var sinal = valor > 0 ? '+' : '';
      return '<div class="aval-kpi"><div class="valor">' + sinal + valor + unidade + '</div>' +
             '<div class="rotulo">' + rotulo + '</div>' +
             '<div class="delta ' + classe + '">desde a 1ª</div></div>';
    }

    function graficoLinhaAval(titulo, labels, valores, cor) {
      var W = 600, H = 160, P = 30;
      var max = Math.max.apply(null, valores);
      var min = Math.min.apply(null, valores);
      if (max === min) { max = max + 1; min = min - 1; }
      var range = max - min;

      var pontos = valores.map(function (v, i) {
        var x = P + (i * (W - 2 * P) / Math.max(1, valores.length - 1));
        var y = H - P - ((v - min) / range) * (H - 2 * P);
        return { x: x, y: y, v: v };
      });

      var path = pontos.map(function (p, i) {
        return (i === 0 ? 'M' : 'L') + p.x.toFixed(1) + ',' + p.y.toFixed(1);
      }).join(' ');

      var circulos = pontos.map(function (p) {
        return '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="3.5" fill="' + cor + '"/>' +
               '<text x="' + p.x.toFixed(1) + '" y="' + (p.y - 8).toFixed(1) + '" fill="#ccc" font-size="10" text-anchor="middle">' + p.v + '</text>';
      }).join('');

      return '<div style="margin-bottom:18px;">' +
        '<div style="font-size:12px;color:#aaa;margin-bottom:4px;">' + titulo + '</div>' +
        '<svg class="grafico-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet">' +
        '<line x1="' + P + '" y1="' + (H - P) + '" x2="' + (W - P) + '" y2="' + (H - P) + '" stroke="#333" stroke-width="1"/>' +
        '<path d="' + path + '" fill="none" stroke="' + cor + '" stroke-width="2"/>' +
        circulos +
        '</svg></div>';
    }

     
     
     
    var ANAM_ETAPAS = [
      {
        titulo: 'Quem é você',
        sub: 'Dados básicos para identificação e contato de emergência.',
        campos: [
          { id: 'nome', label: 'Nome completo', tipo: 'texto', obrig: true },
          { id: 'nascimento', label: 'Data de nascimento', tipo: 'data', obrig: true },
          { id: 'idade', label: 'Idade', tipo: 'numero', obrig: true },
          { id: 'sexo', label: 'Sexo', tipo: 'radio', opcoes: ['Masculino', 'Feminino'], obrig: true },
          { id: 'whatsapp_emergencia', label: 'Contato de emergência (nome e telefone)', tipo: 'texto', obrig: true }
        ]
      },
      {
        titulo: 'Saúde e histórico',
        sub: 'Informações clínicas importantes para a segurança do seu treino.',
        campos: [
          { id: 'doencas', label: 'Possui alguma doença diagnosticada?', tipo: 'radio', opcoes: ['Não', 'Sim'], obrig: true },
          { id: 'doencas_quais', label: 'Se sim, quais?', tipo: 'texto', condicional: { campo: 'doencas', valor: 'Sim' } },
          { id: 'lesoes', label: 'Já sofreu lesão musculoesquelética?', tipo: 'radio', opcoes: ['Não', 'Sim'], obrig: true },
          { id: 'lesoes_quais', label: 'Se sim, qual e quando?', tipo: 'texto', condicional: { campo: 'lesoes', valor: 'Sim' } },
          { id: 'cirurgias', label: 'Já realizou alguma cirurgia?', tipo: 'radio', opcoes: ['Não', 'Sim'], obrig: true },
          { id: 'cirurgias_quais', label: 'Se sim, qual procedimento e ano?', tipo: 'texto', condicional: { campo: 'cirurgias', valor: 'Sim' } },
          { id: 'medicamentos', label: 'Faz uso contínuo de medicamentos ou suplementos?', tipo: 'radio', opcoes: ['Não', 'Sim'], obrig: true },
          { id: 'medicamentos_quais', label: 'Se sim, quais?', tipo: 'texto', condicional: { campo: 'medicamentos', valor: 'Sim' } },
          { id: 'alergias', label: 'Possui quadro alérgico diagnosticado?', tipo: 'radio', opcoes: ['Não', 'Sim'], obrig: true },
          { id: 'alergias_quais', label: 'Se sim, quais?', tipo: 'texto', condicional: { campo: 'alergias', valor: 'Sim' } },
          { id: 'historico_familiar', label: 'Histórico familiar de cardiopatia, diabetes ou dislipidemia?', tipo: 'texto', obrig: false }
        ]
      },
      {
        titulo: 'Triagem de risco (PAR-Q)',
        sub: 'Se você assinalar SIM a qualquer pergunta, será necessária liberação médica antes de iniciar.',
        campos: [
          { id: 'parq_cardiaco', label: 'Algum médico já declarou que você possui problema cardíaco e só deve fazer atividade física sob supervisão médica?', tipo: 'radio', opcoes: ['Não', 'Sim'], obrig: true },
          { id: 'parq_peito', label: 'Você sente dores no peito provocadas pela prática de atividade física?', tipo: 'radio', opcoes: ['Não', 'Sim'], obrig: true },
          { id: 'parq_tontura', label: 'Você apresenta desequilíbrio por tontura ou já desmaiou?', tipo: 'radio', opcoes: ['Não', 'Sim'], obrig: true },
          { id: 'parq_osseo', label: 'Possui problema ósseo, articular ou de coluna que poderia ser agravado pela atividade física?', tipo: 'radio', opcoes: ['Não', 'Sim'], obrig: true },
          { id: 'parq_medicamento', label: 'Seu médico prescreve medicamentos de controle contínuo?', tipo: 'radio', opcoes: ['Não', 'Sim'], obrig: true },
          { id: 'parq_outro', label: 'Conhece outra razão médica pela qual não deva praticar exercícios?', tipo: 'radio', opcoes: ['Não', 'Sim'], obrig: true }
        ]
      },
      {
        titulo: 'Treino e objetivo',
        sub: 'Sua experiência e o que você quer alcançar.',
        campos: [
          { id: 'experiencia_musculacao', label: 'Já treinou musculação com regularidade? Por quanto tempo?', tipo: 'texto', obrig: true },
          { id: 'frequencia_atual', label: 'Frequência semanal nas últimas 4 semanas', tipo: 'radio', opcoes: ['Sedentário', '1 a 2 dias', '3 a 4 dias', '5 ou mais'], obrig: true },
          { id: 'acompanhamento', label: 'Já teve acompanhamento de personal ou nutricionista? Como foi?', tipo: 'texto', obrig: false },
          { id: 'obstaculos', label: 'Quais os principais obstáculos que podem inviabilizar a constância?', tipo: 'texto', obrig: true },
          { id: 'objetivo', label: 'Objetivo primário', tipo: 'radio', opcoes: ['Emagrecimento e definição', 'Hipertrofia / Condicionamento', 'Saúde e qualidade de vida', 'Reabilitação postural', 'Performance'], obrig: true },
          { id: 'meta_prazo', label: 'Qual a sua meta específica e prazo?', tipo: 'texto', obrig: true },
          { id: 'comprometimento', label: 'Nível de comprometimento', tipo: 'radio', opcoes: ['Baixo', 'Médio', 'Alto'], obrig: true }
        ]
      },
      {
        titulo: 'Rotina e hábitos',
        sub: 'Última etapa. Isso ajuda a ajustar o treino à sua vida real.',
        campos: [
          { id: 'sono_horas', label: 'Média de horas de sono por noite', tipo: 'numero', obrig: true },
          { id: 'sono_qualidade', label: 'Qualidade do sono', tipo: 'radio', opcoes: ['Ruim', 'Regular', 'Boa'], obrig: true },
          { id: 'refeicoes_dia', label: 'Refeições por dia', tipo: 'numero', obrig: true },
          { id: 'padrao_alimentar', label: 'Como você descreveria sua alimentação?', tipo: 'radio', opcoes: ['Muito irregular', 'Regular, mas sem controle', 'Equilibrada', 'Acompanhamento nutricional'], obrig: true },
          { id: 'agua', label: 'Ingestão de água', tipo: 'radio', opcoes: ['Até 1L', '1L a 2L', '2L a 3L', '3L ou mais'], obrig: true },
          { id: 'alcool', label: 'Consumo de álcool', tipo: 'radio', opcoes: ['Não consome', 'Ocasional', 'Frequente'], obrig: true },
          { id: 'tabagismo', label: 'Tabagista ou usuário de alguma substância?', tipo: 'radio', opcoes: ['Não', 'Sim'], obrig: true },
          { id: 'estresse', label: 'Nível de estresse', tipo: 'radio', opcoes: ['Baixo', 'Médio', 'Elevado'], obrig: true },
          { id: 'ansiedade', label: 'Nível de ansiedade', tipo: 'radio', opcoes: ['Baixo', 'Médio', 'Elevado'], obrig: true }
        ]
      }
    ];

    function renderAnamneseForm(containerId, dados, modoPublico) {
      var cont = document.getElementById(containerId);
      var etapa = ANAM_ETAPAS[state.anamEtapa - 1];
      var total = ANAM_ETAPAS.length;

      var dots = '';
      for (var i = 1; i <= total; i++) {
        var cls = i === state.anamEtapa ? 'on' : (i < state.anamEtapa ? 'done' : '');
        dots += '<div class="anam-step-dot ' + cls + '"></div>';
      }

      var camposHtml = etapa.campos.map(function (c) {
        if (c.condicional) {
          var dep = dados[c.condicional.campo];
          if (String(dep || '') !== c.condicional.valor) return '';
        }
        var val = dados[c.id] || '';
        var req = c.obrig ? ' <span style="color:#FF6B6B;">*</span>' : '';

        if (c.tipo === 'radio') {
          var opts = c.opcoes.map(function (o) {
            var sel = String(val) === o ? ' sel' : '';
            return '<label class="anam-radio-opt' + sel + '">' +
              '<input type="radio" name="anam-' + c.id + '" value="' + escapeHtml(o) + '"' +
              (String(val) === o ? ' checked' : '') +
              ' onchange="setAnamCampo(\'' + c.id + '\', this.value)">' +
              '<span>' + escapeHtml(o) + '</span></label>';
          }).join('');
          return '<div class="form-group"><label class="form-label">' + escapeHtml(c.label) + req + '</label>' +
                 '<div class="anam-radio-group">' + opts + '</div></div>';
        }

        if (c.tipo === 'numero') {
          return '<div class="form-group"><label class="form-label">' + escapeHtml(c.label) + req + '</label>' +
                 '<input type="number" class="vd-input" value="' + escapeHtml(val) + '" ' +
                 'oninput="setAnamCampo(\'' + c.id + '\', this.value)"></div>';
        }

        if (c.tipo === 'data') {
          return '<div class="form-group"><label class="form-label">' + escapeHtml(c.label) + req + '</label>' +
                 '<input type="date" class="vd-input" value="' + escapeHtml(val) + '" ' +
                 'onchange="setAnamCampo(\'' + c.id + '\', this.value)"></div>';
        }

        return '<div class="form-group"><label class="form-label">' + escapeHtml(c.label) + req + '</label>' +
               '<input type="text" class="vd-input" value="' + escapeHtml(val) + '" ' +
               'oninput="setAnamCampo(\'' + c.id + '\', this.value)"></div>';
      }).join('');

      var parqAviso = '';
      if (state.anamEtapa === 3) {
        var algumSim = ['parq_cardiaco','parq_peito','parq_tontura','parq_osseo','parq_medicamento','parq_outro']
          .some(function (k) { return String(dados[k] || '') === 'Sim'; });
        if (algumSim) {
          parqAviso = '<div class="anam-aviso-parq">⚠️ Você assinalou SIM em uma ou mais perguntas. Será necessária liberação médica antes de iniciar o treino.</div>';
        }
      }

      var lgpdHtml = '';
      if (state.anamEtapa === total) {
        lgpdHtml = '<div class="anam-lgpd">' +
          'Autorizo a V.DIAS COACH a coletar e utilizar os meus dados de saúde exclusivamente para a personalização do meu treinamento, avaliação e acompanhamento. Estou ciente de que meus dados são confidenciais e que posso solicitar acesso, correção ou exclusão a qualquer momento, conforme a Lei Geral de Proteção de Dados (LGPD).' +
          '</div>' +
          '<label class="anam-radio-opt' + (dados.lgpd_aceite === 'Li e concordo' ? ' sel' : '') + '">' +
          '<input type="radio" name="anam-lgpd" value="Li e concordo"' +
          (dados.lgpd_aceite === 'Li e concordo' ? ' checked' : '') +
          ' onchange="setAnamCampo(\'lgpd_aceite\', this.value)">' +
          '<span>Li e concordo</span></label>';
      }

      var btnVoltar = state.anamEtapa > 1
        ? '<button type="button" class="btn-outline-gold" onclick="anamVoltarEtapa()">Voltar</button>'
        : (modoPublico ? '' : '<button type="button" class="btn-outline-gold" onclick="fecharAnamnese()">Cancelar</button>');

      var btnAvancar = state.anamEtapa < total
        ? '<button type="button" class="btn-gold" onclick="anamAvancarEtapa()">Continuar</button>'
        : '<button type="button" class="btn-gold" onclick="anamSalvar()">SALVAR ANAMNESE</button>';

      cont.innerHTML =
        '<div class="anam-step-bar">' + dots + '</div>' +
        '<div class="vd-card">' +
        '<div style="font-size:11px;color:#9A9A9A;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px;">Etapa ' + state.anamEtapa + ' de ' + total + '</div>' +
        '<h2 class="anam-etapa-titulo">' + escapeHtml(etapa.titulo) + '</h2>' +
        '<p class="anam-etapa-sub">' + escapeHtml(etapa.sub) + '</p>' +
        parqAviso +
        camposHtml +
        lgpdHtml +
        '<div class="anam-nav">' + btnVoltar + btnAvancar + '</div>' +
        '<div id="anam-msg" style="font-size:12px;margin-top:10px;text-align:center;color:#9A9A9A;"></div>' +
        '</div>';
    }

    window.setAnamCampo = function (id, valor) {
      state.anamDados[id] = valor;
      if (id === 'doencas' || id === 'lesoes' || id === 'cirurgias' ||
          id === 'medicamentos' || id === 'alergias' ||
          id.indexOf('parq_') === 0) {
        var containerId = state.anamPublicoCodigo ? 'anam-publica-conteudo' : 'anam-conteudo';
        renderAnamneseForm(containerId, state.anamDados, !!state.anamPublicoCodigo);
      }
    };

    window.anamAvancarEtapa = function () {
      var etapa = ANAM_ETAPAS[state.anamEtapa - 1];
      var faltando = [];
      etapa.campos.forEach(function (c) {
        if (!c.obrig) return;
        if (c.condicional) {
          var dep = state.anamDados[c.condicional.campo];
          if (String(dep || '') !== c.condicional.valor) return;
        }
        if (!state.anamDados[c.id] || String(state.anamDados[c.id]).trim() === '') {
          faltando.push(c.label);
        }
      });
      if (faltando.length) {
        var msg = document.getElementById('anam-msg');
        if (msg) {
          msg.textContent = 'Preencha: ' + faltando[0];
          msg.style.color = '#FF6B6B';
        }
        return;
      }
      state.anamEtapa++;
      var containerId = state.anamPublicoCodigo ? 'anam-publica-conteudo' : 'anam-conteudo';
      renderAnamneseForm(containerId, state.anamDados, !!state.anamPublicoCodigo);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    window.anamVoltarEtapa = function () {
      if (state.anamEtapa > 1) {
        state.anamEtapa--;
        var containerId = state.anamPublicoCodigo ? 'anam-publica-conteudo' : 'anam-conteudo';
        renderAnamneseForm(containerId, state.anamDados, !!state.anamPublicoCodigo);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };

    window.anamSalvar = async function () {
      var msg = document.getElementById('anam-msg');
      if (!state.anamDados.lgpd_aceite) {
        if (msg) { msg.textContent = 'É necessário aceitar o termo LGPD.'; msg.style.color = '#FF6B6B'; }
        return;
      }
      var codigo = state.anamPublicoCodigo || (state.anamAluno && state.anamAluno.codigo);
      if (!codigo) {
        if (msg) { msg.textContent = 'Código do aluno não identificado.'; msg.style.color = '#FF6B6B'; }
        return;
      }
      if (msg) { msg.textContent = 'Salvando...'; msg.style.color = '#9A9A9A'; }
      try {
        var payload = Object.assign({ action: 'salvarAnamnese', codigo: codigo }, state.anamDados);
        var res = await api(payload);
        if (!res || !res.ok) {
          if (msg) { msg.textContent = 'Erro: ' + (res && res.erro ? res.erro : 'desconhecido'); msg.style.color = '#FF6B6B'; }
          return;
        }
        if (state.anamPublicoCodigo) {
          var nomeAluno = state.anamDados.nome || '';
          var primeiroNome = String(nomeAluno).split(' ')[0] || '';

          document.getElementById('anam-publica-conteudo').innerHTML =
            '<div class="vd-card" style="text-align:center;padding:28px 20px;border-left:3px solid #3DDC84;">' +
              '<div style="font-size:44px;margin-bottom:12px;">✅</div>' +
              '<h2 style="font-size:20px;font-weight:700;color:#3DDC84;margin:0 0 8px 0;">Anamnese enviada</h2>' +
              '<p style="font-size:13px;color:#9A9A9A;line-height:1.6;margin:0;">' +
                'Recebi suas informações' + (primeiroNome ? ', ' + escapeHtml(primeiroNome) : '') + '. ' +
                'Agora é comigo.' +
              '</p>' +
            '</div>' +

            '<div class="vd-card">' +
              '<div style="font-size:13px;font-weight:700;color:#FFC93C;margin-bottom:12px;">' +
                'O que acontece agora' +
              '</div>' +
               '<div style="display:flex;gap:12px;margin-bottom:14px;">' +
                '<div style="font-size:18px;line-height:1;color:#FFC93C;font-weight:800;">1</div>' +
                '<div style="font-size:13px;line-height:1.55;color:#9A9A9A;">' +
                  '<b style="color:#F5F5F5;">Vou analisar suas respostas</b> — em até 72 horas.' +
                '</div>' +
              '</div>' +
              '<div style="display:flex;gap:12px;margin-bottom:14px;">' +
                '<div style="font-size:18px;line-height:1;color:#FFC93C;font-weight:800;">2</div>' +
                '<div style="font-size:13px;line-height:1.55;color:#9A9A9A;">' +
                  '<b style="color:#F5F5F5;">Monto seu plano de treino</b> — personalizado para seu objetivo e sua rotina.' +
                '</div>' +
              '</div>' +
              '<div style="display:flex;gap:12px;">' +
                '<div style="font-size:18px;line-height:1;color:#FFC93C;font-weight:800;">3</div>' +
                '<div style="font-size:13px;line-height:1.55;color:#9A9A9A;">' +
                  '<b style="color:#F5F5F5;">Envio seu código e o link do app pelo WhatsApp</b> — ' +
                  'com eles você entra e começa a treinar.' +
                '</div>' +
              '</div>' +
            '</div>' +

            '<div class="vd-card" style="border-left:3px solid #4A9EFF;">' +
              '<div style="font-size:13px;font-weight:700;color:#4A9EFF;margin-bottom:8px;">' +
                'Como você vai acessar o app' +
              '</div>' +
              '<div style="font-size:13px;line-height:1.65;color:#D0D0D0;">' +
                'Vou te enviar pelo WhatsApp um <b style="color:#F5F5F5;">link novo, só do app de treino</b>, ' +
                'junto com o seu código de acesso. É esse link que você vai usar todos os dias — ' +
                'não o da anamnese.' +
              '</div>' +
              '<div style="font-size:13px;line-height:1.65;color:#D0D0D0;margin-top:10px;">' +
                'Ao abrir, toque em <b style="color:#F5F5F5;">SOU ALUNO</b>, digite o código e pronto — ' +
                'seu treino aparece.' +
              '</div>' +
            '</div>' +

            '<div style="text-align:center;margin-top:18px;">' +
              '<span style="font-size:11px;color:var(--text-muted);line-height:1.5;">' +
                'Você pode fechar esta página com tranquilidade.' +
              '</span>' +
            '</div>';
        } else {
          showToast('Anamnese salva com sucesso!', 'success');
          abrirAnamneseTreinador(codigo, state.anamAluno ? state.anamAluno.nome : codigo);
        }
      } catch (err) {
        if (msg) { msg.textContent = 'Erro: ' + (err.message || 'sem conexão'); msg.style.color = '#FF6B6B'; }
      }
    };

    window.fecharAnamnese = function () {
      state.anamAluno = null;
      state.anamDados = {};
      state.anamEtapa = 1;
      navigateTo('screen-coach-painel');
    };

     
     
     
    async function abrirAnamneseTreinador(codigo, nome) {
      state.anamAluno = { codigo, nome };
      state.anamPublicoCodigo = null;
      document.getElementById('anam-aluno-nome').textContent = nome || codigo;
      document.getElementById('anam-aluno-codigo').textContent = codigo;
      navigateTo('screen-anamnese');
      var cont = document.getElementById('anam-conteudo');
      cont.innerHTML = '<div class="vd-card" style="text-align:center;color:#9A9A9A;padding:32px 16px;">Carregando anamnese...</div>';
      try {
        var res = await api({ action: 'obterAnamnese', pin: state.coachPin, codigo: codigo });
        if (!res || !res.ok) {
          cont.innerHTML = '<div class="vd-card" style="text-align:center;color:#FF6B6B;padding:24px;">Erro ao carregar: ' + escapeHtml(res && res.erro ? res.erro : 'desconhecido') + '</div>';
          return;
        }
        if (!res.anamnese) {
          cont.innerHTML =
            '<div class="vd-card" style="text-align:center;padding:32px 20px;">' +
            '<div style="font-size:40px;margin-bottom:12px;opacity:0.4;">📋</div>' +
            '<div style="font-size:16px;font-weight:700;color:#F5F5F5;margin-bottom:8px;">Anamnese não preenchida</div>' +
            '<p style="font-size:13px;color:#9A9A9A;line-height:1.6;margin:0 0 18px 0;">' +
            'Envie o link para o aluno preencher pelo WhatsApp.</p>' +
            '<button type="button" class="btn-gold" onclick="enviarAnamneseWhatsApp(\'' + escapeHtml(codigo) + '\')">ENVIAR LINK NO WHATSAPP</button>' +
            '</div>';
          return;
        }
        renderAnamneseRespostas(res.anamnese);
        var versoes = await carregarHistoricoAnamnese(codigo);
        cont.insertAdjacentHTML('beforeend', renderHistoricoAnamnese(versoes));
        cont.querySelectorAll('.btn-ver-versao-anamnese').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var v = btn.dataset.versao;
            var det = cont.querySelector('.detalhe-versao-anamnese[data-versao="' + v + '"]');
            if (!det) return;
            var aberto = det.style.display !== 'none';
            det.style.display = aberto ? 'none' : 'block';
            btn.textContent = aberto ? 'Ver detalhes completos ›' : 'Ocultar detalhes ‹';
          });
        });
      } catch (err) {
        cont.innerHTML = '<div class="vd-card" style="text-align:center;color:#FF6B6B;padding:24px;">Erro: ' + escapeHtml(err.message || 'sem conexão') + '</div>';
      }
    }

    async function carregarHistoricoAnamnese(codigo) {
      try {
        var res = await api({ action: 'listarHistoricoAnamnese', pin: state.coachPin, codigo: codigo });
        if (!res || !res.ok) return [];
        return res.versoes || [];
      } catch (err) {
        console.warn('carregarHistoricoAnamnese falhou:', err);
        return [];
      }
    }

    function renderHistoricoAnamnese(versoes) {
      if (!versoes || !versoes.length) {
        return '<div class="vd-card" style="margin-top:14px;">' +
          '<h3 style="margin:0 0 8px;color:#C77DFF;font-size:14px;">Histórico de versões</h3>' +
          '<div style="font-size:12px;color:#7A7A7A;line-height:1.5;">' +
          'Nenhuma versão anterior. O histórico começa a partir da próxima edição que o aluno fizer.' +
          '</div></div>';
      }

      var html = '<div class="vd-card" style="margin-top:14px;">' +
        '<h3 style="margin:0 0 10px;color:#C77DFF;font-size:14px;">Histórico de versões (' + versoes.length + ')</h3>';

      versoes.forEach(function (v) {
        var parqSim = ['parq_cardiaco','parq_peito','parq_tontura','parq_osseo','parq_medicamento','parq_outro']
          .some(function (k) { return String(v[k] || '').toLowerCase() === 'sim'; });

        html += '<div style="background:#0d0d0d;border:1px solid #222;border-left:3px solid #C77DFF;' +
          'border-radius:10px;padding:12px 14px;margin-bottom:8px;">' +
          '<div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:6px;">' +
            '<span style="font-size:12px;font-weight:700;color:#C77DFF;">Versão ' + escapeHtml(v.versao) + '</span>' +
            '<span style="font-size:11px;color:#7A7A7A;">arquivada em ' + escapeHtml(v.data_arquivamento) + '</span>' +
          '</div>' +
          '<div style="font-size:11px;color:#9A9A9A;line-height:1.6;">' +
            'Preenchida em ' + escapeHtml(v.data_original || '—') +
            ' · Lesões: <b style="color:' + (String(v.lesoes).toLowerCase() === 'sim' ? '#FF6B6B' : '#3DDC84') + ';">' +
            escapeHtml(v.lesoes || '—') + '</b>' +
            ' · Doenças: <b style="color:' + (String(v.doencas).toLowerCase() === 'sim' ? '#FF6B6B' : '#3DDC84') + ';">' +
            escapeHtml(v.doencas || '—') + '</b>' +
          '</div>' +
          (parqSim ? '<div style="font-size:11px;color:#FF6B6B;margin-top:6px;font-weight:700;">⚠️ PAR-Q positivo nesta versão</div>' : '') +
          '<button type="button" class="btn-ghost-sm btn-ver-versao-anamnese" data-versao="' + escapeHtml(v.versao) + '" ' +
            'style="margin-top:8px;font-size:11px;color:#C77DFF;padding:4px 0;">Ver detalhes completos ›</button>' +
          '<div class="detalhe-versao-anamnese" data-versao="' + escapeHtml(v.versao) + '" style="display:none;margin-top:10px;padding-top:10px;border-top:1px solid #1f1f1f;">' +
            renderDetalhesVersao(v) +
          '</div>' +
        '</div>';
      });

      html += '</div>';
      return html;
    }

    function renderDetalhesVersao(v) {
      function linha(rot, val) {
        if (!val || String(val).trim() === '') return '';
        return '<div class="anam-resposta-linha"><span class="rot">' + escapeHtml(rot) +
          '</span><span class="val">' + escapeHtml(val) + '</span></div>';
      }
      return linha('Nome', v.nome) +
        linha('Nascimento', v.nascimento) +
        linha('Idade', v.idade) +
        linha('Sexo', v.sexo) +
        linha('Emergência', v.whatsapp_emergencia) +
        linha('Doença', v.doencas) +
        linha('Quais doenças', v.doencas_quais) +
        linha('Lesão', v.lesoes) +
        linha('Quais lesões', v.lesoes_quais) +
        linha('Cirurgia', v.cirurgias) +
        linha('Quais cirurgias', v.cirurgias_quais) +
        linha('Medicamentos', v.medicamentos) +
        linha('Quais medicamentos', v.medicamentos_quais) +
        linha('Alergias', v.alergias) +
        linha('Quais alergias', v.alergias_quais) +
        linha('Histórico familiar', v.historico_familiar) +
        linha('PAR-Q cardíaco', v.parq_cardiaco) +
        linha('PAR-Q peito', v.parq_peito) +
        linha('PAR-Q tontura', v.parq_tontura) +
        linha('PAR-Q ósseo', v.parq_osseo) +
        linha('PAR-Q medicamento', v.parq_medicamento) +
        linha('PAR-Q outro', v.parq_outro) +
        linha('Liberação médica', v.parq_liberacao) +
        linha('Experiência', v.experiencia_musculacao) +
        linha('Frequência atual', v.frequencia_atual) +
        linha('Acompanhamento', v.acompanhamento) +
        linha('Obstáculos', v.obstaculos) +
        linha('Objetivo', v.objetivo) +
        linha('Meta e prazo', v.meta_prazo) +
        linha('Comprometimento', v.comprometimento) +
        linha('Sono (horas)', v.sono_horas) +
        linha('Qualidade do sono', v.sono_qualidade) +
        linha('Refeições/dia', v.refeicoes_dia) +
        linha('Padrão alimentar', v.padrao_alimentar) +
        linha('Água', v.agua) +
        linha('Álcool', v.alcool) +
        linha('Tabagismo', v.tabagismo) +
        linha('Estresse', v.estresse) +
        linha('Ansiedade', v.ansiedade) +
        linha('LGPD', v.lgpd_aceite) +
        linha('Data LGPD', v.lgpd_data);
    }
    function renderAnamneseRespostas(a) {
      var cont = document.getElementById('anam-conteudo');
      var parqSim = ['parq_cardiaco','parq_peito','parq_tontura','parq_osseo','parq_medicamento','parq_outro']
        .some(function (k) { return String(a[k] || '').toLowerCase() === 'sim'; });

      function linha(rot, val) {
        if (!val || String(val).trim() === '') return '';
        return '<div class="anam-resposta-linha"><span class="rot">' + escapeHtml(rot) + '</span><span class="val">' + escapeHtml(val) + '</span></div>';
      }

      var html = '';

      if (parqSim) {
        html += '<div class="anam-aviso-parq" style="margin-bottom:14px;">⚠️ PAR-Q positivo — liberação médica necessária antes de iniciar o treino.</div>';
      }

      html += '<div class="vd-card"><h3 style="margin:0 0 10px;color:#FFC93C;font-size:14px;">Identificação</h3>' +
        linha('Nome', a.nome) +
        linha('Nascimento', a.nascimento) +
        linha('Idade', a.idade) +
        linha('Sexo', a.sexo) +
        linha('Emergência', a.whatsapp_emergencia) +
        linha('Preenchida em', a.data) +
        '</div>';

      html += '<div class="vd-card"><h3 style="margin:0 0 10px;color:#FFC93C;font-size:14px;">Saúde e histórico</h3>' +
        linha('Doença diagnosticada', a.doencas) +
        linha('Quais', a.doencas_quais) +
        linha('Lesão musculoesquelética', a.lesoes) +
        linha('Qual', a.lesoes_quais) +
        linha('Cirurgia', a.cirurgias) +
        linha('Qual', a.cirurgias_quais) +
        linha('Medicamentos', a.medicamentos) +
        linha('Quais', a.medicamentos_quais) +
        linha('Alergias', a.alergias) +
        linha('Quais', a.alergias_quais) +
        linha('Histórico familiar', a.historico_familiar) +
        '</div>';

      html += '<div class="vd-card"><h3 style="margin:0 0 10px;color:#FFC93C;font-size:14px;">Triagem PAR-Q</h3>' +
        linha('Problema cardíaco', a.parq_cardiaco) +
        linha('Dor no peito', a.parq_peito) +
        linha('Tontura/desmaio', a.parq_tontura) +
        linha('Problema ósseo/articular', a.parq_osseo) +
        linha('Medicamento contínuo', a.parq_medicamento) +
        linha('Outra razão médica', a.parq_outro) +
        '</div>';

      html += '<div class="vd-card"><h3 style="margin:0 0 10px;color:#FFC93C;font-size:14px;">Treino e objetivo</h3>' +
        linha('Experiência musculação', a.experiencia_musculacao) +
        linha('Frequência atual', a.frequencia_atual) +
        linha('Acompanhamento anterior', a.acompanhamento) +
        linha('Obstáculos', a.obstaculos) +
        linha('Objetivo', a.objetivo) +
        linha('Meta e prazo', a.meta_prazo) +
        linha('Comprometimento', a.comprometimento) +
        '</div>';

      html += '<div class="vd-card"><h3 style="margin:0 0 10px;color:#FFC93C;font-size:14px;">Rotina e hábitos</h3>' +
        linha('Horas de sono', a.sono_horas) +
        linha('Qualidade do sono', a.sono_qualidade) +
        linha('Refeições/dia', a.refeicoes_dia) +
        linha('Padrão alimentar', a.padrao_alimentar) +
        linha('Água', a.agua) +
        linha('Álcool', a.alcool) +
        linha('Tabagismo', a.tabagismo) +
        linha('Estresse', a.estresse) +
        linha('Ansiedade', a.ansiedade) +
        '</div>';

      html += '<div class="vd-card"><h3 style="margin:0 0 10px;color:#FFC93C;font-size:14px;">LGPD</h3>' +
        linha('Aceite', a.lgpd_aceite) +
        linha('Data do aceite', a.lgpd_data) +
        linha('Última edição', a.editado_em) +
        '</div>';

      html += '<div style="display:flex;flex-direction:column;gap:10px;margin-top:8px;">' +
        '<button type="button" class="btn-gold" onclick="enviarAnamneseWhatsApp(\'' + escapeHtml(a.codigo) + '\')">REENVIAR LINK NO WHATSAPP</button>' +
        '</div>';

      cont.innerHTML = html;
    }

    document.getElementById('btn-anamnese-voltar').addEventListener('click', function () {
      state.anamAluno = null;
      navigateTo('screen-coach-painel');
    });

     
     
     
        async function enviarAcessoApp(codigo, nome) {
      if (!codigo) return;
      try {
        var res = await api({ action: 'gerarMensagemEntrega', pin: state.coachPin, codigo: codigo });
        if (!res || !res.ok) {
          showToast((res && res.erro) || 'Erro ao gerar mensagem', 'error');
          return;
        }
        if (!res.waLink) {
          copyToClipboard(res.mensagem);
          showToast('WhatsApp ausente ou inválido. Mensagem copiada. Confira o número no cadastro.', 'warning');
          return;
        }
        window.open(res.waLink, '_blank');
        showToast('WhatsApp aberto. Clique em enviar.', 'success');
      } catch (err) {
        showToast(err.message || 'Sem conexão', 'error');
      }
    }
    async function enviarAnamneseWhatsApp(codigo) {
      if (!codigo) return;
      try {
        var res = await api({ action: 'gerarLinkAnamnese', pin: state.coachPin, codigo: codigo });
        if (!res || !res.ok) {
          showToast((res && res.erro) || 'Erro ao gerar link', 'error');
          return;
        }
        if (!res.waLink) {
          showToast('WhatsApp ausente ou inválido. Confira o cadastro. Link: ' + res.link, 'warning');
          copyToClipboard(res.link);
          return;
        }
        window.open(res.waLink, '_blank');
        showToast('WhatsApp aberto. Clique em enviar.', 'success');
      } catch (err) {
        showToast(err.message || 'Sem conexão', 'error');
      }
    }
     
     
     
    async function carregarAvisosAluno() {
      if (!state.aluno || !state.aluno.codigo) return;
      try {
        var codigoAviso419=state.aluno.codigo;
        var res = await api({ action: 'avisosAluno', codigo: codigoAviso419, _vdBackground: true });
        if (state.aluno?.codigo!==codigoAviso419 || !res || !res.ok) return;
        var avisos = res.avisos || [];
        if (!avisos.length) return;
        abrirPopupAvisos(avisos);
      } catch (err) {
        console.warn('carregarAvisosAluno falhou:', err);
      }
    }

    var AVISO_STORAGE_KEY = 'vd_aviso_oculto';

    function assinaturaAvisos(avisos) {
      return avisos.map(function (a) { return a.tipo; }).sort().join('|');
    }

    function hojeISO() {
      var d = new Date();
      var dia = ('0' + d.getDate()).slice(-2);
      var mes = ('0' + (d.getMonth() + 1)).slice(-2);
      return d.getFullYear() + '-' + mes + '-' + dia;
    }

    function lerAvisoOculto() {
      try {
        var raw = localStorage.getItem(AVISO_STORAGE_KEY);
        if (!raw) return null;
        return JSON.parse(raw);
      } catch (e) {
        return null;
      }
    }

    function avisoJaOcultoHoje(assinatura) {
      var obj = lerAvisoOculto();
      if (!obj) return false;
      return obj.data === hojeISO() && obj.assinatura === assinatura;
    }

    function ocultarAvisoHoje(assinatura) {
      try {
        localStorage.setItem(AVISO_STORAGE_KEY, JSON.stringify({
          data: hojeISO(),
          assinatura: assinatura
        }));
      } catch (e) {
        console.warn('localStorage bloqueado:', e);
      }
    }

    function abrirPopupAvisos(avisos) {
      var overlay = document.getElementById('aviso-overlay');
      var lista = document.getElementById('aviso-lista');
      if (!overlay || !lista) return;
      var assinatura = assinaturaAvisos(avisos);
      if (avisoJaOcultoHoje(assinatura)) {
        console.log('[AVISO] oculto hoje: ' + assinatura);
        return;
      }
      lista.innerHTML = avisos.map(function (a) {
        return '<div class="aviso-item">' +
          '<div class="aviso-item-titulo">' + escapeHtml(a.titulo || '') + '</div>' +
          '<div class="aviso-item-texto">' + escapeHtml(a.texto || '') + '</div>' +
          '</div>';
      }).join('');
      var chk = document.getElementById('aviso-nao-mostrar-chk');
      if (chk) chk.checked = false;
      overlay.setAttribute('data-assinatura', assinatura);
      overlay.classList.add('on');
      console.log('[AVISO] aberto: ' + assinatura);
    }

    function fecharPopupAvisos() {
      var overlay = document.getElementById('aviso-overlay');
      if (!overlay) return;
      var chk = document.getElementById('aviso-nao-mostrar-chk');
      var assinatura = overlay.getAttribute('data-assinatura') || '';
      console.log('[AVISO] fechando | chk=' + (chk ? chk.checked : 'null')
        + ' | assinatura=' + assinatura);
      if (chk && chk.checked && assinatura) {
        ocultarAvisoHoje(assinatura);
        console.log('[AVISO] gravado: ' + JSON.stringify(lerAvisoOculto()));
      }
      overlay.classList.remove('on');
    }

    (function initPopupAvisos() {
      function ligar() {
        var btn = document.getElementById('btn-aviso-ok');
        var overlay = document.getElementById('aviso-overlay');
        if (btn) btn.addEventListener('click', fecharPopupAvisos);
        if (overlay) {
          overlay.addEventListener('click', function (e) {
            if (e.target === overlay) fecharPopupAvisos();
          });
        }
      }
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', ligar);
      } else {
        ligar();
      }
    })();
     
     
     

    let vd13TimerSino;
    let vd13SinoEmCurso = false;
    let vd46RevisaoSino=0;
    async function carregarNotificacoes() {
      const pin = state.coachPin;
      if (!pin || vd13SinoEmCurso) return;
      clearTimeout(vd13TimerSino);
      vd13SinoEmCurso = true;
      const versaoSino=vd46RevisaoSino;
      try {
        const res = await api({action:'listarNotificacoes',pin,_vdBackground:true});
        if (versaoSino!==vd46RevisaoSino || pin !== state.coachPin || !res?.ok) return;
        state.notificacoes = res.notificacoes || [];
        renderBadgeNotificacoes(res.naoLidas || 0);
        renderListaNotificacoes();
      } catch (_) {
        // A próxima consulta do sino recupera os avisos.
      } finally {
        vd13SinoEmCurso = false;
        if (state.coachPin) vd13TimerSino = setTimeout(() => {
          if (document.visibilityState === 'visible') carregarNotificacoes();
        },60000);
      }
    }
    document.addEventListener('visibilitychange',() => {
      if (state.coachPin && document.visibilityState === 'visible') carregarNotificacoes();
    });

    function renderBadgeNotificacoes(n) {
      var badge = document.getElementById('sino-badge');
      if (!badge) return;
      if (n > 0) {
        badge.textContent = n > 99 ? '99+' : String(n);
        badge.style.display = 'flex';
      } else {
        badge.style.display = 'none';
      }
    }

    function renderListaNotificacoes() {
      var el = document.getElementById('notif-list');
      if (!el) return;
      if (!state.notificacoes.length) {
        el.innerHTML = '<div style="text-align:center;color:#7A7A7A;font-size:13px;padding:32px 16px;">Nenhuma notificação.</div>';
        return;
      }
      el.innerHTML = state.notificacoes.map(function (n) {
        const referencia = ['treino_parcial','treino_concluido'].includes(n.tipo) ? vd13ReferenciaAviso(n.id) : '';
        const abrir = referencia ? '<button type="button" class="btn-outline-gold vd13-ver-treino" data-codigo="' +
          escapeHtml(n.codigo || '') + '" data-aluno="' + escapeHtml(n.aluno || '') + '" data-referencia="' +
          escapeHtml(referencia) + '">Ver treino</button>' : '';
        var tipoLabel = n.tipo==='contato_aluno'?'Contato atualizado':n.tipo === 'treino_concluido' ? '🟢 Treino concluído'
          : n.tipo === 'treino_parcial' ? '🟡 Treino parcial'
          : n.tipo === 'treino_iniciado' ? '🔴 Iniciado sem salvamento'
          : n.tipo === 'anamnese_nova' ? 'Anamnese nova'
          : n.tipo === 'anamnese_editada' ? 'Anamnese editada'
          : n.tipo === 'aniversario' ? '🎂 Aniversário'
          : n.tipo === 'fotos_vencidas' ? 'Fotos pendentes'
          : n.tipo === 'mensalidade_proxima' ? 'Mensalidade'
          : n.tipo;
        return '<div class="notif-item">' +
          '<div class="topo"><span class="tipo">' + escapeHtml(tipoLabel) + '</span>' +
          '<span class="quando">' + escapeHtml(n.data || '') + '</span></div>' +
          '<div class="msg">' + escapeHtml(n.mensagem || '') + '</div>' +
          '<div class="aluno">' + escapeHtml(n.aluno || '') + ' · ' + escapeHtml(n.codigo || '') + '</div>' +
          abrir+'<button type="button" class="btn-ghost-sm vd46-lida" data-id="'+escapeHtml(n.id)+'" data-versao="'+escapeHtml(String(n.timestamp))+'" data-tipo="'+escapeHtml(n.tipo)+'">Marcar como lida</button></div>';
      }).join('');
    }

    function abrirPainelNotificacoes() {
      document.getElementById('notif-panel').classList.add('on');
      document.getElementById('notif-panel').showModal();
      carregarNotificacoes();
    }

    document.getElementById('notif-panel').addEventListener('cancel', fecharPainelNotificacoes);
    document.getElementById('notif-panel').addEventListener('click', e => {
      if (e.target !== e.currentTarget) return;
      const r = e.currentTarget.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) fecharPainelNotificacoes();
    });
    function fecharPainelNotificacoes() {
      document.getElementById('notif-panel').classList.remove('on');
      document.getElementById('notif-panel').close();
    }

    document.getElementById('notif-list').addEventListener('click',vd13AbrirAviso);
    document.getElementById('notif-list').addEventListener('click',async e=>{
      const b=e.target.closest('.vd46-lida'),pin=state.coachPin;
      if(!b||!pin||b.disabled)return;
      b.disabled=true;
      try{
        const r=await api({action:'vd46Lida',pin,...b.dataset,_vdBackground:true});
        if(pin!==state.coachPin)return;
        if(!r?.ok)throw Error(r?.erro||'Confira o aviso.');
        vd46RevisaoSino++;
        state.notificacoes=state.notificacoes.filter(n=>String(n.id)!==b.dataset.id||String(n.timestamp)!==b.dataset.versao);
        renderListaNotificacoes();renderBadgeNotificacoes(state.notificacoes.length);
      }catch(err){showToast(err.message,'warning');carregarNotificacoes();}
      finally{b.disabled=false;}
    });
    document.getElementById('btn-sino').addEventListener('click', abrirPainelNotificacoes);
    document.getElementById('btn-notif-fechar').addEventListener('click', fecharPainelNotificacoes);
    document.getElementById('notif-overlay').addEventListener('click', fecharPainelNotificacoes);

    document.getElementById('btn-notif-marcar-todas').addEventListener('click', async function () {
      if (!state.coachPin) return;
      try {
        var res = await api({ action: 'marcarTodasNotificacoesLidas', pin: state.coachPin });
        if (res && res.ok) {
          showToast('Notificações marcadas como lidas', 'success');
          carregarNotificacoes();
          carregarDashboard();
        }
      } catch (err) {
        showToast(err.message || 'Erro', 'error');
      }
    });

     
     
     
    (function initAnamnesePublica() {
      if (!ANAMNESE_PUBLICA) return;
      state.anamPublicoCodigo = ANAMNESE_PUBLICA;
      state.anamEtapa = 1;
      state.anamDados = {};
      document.querySelectorAll('.screen').forEach(function (s) { s.classList.remove('active'); });
      var tela = document.getElementById('screen-anamnese-publica');
      if (tela) tela.classList.add('active');
      var footer = document.querySelector('.app-fixed-footer');
      if (footer) footer.style.display = 'none';

      var boas = document.getElementById('anam-publica-boasvindas');
      var form = document.getElementById('anam-publica-form');
      if (boas) boas.style.display = 'block';
      if (form) form.style.display = 'none';

      var btnComecar = document.getElementById('btn-anam-comecar');
      if (btnComecar) {
        btnComecar.addEventListener('click', function () {
          if (boas) boas.style.display = 'none';
          if (form) form.style.display = 'block';
          renderAnamneseForm('anam-publica-conteudo', state.anamDados, true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
      }

      var btnVoltar = document.getElementById('btn-anam-voltar-boas');
      if (btnVoltar) {
        btnVoltar.addEventListener('click', function () {
          if (form) form.style.display = 'none';
          if (boas) boas.style.display = 'block';
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
      }
    })();
  
    function vd109Card(c,model,a,aluno,v,isDraft){
 const dob=[['Peitoral','peitoral'],['Axilar média','axilar'],['Tríceps','triceps'],['Subescapular','subescapular'],['Abdominal','abdominal'],['Suprailíaca','suprailiaca'],['Coxa','coxa']];
 const fmt=(v,u='')=>v!==null&&v!==undefined&&String(v).trim()!==''&&Number.isFinite(Number(v))&&Number(v)>0?Number(v).toLocaleString('pt-BR',{maximumFractionDigits:2})+u:'—';
 function date(s){return /^\d{4}-\d{2}-\d{2}$/.test(s||'')?s.split('-').reverse().join('/'):String(s||'—');}
 c.width=1080;c.height=1520;const x=c.getContext('2d');x.fillStyle='#101010';x.fillRect(0,0,c.width,c.height);const gold='#FFC93C';function text(s,px,py,size=25,color='#eee',bold=false,max=980){x.font=(bold?'bold ':'')+size+'px Arial';x.fillStyle=color;x.fillText(String(s),px,py,max);}function line(y){x.fillStyle='#343434';x.fillRect(48,y,984,2);}text('V.DIAS',48,78,48,gold,true);text('AVALIAÇÃO FÍSICA',48,132,34,'#fff',true);text(aluno.nome||aluno.codigo,48,184,32,'#fff',true);text(date(a.data)+'  |  '+(isDraft?'PRÉVIA NÃO SALVA':({dobras:'7 dobras cutâneas',bioimpedancia:'Bioimpedância',importada:'Avaliação importada'}[a.metodo]||'Avaliação registrada')),48,224,24,'#bbb');line(248);
 text('Peso  '+fmt(a.peso,' kg'),48,295,28,gold,true,310);text('Altura  '+fmt(a.altura,' cm'),380,295,28,gold,true,310);text('Gordura  '+fmt(a.percentual_gordura,'%'),710,295,28,gold,true,310);
 x.drawImage(model,40,345,430,776);text(['Vista frontal','Vista lateral','Vista posterior','Lateral esquerda'][v],48,1155,24,'#bbb');text('CIRCUNFERÊNCIAS',500,350,29,gold,true,520);vd104Keys.forEach((k,i)=>{let y=395+i*43;text(vd104Regions[i][0],500,y,24,'#eee',false,330);x.textAlign='right';text(fmt(a[k],' cm'),1028,y,24,'#fff',true,185);x.textAlign='left';});
 text('DOBRAS CUTÂNEAS',500,1020,29,gold,true,520);if(a.metodo==='dobras'){dob.forEach(([label,k],i)=>{let y=1060+i*43;text(label,500,y,24,'#eee',false,330);x.textAlign='right';text(fmt(a['dobra_'+k],' mm'),1028,y,24,'#fff',true,185);x.textAlign='left';});}else{text('Não informadas neste método.',500,1060,24,'#bbb',false,520);}
 if(a.massa_muscular_pct)text('Músculo esquelético: '+fmt(a.massa_muscular_pct,'%'),48,1200,22,'#eee',false,430);if(a.porte_muscular)text('Porte: '+(['','Baixo','Moderado','Atlético','Atlético avançado','Hipertrofia acentuada'][Number(a.porte_muscular)]||'—'),48,1240,22,'#eee',false,430);if(a.nivel_atividade)text('Atividade: '+(['','Sedentário','Pouco ativo','Moderadamente ativo','Muito ativo','Alto rendimento'][Number(a.nivel_atividade)]||'—'),48,1280,22,'#eee',false,430);
 if(a.projecao_abdominal)text('Projeção abdominal: '+(['','Plano','Discreta','Moderada','Acentuada','Muito acentuada'][Number(a.projecao_abdominal)]||'—'),48,1320,22,'#eee',false,430);
 line(1380);text('Modelo ilustrativo estimado pelas medidas; não é uma reconstrução real.',48,1425,23,'#bbb');text('— = não informado. Campos ausentes usam estimativas.',48,1460,23,'#bbb');

}


function vd1010Compare(host,items,valid,card,allowProjection=false){
 host.replaceChildren();const list=items.slice().sort((a,b)=>String(b.data||'').split('/').reverse().join('-').localeCompare(String(a.data||'').split('/').reverse().join('-')));if(!list.length){host.textContent='Nenhuma avaliação registrada.';return;}
 const add=(p,t,txt='',cls='')=>{const n=document.createElement(t);n.textContent=txt;if(cls)n.className=cls;p.append(n);return n;};
 let projection=false,draft=null,frame=0;
 const modes=allowProjection?add(host,'div','','vd1010-tabs'):null;
 const layout=add(host,'div','','vd1011-layout'),stage=add(layout,'div','','vd1011-stage'),pair=add(layout,'div','','vd1010-pair vd1011-select'),sels=[];for(const label of ['Avaliação A','Avaliação B']){const col=add(pair,'div');const l=add(col,'label',label);const sel=add(col,'select','','vd-select');sel.setAttribute('aria-label',label);list.forEach((a,i)=>sel.add(new Option(a.data||'Sem data',i)));sels.push(sel);}sels[0].value=list.length>1?'1':'0';sels[1].value='0';
 const goal=allowProjection?add(pair,'select','','vd-select'):null;if(goal){goal.setAttribute('aria-label','Objetivo da comparação');[['neutral','Análise neutra'],['fat','Redução de gordura'],['muscle','Ganho de massa magra']].forEach(([v,l])=>goal.add(new Option(l,v)));}const editor=add(pair,'div','','vd1212-editor');editor.hidden=true;const table=add(layout,'table','','vd1010-table');add(stage,'h3','Comparação corporal');const view=add(stage,'select','','vd-select vd1010-view');view.setAttribute('aria-label','Vista anatômica');['Frontal','Lateral','Posterior','Lateral esquerda'].forEach((x,i)=>view.add(new Option(x,i)));const models=add(stage,'div','','vd1010-pair vd1010-models'),canv=[],captions=[];for(let i=0;i<2;i++){const col=add(models,'div');captions.push(add(col,'p'));const c=add(col,'canvas');c.width=360;c.height=650;canv.push(c);vd110Zoom(c);}const note=add(stage,'p','Modelos ilustrativos, não reproduções exatas do corpo. Arraste para girar.');note.style.fontSize='12px';const status=add(stage,'p');const cards=add(stage,'div','','vd1010-pair');const warning=add(layout,'p','Composição corporal: métodos diferentes ou não especificados podem limitar a comparação.','vd1011-warning');let seq=0;
 const fields=[['peso','Peso (kg)'],['altura','Altura (cm)'],['percentual_gordura','Gordura (%)'],['massa_magra','Massa magra (kg)'],['massa_muscular_pct','Músculo (%)'],['imc','IMC'],...vd104Keys.map((k,i)=>[k,vd104Regions[i][0]+' (cm)']),...vd117Dobras.map(k=>['dobra_'+k,'Dobra '+k+' (mm)'])];const fmt=x=>x==null||x===''?'—':Number.isFinite(Number(x))?Number(x).toLocaleString('pt-BR',{maximumFractionDigits:2}):String(x);
 function selected(){return projection?[list[+sels[0].value],draft]:sels.map(s=>list[+s.value]);}
 function resetDraft(){draft={...list[+sels[0].value],data:'Projeção futura',metodo:'simulacao'};const a=list[+sels[0].value],sex=String(a.sexo).toUpperCase()==='F'?1:0;draft.percentual_gordura=vd117Fat(a,sex)||'';vd117Dobras.forEach(k=>delete draft['dobra_'+k]);recalc();buildEditor();}
 function recalc(){const p=vd117Num(draft.peso),g=vd117Num(draft.percentual_gordura),h=vd117Num(draft.altura)/100;draft.massa_magra=p&&g?p*(1-g/100):'';draft.imc=p&&h?p/(h*h):'';}
 function buildEditor(){editor.replaceChildren();add(editor,'h3','Editar projeção');add(editor,'p','Simulação ilustrativa, sem previsão de resultado. Não altera a avaliação salva.');const controls=[['peso','Peso (kg)',1,350,.1],['percentual_gordura','Gordura (%)',1,74,.1],['massa_muscular_pct','Músculo (%)',1,99,.1],...vd104Keys.map((k,i)=>[k,vd104Regions[i][0]+' (cm)',1,250,.1])];for(const [k,label,min,max,step] of controls){const l=add(editor,'label',label);const n=add(l,'input');n.type='number';n.min=min;n.max=max;n.step=step;n.value=draft[k]??'';n.oninput=()=>{if(n.value!==''&&!n.validity.valid)return;draft[k]=n.value===''?'':Number(n.value);schedule();};}for(const [k,label,opts] of [['porte_muscular','Porte muscular',['Baixo','Moderado','Atlético','Atlético avançado','Hipertrofia acentuada']],['projecao_abdominal','Projeção abdominal',['Plano','Discreta','Moderada','Acentuada','Muito acentuada']]]){const l=add(editor,'label',label),n=add(l,'select','','vd-select');n.add(new Option('Não informado',''));opts.forEach((x,i)=>n.add(new Option(x,i+1)));n.value=draft[k]||'';n.onchange=()=>{draft[k]=n.value;schedule();};}{const l=add(editor,'label','Corpo-base (simulação)'),n=add(l,'select','','vd-select');n.add(new Option('Automático (pelas medidas)',''));[['magro','Magro'],['medio','Médio'],['sobrepeso','Sobrepeso'],['obeso','Obeso'],['atletico','Atlético'],['fisiculturista','Fisiculturista']].forEach(([v,t])=>n.add(new Option(t,v)));n.value=draft.corpo_base||'';n.onchange=()=>{draft.corpo_base=n.value;schedule();};}vd39PostFields(editor,draft.postura,p=>{draft.postura=p;schedule();},'Postura (simulação)');const b=add(editor,'button','Restaurar modelo atual','btn-outline-gold');b.type='button';b.onclick=()=>{resetDraft();refresh();};}
 function schedule(){clearTimeout(frame);frame=setTimeout(()=>{if(!projection||!valid()||!host.isConnected)return;recalc();refresh();},160);}
 if(modes){const real=add(modes,'button','EVOLUÇÃO REAL','btn-outline-gold'),future=add(modes,'button','PROJEÇÃO CORPORAL','btn-outline-gold');real.type=future.type='button';real.setAttribute('aria-pressed','true');future.setAttribute('aria-pressed','false');function mode(on){clearTimeout(frame);projection=on;real.setAttribute('aria-pressed',String(!on));future.setAttribute('aria-pressed',String(on));sels[1].parentElement.hidden=on;editor.hidden=!on;layout.classList.toggle('vd1212-projection',on);sels[0].parentElement.querySelector('label').textContent=on?'Avaliação de referência':'Avaliação A';if(on){sels[0].value='0';resetDraft();}else{sels[0].value=list.length>1?'1':'0';sels[1].value='0';}refresh();}real.onclick=()=>mode(false);future.onclick=()=>mode(true);}
function refresh(){const av=selected();table.replaceChildren();let tr=add(table,'tr');['Medida',av[0].data||'A',av[1].data||'B','Variação'].forEach(x=>add(tr,'th',x));for(const [k,label] of fields){if(av.every(a=>a[k]==null||a[k]===''))continue;tr=add(table,'tr');const x=av[0][k],y=av[1][k],d=x!=null&&y!=null&&x!==''&&y!==''?Number(y)-Number(x):NaN;[label,fmt(x),fmt(y),Number.isFinite(d)?(d>0?'+':'')+fmt(d):'—'].forEach((x,i)=>add(tr,'td',x,i===3&&goal&&!projection?'vdEvo-'+vdGestDelta(k,d,goal.value,av[0],av[1]):''));}cards.replaceChildren();if(card&&!projection)av.forEach(a=>{const col=add(cards,'div');add(col,'p',a.data||'');card(col,a);});draw();}
 async function draw(){const t=++seq,av=selected(),v=+view.value,sex=av.map(a=>String(a.sexo||'').toUpperCase()==='F'?1:String(a.sexo||'').toUpperCase()==='M'?0:-1);status.textContent='Carregando modelos…';canv.forEach((c,i)=>{c.getContext('2d').clearRect(0,0,360,650);captions[i].textContent=av[i].data||'';});try{const common=Math.max(...av.map((a,i)=>sex[i]<0?0:vd110Height(a,sex[i])));await Promise.all(av.map(async(a,i)=>{if(sex[i]<0)return;const k=vd177Asset(sex[i],v);const im=await vd11Image(k,a,v);if(t===seq&&valid()&&host.isConnected)vd104Draw(canv[i],a,sex[i],v,im,common);}));if(t===seq&&valid())status.textContent=sex.includes(-1)?'Modelo indisponível quando o sexo não foi registrado na avaliação.':'Estimativa visual • profundidade e postura aproximadas';}catch(e){if(t===seq&&valid())status.textContent='Não foi possível carregar os modelos.';}}
 sels.forEach(s=>s.onchange=()=>{if(projection)resetDraft();refresh();});view.onchange=draw;if(goal)goal.onchange=refresh;refresh();
}
function vd1010Tab(show){const screen=document.getElementById('screen-avaliacao'),host=document.getElementById('vd1010-present'),aluno=state.avalAluno;screen.classList.toggle('vd1010-presenting',show);host.hidden=!show;document.getElementById('vd1010-edit').setAttribute('aria-pressed',String(!show));document.getElementById('vd1010-show').setAttribute('aria-pressed',String(show));host.replaceChildren();if(show)vd1010Compare(host,vd106History,()=>state.avalAluno===aluno&&!host.hidden&&screen.classList.contains('active'),null,true);}
function vdGestDelta(k,d,goal,a,b){
 if(!Number.isFinite(d)||Math.abs(d)<0.005||goal==='neutral')return 'neutral';
 if(['percentual_gordura','massa_magra','massa_muscular_pct'].includes(k)&&(!a.metodo||a.metodo!==b.metodo||a.metodo==='importada'))return 'neutral';
 if(goal==='fat'&&['circ_cintura','circ_abdomen','percentual_gordura'].includes(k))return d<0?'good':'watch';
 if(k==='massa_magra'||k==='massa_muscular_pct')return d<0?'watch':'good';
 return 'neutral';
}
function vdGestAval(mode){const screen=document.getElementById('screen-avaliacao');screen.dataset.gestAval=mode;vd1010Tab(mode==='body');const ids={overview:'vdGestOverview',form:'vd1010-edit',body:'vd1010-show',history:'vdGestHistory',photos:'vdGestPhotos'};Object.keys(ids).forEach(k=>document.getElementById(ids[k]).setAttribute('aria-pressed',String(k===mode)));}
Object.entries({vdGestOverview:'overview', 'vd1010-edit':'form','vd1010-show':'body',vdGestHistory:'history',vdGestPhotos:'photos'}).forEach(([id,mode])=>document.getElementById(id).onclick=()=>vdGestAval(mode));

function vd109AlunoCard(host,a,codigo,token){
 const btn=document.createElement('button');btn.type='button';btn.className='btn-outline-gold';btn.textContent='VISUALIZAR MEU CARD';host.appendChild(btn);
 const valid=()=>token===vd832Request&&state.aluno&&state.aluno.codigo===codigo&&document.getElementById('screen-vd832').classList.contains('active');
 btn.onclick=async()=>{if(!valid())return;btn.disabled=true;try{const n=String(a.sexo).toUpperCase()==='F'?1:String(a.sexo).toUpperCase()==='M'?0:-1;if(n<0)throw Error('Sexo não informado na avaliação. Solicite atualização ao treinador.');const im=await vd11Image(n*3,a,0);if(!valid())return;const model=document.createElement('canvas');model.width=360;model.height=650;vd104Draw(model,a,n,0,im);const c=document.createElement('canvas');vd109Card(c,model,a,state.aluno,0,false);c.style.cssText='width:100%;height:auto;max-width:540px';host.appendChild(c);const blob=await new Promise(ok=>c.toBlob(ok,'image/png'));if(!valid()||!blob)return;const file=new File([blob],'VDIAS-avaliacao.png',{type:'image/png'});function action(label,fn){const b=document.createElement('button');b.type='button';b.className='btn-outline-gold';b.textContent=label;b.onclick=()=>{if(valid())fn();};host.appendChild(b);}function save(){const u=URL.createObjectURL(file),l=document.createElement('a');l.href=u;l.download=file.name;l.click();setTimeout(()=>URL.revokeObjectURL(u),60000);}action('BAIXAR',save);action('IMPRIMIR / PDF',()=>{const w=window.open('','_blank');if(!w)return save();const i=w.document.createElement('img');i.style.cssText='max-width:100%;max-height:95vh';i.onload=()=>w.print();i.src=c.toDataURL();w.document.body.appendChild(i);});action('COMPARTILHAR',async()=>{try{if(navigator.canShare&&navigator.canShare({files:[file]}))await navigator.share({files:[file]});else save();}catch(e){if(e.name!=='AbortError')save();}});btn.remove();}catch(e){btn.disabled=false;alert(e.message||'Não foi possível gerar o card.');}};
}

let vd832Request = 0, vd108Token='', vd108Owner='';
function vd108Limpar(){const t=vd108Token,c=vd108Owner;vd108Token='';vd108Owner='';vd832Request++;document.getElementById('vd832-result')?.replaceChildren();if(t)api({action:'vd108Sair',codigo:c,avToken:t,_vdBackground:true}).catch(()=>{});}
function vd108Painel(el,codigo,seq){
 el.replaceChildren();const p=document.createElement('p');p.textContent='Confirme sua identidade. Enviaremos um código ao e-mail cadastrado.';el.append(p);
 const send=document.createElement('button'), input=document.createElement('input'), verify=document.createElement('button'), msg=document.createElement('p');
 send.textContent='ENVIAR CÓDIGO';verify.textContent='CONFIRMAR';send.className=verify.className='btn-outline-gold';send.type=verify.type='button';input.type='text';input.inputMode='numeric';input.autocomplete='one-time-code';input.maxLength=6;input.placeholder='Código de 6 dígitos';input.setAttribute('aria-label','Código de confirmação');el.append(send,input,verify,msg);
 const valid=()=>seq===vd832Request&&state.aluno&&state.aluno.codigo===codigo;
 async function run(action){if(!valid())return;send.disabled=verify.disabled=true;try{const r=await api({action,codigo,otp:action==='vd108Confirmar'?input.value.trim():undefined});if(!valid())return;if(!r.ok)throw Error(r.erro);if(action==='vd108Enviar'){msg.textContent='Se houver e-mail cadastrado, o código será enviado. Confira também o spam.';input.focus();}else{vd108Token=r.avToken;vd108Owner=codigo;input.value='';vd832Abrir();}}catch(e){if(valid())msg.textContent=e.message||'Falha na confirmação.';}finally{send.disabled=verify.disabled=false;}}
 send.onclick=()=>run('vd108Enviar');verify.onclick=()=>run('vd108Confirmar');
}
    function vd832Voltar(){ vd832Request++; document.getElementById('vd832-result').replaceChildren(); navigateTo('screen-aluno-plano'); }
    async function vd832Abrir(){
      if(!state.aluno) return;
      const codigo=state.aluno.codigo, token=++vd832Request, el=document.getElementById('vd832-result');
      el.textContent='Consultando avaliações…'; navigateTo('screen-vd832');
      try {
        const r=await api({action:'avaliacoesAlunoVD832',codigo,avToken:vd108Owner===codigo?vd108Token:''});
        if(token!==vd832Request || !state.aluno || state.aluno.codigo!==codigo) return;
        if(!r.ok&&r.confirmar){vd108Painel(el,codigo,token);return;}
        if(!r.ok){el.textContent=r.erro||'Consulta indisponível.';const retry=document.createElement('button');retry.type='button';retry.className='btn-outline-gold';retry.textContent='Tentar novamente';retry.onclick=vd832Abrir;el.appendChild(retry);return;}
        const lista=r.avaliacoes||[]; el.replaceChildren();
        if(!lista.length){el.textContent='Nenhuma avaliação registrada ainda.';return;}
        vd1010Compare(el,lista,()=>token===vd832Request&&state.aluno?.codigo===codigo&&document.getElementById('screen-vd832').classList.contains('active'),(host,av)=>vd109AlunoCard(host,av,codigo,token));
      }catch(e){if(token===vd832Request){
 el.textContent='Não foi possível consultar as avaliações.';
 const retry=document.createElement('button');
 retry.className='btn-outline-gold';
 retry.textContent='Tentar novamente';
 retry.onclick=vd832Abrir;
 el.append(retry);
}}
    }

function vd833El(id){return document.getElementById(id);}
function vd833Add(parent,tag,text){const n=document.createElement(tag);n.textContent=text;parent.appendChild(n);return n;}
let vd833Seq=0;

function vd46Perfil(el,a){
 const form=vd833Add(el,'form',''),owner=vd4Sessao?.owner;
 form.style.cssText='display:grid;gap:12px;margin:16px 0';
 vd833Add(form,'strong','Meus contatos').style.color='#ffc93c';
 function campo(label,tipo,v){
   const l=vd833Add(form,'label',label),i=vd833Add(l,'input','');
   i.className='vd-input';i.type=tipo;i.value=v||'';i.autocomplete=tipo;i.maxLength=tipo==='tel'?32:254;
   return i;
 }
 const mail=campo('E-mail','email',a.email),tel=campo('Telefone com DDD ou + código do país','tel',a.whatsapp);
 vd833Add(form,'small','Seu treinador será avisado. Alterar o e-mail encerra os outros acessos e exige nova verificação para serviços que usam e-mail verificado.');
 const b=vd833Add(form,'button','Salvar contatos');b.className='btn-gold';b.type='submit';
 const msg=vd833Add(form,'small','');msg.setAttribute('role','status');
 form.onsubmit=async e=>{
   e.preventDefault();
   if(b.disabled||owner!==vd4Sessao?.owner)return;
   const email=mail.value.trim().toLowerCase(),whatsapp=tel.value.trim();
   if(email!==a.email&&!confirm('Confirma o novo e-mail '+email+'? Os outros acessos serão encerrados.'))return;
   mail.disabled=tel.disabled=b.disabled=true;msg.textContent='Salvando…';
   try{
     const r=await api({action:'vd46Contato',codigo:a.codigo,email,whatsapp,emailAnterior:a.email,foneAnterior:a.whatsapp,_vdBackground:true});
     if(!r?.ok)throw Error(r?.erro||'Não foi possível salvar.');
     if(!r.igual){a.email=r.email;a.whatsapp=r.whatsapp;}
     mail.value=a.email;tel.value=a.whatsapp;
     msg.textContent=r.igual?'Contatos sem alterações.':'Contatos salvos. Seu treinador foi avisado.';
   }catch(err){msg.textContent=err.message;}
   finally{mail.disabled=tel.disabled=b.disabled=false;}
 };
}
async function vd833Aluno(tipo){if(!state.aluno)return;const codigo=state.aluno.codigo, seq=++vd833Seq, el=vd833El('vd833-aluno-result');vd833El('vd833-titulo').textContent=tipo==='perfil'?'Meu perfil':'Minhas orientações';el.dataset.tipo=tipo;el.textContent='Carregando…';navigateTo('screen-vd833-aluno');try{const r=await api({action:tipo==='perfil'?'perfilVD833':'orientacoesVD833',codigo});if(seq!==vd833Seq||!state.aluno||state.aluno.codigo!==codigo)return;if(!r.ok)throw Error(r.erro);el.replaceChildren();if(tipo==='perfil'){const a=r.perfil;const avatar=vd833Add(el,'div',(a.nome||'?').split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase());avatar.style.cssText='border:1px solid #FFC93C;border-radius:50%;width:64px;height:64px;display:grid;place-items:center;font-size:24px;color:#FFC93C';vd833Add(el,'h3',a.nome);const labels={codigo:'Código',objetivo:'Objetivo',nivel:'Nível',freq:'Frequência semanal',tipo:'Modalidade',status:'Situação',inicio:'Início'};const lista=vd833Add(el,'dl','');
Object.keys(labels).forEach(k=>{
  vd833Add(lista,'dt',labels[k]);
  vd833Add(lista,'dd',a[k]||'Não informado');
});vd46Perfil(el,a);}else{if(!r.itens.length)vd833Add(el,'p','Quando seu treinador publicar uma orientação, ela aparecerá aqui.');r.itens.forEach(a=>vd833Card(el,a,false));}}catch(e){if(seq===vd833Seq && state.aluno?.codigo===codigo){
 el.textContent=e.message||'Não foi possível carregar.';
 const retry=vd833Add(el,'button','Tentar novamente');
 retry.type='button';
 retry.className='btn-outline-gold';
 retry.onclick=()=>vd833Aluno(tipo);
}}}
function vd833Card(el,a,coach){const c=vd833Add(el,'article','');c.className='vd-card';vd833Add(c,'small',a.categoria+' · '+a.data+' · '+(a.codigo==='GERAL'?'Geral':coach?a.codigo:'Individual'));vd833Add(c,'h3',a.titulo);const t=vd833Add(c,'p',a.texto);t.style.whiteSpace='pre-wrap';t.style.overflowWrap='anywhere';if(coach){const b=vd833Add(c,'button','Editar');b.type='button';b.className='btn-ghost-sm';b.onclick=()=>{vd833El('vd833-id').value=a.id;vd833El('vd833-dest').value=a.codigo;vd833El('vd833-cat').value=a.categoria;vd833El('vd833-nome').value=a.titulo;vd833El('vd833-texto').value=a.texto;window.scrollTo(0,0);};const x=vd833Add(c,'button','Excluir');x.type='button';x.className='btn-ghost-sm';x.onclick=async()=>{if(!confirm('Excluir esta orientação?'))return;x.disabled=true;try{const r=await api({action:'excluirVD833',pin:state.coachPin,id:a.id});if(!r.ok)throw Error(r.erro);vd833Limpar();await vd833Lista();}catch(e){showToast(e.message,'error');}finally{x.disabled=false;}};}}
function vd833Limpar(){vd833El('vd833-form').reset();vd833El('vd833-id').value='';}
async function vd833Coach(){if(!state.coachPin)return;const s=vd833El('vd833-dest');s.replaceChildren();s.add(new Option('Todos os alunos','GERAL'));state.coachAlunos.forEach(a=>s.add(new Option(a.nome,a.codigo)));vd833Limpar();navigateTo('screen-vd833-coach');await vd833Lista();}
async function vd833Lista(){const el=vd833El('vd833-coach-result'),pin=state.coachPin;el.textContent='Carregando...';try{const r=await api({action:'gerenciarVD833',pin});if(state.coachPin!==pin)return;if(!r.ok)throw Error(r.erro);el.replaceChildren();if(!r.itens.length)vd833Add(el,'p','Nenhuma orientação cadastrada.');r.itens.forEach(a=>vd833Card(el,a,true));}catch(e){el.textContent=e.message;}}
async function vd833Salvar(e){e.preventDefault();const b=vd833El('vd833-save');if(b.disabled)return;b.disabled=true;try{const r=await api({action:'salvarVD833',pin:state.coachPin,id:vd833El('vd833-id').value,codigo:vd833El('vd833-dest').value,categoria:vd833El('vd833-cat').value,titulo:vd833El('vd833-nome').value,texto:vd833El('vd833-texto').value});if(!r.ok)throw Error(r.erro);showToast('Orientação salva','success');vd833Limpar();await vd833Lista();}catch(e){showToast(e.message,'error');}finally{b.disabled=false;}}

let vd834CoachMode=false,vd834Seq=0;

function vd13Render(p,coach){const el=document.getElementById('vd13-pix');el.replaceChildren();el.hidden=false;p=p||{};vd833Add(el,'h3',coach?'Configuração PIX':'Pagamento via PIX');if(coach){const form=vd833Add(el,'form','');const fields={};for(const [k,label,max] of [['chave','Chave PIX (vazio para desativar)',77],['titular','Nome do titular',120],['banco','Banco',100]]){const l=vd833Add(form,'label',label);l.className='form-label';const i=vd833Add(l,'input','');i.className='vd-input';i.maxLength=max;i.value=p[k]||'';fields[k]=i;}const b=vd833Add(form,'button','Salvar configuração PIX');b.className='btn-gold';b.style.marginTop='12px';form.onsubmit=async e=>{e.preventDefault();if(b.disabled||!state.coachPin)return;if(!confirm('Confirma a alteração dos dados PIX exibidos aos alunos?'))return;const pin=state.coachPin;b.disabled=true;try{const r=await api({action:'salvarPixVD13',pin,chave:fields.chave.value,titular:fields.titular.value,banco:fields.banco.value});if(!r.ok)throw Error(r.erro);if(state.coachPin===pin&&vd834CoachMode){showToast('PIX atualizado','success');vd13Render(r.pix,true);}}catch(e){showToast(e.message,'error');}finally{b.disabled=false;}};return;}if(!p.chave){vd833Add(el,'p','PIX ainda não configurado. Consulte seu treinador.');return;}vd833Add(el,'p','Titular: '+p.titular);vd833Add(el,'p','Banco: '+p.banco);const i=vd833Add(el,'input','');i.className='vd-input';i.readOnly=true;i.value=p.chave;i.setAttribute('aria-label','Chave PIX');const b=vd833Add(el,'button','Copiar chave PIX');b.type='button';b.className='btn-gold';b.style.marginTop='10px';b.onclick=async()=>{try{await navigator.clipboard.writeText(p.chave);showToast('Chave copiada','success');}catch(e){i.focus();i.select();showToast('Selecione e copie a chave manualmente.','info');}};vd833Add(el,'p','Confira o titular no aplicativo do seu banco antes de confirmar.');const a=vd833Add(el,'a','Enviar comprovante ao treinador');a.href='https://wa.me/5531989445509?text='+encodeURIComponent('Olá! Gostaria de enviar meu comprovante de pagamento.');a.target='_blank';a.rel='noopener noreferrer';a.className='btn-outline-gold';}

const vd834El=id=>document.getElementById('vd834-'+id);
const vd834Money=c=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(c/100);
const vd834Date=v=>v?v.split('-').reverse().join('/'):'—';
function vd834Limpar(){vd834El('form').reset();vd834El('id').value='';}
async function vd834Abrir(coach){if(coach?!state.coachPin:!state.aluno)return;vd834CoachMode=coach;document.getElementById("screen-vd834").classList.toggle("vdComCoach",coach);vdComTab("pag");document.getElementById('vd142-admin').hidden=!coach;document.getElementById('vd142-title').textContent=coach?'Gestão comercial':'Pagamentos';document.querySelectorAll('#vd142-admin details').forEach(x=>x.open=false);document.getElementById('vd142-host').replaceChildren();vd834El('form').style.display=coach?'':'none';if(coach){const s=vd834El('codigo');s.replaceChildren();state.coachAlunos.forEach(a=>s.add(new Option(a.nome,a.codigo)));vd834Limpar();}document.getElementById('vd13-pix').hidden=true;document.getElementById('vd13-pix').replaceChildren();navigateTo('screen-vd834');await vd834Lista();}
async function vd834Lista(){const seq=++vd834Seq,coach=vd834CoachMode,pin=state.coachPin,codigo=state.aluno&&state.aluno.codigo,el=vd834El('list'),sum=vd834El('summary');el.textContent='Carregando…';sum.textContent='';try{const r=await api(coach?{action:'gerenciarVD834',pin}:{action:'pagamentosVD834',codigo});if(seq!==vd834Seq||(coach?state.coachPin!==pin:!state.aluno||state.aluno.codigo!==codigo))return;if(!r.ok)throw Error(r.erro);vd13Render(r.pix,coach);el.replaceChildren();(coach?['Pago','Pendente','Vencido']:['Pendente','Vencido']).forEach(s=>vd833Add(sum,'p',s+': '+vd834Money(r.itens.filter(a=>a.status===s).reduce((n,a)=>n+a.centavos,0))));if(!r.itens.length)vd833Add(el,'p','Nenhum pagamento cadastrado.');r.itens.forEach(a=>{const c=vd833Add(el,'article','');c.className='vd-card';if(coach)vd833Add(c,'small',(state.coachAlunos.find(x=>x.codigo===a.codigo)||{}).nome||a.codigo);vd833Add(c,'h3',a.descricao);const st=vd833Add(c,'strong',vd834Money(a.centavos)+' · '+a.status);st.style.color=a.status==='Pago'?'var(--success)':a.status==='Vencido'?'var(--danger)':'var(--accent-text)';vd833Add(c,'p','Vencimento: '+vd834Date(a.vencimento));if(a.recebimento)vd833Add(c,'p','Recebido: '+vd834Date(a.recebimento)+' · '+a.forma);if(!coach&&a.status!=='Pago'&&/^https:\/\//i.test(a.link)){const l=vd833Add(c,'a','Abrir link de pagamento');l.href=a.link;l.target='_blank';l.rel='noopener noreferrer';l.className='btn-outline-gold';}if(coach){const b=vd833Add(c,'button','Editar / registrar recebimento');b.type='button';b.className='btn-ghost-sm';b.onclick=()=>{['id','codigo','descricao','vencimento','recebimento','forma','link'].forEach(k=>vd834El(k).value=a[k]);vd834El('valor').value=(a.centavos/100).toFixed(2);vdComTab('pag');document.getElementById('screen-vd834').classList.add('vd145manual');vd834El('form').scrollIntoView({block:'start',behavior:'smooth'});};const x=vd833Add(c,'button','Excluir');x.type='button';x.className='btn-ghost-sm';x.onclick=async()=>{if(!confirm('Excluir este lançamento?'))return;x.disabled=true;try{const res=await api({action:'excluirVD834',pin:state.coachPin,id:a.id});if(!res.ok)throw Error(res.erro);vd834Limpar();await vd834Lista();}catch(e){showToast(e.message,'error');}finally{x.disabled=false;}};}});}catch(e){if(seq===vd834Seq){
 el.textContent=e.message||'Falha ao carregar.';
 const retry=vd833Add(el,'button','Tentar novamente');
 retry.type='button';
 retry.className='btn-outline-gold';
 retry.onclick=vd834Lista;
}}}
async function vd834Salvar(e){e.preventDefault();const b=vd834El('save');if(b.disabled||!state.coachPin)return;b.disabled=true;try{const d={action:'salvarVD834',pin:state.coachPin,centavos:Math.round(Number(vd834El('valor').value)*100)};['id','codigo','descricao','vencimento','recebimento','forma','link'].forEach(k=>d[k]=vd834El(k).value);const r=await api(d);if(!r.ok)throw Error(r.erro);showToast('Pagamento salvo','success');vd834Limpar();await vd834Lista();}catch(e){showToast(e.message,'error');}finally{b.disabled=false;}}

(function(){
 const menu=document.getElementById('vd8341-menu'), toggle=document.getElementById('vd8341-menu-toggle');
 function setOpen(open){menu.classList.toggle('vd8341-open',open);toggle.setAttribute('aria-expanded',String(open));toggle.textContent=open?'✕ Fechar menu':'☰ Menu administrativo';}
 toggle.addEventListener('click',()=>setOpen(!menu.classList.contains('vd8341-open')));
 menu.addEventListener('click',e=>{if(e.target.closest('button'))setOpen(false);});
})();

 
(function(){
 const el = id => document.getElementById('vd91-'+id);
 const campos = ['dia','hora','duracao','academia','inicioVigencia','fimVigencia','status'];
 let codigo='', retorno='', id='', ocupado=false, pronto=false, lista=[];
 function msg(t, erro){el('msg').textContent=t;el('msg').style.color=erro?'var(--danger)':'var(--success)';}
 function bloquear(v){ocupado=v;el('voltar').disabled=v;el('recarregar').disabled=v;el('form').querySelectorAll('input,select,button').forEach(x=>x.disabled=v||!pronto||!!x.closest('[hidden]'));el('lista').querySelectorAll('button').forEach(x=>x.disabled=v||!pronto);}
 const dias=['Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado','Domingo'];
 const itens=new Map();
 function modo(edicao){el('lote').hidden=edicao;el('individual').hidden=!edicao;el('individual').querySelectorAll('input,select').forEach(x=>x.disabled=!edicao);el('lote').querySelectorAll('input').forEach(x=>x.disabled=edicao);el('form').querySelector('[type=submit]').textContent=edicao?'SALVAR ALTERAÇÃO':'SALVAR HORÁRIOS';}
 dias.forEach((dia,i)=>{const l=document.createElement('label');l.style.cssText='display:flex;align-items:center;gap:5px;border:1px solid var(--surface-border);border-radius:9px;padding:10px 6px;font-size:13px';const c=document.createElement('input');c.type='checkbox';c.style.accentColor='#FFC93C';l.append(c,['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'][i]);el('dias').append(l);c.onchange=()=>{if(!c.checked){itens.get(dia)?.remove();itens.delete(dia);return;}const card=document.createElement('div');card.className='vd-card';const t=document.createElement('strong');t.textContent=dia;card.append(t);const grid=document.createElement('div');grid.className='selector-grid';function campo(label,type,value){const l=document.createElement('label');l.className='form-label';l.textContent=label;const x=document.createElement('input');x.className='vd-input';x.type=type;x.value=value;x.required=true;l.append(x);return [l,x];}const [lh,h]=campo('Início','time','');const [ld,d]=campo('Duração (min)','number','60');d.min=15;d.max=180;d.step=1;grid.append(lh,ld);const [la,a]=campo('Academia / local','text',el('localPadrao').value);a.maxLength=120;card.append(grid,la);card.dados=()=>({dia,hora:h.value,duracao:Number(d.value),academia:a.value});card.local=a;itens.set(dia,card);dias.forEach(k=>{if(itens.has(k))el('itens').append(itens.get(k));});};});
 el('localPadrao').addEventListener('input',()=>{itens.forEach(c=>{c.local.value=el('localPadrao').value;});});
 function limpar(){id='';itens.clear();el('itens').replaceChildren();modo(false);el('form').reset();el('inicioVigencia').value=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());el('titulo').textContent='Novos horários';msg('',false);}
 function erro(r){return (r.erro||'Falha na operação')+(Array.isArray(r.conflitos)?r.conflitos.map(c=>'\n'+c.dia+' '+c.hora+' · '+c.duracao+' min · '+c.academia+' ('+c.codigo+')').join(''):'');}
 function renderLista(){el('lista').textContent='';const visiveis=lista.filter(h=>h.status==='Ativo'||el('inativos').checked);if(!visiveis.length)el('lista').textContent='Nenhum horário visível.';visiveis.forEach(h=>{const card=document.createElement('div');card.className='vd-card';const t=document.createElement('strong');t.textContent=h.dia+' · '+h.hora+' · '+(h.duracao>=15?h.duracao+' min':'duração inválida');card.append(t);const p=document.createElement('p');p.style.fontSize='13px';p.textContent=h.academia+' · '+h.status+' | '+h.inicioVigencia+' até '+(h.fimVigencia||'sem término');card.append(p);const b=document.createElement('button');b.type='button';b.className='btn-outline-gold';b.textContent='Editar';b.onclick=()=>{if(ocupado)return;id=h.id;modo(true);campos.forEach(k=>el(k).value=h[k]??'');el('titulo').textContent='Editar horário';msg('',false);el('form').scrollIntoView({block:'start'});};card.append(b);if(h.status==='Ativo'){const x=document.createElement('button');x.type='button';x.className='btn-ghost-sm';x.textContent='Inativar';x.onclick=()=>{if(!ocupado&&confirm('Inativar este horário?'))gravar({action:'inativarHorarioVD',id:h.id});};card.append(x);}const del=document.createElement('button');del.type='button';del.className='btn-ghost-sm';del.textContent='Excluir';del.onclick=()=>{if(!ocupado&&confirm('Excluir definitivamente este horário contratado? Registros de atendimentos já marcados serão preservados.'))gravar({action:'excluirHorarioVD',id:h.id});};card.append(del);el('lista').append(card);});}
 el('inativos').onchange=()=>{if(!ocupado){renderLista();bloquear(false);}};
 async function carregar(){pronto=false;bloquear(true);el('lista').textContent='Carregando horários…';try{const r=await api({action:'listarHorariosVD',pin:state.coachPin,codigo,_vdBackground:true});if(!r.ok)throw Error(erro(r));lista=r.horarios||[];renderLista();pronto=true;}catch(e){el('lista').textContent=e.message+' — tente atualizar.';}finally{bloquear(false);}}
 async function gravar(d){if(ocupado||!pronto)return;bloquear(true);const inativar=d.action==='inativarHorarioVD';msg(inativar?'Inativando horário…':'Salvando horários…',false);try{const r=await api({...d,pin:state.coachPin,codigo,_vdBackground:true});if(!r.ok){msg(erro(r),true);return;}if(d.action==='excluirHorarioVD'){lista=lista.filter(h=>h.id!==r.id);if(id===r.id)limpar();renderLista();msg('Horário excluído.',false);return;}if(inativar){lista=lista.map(h=>h.id===r.id?{...h,status:r.status}:h);if(id===r.id)limpar();renderLista();msg('Horário inativado.',false);showToast('Horário inativado','success');return;}limpar();await carregar();msg(r.total?r.total+' horários salvos com sucesso.':'Horário salvo com sucesso.',false);}catch(e){msg(e.message+' — atualize a lista antes de tentar novamente.',true);pronto=false;}finally{bloquear(false);}}
 function abrir(c,n,r){if(!c||ocupado)return;codigo=c;retorno=r;el('nome').textContent=n||'Aluno';el('codigo').textContent=c;limpar();navigateTo('screen-vd91-horarios');carregar();}
 el('gerado').onclick=()=>abrir(lastGeneratedCode,(state.coachAlunos.find(a=>a.codigo===lastGeneratedCode)||{}).nome,'screen-aluno-gerado');
 el('editar').onclick=()=>abrir(document.getElementById('edit-codigo').value,document.getElementById('edit-nome').value,'screen-editar-aluno');
 el('voltar').onclick=()=>{if(!ocupado){navigateTo(retorno);if(retorno==='screen-editar-aluno')vd1462CargaResumo();}};el('recarregar').onclick=()=>{if(!ocupado)carregar();};el('limpar').onclick=limpar;
 el('form').addEventListener('submit',e=>{e.preventDefault();if(!id){if(!itens.size){msg('Selecione pelo menos um dia.',true);return;}const horarios=dias.filter(k=>itens.has(k)).map(k=>({...itens.get(k).dados(),inicioVigencia:el('inicioVigencia').value,fimVigencia:el('fimVigencia').value,status:el('status').value}));gravar({action:'salvarHorariosLoteVD',horarios});return;}const d={action:'salvarHorarioVD',id};campos.forEach(k=>d[k]=el(k).value);d.duracao=Number(d.duracao);gravar(d);});
})();

(function(){
 const el=k=>document.getElementById('vd93-'+k);let modo='dia',seq=0,gravando=false,cache=[],intervalo=[],datas483=[],baseForm=null,google418=[],google418Pronto=false,interno419Pronto=false;
 const iso=d=>d.toISOString().slice(0,10), parse=s=>new Date(s+'T00:00:00Z');
 const hoje=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const add=(p,t,s)=>{const n=document.createElement(t);n.textContent=s;p.append(n);return n;};
 function periodo(){const a=parse(el('data').value);if(!Number.isFinite(a.getTime()))throw Error('Escolha uma data válida.');const b=new Date(a);if(modo==='semana'){a.setUTCDate(a.getUTCDate()-(a.getUTCDay()+6)%7);b.setTime(a.getTime());b.setUTCDate(b.getUTCDate()+6);}if(modo==='mes'){a.setUTCDate(1);b.setUTCMonth(b.getUTCMonth()+1,0);}return [iso(a),iso(b)];}
 async function operar(d){if(gravando)return;gravando=true;const pin=state.coachPin,origem=baseForm;
 const controles=[...el('form').querySelectorAll('input,button,select,textarea')].filter(c=>!c.disabled);
 controles.forEach(c=>c.disabled=true);el('msg').textContent='Salvando…';try{const r=await api({...d,action:'operarAgendaVD93',pin,_vdBackground:true});if(pin!==state.coachPin||baseForm!==origem)return;if(!r.ok)throw Error(r.erro);el('form').hidden=true;baseForm=null;if(d.data&&['novo','reagendar'].includes(d.op))el('data').value=d.data;await carregar();if(r.aviso)showToast(r.aviso,'warning');}catch(e){if(pin===state.coachPin){el('msg').textContent=e.message;if(!el('form').hidden)el('erro').textContent=e.message;}}finally{controles.forEach(c=>c.disabled=false);gravando=false;}}
 const publicos485={todos:'Todos os alunos',presencial:'Presenciais',consultoria:'Consultoria',especificos:'Alunos selecionados'};
 document.getElementById('btn-coach-sair').addEventListener('click',()=>{
   seq++;baseForm=null;cache=[];intervalo=[];datas483=[];google418=[];google418Pronto=false;document.getElementById('vd419-dialog')?.remove();const pub421=document.getElementById('vd421-dialog');if(pub421?.open)pub421.close();
   for(const k of ['pessoas','dias','grade','cal-periodo','proximo','cardmsg'])el(k).replaceChildren();
   for(const k of ['nome','local','texto','busca','fnome','flocal','fstatus'])el(k).value='';
   el('form').hidden=true;
 });
 function mostrar485(){
   const publicar=!el('aviso').hidden&&el('publico').value!=='privado';
   el('publicacao').hidden=!publicar;
   el('destinos').hidden=!publicar||el('publico').value!=='especificos';
   for(const k of ['inicio','texto']){el(k).required=publicar;el(k).disabled=!publicar;}
   el('inicio').max=el('fdata').value;
 }
 function contar485(){
   const caixas=[...el('pessoas').querySelectorAll('input')];
   el('contagem').textContent=caixas.length?'Selecionados · '+caixas.filter(c=>c.checked).length:'Nenhum aluno ativo disponível.';
 }
 function abrir485(x,base){
   el('erro').textContent='';
   el('aviso').hidden=true; // Publicações somente no compromisso Google.
   const a=x?.aviso485;
   el('publico').value=a?.publico||'privado';
   el('inicio').value=a?.inicio||hoje();
   el('texto').value=a?.texto||'';
   el('busca').value='';
   el('pessoas').replaceChildren();
   if(!x?.codigo){
     const lista=(state.coachAlunos||[]).filter(z=>normal(z.status)!=='inativo'&&z.codigo).slice().sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'));
     for(const aluno of lista){
       const label=add(el('pessoas'),'label',''),c=add(label,'input','');
       c.type='checkbox';c.value=String(aluno.codigo).toUpperCase().replace(/[^A-Z0-9]/g,'');
       c.checked=!!a?.alunos?.includes(c.value);c.onchange=contar485;
       label.append(aluno.nome+' · '+aluno.codigo);
     }
   }
   contar485();mostrar485();
   const soAviso=base?.op==='aviso485';
   for(const k of ['nome','local','fdata','fhora','fdur'])el(k).disabled=soAviso;
   if(soAviso)el('ftitulo').textContent='Editar aviso · '+x.nome;
 }
 el('publico').onchange=mostrar485;
 el('fdata').onchange=mostrar485;
 el('busca').oninput=()=>{for(const l of el('pessoas').children)l.hidden=!normal(l.textContent).includes(normal(el('busca').value));};
 function ler485(){
   const publico=el('publico').value;
   if(el('aviso').hidden||publico==='privado')return {publico:'privado'};
   const alunos=publico==='especificos'?[...el('pessoas').querySelectorAll('input')].filter(c=>c.checked).map(c=>c.value):[];
   if(publico==='especificos'&&!alunos.length)throw Error('Escolha pelo menos um aluno.');
   const inicio=el('inicio').value,texto=el('texto').value.trim();
   if(!texto)throw Error('Escreva o aviso que o aluno verá.');
   if(!inicio||inicio>el('fdata').value)throw Error('A exibição deve começar até o dia do compromisso.');
   return {publico,inicio,texto,alunos};
 }
 function abrirForm(x,base){baseForm=base||{op:'novo'};el('ftitulo').textContent=x?'Reagendar atendimento':'Novo compromisso';el('nome').value=x?.nome||'';el('local').value=x?.academia||'';el('nome').readOnly=el('local').readOnly=!!x;el('fdata').value=x?.data||el('data').value;el('fhora').value=x?.hora||'08:00';el('fdur').value=x?.duracao||60;abrir485(x,base);el('form').hidden=false;el('form').scrollIntoView({block:'start'});}
 el('novo').onclick=()=>abrirGoogle419(null,false);el('fcancel').onclick=()=>{if(gravando)return;el('form').hidden=true;baseForm=null;};el('form').onsubmit=e=>{e.preventDefault();if(!baseForm||gravando)return;let aviso485;
 try{aviso485=ler485();}catch(err){el('erro').textContent=err.message;return;}
 operar({...baseForm,aviso485,nome:el('nome').value,academia:el('local').value,data:el('fdata').value,hora:el('fhora').value,duracao:Number(el('fdur').value)});};
 function abrirGoogle419(evento,soAviso){
   if(!state.coachPin||gravando)return;
   if(baseForm&&!el('form').hidden&&!confirm('Descartar a edição do atendimento?'))return;
   baseForm=null;el('form').hidden=true;
   document.getElementById('vd419-dialog')?.remove();
   const pin=state.coachPin,dialog=document.createElement('dialog');dialog.id='vd419-dialog';dialog.className='vd-card';dialog.style.cssText='width:min(94vw,540px);max-height:90vh;overflow:auto;background:var(--surface);color:var(--text);border:1px solid var(--surface-border);border-radius:14px;padding:16px';
   document.body.append(dialog);const form=add(dialog,'form','');add(form,'h3',soAviso?'Visibilidade aos alunos':evento?'Editar compromisso Google':'Novo compromisso Google');
   add(form,'small','Destino: V.DIAS — Agenda Profissional'+(evento?.recorrente?' · Apenas esta ocorrência':''));
   const campo=(rot,t,val)=>{const l=add(form,'label',rot),c=add(l,'input','');l.style.cssText='display:block;margin:10px 0';c.className='vd-input';c.type=t;c.value=val||'';return c;};
   const nome=campo('Compromisso','text',evento?.nome),local=campo('Local (opcional)','text',evento?.local);nome.required=true;nome.maxLength=120;local.maxLength=120;
   const lab=add(form,'label',''),inteiro=add(lab,'input','');inteiro.type='checkbox';inteiro.checked=evento?evento.diaInteiro:true;lab.append(' Dia inteiro / período');
   const ini=campo('Data inicial','date',evento?.inicio||el('data').value),fim=campo('Data final (inclusive para dia inteiro)','date',evento?.dataTermino||el('data').value),h1=campo('Hora inicial','time',evento?.horaInicio||'08:00'),h2=campo('Hora final','time',evento?.horaFim||'09:00');ini.required=fim.required=true;
   const av=evento?.aviso485;const lp=add(form,'label','Visibilidade aos alunos'),publico=add(lp,'select','');publico.className='vd-input';[['privado','Privado — somente treinador'],['todos','Todos os alunos'],['presencial','Somente presenciais'],['consultoria','Somente consultoria'],['especificos','Alunos específicos']].forEach(([v,t])=>{const o=add(publico,'option',t);o.value=v;});publico.value=av?.publico||'privado';
   const inicio=campo('Mostrar aviso a partir de','date',av?.inicio||[hoje(),ini.value].sort()[0]);const lt=add(form,'label','Mensagem que o aluno verá'),texto=add(lt,'textarea','');texto.className='vd-input';texto.maxLength=220;texto.rows=3;texto.value=av?.texto||'';
   const pessoas=add(form,'div','');pessoas.style.cssText='max-height:180px;overflow:auto;margin:8px 0';const selecionados=new Set(av?.alunos||[]);
   const lista=(state.coachAlunos||[]).filter(x=>normal(x.status)!=='inativo'&&x.codigo);for(const a of lista){const l=add(pessoas,'label',''),c=add(l,'input','');l.style.display='block';c.type='checkbox';c.value=String(a.codigo).toUpperCase().replace(/[^A-Z0-9]/g,'');c.checked=selecionados.has(c.value);l.append(' '+a.nome);selecionados.delete(c.value);}
   for(const cod of selecionados){const l=add(pessoas,'label',''),c=add(l,'input','');l.style.display='block';c.type='checkbox';c.value=cod;c.checked=true;l.append(' '+cod+' (confira o cadastro)');}
   const msg=add(form,'p','');msg.setAttribute('role','status');const salvar=add(form,'button','Salvar no Google');salvar.className='btn-gold';salvar.type='submit';const cancelar=add(form,'button','Voltar');cancelar.className='btn-ghost-sm';cancelar.type='button';
   function ajustar(){h1.parentNode.hidden=h2.parentNode.hidden=inteiro.checked;h1.required=h2.required=!inteiro.checked&&!soAviso;fim.min=ini.value;const pub=publico.value!=='privado';inicio.parentNode.hidden=lt.hidden=!pub;inicio.required=texto.required=pub;inicio.max=ini.value;pessoas.hidden=publico.value!=='especificos';if(!pub){inicio.required=texto.required=false;}}
   inteiro.onchange=publico.onchange=ajustar;ini.onchange=()=>{if(fim.value<ini.value)fim.value=ini.value;if(inicio.value>ini.value)inicio.value=ini.value;ajustar();};
   if(soAviso){for(const c of [nome,local,inteiro,ini,fim,h1,h2])c.disabled=true;salvar.textContent='Salvar visibilidade';}
   ajustar();const req=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
   cancelar.onclick=()=>{if(!gravando)dialog.close();};dialog.oncancel=e=>{if(gravando)e.preventDefault();};dialog.onclose=()=>dialog.remove();
   form.onsubmit=async ev=>{ev.preventDefault();if(gravando||pin!==state.coachPin)return;const alunos=[...pessoas.querySelectorAll('input:checked')].map(c=>c.value);if(publico.value==='especificos'&&!alunos.length){msg.textContent='Selecione pelo menos um aluno.';return;}
     const payload={action:'vd419Operar',pin,op:soAviso?'aviso':evento?'editar':'novo',id:evento?.id||'',etag:evento?.etag||'',req,nome:nome.value,local:local.value,inicio:ini.value,fim:fim.value,diaInteiro:inteiro.checked,horaInicio:h1.value,horaFim:h2.value,aviso485:{publico:publico.value,inicio:inicio.value,texto:texto.value,alunos},_vdBackground:true};
     gravando=true;const cs=[...form.querySelectorAll('input,select,textarea,button')].filter(c=>!c.disabled);cs.forEach(c=>c.disabled=true);msg.textContent='Salvando diretamente no Google…';try{const r=await api(payload);if(pin!==state.coachPin)return;if(!r?.ok)throw Error(r?.erro||'Falha ao salvar');dialog.close();if(r.evento&&intervalo.length&&google418Pronto){aplicar422(evento?.id,r.evento);showToast('Compromisso salvo no Google.','success');}else await carregar();}catch(e){if(pin===state.coachPin)msg.textContent=e.message;}finally{gravando=false;cs.forEach(c=>c.disabled=false);}
   };dialog.showModal();
 }
 async function excluirGoogle419(e){if(gravando||!state.coachPin||!confirm('Excluir '+e.nome+' da agenda profissional do Google?'+(e.recorrente?' Apenas esta ocorrência.':'')))return;const pin=state.coachPin,diaOriginal=el('data').value;gravando=true;try{const r=await api({action:'vd419Operar',op:'excluir',id:e.id,etag:e.etag,pin,_vdBackground:true});if(pin!==state.coachPin)return;if(!r?.ok)throw Error(r?.erro||'Falha ao excluir');aplicar422(e.id,null);if(pin===state.coachPin&&el('data').value===diaOriginal){if(!google418Pronto)showToast('Exclusão aceita pelo Google; não foi possível atualizar a lista.','warning');else if(google418.some(x=>x.id===e.id))showToast('Exclusão aceita; a lista ainda retornou o evento. Atualize a agenda.','warning');else showToast('Compromisso excluído da agenda profissional.','success');}}catch(err){if(pin===state.coachPin)el('msg').textContent=err.message;}finally{gravando=false;}}

 function aplicar422(id,e){google418=google418.filter(x=>x.id!==id&&x.id!==e?.id);if(e&&intervalo.length&&e.inicio<=intervalo[1]&&e.fim>=intervalo[0])google418.push({...e,avisoPermitido:true});render();el('msg').textContent='Google Agenda profissional: '+google418.length+' compromisso(s) exibido(s). Atualizado após gravação.';}
 function abrirLote422(){
 if(gravando)return;const pin=state.coachPin,d=document.createElement('dialog');d.className='vd-card ag-dialog422 ag426';document.body.append(d);add(d,'h3','Gerenciar em lote · R4.8.29');
 const filtros=add(d,'div','');filtros.className='ag426-grid';function campo(p,tipo,rotulo,valor){const l=add(p,'label',rotulo),c=add(l,'input','');c.type=tipo;c.value=valor;c.className='vd-input';return c;}
 const ini=campo(filtros,'date','Início',intervalo[0]||hoje()),fim=campo(filtros,'date','Término',intervalo[1]||hoje());const tipo=add(d,'select','');tipo.className='vd-input';for(const [v,n] of [['todos','Todos os registros'],['interno','Atendimentos internos'],['google','Google Agenda']])add(tipo,'option',n).value=v;
 const aluno=add(d,'select','');aluno.className='vd-input';add(aluno,'option','Todos os alunos').value='';for(const a of state.coachAlunos||[])add(aluno,'option',a.nome).value=a.codigo;
 const pre=add(d,'button','Consultar período'),all=add(d,'button','Selecionar até 40'),lista=add(d,'div',''),msg=add(d,'p','Consultando…');lista.className='ag426-list';const edits=add(d,'div','');edits.className='ag426-grid';const local=campo(edits,'text','Novo local',''),hora=campo(edits,'time','Novo horário',''),dur=campo(edits,'number','Duração (min)','');dur.min=15;dur.max=180;
 const editar=add(d,'button','Editar selecionados'),excluir=add(d,'button','Excluir / cancelar'),aviso=add(d,'button','Retirar avisos Google'),close=add(d,'button','Fechar');for(const b of [pre,all,editar,excluir,aviso,close]){b.type='button';b.className='btn-outline-gold';}let itens=[],checks=[],payload=null;const marcados=new Set();const chave=x=>x.tipo426+":"+(x.chave||x.id);
 const selecionados=()=>dados.filter(x=>marcados.has(chave(x)));function estado(){const s=selecionados();all.disabled=gravando||!itens.length;excluir.disabled=gravando||!s.length||s.length>40;editar.disabled=excluir.disabled||s.some(x=>x.tipo426==='google'&&(!x.editavel||x.origemLegada));aviso.disabled=excluir.disabled||s.some(x=>x.tipo426!=='google'||!x.avisoPermitido);all.textContent='Selecionar até 40 ('+s.length+' marcados)';}
 let dados=[];function mostrar(){lista.replaceChildren();itens=dados.filter(x=>(tipo.value==='todos'||x.tipo426===tipo.value)&&(!aluno.value||x.codigo===aluno.value));checks=[];for(const x of itens){const l=add(lista,'label',''),c=add(l,'input','');c.type='checkbox';c.checked=marcados.has(chave(x));c.onchange=()=>{if(c.checked&&marcados.size>=40){c.checked=false;msg.textContent='Limite de 40 por operação.';}else if(c.checked)marcados.add(chave(x));else marcados.delete(chave(x));estado();};checks.push(c);l.className='ag-lote-item425';l.append(' '+(x.data||x.inicio)+' · '+(x.hora||x.horaInicio||'Dia inteiro')+' · '+x.nome+' · '+(x.tipo426==='google'?'Google':'V.DIAS'));}if(!itens.length)add(lista,'p','Nenhum registro elegível neste filtro. Histórico e cancelados protegidos.');estado();}
 tipo.onchange=aluno.onchange=mostrar;all.onclick=()=>{if(itens.every(x=>marcados.has(chave(x))))itens.forEach(x=>marcados.delete(chave(x)));else itens.forEach(x=>{if(marcados.size<40)marcados.add(chave(x));});mostrar();};close.onclick=()=>{if(!gravando)d.close();};d.onclose=()=>d.remove();d.oncancel=e=>{if(gravando)e.preventDefault();};
 for(const c of [ini,fim])c.onchange=()=>{payload=null;dados=[];marcados.clear();mostrar();msg.textContent='Consulte o novo período.';};
 pre.onclick=async()=>{if(gravando||pin!==state.coachPin)return;gravando=true;pre.disabled=true;ini.disabled=fim.disabled=true;payload=null;dados=[];marcados.clear();mostrar();try{const q={inicio:ini.value,fim:fim.value};const r=await api({action:'vd426Previa',pin,...q,_vdBackground:true});if(!r.ok)throw Error(r.erro);if(pin!==state.coachPin)return;payload=q;dados=r.eventos||[];msg.textContent=dados.length+' elegíveis. '+(r.avisos?'Horários inválidos omitidos: '+r.avisos+'. ':'')+(r.erroGoogle?'Google indisponível: '+r.erroGoogle:'');}catch(e){msg.textContent=e.message;}finally{gravando=false;pre.disabled=false;ini.disabled=fim.disabled=false;mostrar();}};
 async function operarLote(op){if(gravando||!payload||pin!==state.coachPin)return;const s=selecionados();if(!s.length||s.length>40)return;if(op==='editar'&&!local.value.trim()&&!hora.value&&!dur.value){msg.textContent='Informe uma alteração.';return;}if(op==='editar'&&s.some(x=>x.tipo426==='interno')&&s.some(x=>x.tipo426==='google')){msg.textContent='Edite atendimentos e Google em lotes separados.';return;}if(!confirm('Confirmar '+op+' de '+s.length+' registros, inclusive selecionados em outros filtros?'))return;gravando=true;estado();pre.disabled=ini.disabled=fim.disabled=tipo.disabled=aluno.disabled=true;let erros=[],n=0;try{const internos=s.filter(x=>x.tipo426==='interno'),externos=s.filter(x=>x.tipo426==='google');if(internos.length){try{const r=await api({action:'vd426Interno',pin,...payload,op,local:local.value,hora:hora.value,duracao:dur.value,itens:internos.map(x=>({chave:x.chave,rev485:x.rev485})),_vdBackground:true});if(!r.ok)throw Error(r.erro);n+=r.total;internos.forEach(x=>marcados.delete(chave(x)));dados=dados.filter(x=>!internos.includes(x));if(r.pendencias?.length)erros.push('Google pendente: '+r.pendencias.join(' | '));}catch(e){erros.push(e.message);}}if(externos.length){try{const r=await api({action:'vd422Lote',pin,op,itens:externos.map(x=>({id:x.id,etag:x.etag,parcial426:true,local:local.value,hora:hora.value,duracao:dur.value,aviso485:{publico:'privado'}})),_vdBackground:true});if(!r.ok)throw Error(r.erro);for(const x of r.resultados){if(x.ok){n++;marcados.delete('google:'+x.id);dados=dados.filter(e=>e.tipo426!=='google'||e.id!==x.id);}else erros.push(x.erro);}}catch(e){erros.push(e.message);}}msg.textContent=n+' concluídos. '+erros.join(' | ')+(internos.length?' Espelhos existentes conferidos; novos dependem da sincronização.':'');await carregar();}finally{gravando=false;pre.disabled=ini.disabled=fim.disabled=tipo.disabled=aluno.disabled=false;mostrar();}}
 editar.onclick=()=>operarLote('editar');excluir.onclick=()=>operarLote('excluir');aviso.onclick=()=>operarLote('aviso');d.showModal();pre.click();
 }
 const barra422=document.createElement('div');barra422.className='ag-actions422';el('novo').parentElement.after(barra422);barra422.append(el('novo'));const lote422=add(barra422,'button','Gerenciar em lote · 28');lote422.type='button';lote422.className='btn-outline-gold';lote422.onclick=abrirLote422;
 const recorr422=add(barra422,'button','Agendar aluno');barra422.insertBefore(recorr422,lote422);recorr422.type='button';recorr422.className='btn-outline-gold';recorr422.onclick=()=>{
   if(gravando)return;const pin=state.coachPin,d=document.createElement('dialog');d.className='vd-card ag-dialog422';d.style.cssText='width:min(94vw,540px);max-height:90vh;overflow:auto';document.body.append(d);add(d,'h3','Horários recorrentes do aluno');
   const aluno=add(d,'select','');aluno.className='vd-input';for(const a of state.coachAlunos||[]){if(normal(a.status)==='inativo')continue;const o=add(aluno,'option',a.nome);o.value=a.codigo;}
   function campo(label,type,value){const l=add(d,'label',label),c=add(l,'input','');c.type=type;c.value=value;c.className='vd-input';return c;}
   const ini=campo('Início','date',hoje()),fim=campo('Término','date',''),local=campo('Academia','text','POWER'),dur=campo('Duração em minutos','number','60');
   const dias=['Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado','Domingo'].map(nome=>{const l=add(d,'label',nome),c=add(l,'input',''),h=add(l,'input','');c.type='checkbox';h.type='time';h.value='07:00';return {nome,c,h};});
   const msg=add(d,'p','Os horários contratados serão exibidos durante a vigência.');const fechar=add(d,'button','Fechar');fechar.onclick=()=>{if(!gravando)d.close();};d.onclose=()=>d.remove();d.oncancel=e=>{if(gravando)e.preventDefault();};
   const b=add(d,'button','Verificar e agendar');b.className='btn-gold';b.onclick=async()=>{if(gravando||pin!==state.coachPin)return;const horarios=dias.filter(x=>x.c.checked).map(x=>({dia:x.nome,hora:x.h.value,duracao:Number(dur.value),academia:local.value,inicioVigencia:ini.value,fimVigencia:fim.value,status:'Ativo'}));if(!aluno.value||!ini.value||!fim.value||fim.value<ini.value||!horarios.length){msg.textContent='Preencha aluno, período e dias.';return;}gravando=true;b.disabled=true;try{const payload={action:'salvarHorariosLoteVD',pin,codigo:aluno.value,horarios,_vdBackground:true};const pre=await api({...payload,previa422:true});if(!pre.ok)throw Error(pre.erro);if(!confirm('Confirmar '+horarios.length+' horários semanais até '+fim.value+'?'))return;const r=await api(payload);if(!r.ok)throw Error(r.erro);d.close();await carregar();}catch(e){msg.textContent=e.message;}finally{gravando=false;b.disabled=false;}};d.showModal();
 };

 const cancelar424=add(barra422,'button','Cancelar atendimentos');cancelar424.hidden=true;cancelar424.style.display='none';cancelar424.type='button';cancelar424.className='btn-outline-gold';cancelar424.onclick=()=>{
 if(gravando)return;const pin=state.coachPin,d=document.createElement('dialog');d.className='vd-card ag-dialog422';d.style.cssText='width:min(94vw,540px);max-height:90vh;overflow:auto';document.body.append(d);add(d,'h3','Cancelar atendimentos futuros');
 const aluno=add(d,'select','');aluno.className='vd-input';add(aluno,'option','Todos os alunos').value='';for(const a of state.coachAlunos||[])add(aluno,'option',a.nome).value=a.codigo;
 const ini=add(add(d,'label','Início'),'input',''),fim=add(add(d,'label','Término'),'input','');for(const c of [ini,fim]){c.type='date';c.value=c===ini?[intervalo[0]||hoje(),hoje()].sort()[1]:[intervalo[1]||hoje(),hoje()].sort()[1];c.className='vd-input';}
 const msg=add(d,'p','Histórico e horários contratados preservados. Google atualizado pela sincronização existente.');const lista=add(d,'div','');let itens=[],checks=[],payload=null;
 const pre=add(d,'button','Revisar período'),all=add(d,'button','Selecionar até 40'),go=add(d,'button','Cancelar selecionados'),close=add(d,'button','Fechar');go.disabled=true;all.disabled=true;for(const b of [pre,all,go,close])b.className='btn-outline-gold';
 close.onclick=()=>{if(!gravando)d.close();};d.onclose=()=>d.remove();d.oncancel=e=>{if(gravando)e.preventDefault();};
 for(const c of [aluno,ini,fim])c.onchange=()=>{payload=null;go.disabled=true;all.disabled=true;lista.replaceChildren();};
 pre.onclick=async()=>{if(gravando||pin!==state.coachPin)return;gravando=true;go.disabled=true;all.disabled=true;lista.replaceChildren();payload=null;for(const c of [aluno,ini,fim,pre])c.disabled=true;try{payload={pin,codigo:aluno.value,inicio:ini.value,fim:fim.value};const r=await api({...payload,action:'vd424Previa',_vdBackground:true});if(!r.ok)throw Error(r.erro);itens=r.eventos;checks=[];lista.replaceChildren();for(const x of itens){const l=add(lista,'label',''),c=add(l,'input','');c.type='checkbox';checks.push(c);l.className='ag-lote-item425';l.append(' '+x.data+' · '+x.hora+' · '+x.nome);}msg.textContent=itens.length+' atendimentos elegíveis.';go.disabled=all.disabled=!itens.length;}catch(e){msg.textContent=e.message;}finally{gravando=false;for(const c of [aluno,ini,fim,pre])c.disabled=false;}};
 all.onclick=()=>{let n=0;checks.forEach(c=>c.checked=!c.disabled&&n++<40);};
 go.onclick=async()=>{if(gravando||!payload||pin!==state.coachPin)return;const selecionados=itens.filter((x,j)=>checks[j].checked&&!checks[j].disabled);if(!selecionados.length||selecionados.length>40){msg.textContent='Selecione de 1 a 40.';return;}if(!confirm('Cancelar e ocultar '+selecionados.length+' atendimentos futuros?'))return;gravando=true;try{const r=await api({...payload,action:'vd424Cancelar',itens:selecionados.map(x=>({chave:x.chave||x.id+'|'+x.data,rev485:x.rev485})),_vdBackground:true});if(!r.ok)throw Error(r.erro);for(const x of r.resultados){if(!x.ok)continue;const j=itens.findIndex(e=>(e.chave||e.id+'|'+e.data)===x.id);if(j>=0){checks[j].checked=false;checks[j].disabled=true;}}msg.textContent=r.resultados.filter(x=>x.ok).length+' cancelados. '+r.resultados.filter(x=>!x.ok).map(x=>x.erro).join(' | ');await carregar();}catch(e){msg.textContent=e.message;}finally{gravando=false;}};d.showModal();pre.click();};
 function botoesGoogle419(card,e){const box=add(card,'div','');box.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 12px';if(e.avisoPermitido!==false){const aviso=add(box,'button',e.aviso485?'Visibilidade: '+(publicos485[e.aviso485.publico]||'Publicada'):'Visibilidade: privado');aviso.type='button';aviso.className='btn-ghost-sm';aviso.onclick=()=>abrirGoogle419(e,true);}if(e.editavel){const editar=add(box,'button','Editar');editar.type='button';editar.className='btn-ghost-sm';editar.onclick=()=>abrirGoogle419(e,false);}if(e.excluivel){const excluir=add(box,'button','Excluir');excluir.type='button';excluir.className='btn-ghost-sm';excluir.onclick=()=>excluirGoogle419(e);}if(e.origemLegada)add(box,'small',e.origemLegada);else if(!e.excluivel)add(box,'small','Exclusão diretamente no Google Agenda (convidados ou evento especial).');}

 function acoes(a,x,info){const status=x.status||'Agendado';const s=add(info,'small',status);s.style.color=({Realizado:'#3DDC84',Falta:'#FF6B6B',Cancelado:'#999',Reagendado:'#4A9EFF',Avulso:'#C77DFF'})[status]||'#FFC93C';const sel=add(a,'select','');sel.setAttribute('aria-label','Ações de '+x.nome+' às '+x.hora);sel.className='vd-input';[['','•••'],['Realizado','Realizado'],['Falta','Falta'],['Cancelado','Cancelar'],['reagendar','Reagendar'],...(!x.codigo?[['excluir','Excluir compromisso']]:status==='Cancelado'?(x.ocultoAgenda420?[['restaurarCancelado420','Mostrar novamente na agenda']]:[['ocultarCancelado420','Retirar cancelado da agenda']]):[])].forEach(([v,t])=>{const o=add(sel,'option',t);o.value=v;});sel.onchange=()=>{const op=sel.value;sel.value='';if(!op||gravando)return;if(baseForm&&!el('form').hidden){el('erro').textContent='Salve ou feche a edição antes de alterar outro compromisso.';el('form').scrollIntoView({block:'nearest'});return;}const base={op,id:x.id,chave:x.chave,origem:x.data,rev485:x.rev485||''};if(op==='reagendar'||op==='aviso485'){abrirForm(x,base);}else if(confirm(op==='ocultarCancelado420'?'Retirar este atendimento cancelado da tela? O histórico será preservado.':'Confirmar: '+op+'?'))operar(base);};}
 async function carregar(){const token=++seq,pin=state.coachPin;if(!pin)return;cache=[];intervalo=[];google418=[];google418Pronto=false;interno419Pronto=false;todos=false;el('grade').replaceChildren();el('todos').hidden=true;el('balanco').textContent='';el('proximo').onclick=null;el('card').disabled=true;el('cardmsg').textContent='';el('dias').replaceChildren();el('cal-periodo').replaceChildren();el('resumo').textContent='';el('proximo').textContent='';el('msg').textContent='Carregando agenda…';try{const [inicio,fim]=periodo();const r=await api({action:'agendaVD93',pin,inicio,fim,_vdBackground:true});if(token!==seq||state.coachPin!==pin)return;if(!r.ok)throw Error(r.erro);cache=r.eventos||[];datas483=r.calendario||[];intervalo=[inicio,fim];interno419Pronto=true;
 const calendario=el('cal-periodo');calendario.replaceChildren();calendario.open=false;
 if((r.calendario||[]).length){add(calendario,'summary','Datas do período · '+r.calendario.length);for(const e of r.calendario)add(calendario,'p',br(e.inicio)+(e.fim===e.inicio?'':' a '+br(e.fim))+' · '+e.tipo+' · '+e.descricao);}
 render();el('card').disabled=false;const aviso=r.avisos?r.avisos+' horários inválidos ou sem aluno foram omitidos. Revise os cadastros. ':'';el('msg').textContent=aviso+'Consultando Google Agenda profissional…';
 await carregarGoogle418(token,pin,inicio,fim,aviso);
 }catch(e){if(token===seq&&pin===state.coachPin){const erro='Atendimentos indisponíveis: '+(e.message||'Falha na consulta')+'. ';el('msg').textContent=erro;try{const [inicio,fim]=periodo();intervalo=[inicio,fim];el('card').disabled=true;await carregarGoogle418(token,pin,inicio,fim,erro);}catch(_){}}}}
 async function carregarGoogle418(token,pin,inicio,fim,aviso){
   try{const r=await api({action:'vd418AgendaDireta',pin,inicio,fim,_vdBackground:true});
     if(token!==seq||state.coachPin!==pin)return;
     if(!r||!r.ok)throw Error(r?.erro||'Resposta inválida');
     if(!Array.isArray(r.eventos))throw Error('Lista de eventos inválida.');google418=r.eventos.filter(e=>!(interno419Pronto&&e.duplicado&&cache.some(x=>String(x.chave||x.id+'|'+x.data)===e.chaveEspelho&&!['Cancelado','Excluído'].includes(x.status)&&!x.ocultoAgenda420&&x.data===e.inicio&&x.hora===e.horaInicio&&x.fim===e.horaFim)));google418Pronto=true;
     render();el('msg').textContent=aviso+'Google Agenda profissional: '+r.consultados+' encontrado(s) · '+google418.length+' exibido(s) · '+(r.consultados-google418.length)+' duplicado(s) comprovado(s).'+(r.vinculosOk===false?' Vínculos antigos não confirmados; exibidos para conferência.':'');
   }catch(e){if(token===seq&&state.coachPin===pin)el('msg').textContent=aviso+'Google Agenda indisponível: '+(e.message||'Falha na consulta')+'. Agenda interna preservada.';}
 }

 const mins=s=>{const p=s.split(':').map(Number);return p[0]*60+p[1];}, fmt=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'), horas=m=>Math.floor(m/60)+'h '+m%60+'min';
 const normal=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const br=s=>s.split('-').reverse().join('/');
 const encerrado=x=>['Realizado','Falta','Cancelado'].includes(x.status);
 const totalMin=lista=>lista.reduce((s,x)=>s+Number(x.duracao),0);
 const curto=n=>Math.floor(n/60)+'h'+(n%60?String(n%60).padStart(2,'0'):'');
 let todos=false;
 function vagas(dia,card){
   const a=mins(el('jinicio').value),b=mins(el('jfim').value),p=mins(el('pinicio').value),q=mins(el('pfim').value);
   if(!(a<b&&p<=q)){add(card,'small','Revise a jornada e pausa.');return;}
   const ocupados=cache.filter(x=>x.data===dia&&!['Cancelado','Falta'].includes(x.status)).map(x=>[mins(x.hora),mins(x.hora)+Number(x.duracao)]);
   if(p<q)ocupados.push([p,q]);
   ocupados.sort((x,y)=>x[0]-y[0]);
   const livre=(i,j)=>{if(j>i)add(card,'small','Livre · '+fmt(i)+' – '+fmt(j)).className='vd933-livre'};
   let cursor=a;
   for(const [s,t] of ocupados){
     if(t<=cursor)continue;
     if(s>=b)break;
     livre(cursor,s);cursor=Math.max(cursor,t);
     if(cursor>=b)return;
   }
   livre(cursor,b);
 }
 function focar(dia,descer){
   el('data').value=dia;todos=false;render();
   if(descer)el('dias').scrollIntoView({block:'nearest'});
 }
 function render(){
   if(!intervalo.length)return;
   const [inicio,fim]=intervalo,nome=normal(el('fnome').value),local=normal(el('flocal').value),status=el('fstatus').value;
   const eventos=cache.filter(x=>normal(x.nome).includes(nome)&&normal(x.academia).includes(local)&&(!status||(x.status||'Agendado')===status));
   const ativo=!!(nome||local||status);
   el('togglef').textContent=ativo?'Filtros •':'Filtros';
   const resumo=el('resumo');resumo.replaceChildren();
   const feitos=eventos.filter(x=>x.status==='Realizado'), previstos=eventos.filter(x=>x.status!=='Cancelado');
   for(const [t,v] of [['Registros',eventos.length],['Realizados',feitos.length],['Previstas',curto(totalMin(previstos))],['Trabalhadas',curto(totalMin(feitos))]]){
     const l=add(resumo,'span','');add(l,'b',v);l.append(t);
   }
   el('balanco').textContent=(ativo?'Com filtros · ':'')+eventos.filter(x=>x.status==='Falta').length+' faltas · '+eventos.filter(x=>x.status==='Cancelado').length+' cancelados';if(!interno419Pronto){resumo.replaceChildren();el('balanco').textContent='Indicadores de atendimento indisponíveis.';}
   const agora=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date()).replace(' ','');
   const prox=eventos.find(x=>x.data+x.fim>agora&&!encerrado(x));
   const alvo=el('proximo');alvo.replaceChildren();alvo.disabled=!prox;alvo.onclick=null;
   if(prox){
     const atual=prox.data+prox.hora<=agora;
     add(alvo,'small',(atual?'HORÁRIO ATUAL':'PRÓXIMO NO PERÍODO')+'  ·  '+br(prox.data));
     add(alvo,'b',prox.hora+'   '+prox.nome+'  ›');
     add(alvo,'span',[prox.academia,prox.duracao+' min',datas483.some(e=>e.pausa483&&e.inicio<=prox.data&&prox.data<=e.fim)?'Coincide com férias ou descanso':''].filter(Boolean).join(' · '));
     alvo.onclick=()=>focar(prox.data,true);
   }else alvo.textContent='Sem próximos atendimentos neste período'+(ativo?' com estes filtros.':'.');
   const lista=el('dias'),grade=el('grade'),selecionado=el('data').value;
   lista.replaceChildren();grade.replaceChildren();grade.hidden=modo==='dia';el('todos').hidden=grade.hidden;
   el('todos').textContent=todos?'Ver somente o dia selecionado':modo==='mes'?'Ver lista do mês':'Ver lista da semana';
   if(!grade.hidden)for(const nomeDia of ['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'])add(grade,'small',nomeDia);
   if(modo==='mes')for(let i=0;i<(parse(inicio).getUTCDay()+6)%7;i++)add(grade,'span','');
   for(let d=parse(inicio);iso(d)<=fim;d.setUTCDate(d.getUTCDate()+1)){
     const dia=iso(d),itens=eventos.filter(x=>x.data===dia&&(!x.ocultoAgenda420||status==='Cancelado')),destaques=datas483.filter(e=>e.inicio<=dia&&dia<=e.fim);
     const externos418=google418.filter(e=>e.inicio<=dia&&dia<=e.fim);
     const pausa=destaques.some(e=>e.pausa483)||externos418.some(e=>e.diaInteiro&&/^ferias(?: do treinador)?$/.test(normal(e.nome)));
     if(!grade.hidden){
       const btn=add(grade,'button',d.getUTCDate());btn.type='button';
       btn.setAttribute('aria-pressed',String(dia===selecionado));
       btn.setAttribute('aria-label',br(dia)+' · '+itens.length+' registros'+(pausa?' · descanso':''));
       if(pausa)btn.className='ag-ferias';
       add(btn,'small',((destaques.length||externos418.length)?'◆ ':'')+(itens.length||'–'));btn.onclick=()=>focar(dia,false);
     }
     if(!todos&&dia!==selecionado)continue;
     const card=add(lista,'div','');card.className='vd-card';
     const titulo=new Intl.DateTimeFormat('pt-BR',{weekday:'long',day:'2-digit',month:'short',timeZone:'UTC'}).format(d);
     add(card,'strong',titulo[0].toUpperCase()+titulo.slice(1)+' · '+(itens.length+externos418.length));
     for(const e of destaques.filter(x=>!(x.tipo==='Férias do treinador'&&x.descricao==='Google Agenda'&&externos418.some(e=>e.inicio===x.inicio&&e.fim===x.fim&&/^ferias(?: do treinador)?$/.test(normal(e.nome))))))add(card,'p',e.tipo+' · '+e.descricao+(e.pausa483&&!e.publicado483?' · Não publicado':'')).style.color='#ffcf60';
     if(pausa&&itens.some(x=>!encerrado(x)))add(card,'small','Há atendimentos neste período. Confira se precisa reagendar.');
     if(externos418.length){
       add(card,'strong','Google Agenda profissional');
       for(const e of externos418){
         const linha=add(card,'p',e.nome+' · '+(e.diaInteiro?'Dia inteiro':e.horaInicio+' – '+e.horaFim)+' · '+br(e.inicio)+(e.fim!==e.inicio?' a '+br(e.fim):''));
         linha.style.color='#80B5FF';botoesGoogle419(card,e);
       }
       add(card,'small','Compromissos direto no Google · Indicadores de atendimento separados.');
     }
     if(!itens.length)add(card,'small',ativo?'Sem registros para os filtros':'Nenhum atendimento neste dia');
     for(const x of itens){
       const a=add(card,'article',''),time=add(a,'time',x.hora),info=add(a,'div','');
       add(time,'small',x.fim);add(info,'strong',x.nome);add(info,'small',[x.academia,x.duracao+' min'].filter(Boolean).join(' · '));
       acoes(a,x,info);
       if(x.aviso485)add(info,'small','Aviso antigo arquivado · não publicado aos alunos');
     }
     if(el('livres').checked&&!pausa){if(!interno419Pronto)add(card,'small','Horários livres indisponíveis: confirme os atendimentos.');else if(!google418Pronto)add(card,'small','Horários livres aguardam confirmação da agenda Google.');else if(externos418.length)add(card,'small','Horários livres não calculados neste dia: há compromissos externos.');else vagas(dia,card);}
   }
 }
 el('todos').onclick=()=>{todos=!todos;render()};
 const ksJ=['jinicio','jfim','pinicio','pfim'];let carregandoJ=false;
 function painel(id,btn){const p=document.getElementById(id);p.hidden=!p.hidden;el(btn).setAttribute('aria-expanded',String(!p.hidden));}
 el('togglef').onclick=()=>painel('vd933-filtros','togglef');el('togglej').onclick=()=>painel('vd934-jornada','togglej');
 el('limparf').onclick=()=>{['fnome','flocal','fstatus'].forEach(k=>el(k).value='');render();};
 async function jornada(salvar){if(carregandoJ)return;carregandoJ=true;el('salvarj').disabled=true;ksJ.forEach(k=>el(k).disabled=true);el('msgj').textContent=salvar?'Salvando…':'Carregando…';try{const d={action:'jornadaVD934',pin:state.coachPin,salvar,_vdBackground:true};ksJ.forEach(k=>d[k]=el(k).value);const r=await api(d);if(!r.ok)throw Error(r.erro);ksJ.forEach(k=>el(k).value=r.jornada[k]);el('msgj').textContent=salvar?'Jornada salva.':'';render();}catch(e){el('msgj').textContent=e.message||'Falha ao acessar jornada.';}finally{carregandoJ=false;el('salvarj').disabled=false;ksJ.forEach(k=>el(k).disabled=false);}}
 el('salvarj').onclick=()=>jornada(true);
 el('card').onclick=async()=>{
  if(!state.coachPin||!intervalo.length||gravando)return;
  const [inicio,fim]=intervalo, nome=normal(el('fnome').value),local=normal(el('flocal').value),status=el('fstatus').value;
  const eventos=cache.filter(x=>normal(x.nome).includes(nome)&&normal(x.academia).includes(local)&&(!status||(x.status||'Agendado')===status)).slice().sort((a,b)=>(a.data+a.hora).localeCompare(b.data+b.hora));
  const grupos=[];for(let d=parse(inicio);iso(d)<=fim;d.setUTCDate(d.getUTCDate()+1)){const dia=iso(d);grupos.push({dia,titulo:(datas483.some(e=>e.pausa483&&e.inicio<=dia&&dia<=e.fim)?'Férias / descanso · ':'')+new Intl.DateTimeFormat('pt-BR',{weekday:'long',day:'2-digit',month:'2-digit',timeZone:'UTC'}).format(d),itens:eventos.filter(x=>x.data===dia)});}
   
  const pages=[];let page=[],used=0;for(const g of grupos){const chunks=[];for(let i=0;i<Math.max(1,g.itens.length);i+=18)chunks.push(g.itens.slice(i,i+18));for(let i=0;i<chunks.length;i++){const part={...g,titulo:g.titulo+(i?' (continuação)':''),itens:chunks[i]},cost=64+Math.max(1,part.itens.length)*74;if(page.length&&used+cost>2100){pages.push(page);page=[];used=0;}page.push(part);used+=cost;}}if(page.length)pages.push(page);
  const btn=el('card'),msg=el('cardmsg');btn.disabled=true;msg.textContent='Gerando card…';
  try{
   const host=document.createElement('div');host.style.cssText='display:grid;gap:8px;margin-top:8px';msg.replaceChildren(host);
   const date=s=>s.split('-').reverse().join('/');const titulo=modo==='mes'?'AGENDA MENSAL':modo==='semana'?'AGENDA SEMANAL':'AGENDA DO DIA';
   for(let i=0;i<pages.length;i++){
    const c=document.createElement('canvas');c.width=1080;c.height=250+pages[i].reduce((n,g)=>n+64+Math.max(1,g.itens.length)*74,0);const ctx=c.getContext('2d');if(!ctx)throw Error('Canvas indisponível.');
    const text=(s,x,y,size=26,color='#eeeeee',bold=false,max=980)=>{ctx.font=(bold?'bold ':'')+size+'px Arial,sans-serif';ctx.fillStyle=color;s=String(s??'');while(s.length&&ctx.measureText(s).width>max)s=s.slice(0,-1);ctx.fillText(s,x,y);};
    ctx.fillStyle='#101010';ctx.fillRect(0,0,c.width,c.height);text('V.DIAS  |  '+titulo,40,62,42,'#FFC93C',true);text(date(inicio)+' — '+date(fim),40,108,30);text(eventos.length+' registros · '+horas(eventos.filter(x=>x.status!=='Cancelado').reduce((n,x)=>n+Number(x.duracao||0),0))+' previstas',40,151,27);text((nome||local||status?'Filtros ativos · ':'')+'Uso privado · Página '+(i+1)+'/'+pages.length,40,190,23,'#aaaaaa');let y=215;
    for(const g of pages[i]){ctx.fillStyle='#262626';ctx.fillRect(40,y,1000,48);text(g.titulo,56,y+33,28,'#FFC93C',true);y+=64;if(!g.itens.length){text('Sem compromissos',56,y+30,25,'#aaaaaa');y+=74;}for(const x of g.itens){text(x.hora+' – '+x.fim,56,y+28,26,'#FFC93C',true,245);text(x.nome,310,y+28,28,'#eeeeee',true,710);text((x.academia||'')+' · '+(x.status||'Agendado'),310,y+58,23,'#bbbbbb',false,710);y+=74;}}
    const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));if(!blob)throw Error('Não foi possível gerar a imagem.');const url=URL.createObjectURL(blob);const a=document.createElement('a');a.className='btn-outline-gold';a.textContent='Salvar card '+(i+1)+'/'+pages.length;a.href=url;a.download='VDIAS-agenda-'+inicio+'-'+(i+1)+'.png';a.style.cssText='display:block;text-align:center;padding:10px';host.append(a);setTimeout(()=>URL.revokeObjectURL(url),600000);c.width=c.height=1;
   }
  }catch(e){msg.textContent=e.message||'Falha ao gerar card.';}finally{btn.disabled=!intervalo.length;}
 };

 const syncBtn=document.getElementById('vd945-sync'), syncStatus=document.getElementById('vd945-status');
 function mostrarSync(r){if(!r){syncStatus.textContent='Nenhuma sincronização registrada.';return;}syncStatus.textContent=(r.ok?'Última sincronização: ':'Falha: ')+(r.data?new Date(r.data).toLocaleString('pt-BR')+' · ':'')+(r.ok?`${r.criados} novos, ${r.atualizados} atualizados, ${r.excluidos} removidos. ${r.dias483||0} dias de calendário nos próximos 60 dias.`:r.erro);}
 function tela488(r){
  const box=document.getElementById('ferias488');if(!box)return;
  box.replaceChildren();
  const dados=r.estado||r;
  if(dados.agenda488)add(box,'small','Agenda consultada · '+dados.agenda488);
  if(!r.ferias488?.length&&dados.ok&&dados.data)add(box,'p','Sem férias nos próximos 60 dias. Confira se o evento está nesta agenda, ocupa o dia inteiro e se chama Férias.');
  for(const x of r.ferias488||[]){
    const intervalo=br(x.inicio)+' a '+br(x.fim);
    add(box,'p','Férias · '+intervalo);
    add(box,'small','Controle de visibilidade: abra o compromisso diretamente na agenda e selecione Visibilidade.');
  }
 }
 async function syncVD(executar,op488={}){if(syncBtn.disabled||!state.coachPin)return;const pin=state.coachPin;syncBtn.disabled=true;syncStatus.textContent=executar?'Sincronizando…':'Consultando…';try{const r=await api({action:'googleAgendaVD945',pin,sincronizar:executar,...op488,_vdBackground:true});if(pin!==state.coachPin)return;mostrarSync(executar||!r.ok?r:r.estado);if(r.ferias488)tela488(r);if(executar||op488.publicar488!==undefined)await carregar();}catch(e){syncStatus.textContent=e.message||'Falha na comunicação.';}finally{syncBtn.disabled=false;}}
 const conferir=document.getElementById('conferir488');
 if(conferir)conferir.onclick=async()=>{
  const pin=state.coachPin;if(!pin||syncBtn.disabled)return;
  syncBtn.disabled=true;syncStatus.textContent='Consultando o Google Agenda…';
  try{
   const r=await api({action:'googleAgendaVD945',pin,conferir488:true,_vdBackground:true});
   if(state.coachPin!==pin)return;
   if(!r.ok)throw Error(r.erro);
   syncStatus.textContent='Prévia sem alterações · '+r.nome+' · '+(r.periodos.length?'Férias encontradas de '+r.periodos.map(x=>br(x.inicio)+' a '+br(x.fim)).join(', ')+'. Toque em Sincronizar agora para aplicar.':'Nenhum período de férias encontrado nos próximos 60 dias. Confira a agenda do evento, o título Férias e a opção Dia inteiro.');
  }catch(e){syncStatus.textContent=e.message||'Não foi possível consultar o Google.';}
  finally{syncBtn.disabled=false;}
 };
 const btn421=document.getElementById('vd421-publicados');
 btn421.onclick=async()=>{
   if(!state.coachPin||btn421.disabled)return;
   const pin=state.coachPin;btn421.disabled=true;
   const dialog=document.createElement('dialog');dialog.id='vd421-dialog';dialog.className='vd-card';dialog.style.cssText='width:min(94vw,540px);max-height:90vh;overflow:auto;background:var(--surface);color:var(--text);border:1px solid var(--surface-border)';
   document.body.append(dialog);add(dialog,'h3','Avisos publicados aos alunos');
   add(dialog,'small','Somente compromissos ativos do Google profissional, inclusive avisos programados. Retirar aviso não exclui o compromisso.');
   const msg=add(dialog,'p','Consultando…'),lista=add(dialog,'div',''),fechar=add(dialog,'button','Fechar');fechar.type='button';fechar.className='btn-outline-gold';
   let alterado421=false;fechar.onclick=()=>dialog.close();dialog.onclose=()=>{dialog.remove();btn421.disabled=false;if(alterado421&&state.coachPin===pin)carregar();};
   async function listar421(){
     lista.replaceChildren();msg.textContent='Consultando…';
     try{const r=await api({action:'vd421Publicados',pin,_vdBackground:true});if(!dialog.open||state.coachPin!==pin)return;if(!r?.ok)throw Error(r?.erro||'Falha na consulta');
       msg.textContent=r.eventos.length?r.eventos.length+' publicação(ões) ativa(s) ou programada(s), até '+br(r.ate)+'.':'Nenhum compromisso publicado no período consultado.';
       for(const e of r.eventos){const card=add(lista,'div','');card.className='vd-card';add(card,'strong',e.nome);add(card,'p',br(e.inicio)+(e.fim===e.inicio?'':' a '+br(e.fim))+' · '+(e.diaInteiro?'Dia inteiro':e.horaInicio+' – '+e.horaFim));add(card,'p',e.aviso485.texto);add(card,'small',(publicos485[e.aviso485.publico]||e.aviso485.publico)+' · A partir de '+br(e.aviso485.inicio));
         const b=add(card,'button','Retirar aviso dos alunos');b.type='button';b.className='btn-outline-gold';b.onclick=async()=>{if(b.disabled||state.coachPin!==pin||!confirm('Retirar este aviso de todos os alunos autorizados? O compromisso continuará no Google.'))return;b.disabled=true;try{const resp=await api({action:'vd419Operar',pin,op:'aviso',id:e.id,etag:e.etag,aviso485:{publico:'privado'},_vdBackground:true});if(!resp?.ok)throw Error(resp?.erro||'Falha ao retirar');alterado421=true;if(dialog.open&&state.coachPin===pin)await listar421();}catch(err){if(dialog.open)msg.textContent=err.message;}finally{b.disabled=false;}};
       }
     }catch(err){if(dialog.open)msg.textContent=err.message;}
   }
   dialog.showModal();await listar421();
 };
 syncBtn.onclick=()=>syncVD(true);
 window.addEventListener('vd483Calendario',()=>{if(state.coachPin){carregar();syncStatus.textContent='Calendário salvo. Use Sincronizar agora para atualizar o Google Agenda.';}});
 el('togglej').addEventListener('click',()=>{if(!document.getElementById('vd934-jornada').hidden)syncVD(false);});

 ['fnome','flocal','fstatus','livres','jinicio','jfim','pinicio','pfim'].forEach(k=>el(k).oninput=render);
 function trocar(m){modo=m;['dia','semana','mes'].forEach((k,i)=>el(k).setAttribute('aria-pressed',String(m===['dia','semana','mes'][i])));carregar();}
 el('dia').onclick=()=>trocar('dia');function mover(n){const d=parse(el('data').value);if(!Number.isFinite(d.getTime()))return;if(modo==='mes'){d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+n);}else d.setUTCDate(d.getUTCDate()+n*(modo==='semana'?7:1));el('data').value=iso(d);carregar();}
 el('abrir').onclick=()=>{if(!state.coachPin)return;el('form').hidden=true;baseForm=null;el('data').value=hoje();navigateTo('screen-vd93');jornada(false);trocar('dia');};el('voltar').onclick=()=>{if(gravando||(baseForm&&!el('form').hidden&&!confirm('Descartar esta edição?')))return;baseForm=null;seq++;el('dias').replaceChildren();navigateTo('screen-coach-painel');};el('hoje').onclick=()=>{el('data').value=hoje();trocar('dia');};el('semana').onclick=()=>trocar('semana');el('mes').onclick=()=>trocar('mes');el('ant').onclick=()=>mover(-1);el('prox').onclick=()=>mover(1);el('data').onchange=carregar;el('atualizar').onclick=carregar;
})();

function vd95HTML(m){
 if(!m||m.indisponivel)return '<div class="vd-meta-semanal"><h2 class="vd-meta-titulo">Meta semanal</h2><p class="vd-meta-status">Meta indisponível. Atualize a tela para tentar novamente.</p></div>';
 if(!m.meta)return '<div class="vd-meta-semanal"><h2 class="vd-meta-titulo">Meta semanal</h2><p class="vd-meta-status">Meta semanal não definida</p></div>';
 var pct=Math.max(0,Number(m.percentual)||0);
 var barra=Math.min(100,pct);
 var estado=pct>=100?' vd-meta-ok':'';
 var resumo=m.faltam?(Number(m.faltam)===1?'Falta 1 treino para sua meta':'Faltam '+m.faltam+' treinos para sua meta'):(pct>100?'Meta superada!':'Meta alcançada!');
 var hist=(m.historico||[]).map(function(h){return '<div class="vd-meta-hist-item">'+escapeHtml(h.semana)+' · '+h.realizados+'/'+h.meta+' · '+h.percentual+'%</div>';}).join('');
 return '<div class="vd-meta-semanal'+estado+'"><h2 class="vd-meta-titulo">Meta semanal</h2><p class="vd-meta-semana">'+escapeHtml(m.semana)+' · segunda a domingo</p><div class="vd-meta-linha"><span>'+m.realizados+' / '+m.meta+' sessões concluídas</span><b>'+pct+'%</b></div><div class="vd-meta-barra" aria-label="Meta semanal" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+barra+'" aria-valuetext="'+pct+' por cento da meta semanal"><span style="width:'+barra+'%"></span></div><p class="vd-meta-status">'+resumo+(Number(m.sequencia)>0?' · '+Number(m.sequencia)+(Number(m.sequencia)===1?' semana':' semanas consecutivas'):'')+'</p>'+(hist?'<details class="vd-meta-hist"><summary>Histórico semanal</summary>'+hist+'</details>':'')+'</div>';
}
var vd95Req=0;
async function vd95AtualizarAluno(){var el=document.getElementById('vd95-aluno'), a=state.aluno, req=++vd95Req;if(!el||!a)return;el.style.display='block';el.textContent='Atualizando meta semanal…';try{var r=await api({action:'progressoMetaVD95',codigo:a.codigo,_vdBackground:true});if(req!==vd95Req||!state.aluno||state.aluno.codigo!==a.codigo)return;if(!r||!r.ok)throw Error('Não foi possível atualizar a meta');el.innerHTML=vd95HTML(r.progresso);}catch(e){if(req===vd95Req&&state.aluno&&state.aluno.codigo===a.codigo)el.textContent='Meta indisponível. Tente novamente ao entrar.';}}


function vd105Montar(lista){document.getElementById('vd105-card')?.remove();if(!lista||!lista.length)return;const aluno=state.avalAluno,pin=state.coachPin,el=document.createElement('div');el.id='vd105-card';el.className='aval-card';el.innerHTML='<h3>Evolução fotográfica</h3><button type="button" class="btn-outline-gold">ABRIR COMPARAÇÃO FOTOGRÁFICA</button><div hidden><p>Fotos opcionais, privadas e acessíveis somente ao treinador. Obtenha autorização do aluno antes de enviar.</p><select aria-label="Vista" class="vd-select"><option value="frente">Frontal</option><option value="lado">Lateral</option><option value="costas">Posterior</option></select><label style="display:block;margin:12px 0"><input type="checkbox"> Confirmo autorização do aluno para armazenamento das fotos.</label><div class="vd104-grid"></div><p role="status"></p></div>';document.getElementById('vd106-history').before(el);const panel=el.children[2],vista=panel.querySelector('select'),cons=panel.querySelector('input'),grid=panel.querySelector('.vd104-grid'),msg=panel.lastElementChild;let busy=false,seq=0;const cards=[];function ativo(){return el.isConnected&&state.avalAluno===aluno&&state.coachPin===pin&&!panel.hidden;}function req(op,sel,extra){return api({action:'fotosVD105',pin,codigo:aluno.codigo,timestamp:String(lista[+sel.value].timestamp),vista:vista.value,operacao:op,_vdBackground:true,...extra}).then(r=>{if(!r.ok)throw Error(r.erro||'Falha na operação');return r;});}async function carregar(){const t=++seq;cards.forEach(c=>{c.img.removeAttribute('src');c.img.hidden=true;c.note.textContent='Carregando…';});try{await Promise.all(cards.map(async c=>{const r=await req('ler',c.sel);if(t!==seq||!ativo())return;c.img.hidden=!r.foto;if(r.foto)c.img.src=r.foto;c.note.textContent=r.foto?'Foto registrada':'Sem foto';}));}catch(e){if(t===seq&&ativo())msg.textContent=e.message;}}async function comprimir(f){if(!f||!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>15000000)throw Error('Selecione JPEG, PNG ou WebP de até 15 MB.');const url=URL.createObjectURL(f);try{const im=new Image();im.src=url;await im.decode();const c=document.createElement('canvas'),s=Math.min(1,1200/Math.max(im.width,im.height));c.width=Math.max(1,Math.round(im.width*s));c.height=Math.max(1,Math.round(im.height*s));const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,0,0,c.width,c.height);for(const q of [.82,.65,.45]){const data=c.toDataURL('image/jpeg',q);if(data.length<=800000)return data;}throw Error('Imagem muito grande.');}finally{URL.revokeObjectURL(url);}}function bloquear(v){busy=v;panel.querySelectorAll('button,input,select').forEach(x=>x.disabled=v);el.children[1].disabled=v;}for(let i=0;i<2;i++){const box=document.createElement('div');box.style.minWidth='0';box.innerHTML='<select class="vd-select" aria-label="Data da avaliação"></select><p></p><img hidden alt="Foto da avaliação" style="width:100%;max-height:480px;object-fit:contain"><input type="file" accept="image/jpeg,image/png,image/webp" style="width:100%;margin:8px 0"><button type="button" class="btn-outline-gold">Salvar foto</button><button type="button" class="btn-card-edit-gray">Excluir foto</button>';grid.append(box);const sel=box.querySelector('select'),img=box.querySelector('img'),file=box.querySelector('input'),note=box.querySelector('p'),btn=box.querySelectorAll('button');lista.forEach((a,j)=>sel.add(new Option(a.data,j)));sel.value=String(i===0?lista.length-1:0);cards.push({sel,img,note,file});sel.onchange=()=>{file.value='';carregar();};btn[0].onclick=async()=>{if(busy||!ativo())return;if(!cons.checked){msg.textContent='Confirme a autorização do aluno.';return;}if(!file.files[0]){msg.textContent='Selecione uma foto.';return;}if(!confirm('Salvar ou substituir a foto desta avaliação e vista?'))return;bloquear(true);try{const foto=await comprimir(file.files[0]);if(!ativo())return;const r=await req('salvar',sel,{foto,consentimento:true});msg.textContent=r.aviso||'Foto salva.';file.value='';await carregar();}catch(e){msg.textContent=e.message;}finally{bloquear(false);}};btn[1].onclick=async()=>{if(busy||!ativo()||!confirm('Excluir esta foto?'))return;bloquear(true);try{await req('excluir',sel);msg.textContent='Foto removida.';await carregar();}catch(e){msg.textContent=e.message;}finally{bloquear(false);}};}vista.onchange=()=>{cards.forEach(c=>c.file.value='');carregar();};el.children[1].onclick=()=>{panel.hidden=!panel.hidden;el.children[1].textContent=panel.hidden?'ABRIR COMPARAÇÃO FOTOGRÁFICA':'FECHAR COMPARAÇÃO FOTOGRÁFICA';if(panel.hidden){seq++;cards.forEach(c=>{c.img.removeAttribute('src');c.img.hidden=true;c.file.value='';});cons.checked=false;}else carregar();};}


 
(function(){
 const screen=document.getElementById('screen-avaliacao');
 const states=new Map();
 function control(heading,key,apply){
   if(!heading||heading.querySelector('.vd107-toggle'))return;
   heading.classList.add('vd107-heading');
   const button=document.createElement('button');button.type='button';button.className='vd107-toggle';
   const title=heading.textContent.trim();
   function update(){const closed=states.get(key)===true;button.textContent=closed?'＋ Expandir':'− Recolher';button.setAttribute('aria-expanded',String(!closed));button.setAttribute('aria-label',(closed?'Expandir ':'Recolher ')+title);apply(closed);}
   button.addEventListener('click',()=>{states.set(key,!states.get(key));update();});heading.appendChild(button);update();
 }
 function card(id){const el=document.getElementById(id);if(!el)return;control(el.querySelector(':scope > h3'),id,closed=>el.classList.toggle('vd107-folded',closed));}
 function target(heading,el,key){if(!el)return;control(heading,key,closed=>el.classList.toggle('vd107-hidden',closed));}
 ['vd106-form','vd106-preview','aval-silhueta-card','vd106-history'].forEach(card);
 const form=document.getElementById('vd106-form'),pdf=document.getElementById('vd10-file').parentElement;
 control(pdf.querySelector('strong'),'pdf',closed=>pdf.classList.toggle('vd107-folded',closed));
 const circ=form.querySelector('.aval-grid-circ');target(circ.previousElementSibling,circ,'circ');
 ['aval-bloco-dobras','aval-bloco-bio'].forEach(id=>{const el=document.getElementById(id);control(el.querySelector('h4'),id,closed=>el.classList.toggle('vd107-folded',closed));});
 const obs=document.getElementById('aval-observacoes');const oh=document.createElement('h4');oh.textContent='Observações';obs.parentElement.before(oh);target(oh,obs.parentElement,'obs');
  
 [['aval-graficos','Gráficos de evolução'],['aval-historico','Histórico de avaliações']].forEach(([id,title])=>{const el=document.getElementById(id),h=document.createElement('h4');h.textContent=title;el.before(h);target(h,el,id);});
  
 card('vd105-card');new MutationObserver(()=>card('vd105-card')).observe(screen,{childList:true});
})();
 
(function(){
 const el=id=>document.getElementById(id), host=el('vd106-preview');
 const panel=document.createElement('div');panel.style.cssText='margin-top:12px;display:grid;gap:8px';
 panel.innerHTML='<button type="button" class="btn-outline-gold" id="vd108-open">GERAR CARD PARA O ALUNO</button><div id="vd108-panel" hidden><label for="vd108-source">Avaliação para exportar</label><select class="vd-select" id="vd108-source"></select><button type="button" class="btn-outline-gold" id="vd108-generate">GERAR PRÉVIA DO CARD</button><p id="vd108-msg" role="status"></p><canvas id="vd108-card" hidden style="width:100%;height:auto;max-width:540px"></canvas><div id="vd108-actions" hidden><button type="button" class="btn-outline-gold" id="vd108-download">SALVAR IMAGEM</button> <button type="button" class="btn-outline-gold" id="vd108-print">IMPRIMIR / PDF</button> <button type="button" class="btn-outline-gold" id="vd108-share">COMPARTILHAR</button></div></div>';
 host.appendChild(panel);let file=null,owner=null,seq=0;
 const dob=[['Peitoral','peitoral'],['Axilar média','axilar'],['Tríceps','triceps'],['Subescapular','subescapular'],['Abdominal','abdominal'],['Suprailíaca','suprailiaca'],['Coxa','coxa']];
 function reset(){seq++;file=null;owner=null;el('vd108-actions').hidden=true;el('vd108-card').hidden=true;el('vd108-msg').textContent='';}
 function choices(){reset();const s=el('vd108-source');s.replaceChildren(new Option('Medidas atuais (prévia não salva)','draft'));vd106History.forEach((a,i)=>s.add(new Option(a.data+' · '+(a.peso||'—')+' kg',String(i))));if(vd106History.length)s.value='0';}
 el('vd108-open').onclick=()=>{const p=el('vd108-panel');p.hidden=!p.hidden;if(!p.hidden)choices();else reset();};el('vd108-source').onchange=reset;
 el('vd106-form').addEventListener('input',reset);el('vd106-view').addEventListener('change',reset);
 const oldHistory=vd106Historico;vd106Historico=function(lista){oldHistory(lista);choices();};
 function draft(){const a={};['data','metodo','sexo','peso','altura','idade'].forEach(k=>a[k]=el('aval-'+k).value);a.percentual_gordura=a.metodo==='dobras'?'':el('aval-bio-percentual').value;vd106Fields.forEach((k,i)=>a[vd104Keys[i]]=el('aval-c-'+k).value);dob.forEach(([,k])=>a['dobra_'+k]=a.metodo==='dobras'?el('aval-d-'+k).value:'');a.massa_muscular_pct=document.getElementById('aval-muscular-pct').value;a.porte_muscular=document.getElementById('aval-porte-muscular').value;a.nivel_atividade=document.getElementById('aval-nivel-atividade').value;a.projecao_abdominal=document.getElementById('aval-projecao-abdominal').value;a.postura=vd39ReadForm();return a;}
 const fmt=(v,u='')=>v!==null&&v!==undefined&&String(v).trim()!==''&&Number.isFinite(Number(v))&&Number(v)>0?Number(v).toLocaleString('pt-BR',{maximumFractionDigits:2})+u:'—';
 function date(s){return /^\d{4}-\d{2}-\d{2}$/.test(s||'')?s.split('-').reverse().join('/'):String(s||'—');}
 el('vd108-generate').onclick=async()=>{reset();const t=seq,aluno=state.avalAluno;if(!aluno)return;const isDraft=el('vd108-source').value==='draft',a=isDraft?draft():vd106History[Number(el('vd108-source').value)];if(!a)return;const sex=String(a.sexo||'').toUpperCase(),n=sex==='F'?1:sex==='M'?0:-1;if(n<0){el('vd108-msg').textContent='Informe o sexo na avaliação para gerar o modelo.';return;}const v=Number(el('vd106-view').value);el('vd108-msg').textContent='Gerando card…';try{const im=await vd11Image(vd177Asset(n,v),a,v);if(t!==seq||state.avalAluno!==aluno)return;
 if(isDraft&&a.metodo==='dobras'){const f=vd117Fat(a,n);if(f)a.percentual_gordura=Math.round(f*100)/100;}const model=document.createElement('canvas');model.width=360;model.height=650;vd104Draw(model,a,n,v,im);
 const c=el('vd108-card');vd109Card(c,model,a,aluno,v,isDraft);
 const blob=await new Promise(r=>c.toBlob(r,'image/png'));if(!blob)throw Error('Falha ao gerar imagem');if(t!==seq||state.avalAluno!==aluno)return;file=new File([blob],'VDIAS-avaliacao-'+String(a.data||'card').replace(/[^0-9-]/g,'-')+'.png',{type:'image/png'});owner=aluno;c.hidden=false;el('vd108-actions').hidden=false;el('vd108-msg').textContent='Card pronto. Confira os dados antes de compartilhar.';
 }catch(e){if(t===seq)el('vd108-msg').textContent='Não foi possível gerar o card. Tente novamente.';}};
 function valid(){return file&&owner===state.avalAluno;}
 function download(){if(!valid())return;const url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);}
 el('vd108-download').onclick=download;
 el('vd108-share').onclick=async()=>{if(!valid())return;try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'Avaliação física V.DIAS'});}else{download();el('vd108-msg').textContent='Compartilhamento direto indisponível. Anexe a imagem salva no WhatsApp ou e-mail.';}}catch(e){if(e.name!=='AbortError')el('vd108-msg').textContent='Não foi possível compartilhar. Use Salvar imagem.';}};
 el('vd108-print').onclick=()=>{if(!valid())return;const w=window.open('','_blank');if(!w){el('vd108-msg').textContent='Permita pop-ups para imprimir ou salve a imagem.';return;}const img=w.document.createElement('img');w.document.title='Avaliação física V.DIAS';w.document.body.style.cssText='margin:0;text-align:center';img.style.cssText='max-width:100%;max-height:95vh;object-fit:contain';img.onload=()=>{w.focus();w.print();};img.src=el('vd108-card').toDataURL('image/png');w.document.body.appendChild(img);};
})();


window.vdiasPainelPronto = true;

function vd43Aluno(items,meta){
 const host=document.getElementById('evolucao-content'); host.replaceChildren();
 const make=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e;};
 const card=()=>make('div',null,'vd-card');
 const date=x=>{const m=String(x.data||'').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);return m?+m[3]*10000 + +m[2]*100 + +m[1]:0;};
 const rows=items.filter(x=>x.exercicio).slice().sort((a,b)=>date(a)-date(b));
 const stats=card();stats.classList.add('vd43stats');const count=make('button',rows.length+' registros de exercícios','btn-outline-gold');const target=make('button',meta?.meta?meta.percentual+'% da meta semanal':'Meta semanal','btn-outline-gold');stats.append(count,target);host.append(stats);target.onclick=()=>vd83AbrirFrequencia();
 const graph=card();graph.append(make('h3','Evolução de carga'));const select=make('select',null,'vd-select');select.setAttribute('aria-label','Exercício');const names=[...new Set(rows.map(x=>x.exercicio))].sort((a,b)=>a.localeCompare(b,'pt-BR'));names.forEach(n=>select.add(new Option(n,n)));select.hidden=!names.length;graph.append(select);const plot=make('div');graph.append(plot);host.append(graph);
 const history=make('details',null,'vd-card');history.append(make('summary','Histórico de treinos'));const filter=make('select',null,'vd-select');filter.setAttribute('aria-label','Filtrar histórico por exercício');filter.add(new Option('Todos os exercícios',''));names.forEach(n=>filter.add(new Option(n,n)));history.append(filter);const list=make('div');history.append(list);const more=make('button','Ver mais sessões','btn-outline-gold');history.append(more);host.append(history);count.onclick=()=>{history.open=true;history.scrollIntoView({block:'start'});};
 let limit=5;function hist(){list.replaceChildren();const groups=new Map();rows.slice().reverse().filter(x=>!filter.value||x.exercicio===filter.value).forEach(x=>{const k=JSON.stringify([x.data,x.sessao,x.semana]);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x);});[...groups.values()].slice(0,limit).forEach(g=>{const d=make('details',null,'vd43session');const x=g[0];
 const ref=state.evolucaoTarget?.referencia;
 if (ref && x.data===ref.data && Number(x.semana)===Number(ref.semana) && x.sessao===ref.sessao) {
   history.open=true;
   d.open=true;
 }
 d.append(make('summary',(x.data||'Sem data')+' · Treino '+(x.sessao||'—')+' · Semana '+(x.semana||'—')+' ('+g.length+')'));g.forEach(r=>{const line=make('div',null,'vd43line');line.append(make('strong',r.exercicio),make('div',String(r.series||'—')+' séries · '+(r.reps!==''&&r.reps!=null?r.reps+' repetições':r.repsPorSerie?'Reps por série: '+r.repsPorSerie:'Repetições não informadas')+' · '+(r.cargaUltima??r.carga??'—')+' kg'));if(r.cargas){
 const fmt=v=>String(v).replaceAll('//',' + ').replaceAll('/',' / ');
 line.append(make('small','Cargas por série: '+fmt(r.cargas)));
 if(!r.repsPorSerie && /^Isometria · S1 /.test(r.obs||''))line.append(make('small',r.obs));
 if(r.repsPorSerie)line.children[1].textContent=r.series+' séries · '+(/^Isometria · S1 /.test(r.obs||'') && /^0(?:\/0)*$/.test(r.repsPorSerie)?r.obs:'Reps por série: '+fmt(r.repsPorSerie));
}d.append(line);});list.append(d);});more.hidden=groups.size<=limit;if(!groups.size)list.append(make('p','Nenhum registro encontrado.'));}filter.onchange=()=>{limit=5;hist();};more.onclick=()=>{limit+=5;hist();};hist();
 function draw(){plot.replaceChildren();const r=rows.filter(x=>x.exercicio===select.value).map(x=>({data:x.data,c:Number(x.cargaUltima??x.carga)})).filter(x=>Number.isFinite(x.c)&&x.c>=0);if(!r.length){plot.append(make('p','As cargas aparecerão aqui depois do primeiro registro de carga.'));return;}const first=r[0].c,last=r[r.length-1].c;plot.append(make('p','Inicial: '+first+' kg · Atual: '+last+' kg · '+(first>0?((last-first)/first*100).toFixed(1)+'% de variação':'Variação: '+(last-first)+' kg')));const max=Math.max(1,...r.map(x=>x.c));r.slice(-12).forEach(x=>{const line=make('div',null,'evolucao-row');line.append(make('span',x.data,'evolucao-label-col'));const track=make('div',null,'evolucao-bar-track'),bar=make('div',null,'evolucao-bar-fill');bar.style.width=(x.c/max*100)+'%';track.append(bar);line.append(track,make('span',x.c+' kg','evolucao-val-col'));plot.append(line);});plot.append(make('small','Últimos 12 registros · última carga de cada execução. Variação não representa, isoladamente, melhora de desempenho.'));}select.onchange=draw;draw();
 if(history.open) {
   const resumo=history.querySelector('details[open] summary');
   resumo?.focus({preventScroll:true});
   resumo?.scrollIntoView({block:'center'});
 }
}

    function montarPlanoParaImpressao(aluno, lista, semanas) {
      const esc = valor => escapeHtml(String(valor ?? '—'));
      const campos = valores => valores.map(esc).join(' · ');
      const detalhes = item => (item.plano14 || []).map((serie, i) => {
        const etapas = (serie.d || []).map(etapa => etapa.pausa
          ? 'Pausa '+etapa.pausa+' s, '+etapa.r+' repetições'
          : etapa.k+' kg × '+etapa.r);
        return '<li>'+campos(['Série '+(i+1), v14tipos[serie.t], serie.r+' reps', (serie.k ?? '—')+' kg',
          serie.p ? 'Descanso '+serie.p+' s' : '', v14guia(serie), ...etapas].filter(Boolean))+'</li>';
      }).join('');
      return '<h1>V.DIAS · Plano de treino</h1><p>'+esc(aluno.nome || aluno.codigo)+'</p>'+semanas.map(semana =>
        '<section><h2>Semana '+esc(semana)+'</h2>'+vd44Letras(lista,semana).map(sessao =>
          '<h3>Sessão '+esc(vd44LetraExibida(lista,semana,sessao))+'</h3><ol>'+
          lista.filter(item => Number(item.semana)===semana && String(item.sessao).trim().toUpperCase()===sessao).map(item => {
            const tecnica=vdSepararTec(item.obs);
            const orientacao=vdLerOrientacoes(tecnica.texto);
            const notas=[...new Set([orientacao.geral,orientacao.executar,orientacao.dicas,item.dica].filter(Boolean))];
            const series=detalhes(item);
            const resumo=[item.series ? item.series+' séries' : '', item.reps ? item.reps+' reps' : '',
              item.carga != null && item.carga!=='' ? item.carga+' kg' : '', item.descanso ? 'Descanso '+item.descanso : '',
              item.rpe ? 'Esforço alvo '+item.rpe : '', item.metodo || tecnica.nome];
            return '<li><strong>'+esc(item.exercicio)+'</strong><div>'+campos(resumo.filter(Boolean))+'</div>'+
              (series?'<ul>'+series+'</ul>':'')+notas.map(n=>'<div class="vd-print-note">'+esc(n)+'</div>').join('')+'</li>';
          }).join('')+'</ol>').join('')+'</section>').join('');
    }

    function abrirImpressaoPrescricao() {
      const aluno = state.activePrescAluno;
      const lista = state.activePrescList || [];
      const semanas = [...new Set(lista.map(item=>Number(item.semana)).filter(n=>Number.isInteger(n)&&n>0))].sort((a,b)=>a-b);
      if(!aluno || !semanas.length){showToast('Nenhuma semana prescrita para imprimir.','error');return;}
      const atual = Number(prescSemana.value);
      const dialog = document.getElementById('vd-plano-pdf');
      const opcoes = dialog.querySelector('fieldset');
      const modo = dialog.querySelector('select');
      const visualizar = dialog.querySelector('[data-preview]');
      const imprimir = dialog.querySelector('[data-print]');
      const previa = dialog.querySelector('[data-report]');
      modo.options[0].disabled = !semanas.includes(atual);
      modo.value = semanas.includes(atual) ? 'atual' : 'escolher';
      opcoes.innerHTML='<legend>Semanas prescritas</legend>'+semanas.map(n=>'<label><input type="checkbox" value="'+n+'" '+(n===atual?'checked':'')+'> Semana '+n+'</label>').join('');
      const escolhidas=()=>modo.value==='atual'?[atual]:modo.value==='todas'?semanas:
        Array.from(opcoes.querySelectorAll('input:checked'), input=>Number(input.value));
      function atualizar(){
        opcoes.hidden=modo.value!=='escolher';
        visualizar.disabled=!escolhidas().length;
        previa.innerHTML='';
        imprimir.hidden=true;
      }
      modo.onchange=opcoes.onchange=atualizar;
      visualizar.onclick=()=>{
        if(state.activePrescAluno!==aluno || state.activePrescList!==lista){dialog.close();return;}
        previa.innerHTML=montarPlanoParaImpressao(aluno,lista,escolhidas());
        imprimir.hidden=false;
      };
      imprimir.onclick=()=>{
        if(state.activePrescAluno!==aluno || state.activePrescList!==lista || !previa.innerHTML)return;
        const report=document.createElement('article');
        report.id='vd-plano-impressao';
        report.innerHTML=previa.innerHTML;
        document.body.appendChild(report);
        const limpar=()=>{report.remove();window.removeEventListener('afterprint',limpar);};
        window.addEventListener('afterprint',limpar);
        try{window.print();}catch(_){showToast('Impressão indisponível neste navegador.','error');}finally{limpar();}
      };
      atualizar();
      dialog.showModal();
    }
    document.getElementById('vd-abrir-plano-pdf').addEventListener('click', abrirImpressaoPrescricao);


    const vd432Base=new Map(),vd432Revisoes=new Map();
    let vd432Falha=false, vd432Leitura;
    function vd432Limpar(){
      clearTimeout(vd432Leitura);clearTimeout(vd476Timer);
      vd432Base.clear();vd434BaseOp.clear();vd434Linhas.clear();vd433Adotados.clear();vd432Revisoes.clear();vd432Falha=false;
      document.getElementById('vd432-revisar')?.remove();
      document.getElementById('vd432-detalhes')?.remove();
    }
    function vd432Revisar(k,r,motivo){
      if(!r?.timestamp)return;
      const id=k+'-'+r.timestamp+'-'+motivo+'-'+(r.op434||JSON.stringify(r));
      if(vd432Revisoes.has(id))return;
      vd432Revisoes.set(id,{k,r,motivo});
      const alvo=document.getElementById('vd4-sync-status');
      if(!alvo)return;
      let b=document.getElementById('vd432-revisar');
      if(!b){
        b=document.createElement('button');b.type='button';b.id='vd432-revisar';b.className='ag-muted';
        alvo.after(b);
        b.onclick=()=>{
          const d=document.createElement('dialog');d.id='vd432-detalhes';
          d.style.cssText='max-width:90vw;max-height:75vh;overflow:auto;background:#171717;color:white;border-radius:14px;overflow-wrap:anywhere';
          const sair=document.createElement('button');sair.textContent='Fechar';sair.onclick=()=>d.close();d.append(sair);
          const h=document.createElement('p');h.textContent='Somente consulta. Estas cópias não são lançadas automaticamente.';d.append(h);
          for(const {k,r,motivo} of vd432Revisoes.values()){
            const p=document.createElement('p');
            const it=state.prescricao.find(x=>chaveExercicio(x)===k || x.opcoesAlternativas?.some(a=>x.posicao+'_'+a.id===k));
            p.textContent=[r.data,it?.exercicio||k,motivo,'Séries marcadas '+(r.series||0),r.feito?'Marcado como feito':'Em andamento','Campos na ordem da ficha',...(r.valores||[]).map(x=>x||'—')].join(' · ');
            d.append(p);
          }
          d.onclose=()=>d.remove();document.body.append(d);d.showModal();
        };
      }
      b.textContent='Consultar cópias anteriores ou em conflito ('+vd432Revisoes.size+')';
    }
    function vd432Arquivar(k,r,motivo){
      if(!r)return;
      vd432Revisar(k,r,motivo);
      const id434=k+'-'+r.timestamp+'-'+motivo+'-'+(r.op434||vd434Id());
      vd4Gravar(vd4Chave('revisao432',id434),{k,r,motivo,id434});
    }
    function vd432Antigo(r){
      return r && (r.data!==getTodayFormatted() || r.timestamp<vd432Agora()-86400000 || r.timestamp>vd432Agora()+120000);
    }
    function vd432TentarLeitura(sessao,n=0){
      clearTimeout(vd432Leitura);
      vd432Leitura=setTimeout(async()=>{
        if(vd4Sessao!==sessao||!vd432Falha)return;
        try{
          const resp=await api({action:'vd4Retomar',tokenAluno:sessao.token,_vdBackground:true});
          if(vd4Sessao!==sessao)return;
          if(!resp?.ok || resp.rascunhos429Erro)throw Error();
          vd432Falha=false;
          if(!vd4EdicoesDaVisita.size && !vd476Pendentes.size && !salvando){
            vd477Retomar(resp.rascunhos476,resp.confirmados480);renderAlunoExercicios();atualizarProgressoSessao();
            vd4Status('Consulta à nuvem restabelecida.');
          }else{
            for(const x of resp.rascunhos476||[])vd432Arquivar(x.k,x.r,'Cópia online');
            vd476Enviar();
          }
        }catch(_){if(vd4Sessao===sessao && n<4)vd432TentarLeitura(sessao,n+1);}
      },Math.min(60000,3000*2**n));
    }
    const vd476Pendentes = new Map();
    let vd476Timer, vd476Enviando = false;
    var vd476TokenInvalido = '';
    function vd476Assinatura(it) {
      return JSON.stringify([it.semana,it.sessao,it.exercicio,it.series,it.reps,it.carga,it.revisao14,it.obs]);
    }

    function vd476Agendar(card, r) {
      if (!vd4Sessao?.token || vd4Sessao.espelho || !state.prescricao) return;
      const k = card.dataset.chave;
      const original = state.prescricao.find(it => chaveExercicio(it)===k ||
        it.opcoesAlternativas?.some(a=>it.posicao+'_'+a.id===k));
      if (!original) return;
      const it = vd4ExercicioAtivo(original);
      if (chaveExercicio(it)!==k) return;
      const dia = r?.data || vd481Data(original);
      if(r)vd481Atividade(original,dia,r.timestamp);
      const item = {k, dia, ts:r?.timestamp || Math.max(vd432Agora(),vd432Piso(k)+1), base432:vd432Base.get(k)||0, baseOp434:vd434BaseOp.get(k)||'', op434:r?.op434||vd434Id(), r, assinatura:vd476Assinatura(it),
        alternativa:it.alternativa || '', semana:String(it.semana), sessao:it.sessao};
      const anterior=vd476Pendentes.get(k);
      if(anterior && !r)item.ts=Math.max(item.ts,anterior.ts+1);
      if(anterior?.op434 && anterior.op434!==item.op434){
        item.linha434=[anterior.op434,...(anterior.linha434||vd434Linhas.get(anterior.op434)||[])].slice(0,16);
        vd434Linhas.set(item.op434,item.linha434);
        vd434Linhas.delete(anterior.op434);
      }
      vd476Pendentes.set(k,item);
      vd4Gravar(vd4Chave('copia477',k),item);
      clearTimeout(vd476Timer);
      if(vd432Falha){vd4Status('Cópia online indisponível. Mantenha esta aba aberta.',true);return;}
      if(vd476TokenInvalido===vd4Sessao.token){vd4Status('Entre novamente nesta aba para enviar o treino.',true);return;}
      vd4Status("Sincronizando cópia do treino…");
      vd476Timer=setTimeout(vd476Enviar, r?.feito || vd4BloqueioArmazenamento ? 100 : 500);
    }

    async function vd476Enviar() {
      const sessao=vd4Sessao;
      if (vd476Enviando || !sessao?.token || sessao.espelho || !vd476Pendentes.size || navigator.onLine===false) return;
      if(vd432Falha){vd432TentarLeitura(sessao);return;}
      if (vd476TokenInvalido === sessao.token) return;
      // Aferir antes de interpretar vencimentos. Falha da consulta não pode apagar pendências.
      const horaOk=!vd434RelogioMudou() || await vd434ConferirHora();
      if(vd4Sessao!==sessao || vd476Enviando)return;
      for(const [k,item] of vd476Pendentes){
        if(horaOk && item.ts<vd432Agora()-604800000){
          vd432Arquivar(k,item.r,'Horário da cópia fora do prazo');
          vd476Pendentes.delete(k);continue;
        }
        if(horaOk && item.ts>vd432Agora()+120000 && item.dia===getTodayFormatted()){
          // A operação original fica arquivada; a nova usa o relógio aferido e a mesma base.
          const ts=Math.max(vd432Agora(),vd432Piso(k)+1),op=vd434Id();
          vd432Arquivar(k,item.r,'Horário original ajustado');
          const novo={...item,ts,op434:op,r:item.r?{...item.r,timestamp:ts,op434:op}:null};
          const chave=vd4Chave('copia477',k),ras=vd4Chave('rascunho',k);
          if(vd434IgualOp(vd4Ler(chave),item))vd4Gravar(chave,novo);
          if(item.r && vd4Ler(ras)?.op434===item.op434){vd4Gravar(ras,novo.r);vd4EdicoesDaVisita.set(ras,novo.r);}
          vd476Pendentes.set(k,novo);
        }
      }
      const itens=[...vd476Pendentes.values()].slice(0,50);
      if (!itens.length) return;
      vd476Enviando=true;
      let espera=1000, parar=false, ignorados=0;
      try {
        const resp=await api({action:'vd476Rascunho',tokenAluno:sessao.token,codigo:state.aluno.codigo,itens,_vdBackground:true});
        if(vd4Sessao!==sessao)return;
        if (resp && resp.ok === false && /Sessão do aluno inválida|Sessão expirada/.test(resp.erro || '')) {
          // Sessão encerrada: insistir a cada 5 s com o mesmo token nunca vai funcionar. O preenchimento continua neste aparelho.
          parar=true; vd476TokenInvalido=sessao.token;
          if(vd4Sessao===sessao) vd4Status('Sua sessão terminou. Entre novamente para guardar a cópia online; o que você preencheu continua neste aparelho.',true);
          vd4DiagEnviar('sessao_invalida','copia_online');
          if(vd4Sessao===sessao && !salvando){
            if(vd4Ler(VD4_SESSAO)?.token===sessao.token)vd4Gravar(VD4_SESSAO,null);
            vd4LimparTela();navigateTo('screen-aluno-login');
            vd4ErroLogin('Sessão encerrada. Entre com o mesmo código nesta aba para retomar o treino. Não feche a página.');
          }
          return;
        }
        if(!resp?.ok || !Array.isArray(resp.resultados)) throw Error();
        if(vd4Sessao!==sessao)return;
        for(const item of itens){
          const ack=resp.resultados.find(x=>x.k===item.k && x.ts===item.ts && (x.op434||'')===(item.op434||''));
          const atual=vd476Pendentes.get(item.k);
          if(!atual)continue;
          if(ack?.ok && ['gravado','identico'].includes(ack.estado)){
            vd433Adotados.delete(item.op434);vd434Linhas.delete(item.op434);
            vd432Base.set(item.k,item.ts);
            if(item.op434)vd434BaseOp.set(item.k,item.op434);else vd434BaseOp.delete(item.k);
            if(atual!==item){
              atual.base432=item.ts;atual.baseOp434=item.op434||'';
              const chave=vd4Chave('copia477',item.k);
              if(vd434IgualOp(vd4Ler(chave),atual))vd4Gravar(chave,atual);
              continue;
            }
          }else{
            if(!ack?.erro){espera=15000;continue;}
            // Só adota uma versão que seja comprovadamente antecessora desta edição,
            // criada nesta execução da página. Mesmo aparelho/horário não é prova.
            if(ack.erro==='conflito' && ack.opAtual434 && Number.isSafeInteger(ack.versao) &&
               atual.ts>ack.versao && (atual.linha434||vd434Linhas.get(atual.op434)||[]).includes(ack.opAtual434) &&
               (vd433Adotados.get(atual.op434)||0)<3){
              vd433Adotados.set(atual.op434,(vd433Adotados.get(atual.op434)||0)+1);
              vd432Base.set(item.k,ack.versao);vd434BaseOp.set(item.k,ack.opAtual434);
              atual.base432=ack.versao;atual.baseOp434=ack.opAtual434;
              const chave=vd4Chave('copia477',item.k);
              if(vd434IgualOp(vd4Ler(chave),atual))vd4Gravar(chave,atual);
              espera=300;continue;
            }
            ignorados++;
            vd432Arquivar(item.k,item.r,ack.erro==='finalizado'?'Já finalizado':'Envio não confirmado');
            if(atual===item){
              vd476Pendentes.delete(item.k);
              const chave=vd4Chave('copia477',item.k);
              if(vd434IgualOp(vd4Ler(chave),item))vd4Gravar(chave,{...item,rejeitado432:true});
            }
            continue;
          }
          vd476Pendentes.delete(item.k);
          const chave=vd4Chave('copia477',item.k);
          if(vd434IgualOp(vd4Ler(chave),item))vd4Gravar(chave,null);
        }
        const aviso=document.getElementById('vd4-sync-status');
        if(!vd476Pendentes.size) vd4Status((ignorados || vd432Revisoes.size) ?
          'Envio não confirmado. Confira as cópias antes de continuar.' :
          'Cópia do treino confirmada na nuvem', !!(ignorados || vd432Revisoes.size));
        else vd4Status('Cópia online pendente. Mantenha o app aberto.',true);
      } catch (_) {
        espera=5000;
        if(vd4Sessao===sessao && !salvando) vd4Status('Cópia online pendente. Mantenha o app aberto.',true);
      } finally {
        vd476Enviando=false;
        if(vd476Pendentes.size && (!parar || sessao!==vd4Sessao)) vd476Timer=setTimeout(vd476Enviar,espera);
      }
    }

    function vd476Recuperar(itens,limites=new Map()) {
      if(!Array.isArray(itens) || !vd4Sessao?.token) return;
      const dia=getTodayFormatted();
      let ultimo;
      for(const item of itens){
        if(vd432Antigo(item.r)){vd432Arquivar(item.k,item.r,'Outra data ou horário');continue;}
        if(vd476Pendentes.get(item.k)?.ts>item.ts)continue;
        const original=state.prescricao.find(it=>chaveExercicio(it)===item.k ||
          it.opcoesAlternativas?.some(a=>it.posicao+'_'+a.id===item.k));
        if(!original){if(item.r)vd432Arquivar(item.k,item.r,'Prescrição alterada');continue;}
        if(item.ts <= (limites.get(item.k)||0) || (!limites.has(item.k) && vd4RegistroDia(original,item.dia))){
          if(item.op434 && item.r)vd432Arquivar(item.k,item.r,'Cópia online anterior à confirmação');continue;
        }
        const alternativa=item.alternativa && original.opcoesAlternativas?.find(a=>a.id===item.alternativa && a.disponivel);
        if(item.alternativa && !alternativa)continue;
        const it=alternativa?{...original,...alternativa,alternativa:alternativa.id}:original;
        if(chaveExercicio(it)!==item.k || vd476Assinatura(it)!==item.assinatura){
          vd4Gravar(vd4Chave("anterior14",item.k+"-"+item.ts),item.r);
          continue;
        }
        const chave=vd4Chave('rascunho',item.k);
        const local=vd4Ler(chave);
        if(local && local.timestamp>=item.ts){
          if(local.timestamp===item.ts && !ultimo)ultimo=item;
          if(item.r && local.op434!==item.op434 && !vd4MesmoPreenchimento(local,item.r))vd432Arquivar(item.k,item.r,'Outra cópia online');
          continue;
        }
        if(vd4Fila(vd4Sessao.owner,true).some(x=>x.dados.chaveCard===item.k))continue;
        if(!item.r){
          if(local) {
            vd4Gravar(chave,null);
            vd4EdicoesDaVisita.delete(chave);
            vd482ReavaliarData(original);
          }
          continue;
        }
        const escolha=vd4Selecao(original);
        if(escolha && escolha!==item.alternativa)continue;
        if(alternativa && !escolha){
          if(vd4Ler(vd4Chave('rascunho',chaveExercicio(original))))continue;
          vd4Gravar(vd4Chave('escolha',original.posicao),{id:alternativa.id});
        }
        if(local && local.op434 && local.op434!==item.op434 && !vd4MesmoPreenchimento(local,item.r))vd432Arquivar(item.k,local,'Cópia local anterior');
        vd4Gravar(chave,item.r);
        if(vd4Ler(chave)?.timestamp===item.ts){
          vd481Atividade(original,item.dia,item.ts);
          if(!ultimo || item.ts>ultimo.ts)ultimo=item;
        }
      }
      if(ultimo && !vd4Ler(vd4Chave('nav')))vd4Gravar(vd4Chave('nav'),{
        semana:String(ultimo.semana),sessao:ultimo.sessao,aba:'vd83-treinos',tela:'screen-aluno-plano',scroll:0});
    }
    function vd477Retomar(itens,confirmados=[]) {
      if(!vd4Sessao?.token || vd4Sessao.espelho)return;
      const dia=getTodayFormatted();
      const online=new Map((itens||[]).map(item=>[item.k,item]));
      for(const c of confirmados)vd432Base.set(c.k,c.ts);
      const opsConfirmadas=new Map(confirmados.map(c=>[c.k,c.op434||'']));
      for(const x of online.values()){vd432Base.set(x.k,x.ts);if(x.op434)vd434BaseOp.set(x.k,x.op434);}
      for(const key of vd4ChavesArm().filter(k=>k.startsWith(vd4Chave('revisao432')))){
        const x=vd4Ler(key);
        if(x?.r?.timestamp>=vd432Agora()-604800000)vd432Revisar(x.k,x.r,x.motivo);
        else vd4Gravar(key,null);
      }
      const limites=new Map(confirmados.map(c=>[c.k,c.ts]));
      const fila=new Set(vd4Fila(vd4Sessao.owner,true).map(x=>x.dados.chaveCard));
      const ativos=new Map();
      const locais=[];
      for(const original of state.prescricao){
        const grupo=JSON.stringify([original.semana,original.sessao]);
        const chaves=[chaveExercicio(original),...(original.opcoesAlternativas||[]).map(a=>original.posicao+'_'+a.id)];
        for(const k of chaves){
          const chave=vd4Chave('rascunho',k);
          const local=vd4Ler(chave);
          if(!local)continue;
          if(vd432Antigo(local)){
            if(local.timestamp>=vd432Agora()-604800000)vd432Arquivar(k,local,'Outra data ou horário');
            else vd4Gravar(vd4Chave('anterior14',k+'-'+local.timestamp),local);
            vd4Gravar(chave,null);continue;
          }
          if(fila.has(k))continue;
          const confirmado=limites.has(k) ? local.timestamp<=limites.get(k) :
            !!vd4RegistroDia(original,local.data);
          if(!confirmado)vd481Atividade(original,local.data,local.timestamp);
          if(!confirmado)ativos.set(grupo,Math.max(ativos.get(grupo)||0,local.timestamp));
          locais.push({chave,local,grupo,confirmado,k});
        }
      }
      for(const {chave,local,grupo,confirmado,k} of locais){
        if(!confirmado && ativos.get(grupo)>=vd432Agora()-604800000)continue;
        if(vd432Falha || vd4Ler(chave)?.timestamp!==local.timestamp)continue;
        if(local.op434 && local.op434!==opsConfirmadas.get(k))vd432Arquivar(k,local,'Cópia local anterior à confirmação');
        else if(!limites.has(k) && !vd4Gravar(vd4Chave('anterior14',k+'-'+local.timestamp),local))continue;
        vd4Gravar(chave,null);
      }
      for(const original of state.prescricao){
        const it=vd4ExercicioAtivo(original);
        const k=chaveExercicio(it);
        const chave=vd4Chave('copia477',k);
        const item=vd4Ler(chave);
        if(!item)continue;
        if(item.rejeitado432){
          if(item.ts>=vd432Agora()-604800000)vd432Revisar(k,item.r,'Envio não confirmado');
          else vd4Gravar(chave,null);
          continue;
        }
        if(vd432Antigo(item.r)){
          if(item.ts>=vd432Agora()-604800000)vd432Arquivar(k,item.r,'Outra data ou horário');
          vd4Gravar(chave,null);continue;
        }
        const remoto=online.get(k);
        if(!vd432Falha && ((limites.has(k)?item.ts<=limites.get(k):vd4RegistroDia(original,item.dia)) || remoto?.ts>=item.ts)){
          if(item.r && !(remoto?.ts===item.ts && remoto.r && vd4MesmoPreenchimento(item.r,remoto.r)))vd432Arquivar(k,item.r,'Cópia local não aplicada');
          vd4Gravar(chave,null);continue;
        }
        if(item.assinatura!==vd476Assinatura(it)){vd4Gravar(vd4Chave("anterior14",k+"-"+item.ts),item.r);continue;}
        if(item.ts<vd432Agora()-604800000 || item.k!==k){
          vd4Gravar(chave,null);
          continue;
        }
        if(item.base432===undefined)item.base432=0;
        vd476Pendentes.set(k,item);
      }
      const reservas=[...vd476Pendentes.values()].filter(x=>x.r && x.ts>(vd4Ler(vd4Chave('rascunho',x.k))?.timestamp||0));
      if(reservas.length)vd476Recuperar(reservas,limites);
      vd476Recuperar(itens,limites);
      if(vd476Pendentes.size && !vd432Falha)vd476Timer=setTimeout(vd476Enviar,800);
    }

// V.DIAS R4.8.39: 2D atlas, geometry estimates and measured final silhouettes.
const VD39_TYPES=['magro','medio','sobrepeso','obeso','atletico','fisiculturista'];
const VD39_KEYS=['circ_pescoco','circ_ombros','circ_torax','circ_cintura','circ_abdomen','circ_quadril','circ_braco_dir','circ_braco_esq','circ_antebraco_dir','circ_antebraco_esq','circ_coxa_dir','circ_coxa_esq','circ_panturrilha_dir','circ_panturrilha_esq'];
const VD39_LABELS=['Pescoço','Ombros','Tórax','Cintura','Abdômen','Quadril','Braço D','Braço E','Antebraço D','Antebraço E','Coxa D','Coxa E','Panturrilha D','Panturrilha E'];
const VD39_POST=[['cabeca','Cabeça anteriorizada',0,3],['toracica','Coluna torácica',-1,3],['lombar','Coluna lombar',-1,3],['pelve','Pelve (inclinação sagital)',-1,3],['ombros','Ombros protrusos',0,3],['ombroLado','Ombro mais alto','side'],['ombroGrau','Grau do ombro',0,3],['pelveLado','Pelve mais alta','side'],['pelveGrau','Grau da pelve',0,3],['cabecaLado','Cabeça inclinada','side'],['cabecaGrau','Grau da inclinação',0,3],['escolioseRegiao','Região da escoliose','region'],['escolioseLado','Convexidade da escoliose','side'],['escolioseGrau','Grau da escoliose',0,3],['joelhos','Joelhos (− varo / + valgo)',-3,3],['guias','Exibir linhas de referência','bool']];
function vd39Postura(p){
 if(typeof p==='string'){try{p=JSON.parse(p)}catch(_){p={}}}
 p=p&&typeof p==='object'&&!Array.isArray(p)?p:{};const o={};
 for(const [k,l,min,max] of VD39_POST){const x=p[k];o[k]=min==='side'?(['D','E'].includes(x)?x:''):min==='region'?(['T','L'].includes(x)?x:''):min==='bool'?x!==false:Number.isInteger(Number(x))&&x!==''&&x!=null&&Number(x)>=min&&Number(x)<=max?Number(x):0;}
 for(const k of ['ombro','pelve','cabeca','escoliose'])if(!o[k+'Lado']||(k==='escoliose'&&!o.escolioseRegiao))o[k+'Grau']=0;
 return o;
}
const vd39N=x=>{const n=Number(String(x??'').replace(',','.'));return Number.isFinite(n)&&n>0?n:0;};
const vd39Clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const vd39Smooth=x=>{x=vd39Clamp(x,0,1);return x*x*(3-2*x);};
const vd39Gauss=(t,c,w)=>Math.exp(-.5*((t-c)/w)**2);
function vd39Ellipse(width,depth){const a=width/2,b=depth/2;if(!(a>0&&b>0))return 0;const h=((a-b)/(a+b))**2;return Math.PI*(a+b)*(1+3*h/(10+Math.sqrt(4-3*h)));}
function vd39Axes(c,q){q=vd39Clamp(q,.45,1.5);const w=c/vd39Ellipse(1,q);return [w,w*q];}
// Reference values are nominal atlas labels, later complemented with pixel-calibrated widths.
const VD39_REFS={
 M:[[9,2,177,34,105,89,72,74,90,27,25,47,33],[19,2,175,39,116,101,87,91,100,31,27,52,37],[26,2,175,41,123,110,100,107,109,35,29,59,40],[34,2,175,46,136,124,119,132,126,39,32,70,45],[10,4,178,41,130,112,82,85,100,38,31,62,40],[6,5,178,45,145,127,88,92,110,46,35,72,45]],
 F:[[18,2,165,30,93,83,66,70,91,25,22,48,32],[28,2,165,33,102,94,76,82,103,28,24,57,36],[35,2,165,35,110,103,91,102,116,33,27,65,40],[43,2,165,40,123,118,113,126,135,39,30,76,45],[18,4,165,34,110,95,70,75,99,33,27,60,37],[14,5,165,37,121,105,75,80,105,39,30,67,41]]
};
function vd39Rank(av,sex,fat){
 const refs=VD39_REFS[sex?'F':'M'],h=vd39N(av.altura)|| (sex?165:175),p=vd39N(av.porte_muscular)||2;
 const values=VD39_KEYS.map(k=>vd39N(av[k]));const targetFat=fat|| (sex?27:19);
 const quot=(a,b)=>a&&b?a/b:0,avg=(a,b)=>a&&b?(a+b)/2:a||b;
 const target=[quot(values[3],values[5]),quot(values[2],values[3]),quot(avg(values[6],values[7]),h),quot(avg(values[10],values[11]),h)];
 return refs.map((r,j)=>{const ro=[r[6]/r[8],r[5]/r[6],r[9]/r[2],r[11]/r[2]];
 let score=((r[0]-targetFat)/11)**2+((r[1]-p)/(av.porte_muscular?1.5:2.8))**2;
 target.forEach((t,k)=>{if(t)score+=((t-ro[k])/[.13,.18,.04,.055][k])**2*.4;});return {type:VD39_TYPES[j],score};}).sort((a,b)=>a.score-b.score);
}
function vd39Model(av,sex,meta,other,weight,fat){
 const h=vd39N(av.altura)|| (sex?165:175),p=vd39N(av.peso),bmi=p/(h/100)**2,base=meta.height||h;
 const ratio= p?vd39Clamp(Math.sqrt(bmi/(meta.bmi|| (sex?24:25))),.72,1.4):1;
 const waist=vd39N(av.circ_cintura),ab=vd39N(av.circ_abdomen),fold=vd39N(av.dobra_abdominal),manual=vd39N(av.projecao_abdominal);
 return VD39_KEYS.map((k,i)=>{
  const m=meta.regions[i],n=vd39N(av[k]),c=n||m.circ*(h/base)*ratio;
  let q=m.depth/m.width;
  if(other&&other.regions[i])q=q*(1-weight)+(other.regions[i].depth/other.regions[i].width)*weight;
  if(i===4){const rel=waist&&ab?vd39Clamp((ab/waist-1.06)*.55,-.12,.18):0;const add=manual?vd39Clamp((manual-3)*.065,-.13,.13):vd39Clamp(rel+(fold?(fold-25)*.001:0)+(fat?(fat-(sex?27:19))*.002:0),-.15,.22);q+=add;}
  const [w,d]=vd39Axes(c,q);return {key:k,label:VD39_LABELS[i],given:n||null,circ:c,width:w,depth:d,estimated:!n};
 });
}
function vd39Interpolate(points,t){if(t<=points[0][0])return points[0][1];for(let j=1;j<points.length;j++){if(t<=points[j][0]){const a=points[j-1],b=points[j],k=vd39Smooth((t-a[0])/(b[0]-a[0]));return a[1]*(1-k)+b[1]*k;}}return points[points.length-1][1];}
function vd39PostTransform(x,y,h,w,v,p){
 const t=y/h,xx=(x-w/2)/h,side=v===1||v===3,sign=v===3?-1:1,G=(a,b)=>vd39Gauss(t,a,b);let dx=0,dy=0;
 // Fixed feet, local gentle displacements. Inputs are trainer selections, not diagnoses.
 if(side){dx=sign*h*(p.cabeca*.012*G(.09,.08)+p.toracica*.012*(G(.20,.085)-.75*G(.29,.075))+p.lombar*.012*(G(.40,.07)-.5*G(.32,.065))+p.pelve*.008*G(.48,.09)+p.ombros*.007*G(.22,.06));}
 else{
  const direction=k=>p[k+'Lado']==='D'?(v===0?-1:1):p[k+'Lado']==='E'?(v===0?1:-1):0;
  dy=h*xx*(-direction('ombro')*Math.tan(p.ombroGrau*4*Math.PI/180)*G(.20,.075)-direction('pelve')*Math.tan(p.pelveGrau*2.5*Math.PI/180)*G(.48,.065)-direction('cabeca')*Math.tan(p.cabecaGrau*5*Math.PI/180)*G(.075,.07));
  dx=h*direction('escoliose')*p.escolioseGrau*.007*G(p.escolioseRegiao==='L'?.39:.27,.08);
  dx+=-Math.sign(xx)*p.joelhos*h*.009*G(.69,.09)*vd39Clamp(Math.abs(xx)/.035,0,1);
 }
 const taper=1-vd39Smooth((t-.84)/.13);return [x+dx*taper,y+dy*taper];
}
function vd39Triangle(ctx,im,a,b,c,A,B,C){
 const den=a[0]*(b[1]-c[1])+b[0]*(c[1]-a[1])+c[0]*(a[1]-b[1]);if(Math.abs(den)<1e-6)return;
 const coeff=k=>[(A[k]*(b[1]-c[1])+B[k]*(c[1]-a[1])+C[k]*(a[1]-b[1]))/den,(A[k]*(c[0]-b[0])+B[k]*(a[0]-c[0])+C[k]*(b[0]-a[0]))/den,(A[k]*(b[0]*c[1]-c[0]*b[1])+B[k]*(c[0]*a[1]-a[0]*c[1])+C[k]*(a[0]*b[1]-b[0]*a[1]))/den];
 const X=coeff(0),Y=coeff(1);
 const mid=[(A[0]+B[0]+C[0])/3,(A[1]+B[1]+C[1])/3],expand=p=>{const l=Math.hypot(p[0]-mid[0],p[1]-mid[1])||1;return [p[0]+(p[0]-mid[0])*2.0/l,p[1]+(p[1]-mid[1])*2.0/l];};ctx.save();ctx.beginPath();ctx.moveTo(...expand(A));ctx.lineTo(...expand(B));ctx.lineTo(...expand(C));ctx.closePath();ctx.clip();ctx.transform(X[0],Y[0],X[1],Y[1],X[2],Y[2]);ctx.drawImage(im,0,0);ctx.restore();
}
function vd39Canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function vd39Map(k,x){for(let i=1;i<k.length;i++)if(x<=k[i][0]){const a=k[i-1],b=k[i];return a[1]+(b[1]-a[1])*(x-a[0])/Math.max(.00001,b[0]-a[0]);}return k[k.length-1][1];}
function vd39Normalize(k){k.sort((a,b)=>a[0]-b[0]);let o=k.filter((p,i)=>!i||p[0]-k[i-1][0]>.001);o[0]=[0,0];o[o.length-1]=[1,1];for(let i=1;i<o.length-1;i++){const dx=o[i][0]-o[i-1][0];o[i][1]=vd39Clamp(o[i][1],o[i-1][1]+dx*.12,1-(1-o[i][0])*.12);}return o;}
function vd39Warp(meta,im,model,v,W,H,h,scale,post){
 const c=vd39Canvas(W,H),ctx=c.getContext('2d'),view=meta.views[v],side=v%2===1,dh=h*650/630,dw=480*meta.height/630*scale,x0=(W-dw)/2,y0=H-10-h-dh*10/650;
 const groups=new Map(),targets=[];
 for(let i=0;i<14;i++){
  const r=view.regions[i];if(!r.visible)continue;
  const a=r.x0,b=r.x1;if(b-a<.004)continue;
  const width=vd39Clamp((side?model[i].depth:model[i].width)*scale/dw,(b-a)*.72,(b-a)*1.38);
  const center=(a+b)/2;let l=center-width/2,rr=center+width/2;
  // Side abdomen grows predominantly anteriorly, not into the back.
  if(side&&i===4){const d=width-(b-a);l=a-(v===1?.22:.78)*d;rr=l+width;}
  if(!groups.has(r.y))groups.set(r.y,[]);groups.get(r.y).push({a,b,l,rr,i,r}); 
 }
 const anchors=[[0,[[0,0],[1,1]]],[.105,[[0,0],[1,1]]]];
 for(const [y,g] of groups){
  g.sort((a,b)=>a.a-b.a);for(let j=1;j<g.length;j++){const p=g[j-1],q=g[j];if(q.l<p.rr+.008){const d=p.rr+.008-q.l;q.l+=d;q.rr+=d;}}
  const pins=[];if(g.some(o=>o.i===5)&&!side){const o=g.find(o=>o.i===5);const left=Math.max(0,o.a-.065),right=Math.min(1,o.b+.065);pins.push([left,Math.min(left,o.l-.025)],[right,Math.max(right,o.rr+.025)]);}const k=vd39Normalize([[0,0],...g.flatMap(o=>[[o.a,o.l],[o.b,o.rr]]),...pins,[1,1]]);
  anchors.push([y,k]);for(const o of g)targets.push({...o,y,k});
 }
 anchors.push([.91,[[0,0],[1,1]]],[1,[[0,0],[1,1]]]);anchors.sort((a,b)=>a[0]-b[0]);
 const xs=[...new Set([...Array.from({length:21},(_,i)=>i/20),...anchors.flatMap(a=>a[1].map(k=>k[0]))])].sort((a,b)=>a-b);
 const ys=[...new Set([...Array.from({length:66},(_,i)=>i/65),...anchors.map(a=>a[0])])].sort((a,b)=>a-b);
 function map(x,y){let j=1;while(j<anchors.length-1&&anchors[j][0]<y)j++;const a=anchors[j-1],b=anchors[j],t=vd39Smooth((y-a[0])/(b[0]-a[0]));return vd39Map(a[1],x)*(1-t)+vd39Map(b[1],x)*t;}
 function pt(x,y){let p=vd39PostTransform(x0+map(x,y)*dw,y*dh,dh,W,v,post);return [p[0],p[1]+y0];}
 ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 // Warp using strip mapping for neutral pose; triangles for posture.
 const posed=VD39_POST.some(([k,,min])=>typeof min==='number'&&post[k]!==0);
 const px0=(x,y)=>x0+map(x,y)*dw;
 for(let row=Math.max(0,Math.round(y0));row<Math.min(H,Math.round(y0+dh));row+=2){const end=Math.min(row+2,Math.round(y0+dh),H),a=vd39Clamp((row-y0)/dh,0,1),b=vd39Clamp((end-y0)/dh,0,1),mid=(a+b)/2;if(b<=a)continue;for(let i=0;i<xs.length-1;i++){const l=xs[i],r=xs[i+1],px=Math.round(px0(l,mid)),qx=Math.round(px0(r,mid));if(qx<=px)continue;ctx.drawImage(im,l*im.width,a*im.height,(r-l)*im.width,(b-a)*im.height,px,row,qx-px,end-row);}}
 if(posed){const neutral=vd39Canvas(W,H);neutral.getContext('2d').drawImage(c,0,0);ctx.fillRect(0,0,W,H);
 const transform=(x,y)=>{const p=vd39PostTransform(x,y-y0,dh,W,v,post);return [p[0],p[1]+y0];};
 const nx=12,ny=28;for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=[i*W/nx,j*H/ny],b=[(i+1)*W/nx,j*H/ny],d=[i*W/nx,(j+1)*H/ny],e=[(i+1)*W/nx,(j+1)*H/ny];const A=transform(...a),B=transform(...b),D=transform(...d),E=transform(...e);vd39Triangle(ctx,neutral,a,b,d,A,B,D);vd39Triangle(ctx,neutral,b,e,d,B,E,D);}}

 return {c,targets,pt,posed,y0,dh,scale};
}
function vd39Measure(c,model,warp,v){
 const {width:W,height:H}=c,ctx=c.getContext('2d'),pixels=ctx.getImageData(0,0,W,H).data,side=v%2===1;
 const light=(x,y,threshold)=>{x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=W||y>=H)return false;const k=(y*W+x)*4;return Math.max(pixels[k],pixels[k+1],pixels[k+2])>threshold;};
 return model.map((m,i)=>{const target=warp.targets.find(t=>t.i===i),expected=side?m.depth:m.width;let actual=null;
 if(target&&target.r.visible){const A=warp.pt(target.a,target.y),B=warp.pt(target.b,target.y),len=Math.hypot(B[0]-A[0],B[1]-A[1]),dx=(B[0]-A[0])/len,dy=(B[1]-A[1])/len,cx=(A[0]+B[0])/2,cy=(A[1]+B[1])/2;
 const threshold=i===2||i===4||i===5?5:18;if(i===5&&len>1){
 // Descontinuidades curtas na roupa escura. Exigir bordas visíveis dos dois lados.
 const scan=sign=>{let last=-1,gap=0,count=0;
 for(let j=0;j<W;j++){const x=cx+sign*dx*j,y=cy+sign*dy*j;
 if(x<0||x>=W||y<0||y>=H)return null;
 if(light(x,y,threshold)){last=j;gap=0;count++;}else if(++gap>3)break;}
 return count>=5?last:null;};
 const lo=scan(-1),hi=scan(1);if(lo!==null&&hi!==null)actual=(lo+hi+1)/warp.scale;
 }else if(len>1&&light(cx,cy,threshold)){let l=0,r=0;while(l<W&&light(cx-dx*l,cy-dy*l,threshold))l++;while(r<W&&light(cx+dx*r,cy+dy*r,threshold))r++;if(l<W&&r<W)actual=(l+r-1)/warp.scale;}}
 return {...m,expected,actual,error:actual===null?null:(actual/expected-1)*100};});
}
const vd39RenderLRU=new Map();
function vd39Render(canvas,av,sex,v,pack,ref){
 const h=vd39N(av.altura)>=100&&vd39N(av.altura)<=250?vd39N(av.altura):(sex?165:175),scale=Math.min((canvas.height-24)/Math.max(h,ref||h),(canvas.width-16)/Math.max(108,Math.max(h,ref||h)*.59)),p=vd39Postura(av.postura),fat=pack.fat;
 const key=JSON.stringify([43,sex,pack.meta.sex,pack.geometry?.type,av.corpo_base,canvas.width,canvas.height,v,h,ref,pack.meta.type,pack.other?.type,pack.weight,VD39_KEYS.map(k=>av[k]),av.peso,fat,av.dobra_abdominal,av.projecao_abdominal,p]);
 const ctx=canvas.getContext('2d');if(vd39RenderLRU.has(key)){const z=vd39RenderLRU.get(key);vd39RenderLRU.delete(key);vd39RenderLRU.set(key,z);ctx.drawImage(z.c,0,0);return z.report;}
 const model=vd39Model(av,sex,pack.geometry||pack.meta,pack.other,pack.weight,fat);
 const w=vd39Warp(pack.meta,pack.im,model,v,canvas.width,canvas.height,h*scale,scale,p);
 ctx.drawImage(w.c,0,0);
 const rows=vd39Measure(canvas,model,w,v);
 if(typeof vd43Geometry==='function'){const geo=vd43Geometry(canvas,model,w,v);rows.forEach((r,i)=>{r.geometry=geo[i].actual;r.geoError=geo[i].error;});}
 if(w.posed&&p.guias){ctx.save();ctx.strokeStyle='#ffc93c';ctx.lineWidth=1;ctx.setLineDash([4,5]);let x=canvas.width/2+(v===1?8:v===3?-8:0);ctx.beginPath();ctx.moveTo(x,8);ctx.lineTo(x,canvas.height-12);ctx.stroke();if(v!==0){ctx.beginPath();for(let j=0;j<=30;j++){let y=.14+j*.34/30;const q=w.pt(v===1?.42:v===3?.58:.5,y);j?ctx.lineTo(...q):ctx.moveTo(...q);}ctx.stroke();}ctx.restore();}
 const report={manual:!!av.corpo_base,type:pack.meta.type,other:pack.other?.type||null,rows};const cached=vd39Canvas(canvas.width,canvas.height);cached.getContext('2d').drawImage(canvas,0,0);vd39RenderLRU.set(key,{c:cached,report});if(vd39RenderLRU.size>8)vd39RenderLRU.delete(vd39RenderLRU.keys().next().value);return report;
}
const vd39AssetMem=new Map(),vd39Images=new Map();
function vd39DB(){return new Promise((ok,no)=>{if(!globalThis.indexedDB)return no(Error('IndexedDB indisponível'));const req=indexedDB.open('VDIAS_atlas_2D',1);const t=setTimeout(()=>no(Error('Cache indisponível')),850);req.onupgradeneeded=()=>req.result.createObjectStore('atlas');req.onsuccess=()=>{clearTimeout(t);ok(req.result);};req.onerror=()=>{clearTimeout(t);no(req.error);};});}
async function vd39Disk(key,val){let db;try{db=await vd39DB();return await new Promise((ok,no)=>{const t=setTimeout(()=>no(Error('Cache timeout')),850);const tx=db.transaction('atlas',val?'readwrite':'readonly');const req=val?tx.objectStore('atlas').put(val,key):tx.objectStore('atlas').get(key);tx.oncomplete=()=>{clearTimeout(t);ok(req.result);};tx.onerror=()=>{clearTimeout(t);no(tx.error);};});}finally{db?.close();}}
function vd39Valid(a,s,t){return a&&a.version===39&&a.sex===s&&a.type===t&&a.regions?.length===14&&a.views?.length===4&&a.views.every(v=>typeof v.image==='string'&&v.regions?.length===14);}
async function vd39Asset(s,t){const k='43b:'+s+':'+t;if(vd39AssetMem.has(k))return vd39AssetMem.get(k);const pending=(async()=>{let a=await vd39Disk(k).catch(()=>null);if(!vd39Valid(a,s,t)){a=await new Promise((ok,no)=>{const tm=setTimeout(()=>no(Error('Atlas timeout')),12000);google.script.run.withSuccessHandler(x=>{clearTimeout(tm);ok(x);}).withFailureHandler(e=>{clearTimeout(tm);no(e);}).obterCorpo2DVD39(s,t);});if(!vd39Valid(a,s,t))throw Error('Atlas inválido');vd39Disk(k,a).catch(()=>{});}return a;})();vd39AssetMem.set(k,pending);if(vd39AssetMem.size>6)vd39AssetMem.delete(vd39AssetMem.keys().next().value);try{return await pending;}catch(e){vd39AssetMem.delete(k);throw e;}}
function vd39Decode(a,v){const k=a.sex+':'+a.type+':'+v;if(vd39Images.has(k))return vd39Images.get(k);const p=new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src='data:image/webp;base64,'+a.views[v].image;});vd39Images.set(k,p);if(vd39Images.size>10)vd39Images.delete(vd39Images.keys().next().value);p.catch(()=>vd39Images.delete(k));return p;}
function vd39Report(canvas,r){canvas._vd39Fidelity=r;const frame=canvas.closest?.('.vd110-frame')||canvas.parentElement;if(!frame||!canvas.isConnected)return;let d=frame.querySelector(':scope > .vd39-fidelity');if(!d){d=document.createElement('details');d.className='vd39-fidelity';d.style.cssText='font-size:11px;margin:8px 0;max-width:100%;overflow:auto';frame.append(d);}d.replaceChildren();const s=document.createElement('summary');s.textContent=r?'Silhueta · '+r.type+' · '+r.rows.filter(x=>x.error!=null&&Math.abs(x.error)>3).length+' fora de 3% · '+r.rows.filter(x=>x.actual==null).length+' sem leitura':'Modelo de reserva R4.8.38';d.append(s);if(!r)return;if(r.rows.some(x=>x.geoError!=null&&Math.abs(x.geoError)>3)){const warn=document.createElement('p');warn.textContent=r.manual?'O corpo escolhido não acompanha todas as medidas. Para comparar, selecione Automático.':'O modelo não acompanha todas as medidas: '+r.rows.filter(x=>x.geoError!=null&&Math.abs(x.geoError)>3).map(x=>x.label).join(', ')+'. Confira os valores digitados.';s.textContent='Ajuste limitado · '+s.textContent;d.append(warn);}const table=document.createElement('table');const line=(items,tag)=>{const tr=document.createElement('tr');for(const i of items){const td=document.createElement(tag);td.textContent=i;tr.append(td);}table.append(tr);};line(['Região','Medida (cm)','Eixo esperado','Geometria','Pixels','Δ pixels'],'th');const fmt=x=>x==null?'—':x.toFixed(1);for(const x of r.rows)line([x.label,fmt(x.circ)+(x.estimated?' (est.)':''),fmt(x.expected),fmt(x.geometry),fmt(x.actual),x.error==null?'Não verif.':fmt(x.error)+'%'],'td');d.append(table);const p=document.createElement('p');p.textContent='Eixos estimados por elipse, não medição clínica. A diferença compara pixels com o eixo estimado. Sombras e roupas podem interferir. Geometria indica a posição calculada das bordas.';d.append(p);}
function vd39PostFields(host,p,change,title){const wrap=document.createElement('div');wrap.className='vd39-post';if(title){const h=document.createElement('h4');h.textContent=title;wrap.append(h);}const vals=vd39Postura(p),fields={};for(const [k,label,min,max] of VD39_POST){const l=document.createElement('label');l.style.cssText='display:block;margin:6px 0';l.textContent=label+' ';const n=document.createElement('select');n.className='vd-select';let opts=min==='side'?[['','Nenhum'],['D','Direito'],['E','Esquerdo']]:min==='region'?[['','Nenhuma'],['T','Torácica'],['L','Lombar']]:min==='bool'?[['true','Sim'],['false','Não']]:Array.from({length:max-min+1},(_,i)=>[String(i+min),i+min===0?'0 · Neutro':i+min===-1&&['toracica','lombar','pelve'].includes(k)?(k==='pelve'?'−1 · Retroversão':'−1 · Retificação'):k==='joelhos'?(i+min<0?'Varo '+Math.abs(i+min):'Valgo '+(i+min)):String(i+min)]);for(const [v,t] of opts)n.add(new Option(t,v));n.value=String(vals[k]);fields[k]=n;l.append(n);wrap.append(l);n.onchange=()=>{change(read());};}host.append(wrap);function read(){return vd39Postura(Object.fromEntries(Object.entries(fields).map(([k,n])=>[k,k==='guias'?n.value==='true':n.value])));}return {read,set(p){const a=vd39Postura(p);for(const k in fields)fields[k].value=String(a[k]);}};}
let vd39Form;
function vd39SetForm(p){vd39Form?.set(p);}
function vd39ReadForm(){return vd39Form?vd39Form.read():vd39Postura({});}
function vd39Install(){
 const host=document.getElementById('vd39-postura');if(host)vd39Form=vd39PostFields(host,{},()=>{vd106Atualizar();host.dispatchEvent(new Event('input',{bubbles:true}));});
 const oldImage=vd11Image,oldDraw=vd104Draw;
 vd11Image=async function(k,av,v){if(!av)return oldImage(k);const sex=k>=3?1:0,s=sex?'F':'M',fat=vd117Fat(av,sex),rank=vd39Rank(av,sex,fat);try{const meta=await vd39Asset(s,rank[0].type),im=await vd39Decode(meta,v),z={vd39:true,meta,im,fat,weight:0,k};z.fallback=await Promise.race([oldImage(k).catch(()=>null),new Promise(ok=>setTimeout(()=>ok(null),1500))]);const auto=rank[0].manual?vd39Rank({...av,corpo_base:''},sex,fat):rank;
 if(rank[0].manual)z.geometry=await vd39Asset(s,auto[0].type);
 const gap=auto[1].score-auto[0].score;if(gap<.65){try{z.other=await vd39Asset(s,auto[1].type);z.weight=.5*(1-gap/.65);}catch(_){z.other=null;}}return z;}catch(_){return oldImage(k);}};
 vd104Draw=function(canvas,av,sex,v,img,ref){const stamp=canvas._vd39DrawStamp=(canvas._vd39DrawStamp||0)+1;if(!img?.vd39){oldDraw(canvas,av,sex,v,img,ref);vd39Report(canvas,null);return;}try{vd110Zoom(canvas);vd39Report(canvas,vd39Render(canvas,av,sex,v,img,ref));}catch(e){vd39Report(canvas,null);if(img.fallback){oldDraw(canvas,av,sex,v,img.fallback,ref);return;}oldImage(img.k).then(i=>{if(canvas._vd39DrawStamp===stamp){oldDraw(canvas,av,sex,v,i,ref);vd39Report(canvas,null);}}).catch(()=>{});}};
}

vd39Install();
function vd44Abrir(){vd44UI.open()}
const vd44UI=(()=>{
 const q=id=>document.getElementById('vd44'+id),dlg=q(''),body=q('body'),msg=q('msg');
 let sess=null,plan,dirty=false,busy=false,worker=null,libs={};
 const urls={"pdf": ["https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs", "sha384-+0ti2moQlmLN7WZHE2RHIf5lV8hHxhxEalN0il3YZceG26fUPyOkR0hp9daxk1i7"], "pdfworker": ["https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs", "sha384-ToeVvShCxKc6CEvhHeMt0Q8A06pSPDbAlngO9nokrDmh914gk/pYd0N7D0a4Lz2o"], "tess": ["https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js", "sha384-GJqSu7vueQ9qN0E9yLPb3Wtpd7OrgK8KmYzC8T1IysG1bcvxvIO4qtYR/D3A991F"], "worker": ["https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js", "sha384-zxn+VqofFzXpH99dUb3fa4ywoSBQJPy6/6oEaJHPlblZXr53a0g1Jl6720vgSzB7"], "core": ["https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1/tesseract-core-lstm.wasm.js", "sha384-EKWY5JDwphQoyxhvYU7eaCcyQ0EdV6fZK3L2vzfZcv2ichRdNd6pSnyWPNv6fMuR"], "por": ["https://cdn.jsdelivr.net/npm/@tesseract.js-data/por@1.0.0/4.0.0_best_int/por.traineddata.gz", "sha384-fDtjXOEob1dnHcW3hSxsDN2+czn9VHAxEfcnrS40nbiC/TTRxQtjQaQWCD2Uq/oG"]};
 async function dep(key){
  if(!libs[key])libs[key]=(async()=>{
   const [url,integrity]=urls[key],res=await fetch(url,{integrity,credentials:'omit',referrerPolicy:'no-referrer'});
   if(!res.ok)throw Error('Leitor indisponível');
   const bytes=await res.arrayBuffer();
   return key==='por'?new Uint8Array(bytes):URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}));
  })().catch(e=>{delete libs[key];throw e});
  return libs[key];
 }
 function day(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
 function live(s){return !!s&&s===sess&&vd4Sessao?.token===s.token&&state.aluno?.codigo===s.codigo}
 function stop(){if(worker)worker.terminate();worker=null}
 function reset(){q('close').disabled=false;sess=null;stop();dirty=busy=false;plan=null;body.replaceChildren();msg.textContent='';if(dlg.open)dlg.close()}
 function close(){if(q('close').disabled)return;if(!dirty||confirm('Descartar a revisão ainda não salva?'))reset()}
 q('close').onclick=close;dlg.oncancel=e=>{e.preventDefault();close()};
 function add(tag,t='',parent=body,cl=''){const n=document.createElement(tag);n.textContent=t;n.className=cl;parent.append(n);return n}
 function btn(t,fn,p=body,cl=''){const b=add('button',t,p,cl);b.type='button';b.onclick=()=>{if(!busy&&live(sess))fn()};return b}
 function lock(v){busy=v;body.querySelectorAll('button,input,textarea').forEach(n=>n.disabled=v)}
 function clear(){body.replaceChildren();msg.textContent='';dlg.scrollTop=0}
 async function send(op,data={}){
  const s=sess;if(!live(s)||busy)return;
  lock(true);q('close').disabled=op!=='ler';msg.textContent=op==='ler'?'Abrindo seu plano…':'Salvando…';
  try{
   const r=await api({action:'vd44Dieta',op,codigo:s.codigo,rev:plan?.rev||'',...data,_vdBackground:true});
   if(!live(s))return;
   if(!r?.ok)throw Error(r?.erro||'Não foi possível confirmar. Reabra a dieta.');
   const y=dlg.scrollTop;plan=r.plano;dirty=false;show();if(op==='marcar')dlg.scrollTop=y;
  }catch(e){if(live(s)){msg.textContent=e.message;if(op==='ler'&&!body.children.length)btn('Tentar novamente',()=>send('ler'))}}
  finally{if(sess===s){q('close').disabled=false;lock(false)}}
 }
 function show(){
  const opened=Array.from(body.querySelectorAll("details[open]"),x=>x.dataset.meal);clear();
  if(!plan.texto){add('p','Seu plano alimentar, refeição por refeição.');btn('Importar dieta',()=>edit(''),body,'gold');return}
  const d=day();
  n46render(body,plan,d,i=>day()===d?send('marcar',{dia:d,indice:i}):show(),opened);
  const b=add('div','',body,'bar');
  btn('Editar ou importar',()=>edit(plan.texto),b);btn('Excluir plano',()=>{if(confirm('Excluir o plano e suas marcações do aplicativo?'))send('apagar')},b);
 }
 function splitMeals(raw){
  const lines=raw.replace(/\r/g,'').split('\n'),out=[];
  const re=/^(?:(?:[01]?\d|2[0-3])(?:h\d{0,2}|:\d{2})\s*[-–—:|]?\s*)?(?:caf[eé] da manh[ãa]|desjejum|lanche(?: da (?:manhã|tarde|noite))?|cola[çc][ãa]o|almo[çc]o|jantar|ceia|pré[ -]?treino|pós[ -]?treino|refeição\s*\d+)(?=$|[\s:–—-])/i;
  for(let t of lines){t=t.trim();if(!t)continue;if(out.length&&re.test(t)&&t.length<100)out.push('---');out.push(t)}
  return out.join('\n');
 }
 function edit(text){
  clear();add('small','PDF com texto, PDF escaneado, JPG, PNG ou WebP. Até 12 páginas ou fotos e 20 MB no total. Para fotos, selecione na ordem de leitura.');
  const f=add('input');f.type='file';f.accept='.pdf,.jpg,.jpeg,.png,.webp';f.multiple=true;f.hidden=true;
  btn('Escolher arquivos',()=>f.click());
  add('small','A leitura ocorre neste aparelho. O leitor baixa componentes pela internet. Somente o texto confirmado e as marcações vão para a planilha do serviço, acessível aos administradores. Seu treinador poderá consultar o plano e as marcações. Mantemos as últimas 30 datas marcadas do plano atual.');
  const force=add('label'),ch=add('input','',force);ch.type='checkbox';force.append(' Ler todas as páginas como imagem');
  const ta=add('textarea');ta.value=text;ta.placeholder='Importe o plano ou cole o texto aqui.';ta.setAttribute('aria-label','Revisar dieta');
  add('small','Separe os blocos com --- em uma linha isolada. Confira horários, quantidades, vírgulas, substituições e alergênicos com o original. Tabelas e fotos podem sair fora de ordem.');
  const label=add('label'),ok=add('input','',label);ok.type='checkbox';label.append(' Conferi o texto com o original.');ta.oninput=()=>{dirty=true;ok.checked=false};
  const b=add('div','',body,'bar');b.style.marginTop='16px';
  btn('Salvar plano',()=>{
   const t=ta.value.split(/^\s*---\s*$/m).map(x=>x.trim()).filter(Boolean).join('\n---\n');
   if(t.length>30000||t.split(/^---$/m).length>60){msg.textContent='Limite de 30.000 caracteres e 60 blocos.';dlg.scrollTop=0;return}
   if(!t||!ok.checked){msg.textContent='Preencha e confirme a revisão do plano.';dlg.scrollTop=0;return}
   if(plan.texto&&plan.texto!==t&&!confirm('Substituir o plano atual e reiniciar as marcações?'))return;
   send('salvar',{texto:t});
  },b,'gold');btn('Voltar',()=>{if(!dirty||confirm('Descartar alterações?')){dirty=false;show()}},b);
  f.onchange=async()=>{
   const s=sess,files=Array.from(f.files);f.value='';if(!files.length||!live(s))return;
   if(files.length>12||files.reduce((a,x)=>a+x.size,0)>20*1024*1024){msg.textContent='Limite de 12 arquivos e 20 MB.';return}
   if(dirty&&!confirm('Substituir a revisão atual?'))return;
   lock(true);dlg.scrollTop=0;msg.textContent='Preparando a leitura…';
   try{
    const t=await read(files,ch.checked,s);if(!live(s))return;
    ta.value=splitMeals(t);dirty=true;ok.checked=false;msg.textContent='Texto extraído. Revise antes de salvar.';
   }catch(e){if(live(s))msg.textContent=e.name==='PasswordException'?'Use um PDF sem senha.':e.user||'Leitura interrompida. Confira a conexão, tente uma imagem mais nítida ou cole o texto. O plano salvo foi preservado.'}
   finally{if(sess===s){stop();lock(false)}}
  };
 }
 async function read(files,force,s){
  const out=[];let n=0;
  function check(){if(!live(s))throw Error('cancelado')}
  function next(){check();if(++n>12)throw {user:'O total excede 12 páginas. Divida o arquivo.'};msg.textContent='Lendo página '+n+'…'}
  async function ocr(canvas){
   check();msg.textContent='Reconhecendo texto · página '+n+'…';
   if(!worker){
    const [main,w,core,lang]=await Promise.all(['tess','worker','core','por'].map(dep));check();
    await import(main);check();
    const dict=URL.createObjectURL(new Blob([lang]));
    const boot=URL.createObjectURL(new Blob(['const original=self.fetch.bind(self);self.fetch=(url,opt)=>original(String(url).endsWith("por.traineddata.gz")?'+JSON.stringify(dict)+':url,opt);importScripts('+JSON.stringify(w)+');'],{type:'text/javascript'}));
    let tmp;
    try{tmp=await window.Tesseract.createWorker('por',1,{workerPath:boot,workerBlobURL:false,corePath:core+'#core.js',cacheMethod:'none',errorHandler:()=>{}})}finally{URL.revokeObjectURL(boot);URL.revokeObjectURL(dict)}
    if(!live(s)){tmp.terminate();check()}worker=tmp;
   }
   const r=await worker.recognize(canvas);check();return r.data.text.trim()
  }
  function push(t){if(!t.trim())throw {user:'Sem texto na página '+n+'. Retire páginas em branco ou use uma foto legível.'};out.push(t)}
  for(const f of files){
   check();
   if(/\.pdf$/i.test(f.name)||f.type==='application/pdf'){
    const pdf=await import(await dep('pdf'));pdf.GlobalWorkerOptions.workerSrc=await dep('pdfworker');
    const doc=await pdf.getDocument({data:new Uint8Array(await f.arrayBuffer()),isEvalSupported:false,enableXfa:false,maxImageSize:25000000}).promise;
    try{
     for(let j=1;j<=doc.numPages;j++){
      next();const p=await doc.getPage(j);let t='';
      if(!force){
       const items=(await p.getTextContent()).items;let y;
       for(const it of items){if(!it.str)continue;const h=it.transform[5];t+=(y!==undefined&&Math.abs(y-h)>3?'\n':' ')+it.str;y=h}
       const fields=(await p.getAnnotations()).filter(x=>x.subtype==='Widget'&&x.fieldValue);
       if(fields.length)t+='\n---\nCampos do formulário · confira a refeição de cada item\n'+fields.map(x=>(x.fieldName||'Campo')+' '+x.fieldValue).join('\n');
      }
      let scan=force||!t.trim();
      if(!scan&&t.length<400&&!t.includes('Campos do formulário')){
       const ops=await p.getOperatorList();
       scan=ops.fnArray.some((op,i)=>{
        const a=ops.argsArray[i]||[];
        return (op===pdf.OPS.paintImageXObject&&a[1]*a[2]>220000)||(op===pdf.OPS.paintInlineImageXObject&&a[0]?.width*a[0]?.height>220000);
       });
      }
      if(scan){
       const v=p.getViewport({scale:1}),view=p.getViewport({scale:Math.min(3,2200/Math.max(v.width,v.height))});
       const c=document.createElement('canvas');c.width=view.width;c.height=view.height;
       await p.render({canvasContext:c.getContext('2d'),viewport:view}).promise;
       t=(await ocr(c))||t;c.width=c.height=1
      }
      push(t);p.cleanup()
     }
    }finally{await doc.destroy()}
   }else{
    next();if(!/\.(png|jpe?g|webp)$/i.test(f.name))throw {user:'Use JPG, PNG, WebP ou PDF.'};
    const img=new Image(),url=URL.createObjectURL(f);
    try{img.src=url;await img.decode();const k=Math.min(2,2200/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=img.width*k;c.height=img.height*k;
     const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);push(await ocr(c));c.width=c.height=1
    }finally{URL.revokeObjectURL(url)}
   }
  }
  return out.join('\n\n')
 }
 return {reset,open(){
  if(!vd4Sessao?.token||vd4Sessao.espelho||!state.aluno){alert('Abra a dieta pelo acesso do próprio aluno.');return}
  reset();sess={codigo:state.aluno.codigo,token:vd4Sessao.token};dlg.showModal();send('ler')
 }};
})();
