/**
 * V.DIAS — financeiro
 * Arquivo: 17_Financeiro.gs
 * Funções movidas do dump R4.8.45-RC2 sem reescrever o corpo.
 */

function vd143Ciclo_(al,props,hojeISO){
 var raw=props.getProperty('VD142:'+normCodigo(al.codigo)), c=raw?JSON.parse(raw):null;
 if(c&&(c.status!=='Confirmado'||['individual','dupla'].indexOf(c.plano.modalidade)<0||!c.dataAvaliacao))return null;
 var ref=c&&c.dataAvaliacao; if(!ref){var p=normData(al.inicio).split('/');ref=p.length===3?p[2]+'-'+p[1]+'-'+p[0]:'';}
 if(!VD834_data_(ref))return null;
 var day=Number(ref.slice(8)), y=Number(hojeISO.slice(0,4)), m=Number(hojeISO.slice(5,7))-1;
 for(var i=0;i<3;i++){var dt=new Date(Date.UTC(y,m+i,1));var yy=dt.getUTCFullYear(),mm=dt.getUTCMonth();var due=new Date(Date.UTC(yy,mm,Math.min(day,new Date(Date.UTC(yy,mm+1,0)).getUTCDate()))).toISOString().slice(0,10);if(due>ref&&due>=hojeISO&&(!c||!c.regularizacao||due>=(c.regularizacao.proximo||c.confirmadoEm)))return {due:due,dias:Math.round((Date.parse(due)-Date.parse(hojeISO))/86400000),aviso:c&&c.avisoDias||DIAS_AVISO_ANTES};}return null;
}
function vd143Pago_(al,ciclo,pags){return pags.some(function(p){return normCodigo(p.codigo)===normCodigo(al.codigo)&&p.vencimento===ciclo.due&&p.recebimento&&/^mensalidade\b/i.test(p.descricao);});}
function verificarLembreteMensalidade(){ vd4ExigirContextoInterno_();
 var lock=LockService.getScriptLock();lock.waitLock(10000);try{var props=PropertiesService.getScriptProperties(),today=Utilities.formatDate(new Date(),'America/Sao_Paulo','yyyy-MM-dd'),pags=vd144Sincronizar_(props,today),n=0;var sh=planilha().getSheetByName('Notificacoes');if(!sh)return 0;var rows=sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,6).getDisplayValues():[];
 listarAlunos_().forEach(function(al){if(String(al.status).toLowerCase()!=='ativo')return;var c=vd143Ciclo_(al,props,today);if(!c||![0,1,c.aviso].includes(c.dias)||vd143Pago_(al,c,pags))return;var msg='Mensalidade '+(c.dias===0?'vence hoje':c.dias===1?'vence amanha':'vence em '+c.dias+' dias')+' ('+c.due.split('-').reverse().join('/')+').';if(rows.some(function(r){return r[2]==='mensalidade_proxima'&&normCodigo(r[3])===normCodigo(al.codigo)&&r[5]===msg;}))return;if(registrarNotificacao('mensalidade_proxima',al.codigo,al.nome,msg))n++;});return n;}finally{lock.releaseLock();}
}
function proximoVencimento(inicioMs, hojeMs) { vd4ExigirContextoInterno_();
  var dIni = new Date(inicioMs);
  var diaIni = dIni.getDate();
  var hoje = new Date(hojeMs);
  var mes = hoje.getMonth();
  var ano = hoje.getFullYear();
  for (var k = 0; k < 24; k++) {
    var diasNoMes = new Date(ano, mes + 1, 0).getDate();
    var dia = Math.min(diaIni, diasNoMes);
    var cand = new Date(ano, mes, dia);
    // o primeiro ciclo ja foi pago: o vencimento comeca no mes seguinte
    if (cand.getTime() <= inicioMs) {
      mes++;
      if (mes > 11) { mes = 0; ano++; }
      continue;
    }
    if (cand.getTime() >= hojeMs - 86400000) {
      return cand.getTime();
    }
    mes++;
    if (mes > 11) { mes = 0; ano++; }
  }
  return 0;
}
function avisoMensalidadeAluno(aluno){ vd4ExigirContextoInterno_();var c=vd143Ciclo_(aluno,PropertiesService.getScriptProperties(),Utilities.formatDate(new Date(),'America/Sao_Paulo','yyyy-MM-dd'));if(!c||c.dias>c.aviso||vd143Pago_(aluno,c,VD834_lista_(aluno.codigo)))return null;var data=c.due.split('-').reverse().join('/');return {tipo:'mensalidade',titulo:'Mensalidade',texto:'Sua mensalidade '+(c.dias===0?'vence hoje':'vence em '+c.dias+' dia(s)')+' ('+data+').',data:data,diasAte:c.dias};}

function VD833_aba_(criar) {
  var ss=planilha(), sh=ss.getSheetByName('Orientacoes_VD');
  if(!sh && criar){sh=ss.insertSheet('Orientacoes_VD');sh.appendRow(['ID','Codigo','Categoria','Titulo','Texto','Data']);}
  if(sh && sh.getRange(1,1,1,6).getDisplayValues()[0].join('|')!=='ID|Codigo|Categoria|Titulo|Texto|Data') throw new Error('Cabeçalho de orientações incompatível.');
  return sh;
}
function VD833_listar_(codigo,todos){
  var sh=VD833_aba_(false); if(!sh || sh.getLastRow()<2)return [];
  return sh.getRange(2,1,sh.getLastRow()-1,6).getDisplayValues().filter(function(r){return r[0]&&(todos||r[1]==='GERAL'||normCodigo(r[1])===normCodigo(codigo));}).map(function(r){return {id:r[0],codigo:r[1],categoria:r[2],titulo:r[3],texto:r[4],data:r[5]};}).reverse();
}
function VD833_salvar_(d){
  var codigo=String(d.codigo||'').trim(), categoria=String(d.categoria||''), titulo=texto(d.titulo), conteudo=texto(d.texto);
  if(codigo!=='GERAL'){var a=acharAluno_(codigo);if(!a)throw new Error('Aluno inválido.');codigo=a.codigo;}
  if(['Treinamento','Recuperação','Sono','Hidratação','Comunicado','Outros'].indexOf(categoria)<0||!titulo||titulo.length>120||!conteudo||conteudo.length>5000||[titulo,conteudo,codigo].some(function(v){return /^[=+@-]/.test(v);}))throw new Error('Revise os campos da orientação.');
  var lock=LockService.getScriptLock();lock.waitLock(10000);
  try{var sh=VD833_aba_(true), id=texto(d.id), row=[id||Utilities.getUuid(),codigo,categoria,titulo,conteudo,hoje()];
    if(id){var ids=sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,1).getDisplayValues():[];var i=ids.findIndex(function(r){return r[0]===id;});if(i<0)throw new Error('Orientação não encontrada.');sh.getRange(i+2,1,1,6).setValues([row]);}else sh.appendRow(row);
    SpreadsheetApp.flush();return {ok:true};
  }finally{lock.releaseLock();}
}
function VD833_excluir_(d){var lock=LockService.getScriptLock();lock.waitLock(10000);try{var sh=VD833_aba_(false);if(!sh||sh.getLastRow()<2)throw new Error('Orientação não encontrada.');var ids=sh.getRange(2,1,sh.getLastRow()-1,1).getDisplayValues();var i=ids.findIndex(function(r){return r[0]===String(d.id);});if(i<0)throw new Error('Orientação não encontrada.');sh.deleteRow(i+2);SpreadsheetApp.flush();return {ok:true};}finally{lock.releaseLock();}}

// 8.3.4 — controle manual, exclusivamente para testes fictícios até revisão de acesso.
function VD834_aba_(criar){
 var ss=planilha(),s=ss.getSheetByName('Pagamentos_VD'), cab=['ID','Codigo','Descricao','Centavos','Vencimento','Recebimento','Forma','Link'];
 if(!s&&criar){s=ss.insertSheet('Pagamentos_VD');s.appendRow(cab);s.getRange('E:F').setNumberFormat('@');}
 if(s&&s.getRange(1,1,1,8).getDisplayValues()[0].join('|')!==cab.join('|'))throw Error('Cabeçalho financeiro incompatível.');return s;
}
function VD834_lista_(codigo){var s=VD834_aba_(false);if(!s||s.getLastRow()<2)return [];var hojeISO=Utilities.formatDate(new Date(),'America/Sao_Paulo','yyyy-MM-dd');return s.getRange(2,1,s.getLastRow()-1,8).getDisplayValues().filter(function(r){return r[0]&&(!codigo||normCodigo(r[1])===normCodigo(codigo));}).map(function(r){return {id:r[0],codigo:r[1],descricao:r[2],centavos:Number(r[3]),vencimento:r[4],recebimento:r[5],forma:r[6],link:r[7],status:r[5]?'Pago':r[4]<hojeISO?'Vencido':'Pendente'};}).sort(function(a,b){return a.vencimento.localeCompare(b.vencimento);});}
function VD834_data_(v){if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;var dt=new Date(v+'T00:00:00Z');return !isNaN(dt)&&dt.toISOString().slice(0,10)===v;}
function VD834_gravar_(d,excluir){var lock=LockService.getScriptLock();lock.waitLock(10000);try{var s=VD834_aba_(!excluir),id=texto(d.id),idx=-1;if(s&&id&&s.getLastRow()>1)idx=s.getRange(2,1,s.getLastRow()-1,1).getDisplayValues().findIndex(function(r){return r[0]===id;});if(id&&idx<0||excluir&&idx<0)throw Error('Pagamento não encontrado.');if(id){var ps=PropertiesService.getScriptProperties().getProperties();if(Object.keys(ps).filter(function(k){return /^VD142(?:H)?:/.test(k);}).some(function(k){var c=JSON.parse(ps[k]);return c.regularizacao&&c.regularizacao.pagamentos.some(function(p){return p.id===id;});}))throw Error('Recebimento vinculado a regularização: edição ou exclusão bloqueada.');}if(id.indexOf('VD144-')===0){if(excluir)throw Error('Cobrança automática não pode ser excluída.');var original=s.getRange(idx+2,1,1,8).getDisplayValues()[0];if(normCodigo(d.codigo)!==normCodigo(original[1])||texto(d.descricao)!==original[2]||Number(d.centavos)!==Number(original[3])||texto(d.vencimento)!==original[4])throw Error('Altere apenas os dados de recebimento da cobrança automática.');}if(excluir){s.deleteRow(idx+2);SpreadsheetApp.flush();return {ok:true};}var a=acharAluno_(d.codigo),desc=texto(d.descricao),c=Number(d.centavos),v=texto(d.vencimento),r=texto(d.recebimento),f=texto(d.forma),l=texto(d.link);if(!a||!desc||desc.length>120||/^[=+@-]/.test(desc)||/^[=+@-]/.test(a.codigo)||!Number.isInteger(c)||c<1||c>100000000||!VD834_data_(v)||(r&&!VD834_data_(r))||(r&&r>Utilities.formatDate(new Date(),'America/Sao_Paulo','yyyy-MM-dd'))||['','Pix','Dinheiro','Cartão','Transferência','Outro'].indexOf(f)<0||(r&&!f)||(!r&&f)||l.length>2048||(l&&!/^https:\/\/[^\s<>"']+$/i.test(l)))throw Error('Revise os dados do pagamento.');var row=[id||Utilities.getUuid(),a.codigo,desc,c,v,r,f,l];if(idx>=0)s.getRange(idx+2,1,1,8).setValues([row]);else s.appendRow(row);SpreadsheetApp.flush();return {ok:true};}finally{lock.releaseLock();}}
function vd13Pix_(){var raw=PropertiesService.getScriptProperties().getProperty('VD13_PIX');return raw?JSON.parse(raw):{chave:'',titular:'',banco:''};}
function vd13SalvarPix_(d){var p={chave:String(d.chave||'').trim(),titular:String(d.titular||'').trim(),banco:String(d.banco||'').trim()};if(p.chave.length>77||p.titular.length>120||p.banco.length>100||/[\r\n]/.test(p.chave))throw Error('Dados PIX inválidos.');if(p.chave&&(!p.titular||!p.banco))throw Error('Informe titular e banco.');if(!p.chave)p={chave:'',titular:'',banco:''};var lock=LockService.getScriptLock();lock.waitLock(10000);try{PropertiesService.getScriptProperties().setProperty('VD13_PIX',JSON.stringify(p));return {ok:true,pix:p};}finally{lock.releaseLock();}}

// Edicao pontual da prescricao; preserva coluna M e registros de execucao.
function vd141Padrao_(){return [{"id": "individual2", "modalidade": "individual", "nome": "Base", "frequencia": 2, "dias": 0, "valor": 400, "avaliacao": 200}, {"id": "individual3", "modalidade": "individual", "nome": "Evolução", "frequencia": 3, "dias": 0, "valor": 600, "avaliacao": 200}, {"id": "individual4", "modalidade": "individual", "nome": "Performance", "frequencia": 4, "dias": 0, "valor": 800, "avaliacao": 200}, {"id": "dupla2", "modalidade": "dupla", "nome": "Base", "frequencia": 2, "dias": 0, "valor": 300, "avaliacao": 200}, {"id": "dupla3", "modalidade": "dupla", "nome": "Evolução", "frequencia": 3, "dias": 0, "valor": 450, "avaliacao": 200}, {"id": "dupla4", "modalidade": "dupla", "nome": "Performance", "frequencia": 4, "dias": 0, "valor": 600, "avaliacao": 200}, {"id": "avulsa", "modalidade": "avulsa", "nome": "Aula avulsa", "frequencia": 0, "dias": 0, "valor": 100, "avaliacao": 200}, {"id": "online30", "modalidade": "online", "nome": "30 dias", "frequencia": 0, "dias": 30, "valor": 250, "avaliacao": 0}, {"id": "online60", "modalidade": "online", "nome": "Bimestral", "frequencia": 0, "dias": 60, "valor": 460, "avaliacao": 0}, {"id": "online90", "modalidade": "online", "nome": "Trimestral", "frequencia": 0, "dias": 90, "valor": 630, "avaliacao": 0}, {"id": "online120", "modalidade": "online", "nome": "Quadrimestral", "frequencia": 0, "dias": 120, "valor": 800, "avaliacao": 0}, {"id": "online180", "modalidade": "online", "nome": "Semestral", "frequencia": 0, "dias": 180, "valor": 1080, "avaliacao": 0}, {"id": "online365", "modalidade": "online", "nome": "Anual", "frequencia": 0, "dias": 365, "valor": 1920, "avaliacao": 0}];}
function vd141Planos_(d){
 var prop=PropertiesService.getScriptProperties(), key='VD141_PLANOS', lock=LockService.getScriptLock();
 lock.waitLock(10000);try{
 var raw=prop.getProperty(key), atual=raw?JSON.parse(raw):vd141Padrao_();
 if(d.operacao!=='salvar')return {ok:true,planos:atual,revisao:raw||''};
 if(d.revisao!==(raw||''))throw Error('Tabela alterada. Reabra e tente novamente.');
 if(!Array.isArray(d.planos)||d.planos.length!==atual.length)throw Error('Tabela inválida.');
 var novos=atual.map(function(a,i){var b=d.planos[i];if(!b||b.id!==a.id)throw Error('Plano inválido.');
 function val(v,min,max){if(typeof v!=='number'||!isFinite(v)||v<min||v>max||Math.round(v*100)!==v*100&&Math.abs(Math.round(v*100)-v*100)>0.000001)throw Error('Valor inválido.');return v;}
 a.valor=val(b.valor,0.01,100000);a.avaliacao=a.modalidade==='online'?0:val(b.avaliacao,0,100000);
 if(a.modalidade==='online'){if(!Number.isInteger(b.dias)||b.dias<1||b.dias>730)throw Error('Vigência inválida.');a.dias=b.dias;}return a;});
 var s=JSON.stringify(novos);prop.setProperty(key,s);return {ok:true,planos:novos,revisao:s};
 }finally{lock.releaseLock();}
}

function vd142Contrato_(d){
 var codigo=normCodigo(d.codigo), alunos=listarAlunos_();if(!alunos.some(function(a){return normCodigo(a.codigo)===codigo;}))throw Error('Aluno inválido.');
 var lock=LockService.getScriptLock();lock.waitLock(10000);try{
 var props=PropertiesService.getScriptProperties(),raw=props.getProperty('VD141_PLANOS')||'',planos=raw?JSON.parse(raw):vd141Padrao_(),key='VD142:'+codigo,old=props.getProperty(key),c=old?JSON.parse(old):null;
 if(d.operacao==='encerrar'||d.operacao==='renegociar'){
 if(!c||c.id!==d.anterior||c.status!=='Confirmado'||d.revisaoContrato!==old)throw Error('Reabra o acordo confirmado.');
 var agora=Utilities.formatDate(new Date(),'America/Sao_Paulo','yyyy-MM-dd');
 if(d.operacao==='encerrar'){c.status='Encerrado';c.encerradoEm=agora;}
 else {if(!['individual','dupla'].includes(c.plano.modalidade))throw Error('Renegociação mensal somente para planos recorrentes.');var novoValor=Number(d.valorNegociado);if(!isFinite(novoValor)||novoValor<0.01||novoValor>100000||Math.abs(novoValor*100-Math.round(novoValor*100))>0.000001)throw Error('Valor inválido.');c.alteracoes=c.alteracoes||[];if(c.alteracoes.length>=30)throw Error('Limite de alterações atingido.');c.alteracoes.push({data:agora,valorAnterior:c.plano.valor,valorNovo:novoValor});c.plano.valor=novoValor;}
 props.setProperty('VD142H:'+c.id+':'+Utilities.getUuid(),old);props.setProperty(key,JSON.stringify(c));return {ok:true,contrato:c};
 }
 if(d.operacao==='regularizar'){
 if(!c||c.id!==d.anterior||c.status!=='Rascunho'||d.revisaoContrato!==old)throw Error('Reabra o rascunho.');
 if(d.aceite!==true)throw Error('Confirme o aceite e os recebimentos.');
 var today=Utilities.formatDate(new Date(),'America/Sao_Paulo','yyyy-MM-dd'), pags=VD834_lista_(codigo), ids=d.pagamentos;
 var direto=d.registrarPago===true, idDireto='VD14513-P-'+c.id, novoPago=null;
 if(direto){if(!Array.isArray(ids)||ids.length)throw Error('Escolha registrar ou vincular, não ambos.');if(!VD834_data_(d.dataPagamento)||d.dataPagamento>today||!['Pix','Dinheiro','Cartão','Transferência','Outro'].includes(d.formaPagamento))throw Error('Informe data real e forma de pagamento.');if(pags.some(function(x){return x.id!==idDireto;}))throw Error('Já existem lançamentos para este aluno. Vincule o recebimento existente ou confira Recebimentos.');ids=[idDireto];var existente=pags.find(function(x){return x.id===idDireto;});var cent=Math.round(c.plano.valor*100)+(d.pagarAvaliacao===true?Math.round(Number(d.valorAvaliacao)*100):0);novoPago={id:idDireto,codigo:acharAluno_(codigo).codigo,descricao:'Pagamento inicial do plano'+(d.pagarAvaliacao===true?' e avaliação':''),centavos:cent,vencimento:d.dataPagamento,recebimento:d.dataPagamento,forma:d.formaPagamento,link:''};if(existente){if(existente.centavos!==cent||existente.recebimento!==d.dataPagamento||existente.forma!==d.formaPagamento)throw Error('Recebimento anterior divergente. Confira Recebimentos.');novoPago=null;}else pags.push(novoPago);}
 if(!Array.isArray(ids)||!ids.length)throw Error('Nenhum recebimento selecionado.');if(new Set(ids).size!==ids.length)throw Error('Selecione recebimentos distintos.');
 var escolhidos=ids.map(function(id){return pags.find(function(x){return x.id===id;});});
 if(escolhidos.some(function(x){return !x||!VD834_data_(x.recebimento)||x.recebimento>today||!Number.isInteger(x.centavos)||x.centavos<=0;}))throw Error('Selecione somente pagamentos recebidos.');
 var aval=d.valorAvaliacao;if(typeof aval!=='number'||!isFinite(aval)||aval<0||aval>100000||Math.abs(aval*100-Math.round(aval*100))>0.000001||(c.plano.modalidade==='online'&&aval!==0))throw Error('Valor da avaliação inválido.');
 var total=Math.round(c.plano.valor*100)+Math.round(aval*100), recebido=escolhidos.reduce(function(s,x){return s+x.centavos;},0), saldo=total-recebido;
 if(recebido<Math.round(c.plano.valor*100)||saldo<0)throw Error('Selecione ao menos o valor do plano, sem ultrapassar o total acordado.');
 var pendentes=pags.filter(function(x){return !x.recebimento&&x.id!=='VD14511-S-'+c.id;});
 if(pendentes.length)throw Error('Existem cobranças em aberto. Confira e resolva os lançamentos existentes antes de regularizar, para evitar duplicidade.');
 var all=props.getProperties();Object.keys(all).filter(function(k){return /^VD142(?:H)?:/.test(k);}).forEach(function(k){var z=JSON.parse(all[k]);if(z.regularizacao&&z.regularizacao.pagamentos.some(function(x){return ids.includes(x.id);}))throw Error('Recebimento já vinculado a outro acordo.');});
 var mensal=['individual','dupla'].includes(c.plano.modalidade), ref=String(d.referencia||''), prox=String(d.proximo||'');
 if(mensal&&ref){if(!VD834_data_(ref)||ref>today||!VD834_data_(prox)||prox<=today||prox<=ref)throw Error('Informe referência real e próximo vencimento futuro.');var day=Number(ref.slice(8)), y=Number(prox.slice(0,4)), m=Number(prox.slice(5,7))-1;if(Number(prox.slice(8))!==Math.min(day,new Date(Date.UTC(y,m+1,0)).getUTCDate()))throw Error('Próximo vencimento incompatível com a referência.');}
 else if(prox)throw Error('Informe a referência primeiro.');
 if(saldo>0&&(d.gerarSaldo!==true||!VD834_data_(d.vencimentoSaldo)))throw Error('Autorize e informe o vencimento do saldo pendente.');c.plano.avaliacaoTabela=c.plano.avaliacao;c.plano.avaliacao=aval;c.status='Confirmado';c.confirmadoEm=today;c.dataAvaliacao=mensal?ref:'';c.regularizacao={pagamentos:escolhidos,proximo:prox,saldoCentavos:saldo,registradoEm:new Date().toISOString()};var anteriorSaldo=pags.find(function(x){return x.id==='VD14511-S-'+c.id;});if(anteriorSaldo&&(anteriorSaldo.centavos!==saldo||anteriorSaldo.recebimento))throw Error('Saldo anterior divergente. Confira Recebimentos.');if(novoPago){VD834_aba_(true).appendRow([novoPago.id,novoPago.codigo,novoPago.descricao,novoPago.centavos,novoPago.vencimento,novoPago.recebimento,novoPago.forma,'']);SpreadsheetApp.flush();}if(saldo>0){if(d.gerarSaldo!==true||!VD834_data_(d.vencimentoSaldo))throw Error('Autorize e informe o vencimento do saldo da avaliação.');vd144Linha_('VD14511-S-'+c.id,c,'Saldo da avaliação física inicial',saldo/100,d.vencimentoSaldo,pags);SpreadsheetApp.flush();}props.setProperty(key,JSON.stringify(c));return {ok:true,contrato:c};
 }
 if(d.operacao==='confirmar'){
 if(!c||c.id!==d.anterior||c.status!=='Rascunho')throw Error('Reabra o acordo antes de confirmar.');
 var today=Utilities.formatDate(new Date(),'America/Sao_Paulo','yyyy-MM-dd');
 if(VD834_lista_(codigo).some(function(x){return x.id!=='VD144-I-'+c.id&&x.id!=='VD144-A-'+c.id;}))throw Error('Aluno com histórico financeiro: confirme a migração manualmente antes de ativar cobranças automáticas.');
 c.status='Confirmado';c.confirmadoEm=today;c.dataAvaliacao='';
 vd144Inicial_(c,today);props.setProperty(key,JSON.stringify(c));return {ok:true,contrato:c};
 }
 if(d.operacao!=='salvar')return {ok:true,contrato:c,planos:planos,revisao:raw,revisaoContrato:old||'',recebimentos:VD834_lista_(codigo).filter(function(x){return !!x.recebimento;})};
 if(c&&c.status==='Confirmado')throw Error('Acordo confirmado: alteração contratual será disponibilizada em etapa posterior.');
 if(d.revisao!==raw||d.anterior!==(c?c.id:''))throw Error('Dados alterados. Reabra o cadastro.');
 var p=planos.find(function(x){return x.id===d.planoId;});if(!p)throw Error('Plano inválido.');
 var parceiro=p.modalidade==='dupla'?normCodigo(d.parceiro):'';if(p.modalidade==='dupla'&&(!parceiro||parceiro===codigo||!alunos.some(function(a){return normCodigo(a.codigo)===parceiro;})))throw Error('Selecione outro aluno como parceiro.');
 var v=d.valorNegociado;if(typeof v!=='number'||!isFinite(v)||v<0.01||v>100000||Math.abs(v*100-Math.round(v*100))>0.000001)throw Error('Valor negociado inválido.');
 var snapshot=Object.assign({},p,{valorTabela:p.valor,valor:Math.round(v*100)/100});
 var mensal=['individual','dupla'].indexOf(p.modalidade)>=0; var ref=mensal?String(d.dataAvaliacao||''):''; if(ref&&!VD834_data_(ref))throw Error('Data de avaliação inválida.'); var aviso=Number(d.avisoDias||3);if(![1,3,5,7].includes(aviso))throw Error('Antecedência inválida.'); var novo={dataAvaliacao:ref,avisoDias:aviso,id:Utilities.getUuid(),codigo:codigo,plano:snapshot,parceiro:parceiro,data:new Date().toISOString(),status:'Rascunho'};
 if(c)props.setProperty('VD142H:'+c.id,old);props.setProperty(key,JSON.stringify(novo));return {ok:true,contrato:novo};
 }finally{lock.releaseLock();}
}

// VD144: usa exclusivamente o acionador verificarLembretes existente.
function vd144Linha_(id,c,desc,valor,due,pags){
 if(valor<=0||pags.some(function(x){return x.id===id;}))return;
 var a=acharAluno_(c.codigo);if(!a)throw Error('Aluno inexistente.');
 VD834_aba_(true).appendRow([id,a.codigo,desc,Math.round(valor*100),due,'','','']);
 pags.push({id:id,codigo:a.codigo,descricao:desc,centavos:Math.round(valor*100),vencimento:due,recebimento:''});
}
function vd144Inicial_(c,today){var pags=VD834_lista_(c.codigo);vd144Linha_('VD144-I-'+c.id,c,['individual','dupla'].includes(c.plano.modalidade)?'Mensalidade inicial':'Plano contratado',c.plano.valor,today,pags);vd144Linha_('VD144-A-'+c.id,c,'Avaliação física inicial',c.plano.avaliacao,today,pags);SpreadsheetApp.flush();}
function vd144Sincronizar_(props,today){
 var pags=VD834_lista_(''), sh=planilha().getSheetByName('Avaliacoes'), rows=sh&&sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,2).getValues():[];
 listarAlunos_().forEach(function(al){
 if(String(al.status).toLowerCase()!=='ativo')return;
 var key='VD142:'+normCodigo(al.codigo),raw=props.getProperty(key);if(!raw)return;var c=JSON.parse(raw);
 if(c.status!=='Confirmado'||!['individual','dupla'].includes(c.plano.modalidade))return;
 var initial=pags.find(function(x){return x.id==='VD144-I-'+c.id;}), av=pags.find(function(x){return x.id==='VD144-A-'+c.id;});
 if(c.regularizacao){if(c.regularizacao.saldoCentavos>0){var saldoPago=pags.find(function(x){return x.id==='VD14511-S-'+c.id;});if(!saldoPago||!saldoPago.recebimento||saldoPago.centavos!==c.regularizacao.saldoCentavos)return;}if(!c.regularizacao.pagamentos.every(function(p){return pags.some(function(x){return x.id===p.id&&x.recebimento===p.recebimento&&x.centavos===p.centavos&&normCodigo(x.codigo)===normCodigo(al.codigo);});}))return;}else if(!initial||!initial.recebimento||(c.plano.avaliacao>0&&(!av||!av.recebimento)))return;
 if(!c.dataAvaliacao){var dates=rows.filter(function(r){return normCodigo(r[0])===normCodigo(al.codigo);}).map(function(r){var s=fmtData(r[1]);return /^\d{4}-\d{2}-\d{2}$/.test(s)?s:normData(s).split('/').reverse().join('-');}).filter(function(s){return VD834_data_(s)&&s>=c.confirmadoEm&&s<=today;}).sort();if(!dates.length)return;c.dataAvaliacao=dates[0];props.setProperty(key,JSON.stringify(c));}
 var ref=c.dataAvaliacao, day=Number(ref.slice(8)), y=Number(ref.slice(0,4)), m=Number(ref.slice(5,7))-1;
 var horizon=new Date(Date.parse(today)+7*86400000).toISOString().slice(0,10);
 for(var i=1;i<=1200;i++){var dt=new Date(Date.UTC(y,m+i,1)),yy=dt.getUTCFullYear(),mm=dt.getUTCMonth(),due=new Date(Date.UTC(yy,mm,Math.min(day,new Date(Date.UTC(yy,mm+1,0)).getUTCDate()))).toISOString().slice(0,10);if(due>horizon)break;if(c.regularizacao&&due<(c.regularizacao.proximo||c.confirmadoEm))continue;if(!pags.some(function(x){return normCodigo(x.codigo)===normCodigo(al.codigo)&&x.vencimento===due&&/^mensalidade\b/i.test(x.descricao);}))vd144Linha_('VD144-M-'+c.id+'-'+due,c,'Mensalidade',vd145Valor_(c,due),due,pags);}
 });SpreadsheetApp.flush();return pags;
}

function vd145Valor_(c,due){var v=c.plano.valor;var a=c.alteracoes||[];for(var i=a.length-1;i>=0;i--){if(due<=a[i].data)v=a[i].valorAnterior;}return v;}

// 14.5.2: documentos independentes do financeiro; nenhuma alteração de gatilhos.



function vdCapacidade_(){
 var r={ok:true,emailRestante:null,driveUsado:null,driveLimite:null};
 try{r.emailRestante=MailApp.getRemainingDailyQuota();}catch(e){}
 try{r.driveUsado=DriveApp.getStorageUsed();r.driveLimite=DriveApp.getStorageLimit();}catch(e){}
 return r;
}

/* Missão 14.6.2 — perfil pessoal restrito ao treinador. */
var VD1462_PERFIL_ = 'Perfil_Contratual_VD1462';
var VD1462_CAMPOS_ = ['cpf','nascimento','responsavel','cpfResponsavel','cep','logradouro','numero','complemento','bairro','cidade','estado','enderecoLegado'];

function vd09AcordoAluno_(codigo) {
  var raw = PropertiesService.getScriptProperties().getProperty('VD142:' + normCodigo(codigo));
  var acordo = raw ? JSON.parse(raw) : null;
  return acordo && normCodigo(acordo.codigo) === normCodigo(codigo) &&
    ['Confirmado','Encerrado'].includes(acordo.status) && acordo.plano ? acordo : null;
}

function vd141Plano_(p,n,obs){
 var tec=vdSomenteTecnica_(obs).slice(10,-1),blocos=tec==='Rest-pause'||tec==='Cluster';
 if(tec&&['Drop-set','Rest-pause','Cluster','Pirâmide crescente','Pirâmide decrescente'].indexOf(tec)<0)throw Error('Use a orientação da técnica selecionada ou a prescrição convencional.');
 if(!Array.isArray(p)||p.length!==n||!n||n>100)throw Error('Confira a quantidade de séries.');
 function num(x,min,max,int){if(typeof x!=='number'||!isFinite(x)||x<min||x>max||(int?x%1:Math.abs(x*100-Math.round(x*100))>0.00001))throw Error('Confira os números de cada série.');return x;}
 var etapas=0;
 var plano=p.map(function(s){
  var ant=num(s.k,0,10000,false),semCarga=s.semCarga47===true&&s.k===0&&Array.isArray(s.d)&&s.d.every(function(x){return x.k===0;});
  if(!Array.isArray(s.d))throw Error('Confira as etapas.');
  if(tec.indexOf('Pirâmide')===0&&s.d.length)throw Error('Escolha Convencional para combinar com reduções.');
  var drops=s.d.map(function(t){
   if(blocos){etapas++;return {k:s.k,r:num(t.r,1,1000,true),pausa:num(t.pausa,1,3600,true)};}
   var k=num(t.k,0,10000,false);if(!semCarga&&k>=ant)throw Error('A carga deve diminuir em cada redução. Informe também a carga inicial.');ant=k;etapas++;return {k:k,r:num(t.r,1,1000,true)};});
  var serie={t:num(s.t,0,2,true),k:s.k,r:num(s.r,1,1000,true),p:num(s.p,1,3600,true),c:num(s.c,0,120,true),i:num(s.i,0,600,true),d:drops};if(semCarga)serie.semCarga47=true;return serie;
 });
 if(!etapas&&(tec==='Drop-set'||blocos))throw Error(blocos?'Defina ao menos um bloco adicional.':'Defina ao menos uma redução.');
 if(etapas+n>180)throw Error('Excesso de etapas para o registro.');
 return plano;
}
function vd141Salvar_(d){
 exigirTreinador(d.pin);checarCodigo(d.codigo);
 var lock=LockService.getScriptLock();lock.waitLock(15000);
 try{
  var sh=aba(ABA_PRESC),rows=vd4LinhasPresc_(sh),alvo=normCodigo(d.codigo),ids=[];
  rows.forEach(function(r,i){if(normCodigo(r[0])===alvo&&numero(r[2])===Number(d.semana)&&texto(r[3])===d.sessao&&vd4MetaPresc_(r).id===d.posicao)ids.push(i);});
  if(ids.length!==1)throw Error('Reabra a prescrição. O exercício mudou.');
  var r=rows[ids[0]],m=vd4MetaPresc_(r);
  if(texto(r[5])!==d.exercicio||(m.revisao14||'')!==d.antes)throw Error('Prescrição atualizada. Reabra a tela.');
  var anterior462=JSON.stringify(m.plano14||null);
  if(d.plano===null){delete m.plano14;}
  else{
   if(vdSomenteTecnica_(r[11])!==texto(d.tecnica47))throw Error('A técnica mudou. Reabra a prescrição.');
   m.plano14=vd141Plano_(d.plano,numero(r[6]),r[11]);
  }
  if(anterior462===JSON.stringify(m.plano14||null))return {ok:true,igual:true};
  m.revisao14=Utilities.getUuid();
  var json=JSON.stringify(m);if(json.length>45000)throw Error('Estrutura muito extensa.');
  vd4Coluna_(sh,14,'VDIAS_R4_Posicao',true);
  salvarVersaoPrescVD_(alvo,'Antes de personalizar séries');
  sh.getRange(ids[0]+2,14).setValue(json);SpreadsheetApp.flush();return {ok:true};
 }finally{lock.releaseLock();}
}
