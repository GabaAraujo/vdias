#!/usr/bin/env python3
"""Serve o Hosting de teste e responde POST /api com o contrato fictício."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json

ROOT = Path("/home/gabriel/Documentos/Dias Projeto/hosting/public")
PIN = "TESTE"
TOTAL = 120
PRESC = [{
    "posicao": "T1",
    "alternativas": [],
    "semana": 1,
    "sessao": "A",
    "ordem": 1,
    "exercicio": "Agachamento livre",
    "series": 3,
    "reps": "10",
    "carga": 20,
    "rpe": 7,
    "descanso": "60s",
    "obs": "Exercício fictício do ambiente de teste.",
    "dica": "Execute o movimento de forma controlada, priorizando a técnica sobre a carga.",
}]
SESSOES = {}


def aluno_ficticio(n):
    codigo = "VD-TESTE01" if n == 1 else f"VD-TESTE{n:02d}"
    status = "Encerrado" if n % 23 == 0 else ("Pausado" if n % 17 == 0 else "Ativo")
    return {
        "codigo": codigo,
        "nome": "Aluno Teste" if n == 1 else f"Aluno Teste {n:02d}",
        "whatsapp": "",
        "objetivo": "Ambiente de teste",
        "nivel": "Intermediário" if n % 5 == 0 else "Iniciante",
        "freq": str((n % 3) + 2),
        "status": status,
        "inicio": "27/12/2026",
        "obs": "Cadastro fictício. Não é aluno real.",
        "email": "",
        "teste463": True,
        "emailVerificado": False,
        "tipo": "Presencial" if n % 3 == 0 else "Consultoria",
    }


def listar_alunos():
    return [aluno_ficticio(i) for i in range(1, TOTAL + 1)]


def achar_aluno(codigo):
    alvo = "".join(ch for ch in str(codigo or "").upper() if ch.isalnum())
    for aluno in listar_alunos():
        atual = "".join(ch for ch in aluno["codigo"].upper() if ch.isalnum())
        if atual == alvo:
            return aluno
    return None


ALUNO = aluno_ficticio(1)


def pagina_alunos(dados):
    lista = listar_alunos()
    busca = str(dados.get("busca") or "").strip().lower()
    tipo = str(dados.get("tipo") or "").strip().lower()
    if busca:
        lista = [a for a in lista if busca in a["nome"].lower() or busca in a["codigo"].lower()]
    if tipo:
        lista = [a for a in lista if a["tipo"].lower() == tipo]
    total = len(lista)
    try:
        limite = int(dados.get("limite") or 0)
    except (TypeError, ValueError):
        limite = 0
    try:
        pagina = int(dados.get("pagina") or 1)
    except (TypeError, ValueError):
        pagina = 1
    if limite > 0:
        if pagina < 1:
            pagina = 1
        inicio = (pagina - 1) * limite
        lista = lista[inicio:inicio + limite]
    else:
        pagina = 1
        limite = total
    return {"ok": True, "alunos": lista, "total": total, "pagina": pagina, "limite": limite}


def api(dados):
    acao = str((dados or {}).get("action") or "ping")
    if acao in ("ping", "quemSou"):
        return {"ok": True, "ambiente": "teste", "aluno": ALUNO["codigo"], "alunosTeste": TOTAL}
    if acao == "entradaAlunoVD853":
        codigo = "".join(ch for ch in str(dados.get("codigo") or "").upper() if ch.isalnum())
        if codigo != "VDTESTE01":
            return {"ok": False, "erro": "Código inválido ou cadastro inativo."}
        token = "teste-local"
        SESSOES[token] = True
        return {
            "ok": True,
            "aluno": {"codigo": ALUNO["codigo"], "nome": ALUNO["nome"]},
            "prescricao": PRESC,
            "progresso": [],
            "ultimas": {},
            "aceite": {"aceito": True, "dataHora": None, "versao": "teste"},
            "sessaoAluno": {"token": token, "owner": "teste-owner", "exp": 9999999999999},
            "agoraServidor": 0,
            "checkinDia": "",
        }
    if acao == "alunos":
        if str(dados.get("pin") or "") != PIN:
            return {"ok": False, "erro": "PIN incorreto"}
        return pagina_alunos(dados)
    if acao == "dashboardTreinador":
        if str(dados.get("pin") or "") != PIN:
            return {"ok": False, "erro": "PIN incorreto"}
        ativos = len([a for a in listar_alunos() if a["status"] == "Ativo"])
        return {
            "ok": True,
            "retencao": {"emRisco": 0, "semTreinar7": 0, "reavaliacoesVencidas": 0},
            "crescimento": {"novosMes": TOTAL, "taxaAdesao": 0},
            "qualidade": {"estagnados": 0},
            "capacidade": {"alunos": TOTAL, "ativos": ativos},
        }
    if acao == "listarNotificacoes":
        return {"ok": True, "notificacoes": [], "naoLidas": 0}
    if acao == "historico":
        return {"ok": True, "historico": [], "meta95": {"meta": 3, "realizados": 0, "percentual": 0, "faltam": 3, "status": "Em andamento", "sequencia": 0, "semana": "Semana de teste", "historico": []}}
    if acao in ("prescricao", "vdPrescricaoCoachV3"):
        aluno = achar_aluno(dados.get("codigo")) or ALUNO
        return {
            "ok": True,
            "aluno": {"codigo": aluno["codigo"], "nome": aluno["nome"]},
            "prescricao": PRESC if aluno["codigo"] == ALUNO["codigo"] else [],
        }
    if acao == "verificarAceite":
        return {"ok": True, "aceito": True}
    if acao == "avisosAluno":
        return {"ok": True, "avisos": []}
    if acao == "progressoMetaVD95":
        return {"ok": True, "progresso": {"meta": 3, "realizados": 0, "percentual": 0, "faltam": 3, "status": "Em andamento", "sequencia": 0, "semana": "Semana de teste", "historico": []}}
    if acao == "vd4Sair":
        return {"ok": True}
    if acao == "vd434Hora":
        return {"ok": True, "agoraServidor": 0}
    if acao == "vd4Diag":
        return {"ok": True}
    if acao == "perfilVD833":
        aluno = achar_aluno(dados.get("codigo")) or ALUNO
        return {"ok": True, "perfil": aluno}
    if acao in ("orientacoesVD833", "pagamentosVD834"):
        return {"ok": True, "itens": [], "pix": ""}
    if acao in ("listarExercicios", "listarGerenciamentoExercicios"):
        if str(dados.get("pin") or "") != PIN:
            return {"ok": False, "erro": "PIN incorreto"}
        return {"ok": True, "exercicios": [{"nome": PRESC[0]["exercicio"], "grupo": "Pernas", "ativo": True}]}
    if acao == "listarGruposMusculares":
        if str(dados.get("pin") or "") != PIN:
            return {"ok": False, "erro": "PIN incorreto"}
        return {"ok": True, "grupos": ["Pernas"]}
    return {"ok": False, "erro": "Ainda não disponível no ambiente de teste."}


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_POST(self):
        if self.path.split("?", 1)[0] != "/api":
            self.send_error(404)
            return
        tamanho = int(self.headers.get("Content-Length") or 0)
        bruto = self.rfile.read(tamanho) if tamanho else b"{}"
        try:
            dados = json.loads(bruto.decode("utf-8") or "{}")
        except json.JSONDecodeError:
            dados = {}
        corpo = json.dumps(api(dados), ensure_ascii=False).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(corpo)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(corpo)

    def log_message(self, fmt, *args):
        return


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", 8766), Handler).serve_forever()
