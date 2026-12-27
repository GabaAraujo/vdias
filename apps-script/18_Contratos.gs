function vd14522Data_(v){v=texto(v);if(/^\d{2}\/\d{2}\/\d{4}$/.test(v))v=v.split('/').reverse().join('-');return VD834_data_(v)?v:'';}
function vd14522Cpf_(v){v=String(v||'').replace(/\D/g,'');if(v.length!==11||/^(\d)\1+$/.test(v))return false;for(var n=9;n<=10;n++){var s=0;for(var i=0;i<n;i++)s+=Number(v[i])*(n+1-i);if(Number(v[n])!==(s*10%11)%10)return false;}return true;}
function vd1462DataBr_(iso) {
  return VD834_data_(iso) ? String(iso).split('-').reverse().join('/') : '';
}

function vd1462CpfErros_(d) {
  var erros = [];
  if (!texto(d.cpf)) erros.push('CPF do aluno não cadastrado. Abra Editar aluno > Identificação pessoal, preencha o CPF, salve e reabra a Central.');
  else if (!vd14522Cpf_(d.cpf)) erros.push('CPF do aluno inválido. Corrija em Editar aluno > Identificação pessoal e reabra a Central.');
  if (!vd14522Cpf_(d.cpfPrestador)) erros.push('CPF do prestador ausente ou inválido. Confira os dados do prestador na configuração do contrato.');
  return erros;
}

function vd1462PrestadorPadrao_(){return {cpfPrestador:'12864526603',enderecoPrestador:'RUA ENGENHEIRO SIMÃO LACERDA, 121 - SALA 304 CENTRO- ITABIRITO -MG'};}
function vd14522Dados_(codigo,aluno,c,d,perfil,soHorarios) {
  var p = perfil || vd1462Perfil_(codigo);
  var props = PropertiesService.getScriptProperties();
  var prestador = JSON.parse(props.getProperty('VD14522:PRESTADOR')||'{}');
  var opcoes = JSON.parse(props.getProperty('VD1462:OPCOES:'+codigo)||'{}');
  var data = Object.assign(vd1462PrestadorPadrao_(),prestador,p.perfil);
  data.inicio = vd14522Data_(opcoes.inicio || p.legado.inicio || aluno.inicio);
  data.condicoes = opcoes.condicoes === undefined ? texto(p.legado.condicoes) : opcoes.condicoes;
  if (d && Object.prototype.hasOwnProperty.call(d,'inicio')) {
    data.inicio = vd14522Data_(d.inicio);
    if (!data.inicio) throw Error('Data de início inválida.');
  }
  if (d && Object.prototype.hasOwnProperty.call(d,'condicoes')) {
    data.condicoes = texto(d.condicoes);
    if (data.condicoes.length>1500) throw Error('Condições especiais excedem 1.500 caracteres.');
  }
  var a = p.perfil;
  var completo = a.logradouro && a.numero && a.bairro && a.cidade && a.estado && a.cep;
  data.endereco = completo ? [a.logradouro+', '+a.numero,a.complemento,a.bairro,a.cidade+'/'+a.estado,a.cep].filter(Boolean).join(' · ') : (a.enderecoLegado||'');
  var hoje = vd1462Hoje_(), ref = data.inicio > hoje ? data.inicio : hoje;
  var sh = planilha().getSheetByName(ABA_HORARIOS);
  var hs = sh ? lerHorariosVD_(sh).filter(function(x){
    var inicio = vd14522Data_(x.inicioVigencia), fim = vd14522Data_(x.fimVigencia);
    return normCodigo(x.codigo)===codigo && x.status==='Ativo' && inicio && inicio<=ref && (!x.fimVigencia || fim && fim>=ref);
  }) : [];
  var incompat = hs.filter(function(x){return Number(x.duracao)!==60;});
  data.local = Array.from(new Set(hs.map(function(x){return x.academia;}))).join(' / ');
  data.horario = hs.map(function(x){return x.dia+' '+x.hora+' ('+x.duracao+' min, '+x.academia+')';}).join('; ');
  data.duracao = 'até 60 minutos';
  var calendario = soHorarios ? [] : vd1462AgendaCalendario_(ref.slice(0,4)+'-01-01',ref.slice(0,4)+'-12-31');
  data.calendario = calendario.map(function(e){
    return vd1462DataBr_(e.inicio)+(e.fim===e.inicio?'':' a '+vd1462DataBr_(e.fim))+' · '+e.tipo+' · '+e.descricao+(e.comunicacao?' (comunicado em '+vd1462DataBr_(e.comunicacao)+')':'')+(e.fonte?' | '+e.fonte:'');
  }).join('\n') || 'Nenhuma entrada no período de referência.';
  return {dados:data,calendario:calendario,horarios:hs.length,nome:aluno.nome,codigo:codigo,tipo:aluno.tipo,
    freqTreino:aluno.freq,referenciaHorarios:ref,email:aluno.email,whatsapp:aluno.whatsapp,
    perfilConfirmado:p.confirmado,avisos:p.avisos,cpfPendencias:soHorarios?[]:vd1462CpfErros_(data),horariosIncompativeis:incompat.map(function(x){return x.dia+' '+x.hora+' ('+x.duracao+' min)';})};
}

function vd1462DadosEmissao_(auto) {
  var d = auto.dados, nasc = vd14522Data_(d.nascimento);
  if (!auto.perfilConfirmado) throw Error('Confira e salve os dados pessoais na edição do aluno antes de emitir.');
  if (!nasc || nasc>vd1462Hoje_()) throw Error('Confira o nascimento na edição do aluno.');
  var cpfPendencias = vd1462CpfErros_(d);
  if (cpfPendencias.length) throw Error(cpfPendencias.join(' '));
  var ano = Number(d.inicio.slice(0,4))-18;
  var limite = String(ano)+d.inicio.slice(4);
  if (!VD834_data_(limite)) limite = ano+'-02-28';
  if (nasc>d.inicio) throw Error('O nascimento é posterior ao início do contrato.');
  if (nasc>limite && (!texto(d.responsavel)||!vd14522Cpf_(d.cpfResponsavel)||d.cpf===d.cpfResponsavel)) {
    throw Error('Informe o nome e um CPF próprio do responsável legal na edição do aluno.');
  }
  if (auto.horariosIncompativeis.length) throw Error('Revise a duração em Gerenciar horários contratados: '+auto.horariosIncompativeis.join('; '));
}

function vd1462Registro_(d,codigo,c,linhas,imagem,calendario) {
  var versao = '2026.12-14.6.5-r2';
  var serial = JSON.stringify([codigo,c.id,versao,linhas,imagem,calendario]);
  var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,serial,Utilities.Charset.UTF_8);
  var id = 'VD1462-'+Utilities.base64EncodeWebSafe(digest).replace(/=+$/,'');
  var doc = {id:id,emitido:new Date().toISOString(),acordo:c.id,versao:versao,linhas:linhas,imagem:imagem,calendario:calendario};
  if (d.operacao==='previa') {
    var prova = Utilities.getUuid()+Utilities.getUuid();
    CacheService.getScriptCache().put('VD1462P:'+d.sessaoInterna+':'+prova,id,900);
    return {ok:true,documento:doc,prova:prova};
  }
  if (!/^[a-f0-9-]{72}$/i.test(String(d.prova)) ||
      CacheService.getScriptCache().get('VD1462P:'+d.sessaoInterna+':'+d.prova)!==id) throw Error('Dados alterados ou prévia expirada. Gere nova prévia.');
  var ss = planilha(), sh = ss.getSheetByName('ContratosVD14521');
  if (!sh) {
    sh = ss.insertSheet('ContratosVD14521');
    sh.appendRow(['Codigo','ID','Documento JSON']);
  }
  var n = sh.getLastRow(), existente = n>1 ? sh.getRange(2,2,n-1,1).createTextFinder(id).matchEntireCell(true).findNext() : null;
  if (existente) return {ok:true,documento:JSON.parse(sh.getRange(existente.getRow(),3).getValue()),reutilizado:true};
  serial = JSON.stringify(doc);
  if (serial.length > 49000) throw Error('Documento excede o limite de armazenamento.');
  sh.appendRow([/^[=+@-]/.test(codigo)?"'"+codigo:codigo,id,serial]);
  SpreadsheetApp.flush();
  return {ok:true,documento:doc};
}

function vd1452Documento_(d){
 var codigo=normCodigo(d.codigo);
 var lock=LockService.getScriptLock();lock.waitLock(10000);try{
 var aluno=acharAluno_(codigo);if(!aluno)throw Error('Aluno inexistente.');
 var props=PropertiesService.getScriptProperties(), rawAcordo=props.getProperty('VD142:'+codigo);
 if (d.operacao==='historico') {
   var key='VD1452:'+codigo+':', all=props.getProperties();
   var docs=[];
   function adicionarRegistro(raw) {
     try {
       var doc = JSON.parse(raw);
       if (doc && typeof doc === 'object' && !Array.isArray(doc)) docs.push(doc);
     } catch (_) {
       docs.push({indisponivel:true});
     }
   }
   Object.keys(all).filter(function(k){return k.indexOf(key)===0;}).forEach(function(k){adicionarRegistro(all[k]);});
   var hist=planilha().getSheetByName('ContratosVD14521');
   if(hist && hist.getLastRow()>1) {
     hist.getRange(2,1,hist.getLastRow()-1,1).createTextFinder(codigo).matchEntireCell(true).findAll().forEach(function(cell){
       adicionarRegistro(hist.getRange(cell.getRow(),3).getValue());
     });
   }
   return {ok:true,documentos:docs.sort(function(a,b){return String(b.emitido||'').localeCompare(String(a.emitido||''));})};
 }
 if (['dados','salvarOpcoes'].includes(d.operacao)) {
   if(!rawAcordo)throw Error('Aluno sem acordo vigente na Gestão comercial.');
   var acordo=JSON.parse(rawAcordo);
   var visual=vd14522Dados_(codigo,aluno,acordo,d);
   if(d.operacao==='salvarOpcoes') props.setProperty('VD1462:OPCOES:'+codigo,JSON.stringify({inicio:visual.dados.inicio,condicoes:visual.dados.condicoes}));
   return Object.assign({ok:true,revisaoContrato:rawAcordo,plano:acordo.plano,dataAvaliacao:acordo.dataAvaliacao,statusAcordo:acordo.status},visual);
 }
 var raw=rawAcordo;if(!raw||raw!==d.revisaoContrato)throw Error('Acordo alterado. Reabra o aluno.');var c=JSON.parse(raw);if(!['individual','dupla'].includes(c.plano.modalidade))throw Error('Modelo mestre presencial mensal. Modalidade avulsa ou online exige modelo específico aprovado.');if(!['Rascunho','Confirmado'].includes(c.status))throw Error('Acordo não vigente.');
 function campo(v,n){v=texto(v);if(!v||v.length>n)throw Error('Complete os dados contratuais.');return v;}
 var auto=vd14522Dados_(codigo,aluno,c,d);
 if(auto.horarios!==Number(c.plano.frequencia)) throw Error('Divergência: '+auto.horarios+' horários fixos e '+c.plano.frequencia+' atendimentos no acordo. Confira Gerenciar horários contratados e Gestão comercial.');
 vd1462DadosEmissao_(auto);
 var pedido=d;
 d=auto.dados;
 var cpf=campo(d.cpf,30), endereco=campo(d.endereco,300), prestador=campo(d.enderecoPrestador,300), inicio=campo(d.inicio,10);if(!VD834_data_(inicio))throw Error('Data de início inválida.');
 var local=c.plano.modalidade==='online'?'Atendimento remoto; avaliação presencial opcional mediante agendamento.':campo(d.local,300);
 var horario=['individual','dupla'].includes(c.plano.modalidade)?campo(d.horario,1500):'';
 var p=c.plano, mensal=['individual','dupla'].includes(p.modalidade), dinheiro=function(v){return 'R$ '+Number(v).toFixed(2).replace('.',',');};
 var modelo={"privacy": ["Aviso de privacidade", "Controlador: Vilian Dias Marcelino, CREF 054511-G/MG. Contato: vdtraining3@gmail.com. Dados de identificação, contato, contrato, agenda e pagamentos são usados para execução contratual, cumprimento de obrigações legais e exercício regular de direitos, conforme aplicável. Dados de saúde, anamnese, medidas e imagens de avaliação podem ser sensíveis e exigem base do art. 11 da LGPD. Para acompanhamento ordinário, solicita-se consentimento específico abaixo; outras bases legais somente quando efetivamente aplicáveis.", "Armazenamento e direitos", "O V.DIAS utiliza serviços Google (Apps Script, Sheets, Drive, Agenda e Gmail, conforme a função), e WhatsApp quando escolhido para comunicação. Fornecedores podem processar dados conforme seus termos e mecanismos legais de transferência internacional aplicáveis. O acesso deve ser limitado ao necessário. Os dados são mantidos durante o atendimento e posteriormente apenas pelo tempo necessário às obrigações legais, defesa de direitos ou outra finalidade legítima aplicável, com eliminação ou anonimização quando cabível. Solicitações de acesso, correção, informação, eliminação, revogação e demais direitos podem ser encaminhadas ao contato acima. A revogação não invalida tratamento anterior lícito; se impedir avaliação segura, o atendimento poderá ser adaptado ou interrompido com acerto proporcional.", "Consentimento específico para saúde", "[ ] Autorizo o tratamento dos dados de saúde e medidas estritamente necessários à triagem, prescrição e acompanhamento físico individual.\n[ ] Autorizo, facultativamente, fotografias privadas de evolução para acompanhamento, sem divulgação pública.\nAssinatura do aluno/responsável: __________________ Data: __________", ""], "image": ["Autorização facultativa de imagem e voz", "A contratação não depende desta autorização.\n[ ] Autorizo divulgação de fotos.  [ ] Autorizo vídeos e voz.  [ ] Autorizo depoimentos.\n[ ] Não autorizo divulgação.\nFinalidade: divulgação profissional e promocional do V.DIAS em redes sociais, site e portfólio. Autorização gratuita, por prazo indeterminado, revogável pelo contato indicado. A revogação impede novas publicações e enseja remoção dos canais sob controle do profissional em prazo razoável, ressalvadas limitações legais e técnicas. Não inclui divulgação de informações clínicas ou medidas sem autorização específica. Para menores, exige-se autorização do responsável e observância do melhor interesse.\nNome: __________________________\nAssinatura: _____________________ Data: __________"]};
 var online=p.modalidade==='online';
 var avaliacao=online?'Facultativa, incluída no plano, sem adicional.':'Obrigatória no primeiro mês, antes do início dos treinos; cobrança única: '+dinheiro(p.avaliacao)+(Number(p.avaliacao)===0?' (bonificada).':'.');
 var linhas=['V.DIAS | PERFORMANCE & PROPÓSITO','Contrato de prestação de serviços','Quadro de contratação individual',
 'Aluno: '+aluno.nome+' | CPF: '+cpf+' | Nascimento: '+vd1462DataBr_(d.nascimento)+' | Endereço: '+endereco,
 'Responsável legal (se aplicável): '+(texto(d.responsavel)||'Não aplicável')+(d.responsavel&&d.cpfResponsavel?' | CPF: '+d.cpfResponsavel:''),
 'Contratado: Vilian Dias Marcelino | CREF 054511-G/MG | CPF: '+campo(d.cpfPrestador,30)+' | Endereço profissional: '+prestador,
 'Plano: '+p.nome+' | Modalidade: '+p.modalidade+' | Frequência: '+(mensal?p.frequencia+' sessões semanais':online?p.dias+' dias corridos':'Uma sessão avulsa')+' | Duração: '+(online?'Não aplicável':d.duracao),
 'Academia: '+local+' | Horários: '+(horario||'Conforme modalidade'),
 'Início: '+vd1462DataBr_(inicio)+' | '+(mensal?'Mensalidade individual':'Valor do plano')+': '+dinheiro(p.valor)+' | Vencimento: '+(mensal?(c.dataAvaliacao?'dia '+Number(c.dataAvaliacao.slice(8))+' (último dia nos meses mais curtos)':'a definir pela avaliação inicial'):'Não aplicável'),
 'Avaliação física: '+avaliacao+' | Condições especiais: '+(texto(d.condicoes)||'Nenhuma informada'),
 'Calendário de descansos/feriados informado: '+(mensal?d.calendario:'Não aplicável'),
 'Contato do aluno: '+(aluno.email||'')+' / '+(aluno.whatsapp||'')];
 linhas.push('Avaliações posteriores somente mediante solicitação ou acordo prévio, sem cobrança mensal recorrente.');
 linhas.push.apply(linhas,vd1464Clausulas_(aluno,c,d));
 linhas.push('Anexo A | Privacidade e saúde');
 linhas.push.apply(linhas,modelo.privacy);
 var imagem=['Anexo B | Direito de imagem'].concat(modelo.image);
 return vd1462Registro_(pedido,codigo,c,linhas,imagem,auto.calendario);
 }finally{lock.releaseLock();}
}
function vd146Abrir_(d){
 var codigo=normCodigo(d.codigo);if(!acharAluno_(codigo))throw Error('Aluno inexistente.');
 var token=Utilities.getUuid()+Utilities.getUuid();CacheService.getScriptCache().put('VD146T:'+token,JSON.stringify({codigo:codigo,pin:d.pin}),120);
 return {ok:true,url:ScriptApp.getService().getUrl()+'?contrato=1#'+token};
}
function vd146Entrar(token){
 return vd4Interno_(function () {
 if(!/^[a-f0-9-]{72}$/i.test(String(token))) throw Error('Link inválido.');
 var lock=LockService.getScriptLock();lock.waitLock(10000);try{var cache=CacheService.getScriptCache(),key='VD146T:'+String(token),raw=cache.get(key);if(!raw)throw Error('Link expirado. Abra novamente pelo painel.');cache.remove(key);var s=JSON.parse(raw);exigirTreinador(s.pin);var id=Utilities.getUuid()+Utilities.getUuid();cache.put('VD146S:'+id,raw,1800);return {ok:true,sessao:id};}finally{lock.releaseLock();}
 });
}
function vd146Api(id,d){
 return vd4Interno_(function () {
 if(!/^[a-f0-9-]{72}$/i.test(String(id))) throw Error('Sessão inválida.');
 var raw=CacheService.getScriptCache().get('VD146S:'+id);
 if(!raw)throw Error('Sessão expirada. Reabra pelo painel.');
 var s=JSON.parse(raw);
 exigirTreinador(s.pin);
 var op=d && d.operacao;
 if(!['dados','salvarOpcoes','previa','emitir','historico'].includes(op)) throw Error('Operação inválida.');
 var req={codigo:s.codigo,sessaoInterna:id,operacao:op};
 if(['dados','salvarOpcoes','previa','emitir'].includes(op)) {
   if (d.inicio!==undefined) req.inicio=d.inicio;
   if (d.condicoes!==undefined) req.condicoes=d.condicoes;
 }
 if(op==='previa'||op==='emitir') req.revisaoContrato=d.revisaoContrato;
 if(op==='emitir') req.prova=d.prova;
 return vd1452Documento_(req);
 });
}

function vd1464Clausulas_(aluno,acordo,d) {
  var fonte=["INSTRUMENTO PARTICULAR DE PRESTAÇÃO DE SERVIÇOS DE PERSONAL TRAINER", "Pelo presente instrumento particular de prestação de serviços, de um lado, na qualidade de CONTRATADO, VILIAN DIAS MARCELINO, profissional de educação física, inscrito no Conselho Regional de Educação Física sob o nº 054511-G/MG, residente e domiciliado à [ENDEREÇO COMPLETO]; e, de outro lado, na qualidade de CONTRATANTE, [NOME COMPLETO DO CONTRATANTE], portador do CPF nº [NÚMERO DO CPF], residente e domiciliado à [ENDEREÇO COMPLETO]; têm entre si, justo e acordado, o presente contrato, que se regerá pelas cláusulas e condições seguintes:", "CLÁUSULA PRIMEIRA – DO OBJETO", "1.1. O presente instrumento tem por objeto a prestação de serviços profissionais de treinamento físico personalizado pelo CONTRATADO em favor do CONTRATANTE, compreendendo a elaboração de programa individualizado de exercícios físicos, o acompanhamento técnico presencial, a orientação postural, a supervisão contínua da execução dos movimentos e a avaliação periódica da evolução das sessões de treino.", "1.2. Os serviços serão executados no seguinte endereço e estabelecimento: na cidade de Itabirito/MG, e a academia de treino será indicada em campo próprio a ser preenchido: [NOME DA ACADEMIA], respeitando-se os dias e horários previamente ajustados entre as partes, conforme disponibilidade mútua formalizada por escrito ou por canais eletrônicos de comunicação.", "CLÁUSULA SEGUNDA – DAS OBRIGAÇÕES DO CONTRATADO", "2.1. Constituem obrigações primordiais do CONTRATADO:", "2.1.1. Elaborar, periodizar, prescrever e atualizar periodicamente o programa de treinamento físico individualizado em observância às metas estabelecidas, ao nível de aptidão física e às eventuais limitações clínicas previamente informadas pelo CONTRATANTE;", "2.1.2. Prestar o devido acompanhamento técnico presencial durante as sessões ajustadas, zelando pela correta execução biomecânica dos exercícios, pela segurança do praticante e pela adequação das cargas aplicadas;", "2.1.3. Manter absoluto sigilo, discrição e confidencialidade sobre todas as informações de saúde, dados clínicos, hábitos e dados pessoais do CONTRATANTE a que tiver acesso em virtude deste ajuste, em estrita observância à Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018);", "2.1.4. Comunicar formalmente e com antecedência prévia ao CONTRATANTE qualquer eventual impossibilidade de comparecimento às sessões regulares, apresentando a respectiva justificativa técnica ou de força maior.", "CLÁUSULA TERCEIRA – DAS OBRIGAÇÕES DO CONTRATANTE", "3.1. Constituem obrigações primordiais do CONTRATANTE:", "3.1.1. Comparecer pontualmente no local ajustado e trajado com vestimenta e calçados apropriados à prática de atividades físicas, ciente de que eventuais atrasos injustificados de sua parte não implicarão em prorrogação do horário de término da sessão;", "3.1.2. Fornecer, previamente ao início das atividades físicas, de forma integral, fidedigna, completa e verídica, todas as informações concernentes ao seu histórico de saúde, exames clínicos, lesões preexistentes, restrições ortopédicas, afecções cardiovasculares, uso de medicamentos contínuos e contraindicações médicas, respondendo civil e penalmente pela veracidade e exatidão das declarações prestadas;", "3.1.3. Efetuar com rigorosa pontualidade o pagamento dos honorários profissionais devidos ao CONTRATADO, nos valores, datas de vencimento e condições pactuadas neste contrato;", "3.1.4. Comunicar eventual ausência em sessão reservada com antecedência mínima de 90 minutos, conforme a Cláusula Quinta.", "CLÁUSULA QUARTA – DOS HONORÁRIOS E DO PAGAMENTO", "4.1. Pelos serviços contratados, o CONTRATANTE pagará ao CONTRATADO a quantia mensal e líquida de [VALOR DA MENSALIDADE], a título de remuneração pela disponibilidade profissional e assessoria física técnica prestada.", "4.2. O pagamento mensal é antecipado para o ciclo a que se refere. O vencimento segue o dia de referência da avaliação física inicial indicado no quadro de contratação. Nos meses em que esse dia não existir, o vencimento será no último dia do mês.", "4.3. O pagamento será feito pelo meio acordado por escrito entre as partes. O comprovante deve identificar o pagamento, e a quitação depende do efetivo recebimento.", "4.4. O atraso no adimplemento dos honorários sujeitará o CONTRATANTE ao pagamento de multa moratória irremediável de 2% (dois por cento) sobre o valor total do débito em aberto, acrescido de juros de mora legais de 1% (um por cento) ao mês, calculados pro rata die a contar do primeiro dia de inadimplência, além de correção monetária pelo IPCA/IBGE incidente até a data da efetiva e integral liquidação.", "4.5. A primeira mensalidade será devida e paga no ato da assinatura do presente contrato, ou antes do início da prestação dos serviços, constituindo o adimplemento condição essencial para o início dos treinamentos.", "CLÁUSULA QUINTA – DA REPOSIÇÃO DE AULAS", "5.1. Se o aluno não puder comparecer a uma sessão específica, deverá avisar por escrito no canal acordado com pelo menos 90 (noventa) minutos de antecedência em relação ao horário de início.", "5.2. Quando o horário estiver à disposição do aluno, faltas por motivos pessoais, como viagens ou compromissos particulares, não dão direito a reposição, mesmo com aviso de 90 (noventa) minutos ou mais. A reposição é prevista somente em caso de impedimento de comparecer comprovado por atestado médico que abranja a data da sessão ou de luto comprovado pelo falecimento de pai, mãe, filho, filha, irmão, irmã, avô ou avó. Nessas duas situações, se não for possível avisar com 90 minutos de antecedência, o aluno deverá comunicar a ausência assim que possível.", "5.3. A reposição acordada será confirmada pelo canal de comunicação escolhido pelas partes, com indicação de data, horário e local. O aviso de ausência em uma sessão não encerra o plano mensal.", "CLÁUSULA SEXTA – DA AUSÊNCIA DO CONTRATADO", "6.1. Se o treinador deixar de realizar um atendimento confirmado por motivo a ele atribuível, fora do descanso programado, oferecerá reposição. Se a reposição for inviável, o aluno terá crédito ou devolução proporcional ao serviço não disponibilizado. Impedimentos decorrentes exclusivamente do funcionamento da academia seguem a Cláusula Oitava.", "6.2. O treinador poderá programar até cinco dias úteis de descanso no meio do ano e até cinco dias úteis após o Natal. As datas serão publicadas no calendário profissional e comunicadas por escrito ao aluno com pelo menos 30 (trinta) dias corridos de antecedência. Os descansos previstos neste contrato e comunicados no prazo integram o calendário do plano e não geram desconto ou reposição. Se o descanso exceder esses limites ou for avisado fora do prazo, aplica-se o disposto no item 6.1 aos atendimentos afetados.", "6.3. Se o aluno faltar por motivo particular a sessão regularmente disponibilizada, aplicam-se os critérios de aviso e reposição da Cláusula Quinta.", "CLÁUSULA SÉTIMA – DO ENCERRAMENTO DO PLANO E DO ACERTO FINAL", "7.1. O aluno poderá solicitar o encerramento antecipado do plano por escrito, pelo canal acordado, indicando a data efetiva do término. Para o cálculo da multa, o prazo de aviso é contado em dias corridos entre o recebimento da comunicação e o último dia do ciclo já pago em que o pedido foi recebido. Com antecedência de 30 (trinta) dias corridos ou mais, não haverá multa.", "7.2. Se o aluno solicitar o encerramento antecipado com menos de 30 (trinta) dias corridos de antecedência em relação ao fim do ciclo pago, será aplicada multa compensatória de 1% (um por cento) da mensalidade vigente por dia faltante para completar os 30 dias de aviso, limitada a 30% (trinta por cento) da mensalidade.", "7.3. A multa é calculada com base na mensalidade vigente, na data de recebimento do aviso e no último dia do ciclo pago. Seu cálculo independe da demonstração de horários que ficaram vagos. O mesmo período não poderá ser cobrado em duplicidade.", "7.4. Após o prazo de arrependimento, quando aplicável, serão apurados primeiro os valores proporcionais aos serviços prestados ou efetivamente disponibilizados até a data do encerramento, incluindo os horários presenciais reservados e o suporte previsto no plano, ainda que o aluno não os tenha utilizado. Esses valores permanecem devidos.", "7.5. A multa será abatida exclusivamente do saldo antecipado referente ao período restante, até o limite desse saldo. A diferença será devolvida ao aluno. O acerto indicará por escrito as datas, os valores dos serviços disponibilizados, a multa e o saldo a devolver. A multa não se aplica quando o encerramento decorrer de descumprimento do treinador ou do exercício do direito legal de arrependimento, quando cabível.", "7.6. Nas contratações fora do estabelecimento, inclusive pela internet, o direito de arrependimento em sete dias permanece assegurado quando aplicável, com devolução dos valores pagos, na forma da legislação.", "CLÁUSULA OITAVA – DO LOCAL E DA ESTRUTURA DA ACADEMIA", "8.1. O serviço contratado com o treinador é de consultoria e mentoria presencial em treinamento físico, com orientação e acompanhamento nos dias, horários e na academia combinados. O acesso ao local, o funcionamento, as instalações, os equipamentos e a manutenção são de responsabilidade da academia e fazem parte da relação entre ela e o aluno. Se fechamento, interdição, falha estrutural ou indisponibilidade de equipamentos de responsabilidade exclusiva da academia impedir o treino no local combinado, o treinador comunicará o impedimento assim que souber e não terá obrigação contratual de repor a sessão ou atender em outro local. Esta regra preserva a responsabilidade por atos ou omissões do próprio treinador e os direitos previstos em lei.", "CLÁUSULA NONA – DA SAÚDE E DA RESPONSABILIDADE", "9.1. A prática de exercícios envolve riscos inerentes. Uma lesão ou um mal-estar pode ocorrer mesmo com técnica adequada, orientação e supervisão. Sintomas de condição preexistente ou de lesão ocorrida fora do atendimento, inclusive em treino por conta própria, também podem surgir ou ser percebidos durante uma sessão acompanhada.", "9.2. O aluno deverá informar ao treinador as condições de saúde, limitações, sintomas e lesões que conheça, inclusive os ocorridos fora das sessões, e comunicar imediatamente dor, mal-estar ou outro sintoma relevante que surgir durante o treino. O treinador poderá adaptar ou interromper a atividade e recomendar avaliação de saúde quando a situação indicar.", "9.3. A ocorrência ou a percepção de sintomas durante a sessão, por si só, não caracteriza falha de orientação nem estabelece a causa da lesão. A responsabilidade será apurada conforme as circunstâncias do caso e a relação entre o dano e a atuação profissional. O treinador não responde por danos decorrentes exclusivamente de fatos alheios à sua atuação. Permanecem preservadas suas obrigações de orientação, supervisão e segurança, assim como a responsabilidade por ato ou omissão que tenha causado ou contribuído para o dano, nos termos da lei.", "CLÁUSULA DÉCIMA – DA PROTEÇÃO DE DADOS (LGPD)", "10.1. Em observância aos ditames da Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018), as partes comprometem-se a coletar, tratar, transferir e armazenar os dados pessoais e os dados pessoais sensíveis do CONTRATANTE estritamente necessários para a correta prescrição técnica dos treinamentos e fiel execução deste instrumento contratual, sendo expressamente vedada sua alienação, divulgação desautorizada ou compartilhamento ilícito com terceiros estranhos a esta relação contratual.", "CLÁUSULA DÉCIMA PRIMEIRA – DAS DISPOSIÇÕES GERAIS", "11.1. O contrato vigora por prazo indeterminado. Qualquer parte poderá comunicar seu encerramento por escrito. O encerramento a pedido do aluno segue a Cláusula Sétima. O encerramento pelo treinador por motivo justificado segue a Cláusula Décima Segunda. Quando o treinador encerrar o contrato sem motivo justificado, oferecerá 30 dias de aviso ou devolverá o saldo antecipado relativo aos serviços que deixar de disponibilizar, respeitados os direitos legais do aluno.", "11.2. A tolerância por qualquer das partes em relação ao eventual descumprimento pontual de quaisquer das obrigações assumidas neste instrumento será interpretada como mera liberalidade circunstancial, não constituindo novação subjetiva ou objetiva, transação ou renúncia irrevogável de direitos, permanecendo exigíveis as cláusulas em sua integralidade.", "11.3. As eventuais omissões ou divergências procedimentais que surjam na vigência da relação contratual serão supridas e disciplinadas de comum acordo, regendo-se pelos princípios da razoabilidade, da preservação dos contratos e pela legislação civil brasileira aplicável à espécie.", "CLÁUSULA DÉCIMA SEGUNDA – DA RESCISÃO POR JUSTA CAUSA", "12.1. O treinador poderá encerrar o contrato por desrespeito ou por descumprimento grave ou reiterado das orientações técnicas e de segurança. O motivo e a data do encerramento serão comunicados por escrito. Quando a situação puder ser corrigida, o treinador fará advertência prévia. Agressão, ameaça, assédio, desrespeito grave ou risco imediato à segurança permitem a interrupção do atendimento e o encerramento imediato.", "12.2. No encerramento motivado por conduta do aluno, o treinador não pagará multa contratual nem oferecerá reposição dos horários futuros encerrados. Permanecem devidos os serviços prestados ou efetivamente disponibilizados até o encerramento. Eventual saldo antecipado por serviço futuro não disponibilizado será restituído, descontados débitos legítimos e preservados os direitos legais das partes.", "CLÁUSULA DÉCIMA TERCEIRA – DA AUSÊNCIA PROLONGADA E DA IMPOSSIBILIDADE DE CONTATO", "13.1. Após sete dias consecutivos de ausência sem contato e sem justificativa, o treinador poderá notificar o aluno pelo canal acordado e conceder prazo razoável para resposta. Persistindo a ausência de contato, poderá encerrar o vínculo por escrito, com o acerto previsto no item 12.2.", "CLÁUSULA DÉCIMA QUARTA – DO DIREITO DE IMAGEM", "14.1. A divulgação promocional da imagem, da voz ou de depoimentos do aluno depende de autorização facultativa e separada. A recusa não interfere na contratação. Quando concedida, a autorização poderá ser revogada por escrito.", "CLÁUSULA DÉCIMA QUINTA – DA APTIDÃO FÍSICA E DOS EXAMES MÉDICOS", "15.1. A efetiva prestação dos serviços fica condicionada à apresentação, pelo CONTRATANTE, de atestado de aptidão física ou avaliação médica que comprove suas condições de saúde para a prática de exercícios físicos, podendo o CONTRATADO solicitar exames complementares quando julgar necessário. A ausência de apresentação de tais documentos não exonera o CONTRATANTE das declarações prestadas na Cláusula Nona deste instrumento, permanecendo integral e exclusiva a responsabilidade do CONTRATANTE pela veracidade das informações fornecidas e pelas consequências advindas de sua omissão.", "CLÁUSULA DÉCIMA SEXTA – DA FORÇA MAIOR", "16.1. Nenhuma das partes responderá pelo descumprimento de obrigações decorrente de caso fortuito ou de força maior, nos termos do artigo 393 do Código Civil, tais como desastres naturais, epidemias, pandemias, greves, atos de autoridade ou qualquer evento imprevisível e inevitável que impeça a execução dos serviços, sendo certo que a regularização das obrigações será reajustada de comum acordo entre as partes.", "CLÁUSULA DÉCIMA SÉTIMA – DOS MENORES DE IDADE", "17.1. Quando a prestação dos serviços envolver o atendimento de pessoa menor de 18 (dezoito) anos, será obrigatória a assinatura do presente contrato por seu representante legal, pai, mãe ou tutor, que responderá solidariamente, na forma da lei, pelo integral cumprimento das obrigações assumidas, inclusive as de natureza financeira. O representante legal deverá fornecer seus dados de identificação completos, autorizar expressamente a prática de exercícios físicos pelo menor e, ainda, responsabilizar-se pela veracidade e integralidade das informações de saúde prestadas, nos termos da Cláusula Nona e da Cláusula Décima Quinta deste instrumento.", "CLÁUSULA DÉCIMA OITAVA – DA NÃO GARANTIA DE RESULTADOS", "18.1. O CONTRATADO não garante, expressa ou implicitamente, resultados físicos determinados, metas específicas de emagrecimento, ganho de massa muscular, desempenho esportivo ou qualquer outra finalidade estética, funcional ou competitiva, porquanto tais resultados dependem de fatores alheios ao controle exclusivo do profissional, tais como a adesão do CONTRATANTE ao programa, a regularidade e a frequência dos treinos, a alimentação, o descanso, as condições de saúde e as características individuais de cada praticante. O CONTRATANTE declara estar ciente de que o programa de treinamento constitui meio de orientação, prescrição e acompanhamento técnico, e não garantia de resultado determinado.", "CLÁUSULA DÉCIMA NONA – DO PAGAMENTO ANTECIPADO", "19.1. Os honorários mensais são pagos antecipadamente, conforme o vencimento indicado na Cláusula Quarta e no quadro de contratação. O treinador poderá suspender sessões futuras após comunicar a inadimplência. O acerto observará os serviços efetivamente disponibilizados e os direitos do aluno.", "CLÁUSULA VIGÉSIMA – DA COMUNICAÇÃO OFICIAL", "20.1. As comunicações entre as partes, inclusive avisos de ausência, cancelamentos, agendamentos, reposições e quaisquer notificações previstas neste instrumento, serão realizadas pelos canais oficiais de comunicação previamente acordados, preferencialmente por escrito, servindo os respectivos registros como meio de prova do cumprimento das obrigações e da tempestividade das comunicações. As partes comprometem-se a manter atualizados seus dados de contato, responsabilizando-se pelas consequências da ausência de comunicação.", "CLÁUSULA VIGÉSIMA PRIMEIRA – DO REAJUSTE ANUAL", "21.1. O valor dos honorários mensais poderá ser reajustado anualmente, na data de aniversário deste contrato, com base na variação acumulada do IPCA/IBGE no período ou em percentual livremente pactuado entre as partes, mediante comunicação prévia e por escrito ao CONTRATANTE, observado o prazo mínimo de 30 (trinta) dias de antecedência para a finalização do novo valor.", "CLÁUSULA VIGÉSIMA SEGUNDA – DA RESPONSABILIDADE POR PERTENCES", "22.1. O CONTRATADO não se responsabiliza por objetos, valores, equipamentos ou pertences pessoais do CONTRATANTE que venham a ser extraviados, danificados ou subtraídos nas dependências do estabelecimento onde se realizam os treinos, por se tratar de responsabilidade do próprio estabelecimento e da diligência do CONTRATANTE, cabendo a este zelar pela guarda de seus bens.", "CLÁUSULA VIGÉSIMA TERCEIRA – DO FORO", "23.1. Para dirimir quaisquer litígios, conflitos, dúvidas ou execuções decorrentes do cumprimento ou da interpretação deste contrato, as partes elegem de comum acordo o foro da comarca de Itabirito/MG, renunciando expressamente a qualquer outro, por mais privilegiado que se configure ou venha a se configurar.", "E, por estarem justas e contratadas, as partes assinam o presente contrato em 2 (duas) vias de igual teor e forma.", "Local e data: Itabirito/MG, [DIA] de [MÊS] de [ANO].", "________________________________________", "VILIAN DIAS MARCELINO", "CONTRATADO — Profissional de Educação Física CREF nº 054511-G/MG", "________________________________________", "[NOME COMPLETO DO CONTRATANTE]", "CONTRATANTE — CPF nº [NÚMERO DO CPF]", "________________________________________", "[NOME DO RESPONSÁVEL LEGAL]", "RESPONSÁVEL LEGAL (se aplicável ao caso de menor de 18 anos) — CPF nº [NÚMERO DO CPF]", "___________________________                         ___________________________", "Testemunha 1 (Nome e CPF)                                Testemunha 2 (Nome e CPF)"];
  var p=acordo.plano;
  var campos={
    '[NOME COMPLETO DO CONTRATANTE]':aluno.nome,
    '[NÚMERO DO CPF]':d.cpf,
    '[NOME DA ACADEMIA]':d.local,
    '[VALOR DA MENSALIDADE]':'R$ '+Number(p.valor).toFixed(2).replace('.',','),
    '[DIA]':'____', '[MÊS]':'____________', '[ANO]':'________',
    '[NOME DO RESPONSÁVEL LEGAL]':d.responsavel||'Não aplicável'
  };
  return fonte.map(function(paragrafo){
    var i=0;
    if(paragrafo.indexOf('RESPONSÁVEL LEGAL (se aplicável')===0 && !d.responsavel) return 'Responsável legal: não aplicável.';
    return paragrafo.replace(/\[[^\]]+\]/g,function(chave){
      if (chave==='[ENDEREÇO COMPLETO]') return (++i===1?d.enderecoPrestador:d.endereco)||chave;
      if (chave==='[NÚMERO DO CPF]'&&paragrafo.indexOf('RESPONSÁVEL LEGAL (se aplicável')===0) return d.cpfResponsavel||chave;
      return campos[chave]||chave;
    });
  });
}

function vd09PlanoAluno_(codigo) {
  var acordo = vd09AcordoAluno_(codigo), hoje = vd1462Hoje_();
  var plano = acordo ? {
    nome: texto(acordo.plano.nome), modalidade: texto(acordo.plano.modalidade),
    frequencia: Number(acordo.plano.frequencia) || 0, dias: Number(acordo.plano.dias) || 0, valor: Number(acordo.plano.valor) || 0,
    status: acordo.status, confirmadoEm: texto(acordo.confirmadoEm), encerradoEm: texto(acordo.encerradoEm)
  } : null;

  var horarios = null, pagamentos = null, proximoVencimento = '';
  try {
    var abaHorarios = planilha().getSheetByName(ABA_HORARIOS);
    var dias = ['Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado','Domingo'];
    horarios = (abaHorarios ? lerHorariosVD_(abaHorarios) : []).filter(function(h) {
      return normCodigo(h.codigo) === normCodigo(codigo) && !!h.id && h.status === 'Ativo' &&
        (!h.fimVigencia || h.fimVigencia >= hoje);
    }).sort(function(a,b) {
      return dias.indexOf(a.dia) - dias.indexOf(b.dia) || a.hora.localeCompare(b.hora);
    }).map(function(h) {
      return {dia:h.dia,hora:h.hora,duracao:h.duracao,academia:h.academia,
        inicio: h.inicioVigencia > hoje ? h.inicioVigencia : '', fim:h.fimVigencia};
    });
  } catch (_) {}
  try {
    var lancamentos = VD834_lista_(codigo);
    var aberto = lancamentos.find(function(p) {
      return !p.recebimento && VD834_data_(p.vencimento) && p.vencimento >= hoje;
    });
    proximoVencimento = aberto ? aberto.vencimento : '';
    pagamentos = lancamentos.map(function(p) {
      return {descricao:p.descricao,centavos:p.centavos,vencimento:p.vencimento,
        recebimento:p.recebimento,status:p.status};
    });
  } catch (_) {}
  return {ok:true,plano:plano,horarios:horarios,pagamentos:pagamentos,proximoVencimento:proximoVencimento};
}

function vd03DocumentoAtual_(codigo, acordo) {
  var aba = acordo && planilha().getSheetByName('ContratosVD14521');
  if (!aba || aba.getLastRow() < 2) return null;
  var documento = null;
  aba.getRange(2,1,aba.getLastRow()-1,3).getValues().forEach(function(row) {
    if (normCodigo(row[0]) !== normCodigo(codigo) || !row[1] || !row[2]) return;
    var doc;
    try { doc = JSON.parse(row[2]); } catch (_) { return; }
    if (!doc || doc.id !== row[1] || doc.acordo !== acordo.id || !doc.emitido ||
        !Array.isArray(doc.linhas) || !doc.linhas.length ||
        !doc.linhas.every(function(l){return typeof l === 'string';})) return;
    if (documento && documento.emitido >= doc.emitido) return;
    documento = {id:doc.id, acordo:doc.acordo, versao:texto(doc.versao), emitido:doc.emitido, linhas:doc.linhas,
      imagem:Array.isArray(doc.imagem) ? doc.imagem.filter(function(l){return typeof l === 'string';}) : []};
  });
  return documento;
}

// Missão 03: assinatura eletrônica pelo titular autenticado. O Anexo B tem consentimento separado.
var VD03_ACEITE_ = 'Declaro que tenho 18 anos ou mais, li e aceito o contrato e o Anexo A e confirmo minha assinatura eletrônica.';
var VD03_CAB_ = ['Codigo','Recibo','Documento','Comprovante JSON','Copia assinada JSON'];

function vd03Aba_(criar) {
  var ss = planilha(), sh = ss.getSheetByName('AssinaturasContrato_VD03');
  if (!sh && criar) {
    sh = ss.insertSheet('AssinaturasContrato_VD03');
    sh.appendRow(VD03_CAB_);
  }
  if (sh && sh.getRange(1,1,1,VD03_CAB_.length).getDisplayValues()[0].join('|') !== VD03_CAB_.join('|')) {
    throw Error('Registro de assinaturas indisponível.');
  }
  return sh;
}

function vd03Registros_(sh,codigo) {
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2,1,sh.getLastRow()-1,4).getValues().map(function(row,i) {
    return {row:row,linha:i+2};
  }).filter(function(r) {
    return normCodigo(r.row[0]) === normCodigo(codigo) && r.row[1] && r.row[2] && r.row[3];
  });
}

function vd03Copia_(doc) {
  return {id:doc.id,acordo:doc.acordo,versao:doc.versao,emitido:doc.emitido,linhas:doc.linhas};
}

function vd03PermiteAssinatura_(doc,acordo) {
  return acordo.status === 'Confirmado' && !doc.linhas.some(function(linha) {
    var responsavel = /^\s*Respons[aá]vel legal\s*(?:\(se aplic[aá]vel\))?\s*:\s*(.*)/i.exec(linha);
    return responsavel && !/^\s*(?:n[aã]o aplic[aá]vel|n\/a|[-—])?\s*\.?\s*$/i.test(responsavel[1]);
  });
}

function vd09ContratoAluno_(codigo) {
  var acordo = vd09AcordoAluno_(codigo);
  var documento = vd03DocumentoAtual_(codigo,acordo);
  var recibos = vd03Registros_(vd03Aba_(false),codigo).map(function(r){return JSON.parse(r.row[3]);}).reverse();
  var assinado = documento && recibos.find(function(r){return r.documento === documento.id;});
  if (documento) {
    documento.hash = vd4Digest_(JSON.stringify(vd03Copia_(documento)));
    documento.podeAssinar = !assinado && vd03PermiteAssinatura_(documento,acordo);
    documento.assinado = assinado || null;
  }
  return {ok:true,documento:documento,recibos:recibos,aceite:VD03_ACEITE_};
}

function vd03Assinar_(aluno,d) {
  if (d.aceitou !== true || typeof d.hash !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(d.hash) ||
      typeof d.documento !== 'string' || !d.documento || d.documento.length > 120) {
    throw Error('Abra o documento e confirme o aceite para assinar.');
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    // Revalidar sessão e versão no momento da gravação.
    var sessao = vd4LerSessao_(d.tokenAluno);
    if (!sessao || sessao.codigo !== normCodigo(aluno.codigo)) throw Error('Sessão expirada. Entre novamente.');
    aluno = exigirAcessoAluno(aluno.codigo);
    var sh = vd03Aba_(false);
    var existente = vd03Registros_(sh,aluno.codigo).find(function(r){return r.row[2] === d.documento;});
    if (existente) {
      var anterior = JSON.parse(existente.row[3]);
      if (anterior.hash !== d.hash) throw Error('Este documento já tem uma assinatura para outra versão.');
      return {ok:true,recibo:anterior};
    }
    var acordo = vd09AcordoAluno_(aluno.codigo);
    var doc = vd03DocumentoAtual_(aluno.codigo,acordo);
    if (!doc || doc.id !== d.documento) throw Error('O documento mudou. Abra a versão atual e revise antes de assinar.');
    if (!vd03PermiteAssinatura_(doc,acordo)) throw Error('Consulte o treinador para formalizar este contrato.');
    var copia = JSON.stringify(vd03Copia_(doc)), hash = vd4Digest_(copia);
    if (hash !== d.hash) throw Error('O documento mudou. Abra a versão atual e revise antes de assinar.');
    if (copia.length > 49000) throw Error('O documento excede o tamanho permitido para assinatura no app.');
    var recibo = {id:Utilities.getUuid(), documento:doc.id, acordo:doc.acordo, versao:doc.versao,
      nome:aluno.nome, assinadoEm:new Date().toISOString(), hash:hash,
      metodo:'Sessão autenticada por código do aluno', aceite:VD03_ACEITE_};
    // JSON começa com "{", para que o conteúdo nunca seja escrito como fórmula.
    (sh || vd03Aba_(true)).appendRow([normCodigo(aluno.codigo),recibo.id,doc.id,JSON.stringify(recibo),copia]);
    SpreadsheetApp.flush();
    return {ok:true,recibo:recibo};
  } finally { lock.releaseLock(); }
}

function vd03Comprovante_(codigo,id) {
  var sh = vd03Aba_(false);
  var registro = typeof id === 'string' && vd03Registros_(sh,codigo).find(function(r){return r.row[1] === id;});
  if (!registro) throw Error('Comprovante não encontrado.');
  var recibo = JSON.parse(registro.row[3]), copia = sh.getRange(registro.linha,5).getValue();
  if (!copia || recibo.id !== id || vd4Digest_(copia) !== recibo.hash) throw Error('Não foi possível verificar a cópia assinada.');
  return {ok:true,recibo:recibo,documento:JSON.parse(copia)};
}

// Melhoria 08. A aba é criada no primeiro envio confirmado do treinador.
