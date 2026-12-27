/**
 * V.DIAS — dieta
 * Arquivo: 20_Dieta.gs
 * Funções movidas do dump R4.8.45-RC2 sem reescrever o corpo.
 */

function vd44Key_(codigo) { return 'VD44Seq:'+vd4Digest_(normCodigo(codigo)); }
function vd44Ler_(codigo) {
  return JSON.parse(PropertiesService.getScriptProperties().getProperty(vd44Key_(codigo)) || '{}');
}
function vd44Ordem_(letras, salva) {
  var base = Array.from(new Set(letras)).sort();
  return Array.from(new Set((salva || '').split('').filter(function(x){return base.indexOf(x)>=0;}).concat(base))).join('');
}
function vd44Salvar_(d) {
  vd4ExigirContextoInterno_();
  checarCodigo(d.codigo);
  var codigo=normCodigo(d.codigo), sem=Number(d.semana);
  if(!codigo||!Number.isInteger(sem)||sem<1||sem>9||typeof d.ordem!=='string'||!/^[A-G]{2,7}$/.test(d.ordem)) throw Error('Sequência inválida.');
  var lock=LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var letras=vd4LinhasPresc_(aba(ABA_PRESC)).filter(function(r){
      return normCodigo(r[0])===codigo && numero(r[2])===sem;
    }).map(function(r){return texto(r[3]).toUpperCase();});
    var mapa=vd44Ler_(codigo), base=vd44Ordem_(letras,''), antes=vd44Ordem_(letras,mapa[sem]);
    if(d.anterior!==antes || d.ordem.split('').sort().join('')!==base)
      throw Error('As sessões mudaram. Reabra a prescrição e confira a ordem.');
    if(d.ordem===base) delete mapa[sem]; else mapa[sem]=d.ordem;
    var store=PropertiesService.getScriptProperties(), key=vd44Key_(codigo);
    if(Object.keys(mapa).length) store.setProperty(key,JSON.stringify(mapa)); else store.deleteProperty(key);
    return {ok:true, ordem:d.ordem};
  } finally {lock.releaseLock();}
}

function vd46DiaKey_(codigo){return 'VD46D:'+vd4Digest_(normCodigo(codigo));}
function vd46Contato_(d){
 var lock=LockService.getScriptLock();lock.waitLock(10000);
 try{
  vd4SessaoAtual_=vd4LerSessao_(d.tokenAluno);
  var a=exigirAcessoAluno(d.codigo),codigo=normCodigo(a.codigo);
  if(a.email!==d.emailAnterior||a.whatsapp!==d.foneAnterior)throw Error('Seu cadastro mudou. Reabra o perfil.');
  var email=texto(d.email).toLowerCase(),fone=texto(d.whatsapp);
  var mail=email!==a.email, tel=fone!==a.whatsapp;
  if(!mail&&!tel)return {ok:true,igual:true};
  if(mail&&!emailValido(email))throw Error('Informe um e-mail válido.');
  if(tel){
    fone=vd4814Telefone_(fone,true);
    tel=fone!==a.whatsapp;
  }
  if(!mail&&!tel)return {ok:true,igual:true};
  var sh=aba(ABA_ALUNOS),rows=sh.getRange(2,1,sh.getLastRow()-1,10).getValues();
  if(mail&&rows.some(function(r){return normCodigo(r[0])!==codigo&&texto(r[9]).toLowerCase()===email;}))throw Error('Não foi possível usar esse e-mail.');
  var idx=rows.findIndex(function(r){return normCodigo(r[0])===codigo;});
  if(idx<0)throw Error('Cadastro indisponível.');
  var celular=sh.getRange(idx+2,3),correio=sh.getRange(idx+2,10);
  var props=PropertiesService.getScriptProperties(),ver=vd109EmailKey_(codigo);
  try{
    if(tel)celular.setNumberFormat('@').setValue(fone ? "'"+fone : '');
    if(mail)correio.setValue(email);
    SpreadsheetApp.flush();
    var mudancas=[mail?'E-mail: '+email:'',tel?'Telefone: '+fone:''].filter(Boolean);
    vdAvisosAtualizar_(a,[{id:'CONT-'+Utilities.getUuid(),tipo:'contato_aluno',mensagem:'Cadastro atualizado. '+mudancas.join(' · ')+'. Atualize também sua agenda de contatos.'}],false);
  }catch(e){
    if(mail)correio.setValue(a.email);
    if(tel)celular.setValue(a.whatsapp);
    SpreadsheetApp.flush();throw Error('Não foi possível concluir a atualização. Reabra o perfil e confira.');
  }
  if(mail){
    var key=vd4SessaoKey_(d.tokenAluno),lista='VD4:I:'+vd4SessaoAtual_.owner;
    var manter=vd436Indice_(props,vd4SessaoAtual_.owner).filter(function(s){
      if(s.key===key)return true;
      props.deleteProperty(s.key);return false;
    });
    props.setProperty(lista,JSON.stringify(manter));props.deleteProperty(ver);
  }
  return {ok:true,email:email,whatsapp:tel?fone:a.whatsapp};
 }finally{lock.releaseLock();}
}

// Missão 14.0. Apenas na entrada. Mantém ordem, registros repetidos e primeira carga em empate de data.
function vd478LimparConfirmados_(aluno,itens,resultados) {
  var limites = new Map(), ops434=new Map();
  var dia = hoje();
  resultados.forEach(function(res,i){
    var envio = itens[i];
    if (!res.ok || !res.confirmado || res.envio !== envio.envio ||
        !envio.chaveCard || !Number.isSafeInteger(envio.timestamp) ||
        envio.timestamp < Date.now()-604800000) return;
    var chave = envio.chaveCard;
    if (envio.posicao && chave !== res.posicao + (envio.alternativa ? '_' + envio.alternativa : '')) return;
    if(envio.timestamp>=(limites.get(chave)||0)){
      limites.set(chave,envio.timestamp);
      if(envio.opRascunho434)ops434.set(chave,envio.opRascunho434);else ops434.delete(chave);
    }
  });
  if (!limites.size) return;
  var owner = PropertiesService.getScriptProperties().getProperty('VD4:OWNER:'+normCodigo(aluno.codigo));
  if (!owner) return;
  var reg = vd476Linha_(owner,true);
  (reg.dados.confirmados || []).forEach(function(c){
    if(c.ts>(limites.get(c.k)||0)){
      limites.set(c.k,c.ts);if(c.op434)ops434.set(c.k,c.op434);else ops434.delete(c.k);
    }
  });
  reg.dados.itens = reg.dados.itens.filter(function(item){
    return !limites.has(item.k) || item.ts > limites.get(item.k) ||
      (item.op434 && item.op434!==ops434.get(item.k));
  });
  // Apenas identificador e horário para descartar reenvios atrasados.
  reg.dados.confirmados = Array.from(limites,function(par){return {k:par[0],ts:par[1],op434:ops434.get(par[0])||''};});
  reg.dados.atualizadoEm=Date.now();
  vd429Escrever_(reg,JSON.stringify(reg.dados));
  SpreadsheetApp.flush();
}

function vd432Canon_(v){
  return JSON.stringify(v,function(k,x){
    if(!x||typeof x!=='object'||Array.isArray(x))return x;
    var r=Object.create(null);
    Object.keys(x).sort().forEach(function(p){r[p]=x[p];});
    return r;
  });
}
// Duas linhas por conta para alternar cópias grandes sem tocar em C:V da aba original.
function vd432Extra_(criar){
  var ss=planilha(), nome='VDIAS_Partes432', sh=ss.getSheetByName(nome);
  if(!sh && criar){sh=ss.insertSheet(nome);sh.getRange(1,1).setValue('VDIAS_PARTES_432');}
  if(!sh||sh.getRange(1,1).getValue()!=='VDIAS_PARTES_432')throw Error('Aba de cópias indisponível.');
  return sh;
}
function vd432Abrir_(v,id){
  if(typeof v!=='string'||v.indexOf('VD432:')!==0)return v;
  var p=v.split(':'), n=Number(p[2]),linha=Number(p[1]);
  if(!Number.isInteger(linha)||linha<2||!Number.isInteger(n)||n<1||n>20)throw Error('Referência inválida.');
  var row=vd432Extra_(false).getRange(linha,1,1,n+1).getValues()[0];
  if(row.shift()!==id)throw Error('Conta incompatível.');
  var json=row.map(function(x){if(typeof x!=='string'||x[0]!=='~')throw Error('Parte incompleta.');return x.slice(1);}).join('');
  if(vd4Digest_(json)!==p[3])throw Error('Cópia incompleta.');
  return json;
}
function vd429Escrever_(reg,json){
  var destino=reg.aba.getRange(reg.linha,1,1,2), antes=destino.getValues()[0];
  if((antes[0] && antes[0]!==reg.id)||(!antes[0]&&antes[1])||destino.getFormulas()[0].some(Boolean))throw Error('Destino ocupado.');
  var valor=json;
  if(json.length>40000){
    var partes=[];
    for(var i=0;i<json.length;){
      var fim=Math.min(i+40000,json.length);
      if(fim<json.length && /[\uD800-\uDBFF]/.test(json[fim-1]))fim--;
      partes.push('~'+json.slice(i,fim));i=fim;
    }
    if(partes.length>20)throw Error('Limite da cópia temporária.');
    var sh=vd432Extra_(true),total=sh.getLastRow(),atual=String(antes[1]).split(':');
    var ids=total>1?sh.getRange(2,1,total-1,1).getValues():[];
    var idx=ids.findIndex(function(row,j){return row[0]===reg.id && !(atual[0]==='VD432' && Number(atual[1])===j+2);});
    var linha=idx<0?total+1:idx+2;
    if(linha>sh.getMaxRows())sh.insertRowsAfter(sh.getMaxRows(),1);
    var dados=[reg.id].concat(partes);
    while(dados.length<21)dados.push('');
    sh.getRange(linha,1,1,21).setValues([dados]);
    SpreadsheetApp.flush();
    valor='VD432:'+linha+':'+partes.length+':'+vd4Digest_(json);
    if(vd432Abrir_(valor,reg.id)!==json)throw Error('Verificação da cópia falhou.');
  }
  destino.setValues([[reg.id,valor]]);
  SpreadsheetApp.flush();
  if(destino.getValues()[0][1]!==valor)throw Error('Gravação não confirmada.');
  // R4.8.34: ao sair do formato antigo (VD429, partes nas colunas C em diante) limpa as partes que ficaram sem uso.
  var velho=String(antes[1]);
  if(velho.indexOf('VD429:')===0){
    var nVelho=Number(velho.slice(6));
    if(Number.isInteger(nVelho) && nVelho>=1 && nVelho<=20){
      try{reg.aba.getRange(reg.linha,3,1,nVelho).clearContent();}catch(_){Logger.log('[VD433] limpeza de partes antigas adiada');}
    }
  }
}

// Execute uma vez no editor do projeto que atende os alunos.
function vd45ApagarDieta_(codigo){
  var owner=PropertiesService.getScriptProperties().getProperty('VD4:OWNER:'+normCodigo(codigo));
  if(!owner)return 0;
  var sh=planilha().getSheetByName('VD_Dietas');
  if(!sh)return 0;
  if(sh.getRange(1,1).getValue()!=='VD_DIETA_V1')throw Error('Confira a aba VD_Dietas.');
  var n=sh.getLastRow(),total=0,chave='D-'+vd4Digest_(String(owner));
  if(n<2)return 0;
  var ids=sh.getRange(2,1,n-1,1).getValues();
  for(var i=ids.length-1;i>=0;i--)if(ids[i][0]===chave){sh.deleteRow(i+2);total++;}
  return total;
}

// R4.8.45 — dados vinculados ao titular da sessão. Nunca receber binários.
function vd44Dieta_(d,coach){
  if(coach){
    exigirTreinador(d.pin);
    if(d.op && d.op!=='ler')throw Error('Acesso somente para leitura.');
  }else exigirAcessoAluno(d.codigo);
  var op=coach?'ler':d.op, lock=LockService.getScriptLock();
  lock.waitLock(10000);
  try{
    var codigo=normCodigo(d.codigo),props=PropertiesService.getScriptProperties();
    var owner=props.getProperty('VD4:OWNER:'+codigo);
    var aluno=coach?acharAluno_(codigo):exigirAcessoAluno(codigo);
    if(!codigo||!aluno||normCodigo(aluno.codigo)!==codigo)throw Error('Aluno não encontrado.');
    if(!coach){
      var s=vd4LerSessao_(d.tokenAluno);
      if(!s||!owner||s.owner!==owner||s.owner!==vd4SessaoAtual_.owner||s.codigo!==codigo)throw Error('Entre novamente.');
    }
    var vazio={rev:'',texto:'',dias:{}};
    function resposta(p){
      return coach?{ok:true,codigo:String(d.codigo),nome:String(aluno.nome||''),plano:{texto:p.texto,dias:p.dias}}:{ok:true,plano:p};
    }
    if(!owner)return resposta(vazio);
    var chave='D-'+vd4Digest_(String(owner)), ss=planilha(), sh=ss.getSheetByName('VD_Dietas');
    var row=0;
    if(sh){
      if(sh.getRange(1,1).getValue()!=='VD_DIETA_V1')throw Error('Confira a aba VD_Dietas com o administrador.');
      var n=sh.getLastRow();
      if(n>1)sh.getRange(2,1,n-1,1).getValues().forEach(function(a,i){if(a[0]===chave){if(row)throw Error('Planos duplicados. Solicite revisão.');row=i+2;}});
    }
    var pair=row?sh.getRange(row,1,1,2).getValues()[0]:null;
    if(pair&&pair[0]!==chave)throw Error('Registro alterado. Tente novamente.');
    var p=pair?JSON.parse(pair[1]):vazio;
    if(op==='ler')return resposta(p);
    if(p.rev!==d.rev)throw Error('Plano alterado em outra sessão. Reabra a dieta para atualizar.');
    if(op==='apagar'){
      if(row)sh.deleteRow(row);
      SpreadsheetApp.flush();return {ok:true,plano:vazio};
    }
    if(op==='salvar'){
      if(typeof d.texto==='string')d.texto=d.texto.replace(/\r\n?/g,'\n').split(/^---$/m).map(function(v){return v.trim();}).filter(Boolean).join('\n---\n');
      if(typeof d.texto!=='string'||!d.texto.trim()||d.texto.length>30000||d.texto.split(/^---$/m).length>60)throw Error('Revise o texto. Limite de 30.000 caracteres e 60 blocos.');
      p={texto:d.texto.trim(),dias:d.texto.trim()===p.texto?p.dias:{}};
    }else if(op==='marcar'){
      if(typeof d.dia!=='string'||!p.texto||!/^20\d\d-\d\d-\d\d$/.test(d.dia)||!Number.isInteger(d.indice)||d.indice<0||d.indice>=p.texto.split(/^---$/m).length)throw Error('Marcação inválida.');
      var date=new Date(d.dia+'T12:00:00Z');
      if(!isFinite(date.getTime())||date.toISOString().slice(0,10)!==d.dia)throw Error('Data inválida.');
      var itens=p.dias[d.dia]||[], j=itens.indexOf(d.indice);
      if(j<0)itens.push(d.indice);else itens.splice(j,1);
      p.dias[d.dia]=itens;
      Object.keys(p.dias).sort().slice(0,-30).forEach(function(k){delete p.dias[k];});
    }else throw Error('Operação inválida.');
    p.rev=Utilities.getUuid();
    var payload=JSON.stringify(p);
    if(payload.length>48000)throw Error('Texto muito longo. Reduza antes de salvar.');
    if(!sh){sh=ss.insertSheet('VD_Dietas');sh.getRange(1,1,1,2).setValues([['VD_DIETA_V1','Plano e marcações']]);}
    sh.getRange(row||sh.getLastRow()+1,1,1,2).setValues([[chave,payload]]);
    SpreadsheetApp.flush();return {ok:true,plano:p};
  }finally{lock.releaseLock();}
}
