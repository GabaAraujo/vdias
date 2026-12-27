#!/usr/bin/env python3
"""Divide o V.DIAS R4.8.45-RC2 em frontend (html/css/js) e backend em pastas.

Não reescreve funções. Não altera dumps originais. Não publica.
"""
from __future__ import annotations

import hashlib
import html
import re
import shutil
from pathlib import Path

ROOT = Path("/home/gabriel/Documentos/Dias Projeto")
SRC_INDEX = ROOT / "apps-script" / "Index.html"
SRC_CONTRATO = ROOT / "apps-script" / "Contrato.html"
SRC_CODIGO = ROOT / "apps-script" / "Codigo.gs"
SRC_CONFIG = ROOT / "apps-script" / "01_Config.gs"
SRC_UTIL = ROOT / "apps-script" / "03_Util.gs"
SRC_DADOS = ROOT / "apps-script" / "04_Dados.gs"
SRC_CONTRATOS_GS = ROOT / "apps-script" / "18_Contratos.gs"
SRC_MANIFEST = ROOT / "apps-script" / "appsscript.json"
ORIG_GS = ROOT / "Codigo_GS_VDIAS_R4_8_45_RC2.txt"
ORIG_INDEX = ROOT / "Index_VDIAS_R4_8_45_RC2.txt"

FRONTEND = ROOT / "frontend"
BACKEND = ROOT / "backend"
APPS = ROOT / "apps-script"
MONTAGEM = ROOT / "montagem"

STYLE_RE = re.compile(r"<style\b[^>]*>(.*?)</style>", re.I | re.S)
SCRIPT_RE = re.compile(r"<script\b[^>]*>(.*?)</script>", re.I | re.S)
FUNC_LINE_RE = re.compile(r"^(?:\}function |function )([A-Za-z0-9_]+)\s*\(")

MODULE_OF = {
    # entrada
    "doGet": "entrada",
    "doPost": "entrada",
    "apiServidor": "entrada",
    "rotear": "entrada",
    # auth / sessão / limites
    "emailLogado": "auth",
    "ehTreinador": "auth",
    "sessao": "auth",
    "exigirTreinador": "auth",
    "exigirAcessoAluno": "auth",
    "cache": "auth",
    "janelaMinuto": "auth",
    "janelaHora": "auth",
    "incChave": "auth",
    "checarGlobal": "auth",
    "checarCodigo": "auth",
    "checarBloqueioPin": "auth",
    "registrarFalhaPin": "auth",
    "limparFalhasPin": "auth",
    "exigirPin": "auth",
    "CONFIGURAR_PIN": "auth",
    "vd4Interno_": "auth",
    "vd4ExigirContextoInterno_": "auth",
    "vd4Aleatorio_": "auth",
    "vd4Digest_": "auth",
    "vd4Ativo_": "auth",
    "vd4SessaoKey_": "auth",
    "vd436Rev_": "auth",
    "vd436Dados_": "auth",
    "vd4LerSessao_": "auth",
    "vd436Indice_": "auth",
    "vd4DuracaoSessaoMs_": "auth",
    "vd4UltimoUso_": "auth",
    "vd4NovaSessao_": "auth",
    "vd4RenovarSessao_": "auth",
    "vd4Logout_": "auth",
    "vd4Diag_": "auth",
    "vd4DiagRegistrar_": "auth",
    "vd4RevogarAluno_": "auth",
    "vd4LimparSessoes_": "auth",
    "vd4EntradaAluno_": "auth",
    "vd4ExigirGatilho_": "auth",
    # utilitários
    "parseListaNumeros": "util",
    "formatarDataHora": "util",
    "escaparHtml": "util",
    "dataParaMs": "util",
    "msParaData": "util",
    "normDataNascimento": "util",
    "horarioEmMinutosVD": "util",
    "isoDataVD95_": "util",
    "deslocarVD95_": "util",
    "semanaDataVD95_": "util",
    "vd1462Hoje_": "util",
    "vd10Data_": "util",
    # dados / estrutura
    "CRIAR_ABAS_MODULO": "dados",
    "vd4Coluna_": "dados",
    "VERIFICAR_ESTRUTURA_R4_": "dados",
    "RASTREAR_CRIACAO_DE_ABAS": "operacao",
    # alunos
    "listarAlunos_": "alunos",
    "acharAluno_": "alunos",
    "existeCodigo": "alunos",
    "gerarCodigo": "alunos",
    "vd4814Telefone_": "alunos",
    "cadastrarAluno_": "alunos",
    "atualizarAluno_": "alunos",
    "abaAcessos": "alunos",
    "marcarAcesso": "alunos",
    "criarAbaAceites": "alunos",
    "verificarAceite": "alunos",
    "registrarAceite": "alunos",
    "excluirAluno": "alunos",
    "alunosNovosParados": "alunos",
    "vd1462Coluna_": "alunos",
    "vd1462Normalizar_": "alunos",
    "vd1462Perfil_": "alunos",
    "vd1462PrepararPerfil_": "alunos",
    "vd1462Cadastro_": "alunos",
    "vd109EmailKey_": "alunos",
    # exercícios / catálogo / vídeos
    "testarValidacaoGrupos": "exercicios",
    "verificarValidacaoGrupos": "exercicios",
    "listarGruposMusculares": "exercicios",
    "normalizarNome": "exercicios",
    "exercicioEstaAtivo": "exercicios",
    "mapaVideos": "exercicios",
    "linkDoExercicio": "exercicios",
    "anexarVideos": "exercicios",
    "limparCacheVideos": "exercicios",
    "testarMapaVideos": "exercicios",
    "listarSemVideo": "exercicios",
    "converterIconesEmTexto": "exercicios",
    "getMapaGrupos": "exercicios",
    "getGrupoExercicio": "exercicios",
    "abaCatalogo": "exercicios",
    "listarCatalogo": "exercicios",
    "salvarCatalogo": "exercicios",
    "excluirCatalogo": "exercicios",
    "popularCatalogoInicial": "exercicios",
    "sincronizarCatalogo": "exercicios",
    "CATALOGO_BASE": "exercicios",
    "normalizarNomeGrupoVD_": "exercicios",
    "garantirGrupoMuscularNaLista": "exercicios",
    "cadastrarNovoExercicio": "exercicios",
    "localizarExercicioVD_": "exercicios",
    "exercicioTemHistoricoVD_": "exercicios",
    "listarGerenciamentoExerciciosVD_": "exercicios",
    "alterarStatusExercicioVD_": "exercicios",
    "editarExercicioVD_": "exercicios",
    "listarExerciciosCadastrados": "exercicios",
    "cadastrarExerciciosLoteVD_": "exercicios",
    "vd4Catalogo_": "exercicios",
    "VD73_bibliotecaCampos_": "exercicios",
    "VD73_validarCabecalhos_": "exercicios",
    "VD73_anexarBiblioteca_": "exercicios",
    "VD73_testarBiblioteca": "exercicios",
    # prescrição
    "contarOrdem": "prescricao",
    "abaVersoesPrescVD_": "prescricao",
    "salvarVersaoPrescVD_": "prescricao",
    "listarVersoesPrescricaoVD": "prescricao",
    "prescrever": "prescricao",
    "prescreverLote": "prescricao",
    "abaTemplates": "prescricao",
    "salvarTemplate": "prescricao",
    "listarTemplates": "prescricao",
    "excluirTemplate": "prescricao",
    "aplicarTemplate": "prescricao",
    "removerItem": "prescricao",
    "buscarPrescricao": "prescricao",
    "dicaExecucao": "prescricao",
    "gerarPdfPlano": "prescricao",
    "montarHtmlPlano": "prescricao",
    "editarItemPrescVD_": "prescricao",
    "vd483PlanoLote_": "prescricao",
    "editarPrescLoteVD_": "prescricao",
    "vd45CopiarOrdem_": "prescricao",
    "vdDuplicarPresc_": "prescricao",
    "vdRepsTexto_": "prescricao",
    "vdValidarRepsSalvas_": "prescricao",
    "vdSomenteTecnica_": "prescricao",
    "vdReusarTreino_": "prescricao",
    "vdExcluirBlocoPresc_": "prescricao",
    "vdRemoverLote_": "prescricao",
    "vdValidarBlocos_": "prescricao",
    "vd47Obs_": "prescricao",
    "vd47PlanoItem_": "prescricao",
    "vd47CopiarPlano_": "prescricao",
    "vd476Linha_": "prescricao",
    "vd476Salvar_": "prescricao",
    "vd4LinhasPresc_": "prescricao",
    "vd4MetaPresc_": "prescricao",
    "vd4ValidarAlternativas_": "prescricao",
    "vd4CopiarAlternativas_": "prescricao",
    "vd4NovaPosicao_": "prescricao",
    "vd4ExpandirAlternativas_": "prescricao",
    "testarPrescricaoLote": "prescricao",
    "testarBibliotecaTemplates": "prescricao",
    "testarAplicacaoTemplate": "prescricao",
    # execução / histórico / metas
    "vdRepsVolume_": "execucao",
    "volumeDoExercicio": "execucao",
    "vdRepsRegistro_": "execucao",
    "historico": "execucao",
    "ultimasCargas": "execucao",
    "contarTreinosConcluidos": "execucao",
    "mensagemDoDia": "execucao",
    "calcularVolume": "execucao",
    "compararSemanas": "execucao",
    "agruparExerciciosSemana": "execucao",
    "relatorioAdesao": "execucao",
    "dashboardTreinador": "execucao",
    "metaSemanaVD951_": "execucao",
    "vd1463GravarMeta_": "execucao",
    "vd1463AtualizarAuto_": "execucao",
    "metaVD951_": "execucao",
    "chaveSessaoVD95_": "execucao",
    "nomeExVD95_": "execucao",
    "progressoMetasVD95_": "execucao",
    "vd10Salvar_": "execucao",
    "vd4LinhasReg_": "execucao",
    "vd4MetaRegistro_": "execucao",
    "vd4Registrar_": "execucao",
    "vd4RegistrarLote_": "execucao",
    "vd4PrepararRegistro_": "execucao",
    "vd437Emocoes_": "execucao",
    "vdTreinoPainel_": "execucao",
    "vdTreinoCheckin_": "execucao",
    "vd43Confirmar_": "execucao",
    "vd14Resumo_": "execucao",
    "vd14Transporte_": "execucao",
    "vd141Exec_": "execucao",
    "vd462Diagnostico_": "execucao",
    "vd464Tempo_": "execucao",
    "vd463Conta_": "execucao",
    # avaliação / corpo 2D
    "calcularJacksonPollock7": "avaliacao",
    "vdMedidaNumerica_": "avaliacao",
    "salvarAvaliacao_": "avaliacao",
    "listarAvaliacoes_": "avaliacao",
    "dadosGraficosEvolucao_": "avaliacao",
    "atualizarAvaliacao_": "avaliacao",
    "excluirAvaliacao_": "avaliacao",
    "avaliacoesAlunoVD832_": "avaliacao",
    "vd104Colunas_": "avaliacao",
    "vd105Chave_": "avaliacao",
    "vd105Pasta_": "avaliacao",
    "vd105Fotos_": "avaliacao",
    "vd105ExcluirAvaliacao_": "avaliacao",
    "vd108Hash_": "avaliacao",
    "vd108Valido_": "avaliacao",
    "vd108Operar_": "avaliacao",
    "obterModelosAnatomicosVD11": "avaliacao",
    "obterCorpo2DVD39": "avaliacao",
    "vd39ValidatePostura_": "avaliacao",
    "vd39PostColumn_": "avaliacao",
    "vdIlustracaoEducativa_": "avaliacao",
    # anamnese
    "salvarAnamnese": "anamnese",
    "obterAnamnese": "anamnese",
    "obterAnamnese_": "anamnese",
    "gerarLinkAnamnese": "anamnese",
    "garantirAbaHistoricoAnamnese": "anamnese",
    "arquivarAnamneseAtual": "anamnese",
    "contarVersoesAnamnese": "anamnese",
    "listarHistoricoAnamnese": "anamnese",
    "vd1462NascimentoAnamnese_": "anamnese",
    # agenda
    "listarHorariosContratadosVD_": "agenda",
    "testarListagemHorariosVD": "agenda",
    "validarHorarioContratadoVD": "agenda",
    "testarValidacaoHorarioVD": "agenda",
    "horariosConflitamVD": "agenda",
    "testarConflitosHorariosVD": "agenda",
    "lerLinhasHorariosVD_": "agenda",
    "lerHorariosVD_": "agenda",
    "conflitosRegistrosVD_": "agenda",
    "verificarConflitosPlanilhaVD_": "agenda",
    "gravarHorarioVD_": "agenda",
    "testarModuloHorariosVD": "agenda",
    "salvarHorariosLoteVD_": "agenda",
    "testarEstruturaHorariosVD": "agenda",
    "agendaVD93_": "agenda",
    "lerAjustesVD93_": "agenda",
    "salvarAjusteVD93_": "agenda",
    "vd485Aviso_": "agenda",
    "vd485Calendario_": "agenda",
    "operarAgendaVD93_": "agenda",
    "conflitosAgenda933_": "agenda",
    "jornadaVD934_": "agenda",
    "calendarioProfissionalVD_": "agenda",
    "testarConexaoGoogleAgendaVD": "agenda",
    "criarEventoTesteGoogleAgendaVD": "agenda",
    "excluirEventoTesteGoogleAgendaVD": "agenda",
    "vd483DiasGoogle_": "agenda",
    "resumo488_": "agenda",
    "ferias488_": "agenda",
    "gravar488_": "agenda",
    "publicarFerias488_": "agenda",
    "juntar488_": "agenda",
    "conferirFerias488_": "agenda",
    "importar488_": "agenda",
    "estadoGoogleAgendaVD945_": "agenda",
    "sincronizarGoogleAgendaVD945_": "agenda",
    "instalarSincronizacaoVD945_": "agenda",
    "pausarSincronizacaoVD945_": "agenda",
    "vdAlertaAgenda_": "agenda",
    "ATIVAR_SINCRONIZACAO_VDIAS": "agenda",
    "vd1462Feriados_": "agenda",
    "vd1462Calendario_": "agenda",
    "vd1462LerCalendario_": "agenda",
    "vd1462ValidarCalendario_": "agenda",
    "vd1462AgendaCalendario_": "agenda",
    "vd1463SugestoesLocais_": "agenda",
    "vd483Pausa_": "agenda",
    "vd1463CalendarioAluno_": "agenda",
    "vd419Cal_": "agenda",
    "vd419Meia_": "agenda",
    "vd419Lista_": "agenda",
    "vd420ChaveEspelho_": "agenda",
    "vd420DiaGerado_": "agenda",
    "vd419Legado_": "agenda",
    "vd420MarcadorTecnico_": "agenda",
    "vd420AtivoEspelho_": "agenda",
    "vd420ChaveInterna_": "agenda",
    "vd420Vinculo_": "agenda",
    "vd420VinculoAtual_": "agenda",
    "vd420RemoverEspelhoAvulso_": "agenda",
    "vd419AvisoEvento_": "agenda",
    "vd419Info_": "agenda",
    "vd418AgendaDireta_": "agenda",
    "vd419Datas_": "agenda",
    "vd419Props_": "agenda",
    "vd419Operar_": "agenda",
    "vd421EventosPublicados_": "agenda",
    "vd421Publicados_": "agenda",
    "vd419AvisosAluno_": "agenda",
    "vd422Lote_": "agenda",
    "vd424Previa_": "agenda",
    "vd424Cancelar_": "agenda",
    "vd426Previa_": "agenda",
    "vd426Gravar_": "agenda",
    "vd426Interno_": "agenda",
    "vd427Espelhos_": "agenda",
    # financeiro
    "VD833_aba_": "financeiro",
    "VD833_listar_": "financeiro",
    "VD833_salvar_": "financeiro",
    "VD833_excluir_": "financeiro",
    "VD834_aba_": "financeiro",
    "VD834_lista_": "financeiro",
    "VD834_data_": "financeiro",
    "VD834_gravar_": "financeiro",
    "vd13Pix_": "financeiro",
    "vd13SalvarPix_": "financeiro",
    "vd141Padrao_": "financeiro",
    "vd141Planos_": "financeiro",
    "vd141Plano_": "financeiro",
    "vd141Salvar_": "financeiro",
    "vd142Contrato_": "financeiro",
    "vd144Linha_": "financeiro",
    "vd144Inicial_": "financeiro",
    "vd144Sincronizar_": "financeiro",
    "vd145Valor_": "financeiro",
    "vdCapacidade_": "financeiro",
    "vd09AcordoAluno_": "financeiro",
    "vd143Ciclo_": "financeiro",
    "vd143Pago_": "financeiro",
    "verificarLembreteMensalidade": "financeiro",
    "proximoVencimento": "financeiro",
    "avisoMensalidadeAluno": "financeiro",
    # contratos
    "vd09PlanoAluno_": "contratos",
    "vd03DocumentoAtual_": "contratos",
    "vd03Aba_": "contratos",
    "vd03Registros_": "contratos",
    "vd03Copia_": "contratos",
    "vd03PermiteAssinatura_": "contratos",
    "vd09ContratoAluno_": "contratos",
    "vd03Assinar_": "contratos",
    "vd03Comprovante_": "contratos",
    # comunicação
    "registrarNotificacao": "comunicacao",
    "listarNotificacoes": "comunicacao",
    "marcarNotificacaoLida": "comunicacao",
    "marcarTodasNotificacoesLidas": "comunicacao",
    "verificarLembretes": "comunicacao",
    "verificarLembreteFotos": "comunicacao",
    "jaNotificado": "comunicacao",
    "marcarNotificado": "comunicacao",
    "LIMPAR_NOTIFICACOES_ANTIGAS": "comunicacao",
    "avisosAluno": "comunicacao",
    "avisoFotosAluno": "comunicacao",
    "verificarAniversarios": "comunicacao",
    "gerarMensagemEntrega": "comunicacao",
    "contextosWhatsapp_": "comunicacao",
    "vd08Item_": "comunicacao",
    "vd08Listar_": "comunicacao",
    "vd08Enviar_": "comunicacao",
    "vd08Gravar_": "comunicacao",
    "vd13AvisarTreinos_": "comunicacao",
    "vdAvisosAtualizar_": "comunicacao",
    "vdAvisoVisivel_": "comunicacao",
    "vdTreinoChaveRecado_": "comunicacao",
    "vdTreinoLerRecado_": "comunicacao",
    "vdTreinoRecadoAluno_": "comunicacao",
    "vdTreinoEnviarRecado_": "comunicacao",
    # dieta
    "vd44Key_": "dieta",
    "vd44Ler_": "dieta",
    "vd44Ordem_": "dieta",
    "vd44Salvar_": "dieta",
    "vd46DiaKey_": "dieta",
    "vd46Contato_": "dieta",
    "vd478LimparConfirmados_": "dieta",
    "vd432Canon_": "dieta",
    "vd432Extra_": "dieta",
    "vd432Abrir_": "dieta",
    "vd429Escrever_": "dieta",
    "vd45ApagarDieta_": "dieta",
    "vd44Dieta_": "dieta",
    # backup
    "BACKUP_DIARIO": "backup",
    "LIMPAR_BACKUPS_ANTIGOS": "backup",
    "BACKUP_DRIVE": "backup",
    "LIMPAR_BACKUPS_DRIVE": "backup",
    "BACKUP_REGISTROS": "backup",
    "LIMPAR_ABAS_BACKUP": "backup",
    "REMOVER_TRIGGER_BACKUP_DRIVE": "backup",
    "INSTALAR_LIMPEZA_VDIAS_": "backup",
    "vd479LimpezaDiaria_": "backup",
    "vd479Expirou_": "backup",
    # operação / testes / gatilhos de instalação
    "diagnostico": "operacao",
    "INSTALAR_TRIGGERS": "operacao",
    "REMOVER_TRIGGERS": "operacao",
    "TESTE_LEMBRETES": "operacao",
    "VER_TRIGGERS": "operacao",
    "TESTE_AVISOS_ALUNO": "operacao",
    "TESTE_VOLUME": "operacao",
    "TESTE_COMPARAR": "operacao",
    "TESTE_PIRAMIDE": "operacao",
    "TESTE_DICAS": "operacao",
    "TESTE_MENSAGEM": "operacao",
    "TESTE_ULTIMAS_CARGAS": "operacao",
    "TESTE_LINK_ANAMNESE": "operacao",
    "DIAGNOSTICAR_MENSAGENS": "operacao",
    "DIAGNOSTICO_COMPLETO": "operacao",
    "VERIFICAR_FRASES": "operacao",
    "VERIFICAR_EMAILS_ALUNOS": "operacao",
    "TESTE_LISTAR_NOTIF": "operacao",
    "TESTE_OBTER_ANAMNESE": "operacao",
    "LISTAR_ARQUIVOS_DO_PROJETO": "operacao",
    "TESTE_DASHBOARD": "operacao",
    "TESTE_ANIVERSARIOS": "operacao",
}

MODULE_FILES = {
    "entrada": ("entrada", "00_Entrada.gs"),
    "config": ("config", "01_Config.gs"),
    "auth": ("auth", "02_Auth.gs"),
    "util": ("util", "03_Util.gs"),
    "dados": ("dados", "04_Dados.gs"),
    "alunos": ("alunos", "10_Alunos.gs"),
    "exercicios": ("exercicios", "11_Exercicios.gs"),
    "prescricao": ("prescricao", "12_Prescricao.gs"),
    "execucao": ("execucao", "13_Execucao.gs"),
    "avaliacao": ("avaliacao", "14_Avaliacao.gs"),
    "anamnese": ("anamnese", "15_Anamnese.gs"),
    "agenda": ("agenda", "16_Agenda.gs"),
    "financeiro": ("financeiro", "17_Financeiro.gs"),
    "contratos": ("contratos", "18_Contratos.gs"),
    "comunicacao": ("comunicacao", "19_Comunicacao.gs"),
    "dieta": ("dieta", "20_Dieta.gs"),
    "backup": ("backup", "21_Backup.gs"),
    "operacao": ("operacao", "90_Operacao.gs"),
}

JS_NAMES = [
    "00-boot.js",
    "02-motor-2d.js",
    "03-instalar-app.js",
    "04-duplicar-semana.js",
    "05-copiar-aluno.js",
    "06-apagar-sessao.js",
    "07-contratos-painel.js",
    "08-contratos-acoes.js",
    "09-contratos-financeiro.js",
    "10-contratos-gestao.js",
    "11-perfil-contratual.js",
    "12-calendario-aluno.js",
    "13-contrato-aluno.js",
]


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def write(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")


def extract_textarea(index: str) -> tuple[int, int, str]:
    start = index.find('<textarea id="vd-runtime-source"')
    marker = 'hidden aria-hidden="true">'
    pos = index.find(marker, start)
    if start < 0 or pos < 0:
        raise SystemExit("textarea do runtime não encontrado")
    open_end = pos + len(marker)
    boot = index.find("<script>\n(function () {\n  var fonte = document.getElementById('vd-runtime-source');")
    close = index.rfind("</textarea>", 0, boot)
    if close < 0:
        raise SystemExit("fechamento do textarea não encontrado")
    return open_end, close, index[open_end:close]


def split_codigo(codigo: str) -> tuple[str, list[tuple[str, str]]]:
    lines = codigo.splitlines(keepends=True)
    starts: list[tuple[int, str]] = []
    for i, line in enumerate(lines):
        m = FUNC_LINE_RE.match(line)
        if m:
            starts.append((i, m.group(1)))
    if not starts:
        raise SystemExit("nenhuma função no Codigo.gs")
    preamble = "".join(lines[: starts[0][0]])
    chunks: list[tuple[str, str]] = []
    for idx, (line_no, name) in enumerate(starts):
        end = starts[idx + 1][0] if idx + 1 < len(starts) else len(lines)
        chunks.append((name, "".join(lines[line_no:end])))
    return preamble, chunks


def module_header(module: str, filename: str) -> str:
    return (
        f"/**\n"
        f" * V.DIAS — {module}\n"
        f" * Arquivo: {filename}\n"
        f" * Funções movidas do dump R4.8.45-RC2 sem reescrever o corpo.\n"
        f" */\n\n"
    )


def extract_frontend(index: str, contrato: str) -> dict:
    styles = [m.group(1) for m in STYLE_RE.finditer(index)]
    if len(styles) != 42:
        raise SystemExit(f"esperava 42 blocos CSS, achei {len(styles)}")

    css_dir = FRONTEND / "css"
    blocos_dir = css_dir / "blocos"
    if css_dir.exists():
        shutil.rmtree(css_dir)
    blocos_dir.mkdir(parents=True)

    painel_parts = []
    for i, css in enumerate(styles, 1):
        bloco = css if css.endswith("\n") else css + "\n"
        write(blocos_dir / f"{i:02d}.css", bloco)
        painel_parts.append(f"/* bloco {i:02d} */\n{bloco}")
    write(css_dir / "painel.css", "\n".join(painel_parts))

    contrato_styles = [m.group(1) for m in STYLE_RE.finditer(contrato)]
    if len(contrato_styles) != 1:
        raise SystemExit("Contrato.html deveria ter 1 bloco CSS")
    write(css_dir / "contrato.css", contrato_styles[0].lstrip("\n"))

    open_end, close, inner = extract_textarea(index)
    js_dir = FRONTEND / "js"
    if js_dir.exists():
        shutil.rmtree(js_dir)
    js_dir.mkdir(parents=True)
    write(js_dir / "01-runtime.textarea.txt", inner)
    runtime_js = html.unescape(inner)[1:]
    write(js_dir / "01-runtime.js", runtime_js)

    scripts = [m.group(1) for m in SCRIPT_RE.finditer(index)]
    if len(scripts) != 13:
        raise SystemExit(f"esperava 13 scripts, achei {len(scripts)}")
    for name, body in zip(JS_NAMES, scripts):
        text = body[1:] if body.startswith("\n") else body
        if not text.endswith("\n"):
            text += "\n"
        write(js_dir / name, text)

    contrato_scripts = [m.group(1) for m in SCRIPT_RE.finditer(contrato)]
    if len(contrato_scripts) != 1:
        raise SystemExit("Contrato.html deveria ter 1 script")
    write(js_dir / "contrato.js", contrato_scripts[0].lstrip("\n"))

    html_dir = FRONTEND / "html"
    html_dir.mkdir(parents=True, exist_ok=True)

    # HTML de aplicativo: CSS e JS em arquivos, textarea vazio só para data-anamnese.
    app_index = STYLE_RE.sub("", index)
    app_index = app_index.replace(
        "<title>V.DIAS Painel</title>",
        '<title>V.DIAS Painel</title>\n  <link rel="stylesheet" href="../css/painel.css">',
        1,
    )
    open_end, close, _ = extract_textarea(app_index)
    app_index = app_index[:open_end] + "\n" + app_index[close:]
    app_index = app_index.replace("<?= vdiasBuild ?>", "14.6.5-R4.8.45")
    app_index = app_index.replace("<?= anamnesePublica ?>", "")

    boot_app = """<script src="../js/14-api-http.js"></script>
<script src="../js/01-runtime.js"></script>
<script>
(function () {
  var fonte = document.getElementById('vd-runtime-source');
  if (fonte) fonte.remove();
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
</script>
"""
    original_scripts = list(SCRIPT_RE.finditer(app_index))
    if len(original_scripts) != 13:
        raise SystemExit(f"HTML do app deveria ter 13 scripts originais, achei {len(original_scripts)}")
    # substitui de trás para frente: boot vira runtime+checagem; demais viram arquivos
    replacements = [boot_app] + [f'<script src="../js/{name}"></script>' for name in JS_NAMES[1:]]
    for match, repl in zip(reversed(original_scripts), reversed(replacements)):
        app_index = app_index[: match.start()] + repl + app_index[match.end() :]

    write(html_dir / "index.html", app_index)

    app_contrato = STYLE_RE.sub(
        '<link rel="stylesheet" href="../css/contrato.css">', contrato, count=1
    )
    app_contrato = SCRIPT_RE.sub('<script src="../js/contrato.js"></script>', app_contrato, count=1)
    write(html_dir / "contrato.html", app_contrato)

    # HTML estrutural com marcadores, para remontar o Index do Apps Script
    marked = index
    n = 0

    def mark_style(match: re.Match) -> str:
        nonlocal n
        n += 1
        return f"<!--VDIAS_CSS:{n:02d}-->"

    marked = STYLE_RE.sub(mark_style, marked)
    open_end, close, inner = extract_textarea(marked)
    marked = marked[:open_end] + "<!--VDIAS_RUNTIME-->" + marked[close:]
    s = 0

    def mark_script(match: re.Match) -> str:
        nonlocal s
        name = JS_NAMES[s]
        s += 1
        return f"<!--VDIAS_JS:{name}-->"

    marked = SCRIPT_RE.sub(mark_script, marked)
    write(MONTAGEM / "index.marcado.html", marked)
    write(MONTAGEM / "index.original.html", index)
    write(MONTAGEM / "contrato.original.html", contrato)

    return {
        "styles": len(styles),
        "scripts": len(scripts),
        "runtime_chars": len(runtime_js),
    }


def rebuild_index() -> str:
    marked = (MONTAGEM / "index.marcado.html").read_text(encoding="utf-8")
    original = (MONTAGEM / "index.original.html").read_text(encoding="utf-8")
    styles = [m.group(0) for m in STYLE_RE.finditer(original)]
    scripts = [m.group(0) for m in SCRIPT_RE.finditer(original)]
    _, _, inner = extract_textarea(original)
    out = marked
    for i, block in enumerate(styles, 1):
        out = out.replace(f"<!--VDIAS_CSS:{i:02d}-->", block, 1)
    out = out.replace("<!--VDIAS_RUNTIME-->", inner, 1)
    for name, block in zip(JS_NAMES, scripts):
        out = out.replace(f"<!--VDIAS_JS:{name}-->", block, 1)
    return out


def split_backend() -> dict:
    if BACKEND.exists():
        shutil.rmtree(BACKEND)
    codigo = SRC_CODIGO.read_text(encoding="utf-8")
    preamble, chunks = split_codigo(codigo)
    names = [name for name, _ in chunks]
    missing = [n for n in names if n not in MODULE_OF]
    extra = [n for n in MODULE_OF if n not in names]
    if missing or extra:
        raise SystemExit(f"mapa incompleto missing={missing} extra={extra}")

    buckets: dict[str, list[str]] = {k: [] for k in MODULE_FILES}
    buckets["entrada"].append(preamble)
    for name, chunk in chunks:
        buckets[MODULE_OF[name]].append(chunk)

    # config / util / dados já extraídos no ciclo 1
    write(BACKEND / "config" / "01_Config.gs", SRC_CONFIG.read_text(encoding="utf-8"))
    util_existing = SRC_UTIL.read_text(encoding="utf-8")
    dados_existing = SRC_DADOS.read_text(encoding="utf-8")

    written = {}
    for module, (folder, filename) in MODULE_FILES.items():
        path = BACKEND / folder / filename
        if module == "config":
            written[module] = path
            continue
        body = "".join(buckets[module])
        if module == "util":
            body = util_existing.rstrip() + "\n\n" + body
        elif module == "dados":
            body = dados_existing.rstrip() + "\n\n" + body
        elif module == "contratos":
            body = SRC_CONTRATOS_GS.read_text(encoding="utf-8").rstrip() + "\n\n" + body
        elif module != "entrada":
            body = module_header(module, filename) + body
        write(path, body if body.endswith("\n") else body + "\n")
        written[module] = path

    return {"functions_codigo": len(chunks), "modules": len(written)}


def assemble_apps_script(original_index: str, original_contrato: str) -> None:
    # preserva o pacote Google com HTML ainda montado, como o /exec espera
    keep_manifest = SRC_MANIFEST.read_text(encoding="utf-8")
    for child in list(APPS.iterdir()):
        if child.is_file():
            child.unlink()
    for module, (folder, filename) in MODULE_FILES.items():
        src = BACKEND / folder / filename
        shutil.copy2(src, APPS / filename)
    write(APPS / "Index.html", original_index)
    write(APPS / "Contrato.html", original_contrato)
    write(APPS / "appsscript.json", keep_manifest)


def verify(original_index: str) -> None:
    rebuilt = rebuild_index()
    if rebuilt != original_index:
        raise SystemExit("remontagem do Index divergiu do original")

    app_html = (FRONTEND / "html" / "index.html").read_text(encoding="utf-8")
    if "<style" in app_html.lower():
        raise SystemExit("HTML do app ainda contém <style>")
    if "vd-runtime-source" not in app_html:
        raise SystemExit("HTML do app perdeu o textarea de anamnese")
    if 'src="../js/01-runtime.js"' not in app_html:
        raise SystemExit("HTML do app não aponta para o runtime")

    css = (FRONTEND / "css" / "painel.css").read_text(encoding="utf-8")
    styles = [m.group(1) for m in STYLE_RE.finditer(original_index)]
    for i, block in enumerate(styles, 1):
        if block not in css:
            raise SystemExit(f"CSS bloco {i} ausente em painel.css")

    # funções
    found: dict[str, str] = {}
    dups = []
    for path in sorted(BACKEND.rglob("*.gs")):
        text = path.read_text(encoding="utf-8")
        for line in text.splitlines():
            m = FUNC_LINE_RE.match(line)
            if not m:
                continue
            name = m.group(1)
            if name in found:
                dups.append(name)
            found[name] = str(path.relative_to(ROOT))
    orig = ORIG_GS.read_text(encoding="utf-8")
    orig_names = []
    for line in orig.splitlines():
        m = FUNC_LINE_RE.match(line)
        if m:
            orig_names.append(m.group(1))
    contratos = SRC_CONTRATOS_GS.read_text(encoding="utf-8")
    contrato_names = re.findall(r"^function\s+([A-Za-z0-9_]+)\s*\(", contratos, re.M)
    expected = set(orig_names) | set(contrato_names)
    missing = sorted(expected - set(found))
    extra = sorted(set(found) - expected)
    if missing or extra or dups:
        raise SystemExit(f"funções missing={missing} extra={extra} dups={dups}")

    if sha256(ORIG_GS) != "85f67a395ba3a483c091314cd6e21daa96da07f3b4430b6530002ba6a5a135e6":
        raise SystemExit("dump GS original foi alterado")
    if sha256(ORIG_INDEX) != hashlib.sha256(ORIG_INDEX.read_bytes()).hexdigest():
        raise SystemExit("hash Index inconsistente")
    # Index original conhecido
    if not sha256(ORIG_INDEX).startswith("8b79f3e30d063ffe"):
        raise SystemExit("dump Index original foi alterado")

    print("verify ok")
    print("functions", len(found))
    print("index rebuilt identical", True)
    print("orig gs", sha256(ORIG_GS)[:16])
    print("orig index", sha256(ORIG_INDEX)[:16])


def snapshot_ciclo1() -> None:
    snap = MONTAGEM / "ciclo1"
    snap.mkdir(parents=True, exist_ok=True)
    fontes = {
        "Index.html": SRC_INDEX if SRC_INDEX.exists() else ROOT / "referencia-r4-8-45-rc2" / "Index_VDIAS_R4_8_45_RC2.txt",
        "Contrato.html": SRC_CONTRATO if SRC_CONTRATO.exists() else ROOT / "referencia-r4-8-45-rc2" / "contrato index.txt",
        "Codigo.gs": SRC_CODIGO if SRC_CODIGO.exists() else None,
        "01_Config.gs": SRC_CONFIG if SRC_CONFIG.exists() else None,
        "03_Util.gs": SRC_UTIL if SRC_UTIL.exists() else None,
        "04_Dados.gs": SRC_DADOS if SRC_DADOS.exists() else None,
        "18_Contratos.gs": SRC_CONTRATOS_GS if SRC_CONTRATOS_GS.exists() else ROOT / "referencia-r4-8-45-rc2" / "contrato gs.txt",
        "appsscript.json": SRC_MANIFEST if SRC_MANIFEST.exists() else None,
    }
    for name, src in fontes.items():
        dest = snap / name
        if dest.exists():
            continue
        if src is None or not Path(src).exists():
            raise SystemExit(f"fonte ausente para snapshot: {name}")
        shutil.copy2(src, dest)


def usar_snapshot() -> None:
    global SRC_INDEX, SRC_CONTRATO, SRC_CODIGO, SRC_CONFIG, SRC_UTIL, SRC_DADOS, SRC_CONTRATOS_GS, SRC_MANIFEST
    snap = MONTAGEM / "ciclo1"
    SRC_INDEX = snap / "Index.html"
    SRC_CONTRATO = snap / "Contrato.html"
    SRC_CODIGO = snap / "Codigo.gs"
    SRC_CONFIG = snap / "01_Config.gs"
    SRC_UTIL = snap / "03_Util.gs"
    SRC_DADOS = snap / "04_Dados.gs"
    SRC_CONTRATOS_GS = snap / "18_Contratos.gs"
    SRC_MANIFEST = snap / "appsscript.json"


def main() -> None:
    FRONTEND.mkdir(exist_ok=True)
    MONTAGEM.mkdir(exist_ok=True)
    snapshot_ciclo1()
    usar_snapshot()

    original_index = SRC_INDEX.read_text(encoding="utf-8")
    original_contrato = SRC_CONTRATO.read_text(encoding="utf-8")
    if "vd-runtime-source" not in original_index:
        raise SystemExit("Index de origem sem o boot do runtime")

    info = extract_frontend(original_index, original_contrato)
    backend = split_backend()
    assemble_apps_script(original_index, original_contrato)
    verify(original_index)
    print("frontend", info)
    print("backend", backend)


if __name__ == "__main__":
    main()
