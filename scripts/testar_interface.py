"""Teste local com Chrome/Chromium no Linux, sem pacotes externos ou dados reais."""

import json
import os
from pathlib import Path
import select
import shutil
import subprocess
import tempfile
import time

URL = "http://127.0.0.1:8766/"
LARGURAS = (320, 375, 390, 768, 1024, 1440)


class Navegador:
    def __init__(self, perfil):
        chrome = shutil.which("google-chrome") or shutil.which("chromium")
        if not chrome:
            raise RuntimeError("Chrome ou Chromium não encontrado.")
        leitura, self.entrada = os.pipe()
        self.saida, escrita = os.pipe()

        def conectar():
            os.dup2(leitura, 3)
            os.dup2(escrita, 4)

        self.processo = subprocess.Popen(
            [chrome, "--headless", "--disable-gpu", "--no-first-run", "--disable-sync",
             "--disable-background-networking", "--user-data-dir=" + perfil,
             "--remote-debugging-pipe", "about:blank"],
            pass_fds=(leitura, self.entrada, self.saida, escrita), preexec_fn=conectar,
            stderr=subprocess.DEVNULL,
        )
        os.close(leitura)
        os.close(escrita)
        self.buffer = b""
        self.sessao = None
        self.erros = []

    def fechar(self):
        self.processo.terminate()
        self.processo.wait(timeout=10)
        os.close(self.entrada)
        os.close(self.saida)

    def enviar(self, metodo, **params):
        pedido = dict(method=metodo, params=params, id=1)
        if self.sessao:
            pedido["sessionId"] = self.sessao
        os.write(self.entrada, json.dumps(pedido).encode() + b"\0")
        while True:
            while b"\0" not in self.buffer:
                if not select.select([self.saida], [], [], 15)[0]:
                    raise TimeoutError(metodo)
                dados = os.read(self.saida, 65536)
                if not dados:
                    raise RuntimeError("Chrome encerrado durante " + metodo)
                self.buffer += dados
            bruto, self.buffer = self.buffer.split(b"\0", 1)
            resp = json.loads(bruto)
            if resp.get("method") == "Runtime.exceptionThrown":
                self.erros.append(resp["params"]["exceptionDetails"])
            if "error" in resp:
                raise RuntimeError(resp["error"])
            if "id" in resp:
                return resp["result"]

    def avaliar(self, codigo):
        resp = self.enviar("Runtime.evaluate", expression=codigo, returnByValue=True)
        if "exceptionDetails" in resp:
            raise RuntimeError(resp["exceptionDetails"])
        return resp["result"].get("value")

    def esperar(self, condicao):
        limite = time.monotonic() + 12
        while not self.avaliar(condicao):
            if time.monotonic() > limite:
                raise TimeoutError(condicao)
            time.sleep(.1)

    def tocar(self, seletor):
        alvo = "document.querySelector(" + json.dumps(seletor) + ")"
        self.esperar(alvo + "?.getClientRects().length")
        self.avaliar(alvo + ".scrollIntoView({block:'center'})")
        time.sleep(.25)
        caixa = self.avaliar(alvo + ".getBoundingClientRect().toJSON()")
        for tipo in ("mousePressed", "mouseReleased"):
            self.enviar("Input.dispatchMouseEvent", type=tipo, button="left", clickCount=1,
                        x=caixa["x"] + caixa["width"]/2, y=caixa["y"] + caixa["height"]/2)

    def conferir_layout(self, tela):
        for largura in LARGURAS:
            self.enviar("Emulation.setDeviceMetricsOverride", width=largura, height=844,
                        mobile=True, deviceScaleFactor=1)
            time.sleep(.12)
            if self.avaliar("document.documentElement.scrollWidth") > largura + 1:
                raise AssertionError(f"{tela} excede {largura}px")
            fora = self.avaliar("""[...document.querySelectorAll('.screen.active :is(button,a,input,select)')]
                .filter(el => el.checkVisibility() && (el.getBoundingClientRect().right > innerWidth+1 ||
                el.getBoundingClientRect().left < -1)).map(el => el.id || el.className)""")
            if fora:
                raise AssertionError((tela, largura, fora))
        print(tela, "OK", LARGURAS)


def testar(nav):
    alvo = next(t for t in nav.enviar("Target.getTargets")["targetInfos"] if t["type"] == "page")
    nav.sessao = nav.enviar("Target.attachToTarget", targetId=alvo["targetId"], flatten=True)["sessionId"]
    nav.enviar("Runtime.enable")
    nav.enviar("Page.navigate", url=URL)
    nav.esperar("location.href === '" + URL + "' && !!navigator.serviceWorker?.controller && !!window.vdiasPainelPronto")
    nav.tocar("#btn-goto-aluno")
    nav.avaliar("document.querySelector('#aluno-codigo-input').value='VD-TESTE01'")
    nav.tocar("#btn-aluno-entrar")
    nav.tocar("#btn-onboarding-entendi")
    nav.esperar("!!document.querySelector('#screen-aluno-plano.active #vd83-home:not([hidden])')")
    nav.avaliar("localStorage.setItem('vd4:rascunho:outro:T1','{}');vd83Ir('screen-aluno-plano')")
    nav.esperar("document.querySelector('#vd-acao-texto').textContent === 'Começar treino'")
    nav.conferir_layout("Hoje")
    nav.tocar("[data-nav=mais]")
    nav.conferir_layout("Mais")
    nav.tocar("[data-nav=hoje]")
    nav.tocar("#btn-proximo-treino")
    nav.tocar(".vd-treino-pular input")
    nav.tocar("#vd-treino-comecar")
    nav.conferir_layout("Treino")
    nav.enviar("Network.enable")
    for sem_rede in (True, False):
        nav.enviar("Network.emulateNetworkConditions", offline=sem_rede, latency=0,
                   downloadThroughput=-1, uploadThroughput=-1)
        nav.esperar("document.querySelector('#vd-conexao').hidden === " + json.dumps(not sem_rede))
    nav.esperar("document.querySelector('#vd4-sync-status').textContent !== 'Sem conexão'")
    nav.tocar('.vd-ajuste [data-passo="1"]')
    nav.tocar(".descanso-btn")
    nav.esperar("document.querySelector('.v14val').value==='20.5' && seriesContador.T1===1")
    nav.tocar("#vd-treino-voltar-hoje")
    nav.esperar("document.querySelector('#vd-acao-texto').textContent === 'Continuar treino'")
    nav.tocar("#btn-proximo-treino")
    nav.avaliar("window.antesDaRecarga=true")
    nav.enviar("Page.reload")
    time.sleep(.5)
    nav.esperar("""!window.antesDaRecarga && document.querySelector('#vd-descanso-persistente.on')
        && seriesContador.T1===1 && document.querySelector('.v14val').value==='20.5'""")
    nav.tocar(".chk-exercicio")
    nav.tocar("#btn-salvar-treino")
    nav.esperar("document.activeElement.matches('.input-rpe')")
    if nav.erros:
        raise AssertionError(nav.erros)
    print("Retomada, intervalo, isolamento do rascunho e esforço obrigatório OK")


if __name__ == "__main__":
    if not (Path(__file__).resolve().parents[1] / "hosting/public/index.html").exists():
        raise SystemExit("Monte o Hosting e inicie scripts/servir_teste.py primeiro.")
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as perfil:
        navegador = Navegador(perfil)
        try:
            testar(navegador)
        finally:
            navegador.fechar()
