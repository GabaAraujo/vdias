(function(){
const open=document.getElementById('vdmobile-open'),help=document.getElementById('vdmobile-help'),guide=document.getElementById('vdmobile-guide'),field=document.getElementById('vdmobile-url'),status=document.getElementById('vdmobile-status');
const ios=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),android=/Android/i.test(navigator.userAgent);
const apple='iPhone/iPad: abra no Safari, toque em Compartilhar, depois Adicionar à Tela de Início e confirme. Se disponível, ative Abrir como App da Web.';
const google='Android: abra no Chrome, toque nos três pontos, escolha Adicionar à tela inicial ou Instalar aplicativo (se disponível) e confirme.';
open.addEventListener('click',function(){help.hidden=!help.hidden;open.setAttribute('aria-expanded',String(!help.hidden));guide.textContent=ios?apple:android?google:google+' '+apple;});
document.getElementById('vdmobile-copy').addEventListener('click',async function(){try{await navigator.clipboard.writeText(field.value);status.textContent='Link copiado.';}catch(e){field.focus();field.select();field.setSelectionRange(0,field.value.length);let copied=false;try{copied=document.execCommand('copy');}catch(e){}status.textContent=copied?'Link copiado.':'Selecione e copie o endereço manualmente.';}});
})();
