const el=id=>document.getElementById(id);
const versao='2026.12-14.6.5-r2';
const call=(nome,...args)=>{
  if (typeof google === 'undefined' || !google.script || !google.script.run) {
    return Promise.reject(new Error('A Central de Contratos de teste ainda não está ligada. Use o painel.'));
  }
  return new Promise((resolve,reject)=>google.script.run.withSuccessHandler(resolve).withFailureHandler(reject)[nome](...args));
};
const status=t=>{el('status').textContent=t;};
const add=(p,tag,t)=>{const n=document.createElement(tag);if(t)n.textContent=t;p.append(n);return n;};
const dataBr=iso=>/^\d{4}-\d{2}-\d{2}$/.test(iso||'')?iso.split('-').reverse().join('/'):'';
const exibirInicio=()=>{const b=dataBr(el('inicio').value);el('inicio-br').textContent=b?'Data selecionada: '+b:'Formato de exibição: DD/MM/AAAA';};
const dataHoraBr=iso=>{
  const d=new Date(iso);
  return Number.isFinite(d.getTime())?new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Sao_Paulo'}).format(d):'Data indisponível';
};
const dinheiro=v=>Number(v).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
let sessao,revisao,previa,ocupado=false,imprimivel=false;
async function api(operacao,dados={}){
  const r=await call('vd146Api',sessao,{operacao,...dados});
  if(!r?.ok)throw Error(r?.erro || 'A Central de Contratos não respondeu. Reabra pelo painel.');
  return r;
}
function botoes(){
  el('save').disabled=el('preview').disabled=el('inicio').disabled=el('condicoes').disabled=ocupado;
  el('emit').disabled=ocupado||!previa;el('print').disabled=ocupado||!imprimivel;
  for(const b of el('history').querySelectorAll('button'))b.disabled=ocupado;
}
function invalidar(){
  previa=null;imprimivel=false;el('doc').hidden=true;el('doc').replaceChildren();botoes();
}
function quadro(titulo,campos,aberto=true){
  const box=add(el('quadros'),'details');box.open=aberto;add(box,'summary',titulo);
  const dl=add(box,'dl');
  for(const [nome,v] of campos){
    const bloco=add(dl,'div');add(bloco,'dt',nome);add(bloco,'dd',String(v||'—'));
  }
}
function mostrar(r){
  const d=r.dados,p=r.plano;
  revisao=r.revisaoContrato;el('inicio').value=d.inicio;exibirInicio();el('condicoes').value=d.condicoes||'';
  el('quadros').replaceChildren();el('alertas').replaceChildren();
  const mensal=['individual','dupla'].includes(p.modalidade);
  quadro('Identificação do aluno', [['Nome e código',r.nome+' · '+r.codigo],['CPF',d.cpf],['Nascimento',dataBr(d.nascimento)],['Endereço',d.endereco],['Responsável legal',[d.responsavel,d.cpfResponsavel].filter(Boolean).join(' · ')],['Contato',[r.whatsapp,r.email].filter(Boolean).join(' · ')]]);
  quadro('Acordo comercial',[['Plano',p.nome],['Modalidade e status',p.modalidade+' · '+r.statusAcordo],['Frequência presencial',mensal?p.frequencia+' sessões/semana':'Conforme modalidade'],['Valor individual',dinheiro(p.valor)],['Avaliação física',mensal?dinheiro(p.avaliacao)+' · cobrança única':'Conforme plano'],['Vencimento',mensal?(r.dataAvaliacao?'Dia '+Number(r.dataAvaliacao.slice(8))+' ou último dia em mês mais curto':'Definido pela avaliação física inicial'):'Conforme plano']]);
  quadro('Atendimento',[['Academia',d.local],['Horários fixos',d.horario],['Referência',dataBr(r.referenciaHorarios)],['Duração contratual',d.duracao]]);
  quadro('Prestador de serviços',[['Identificação','Vilian Dias Marcelino · CREF 054511-G/MG'],['CPF',d.cpfPrestador],['Endereço profissional',d.enderecoPrestador]],false);
  quadro('Calendário profissional',[['Feriados, descansos e interrupções',d.calendario]],false);
  const avisos=[...(r.cpfPendencias||[]),...(r.avisos||[])];
  if(!r.perfilConfirmado)avisos.unshift('Confira e salve o perfil pessoal na edição do aluno.');
  if(mensal&&r.horarios!==Number(p.frequencia))avisos.unshift('Divergência: '+r.horarios+' horários fixos e '+p.frequencia+' sessões no plano. Confira os horários e o acordo comercial.');
  const incompat = Array.isArray(r.horariosIncompativeis) ? r.horariosIncompativeis : [];
  if(incompat.length)avisos.unshift('Revise os horários com duração diferente de 60 min: '+incompat.join('; '));
  if(!mensal)avisos.unshift('Esta modalidade exige um modelo contratual específico.');
  if(avisos.length){const ul=add(el('alertas'),'ul');for(const a of avisos)add(ul,'li',a);}
}
function render(doc,registrado){
  const a=el('doc');a.replaceChildren();a.hidden=false;
  const versaoDoc = typeof doc.versao === 'string' && doc.versao.trim();
  const atual = versaoDoc === versao;
  const linhas = Array.isArray(doc.linhas) ? doc.linhas.filter(t=>typeof t==='string' && t.trim()) :
    [doc.texto,doc.conteudo,doc.contrato].filter(t=>typeof t==='string' && t.trim()).slice(0,1);
  const imagem = Array.isArray(doc.imagem) ? doc.imagem.filter(t=>typeof t==='string' && t.trim()) : [];
  add(a,'p',(registrado?(atual?'MINUTA REGISTRADA':'REGISTRO HISTÓRICO'):'PRÉVIA · AINDA SEM REGISTRO')+
    (versaoDoc?' | '+versaoDoc:''));
  if(!linhas.length){
    add(a,'p','O conteúdo deste registro antigo não está disponível no formato atual. O registro foi preservado no histórico.');
  }
  for(const t of (linhas.length ? linhas.concat(imagem) : [])){
    const n=add(a,/^\d+\. |^Anexo |^Contrato de prestação|^Quadro de contratação|^CLÁUSULA /.test(t)?'h3':'p',t);
    if(/^Anexo [AB]/.test(t))n.className='page';
  }
  imprimivel=atual&&linhas.length>0;botoes();
}
async function historico(){
  const h=await api('historico'), host=el('history');host.replaceChildren();
  for(const doc of (Array.isArray(h.documentos)?h.documentos:[]).filter(x=>x && typeof x==='object')){
    const atual=doc.versao===versao;
    const b=add(host,'button',(atual?'Minuta registrada':'Histórico anterior')+' · '+dataHoraBr(doc.emitido));
    b.onclick=()=>run(()=>{invalidar();render(doc,true);status(atual?'Minuta registrada.':'Registro histórico. Para assinar pelo app, use a minuta atual registrada.');});
  }
  if(!host.children.length)add(host,'p','Nenhuma minuta registrada.');
  botoes();
}
async function run(fn){
  if(ocupado)return;
  ocupado=true;botoes();
  try{await fn();}catch(e){status(e.message||String(e));}
  finally{ocupado=false;botoes();}
}
const opcoes=()=>({inicio:el('inicio').value,condicoes:el('condicoes').value});
el('inicio').oninput=()=>{exibirInicio();invalidar();};
el('condicoes').oninput=invalidar;
el('inicio').onchange=()=>run(async()=>{
  invalidar();
  mostrar(await api('dados',opcoes()));
  status('Horários e calendário recalculados para a data selecionada.');
});
el('save').onclick=()=>run(async()=>{invalidar();mostrar(await api('salvarOpcoes',opcoes()));status('Início e condições especiais salvos.');});
el('preview').onclick=()=>run(async()=>{
  invalidar();
  const snapshot={...opcoes(),revisaoContrato:revisao};
  const r=await api('previa',snapshot);
  if(r.documento.versao!==versao)throw Error('Versão incompatível.');
  previa={...snapshot,prova:r.prova};render(r.documento,false);status('Confira as 23 cláusulas e os dois anexos antes de registrar.');
});
el('emit').onclick=()=>run(async()=>{
  if(!previa)return;
  const r=await api('emitir',previa);
  previa=null;render(r.documento,true);status(r.reutilizado?'Minuta já registrada. O documento original foi recuperado.':'Minuta registrada.');
  try{await historico();}catch(e){status('Minuta registrada. Reabra a Central para consultar o histórico.');}
});
el('print').onclick=()=>{if(imprimivel)window.print();};
run(async()=>{
  if (typeof google === 'undefined' || !google.script || !google.script.url) {
    throw Error('A Central de Contratos de teste ainda não está ligada. Use o painel.');
  }
  const token=await new Promise(resolve=>google.script.url.getLocation(l=>resolve(l.hash)));
  const r=await call('vd146Entrar',token);
  if(!r?.sessao)throw Error('Link expirado. Reabra a Central pelo painel.');
  sessao=r.sessao;
  const consultas=await Promise.allSettled([api('dados'),historico()]);
  if(consultas[1].status==='fulfilled')el('historico').hidden=false;
  if(consultas[0].status==='rejected')throw consultas[0].reason;
  mostrar(consultas[0].value);el('painel').hidden=false;
  status(consultas[1].status==='fulfilled'?'Dados carregados.':'Dados carregados. Histórico indisponível nesta consulta.');
});
