(function () {
  var fonte = document.getElementById('vd-runtime-source');
  var js = document.createElement('script');
  js.textContent = fonte.value.slice(1);
  document.head.appendChild(js);
  fonte.remove();
  if (window.vdiasPainelPronto) return;
  var aviso = document.createElement('p');
  aviso.setAttribute('role', 'alert');
  aviso.textContent = 'O painel não iniciou (VD-BOOT-R42). Informe este código ao treinador.';
  var botoes = document.querySelector('.vdp-actions');
  if (botoes) botoes.appendChild(aviso);
  ['btn-goto-aluno','btn-goto-coach'].forEach(function (id) {
    var botao = document.getElementById(id);
    if (botao) botao.disabled = true;
  });
})();
