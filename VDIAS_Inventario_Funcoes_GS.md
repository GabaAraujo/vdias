# Inventário de funções GS — R4.8.45

Fonte: `Codigo_GS_VDIAS_R4_8_45_RC2.txt`. 403 funções. Agrupadas pelo banner de seção mais próximo acima da função.

Limite deste agrupamento: o último banner clássico é `HORARIOS CONTRATADOS` (linha 5318). As 216 funções seguintes incluem agenda Google, sessão, financeiro em propriedades, dieta, Corpo2D e limpeza. Elas aparecem nesse grupo só por posição no arquivo, não porque pertençam ao módulo de horários.


## ENTRADA (4)

- `doGet`
- `doPost`
- `apiServidor`
- `rotear`

## ACESSO (11)

- `testarValidacaoGrupos`
- `verificarValidacaoGrupos`
- `listarGruposMusculares`
- `planilha`
- `aba`
- `emailLogado`
- `ehTreinador`
- `sessao`
- `exigirTreinador`
- `exigirAcessoAluno`
- `diagnostico`

## LIMITES (10)

- `cache`
- `janelaMinuto`
- `janelaHora`
- `incChave`
- `checarGlobal`
- `checarCodigo`
- `checarBloqueioPin`
- `registrarFalhaPin`
- `limparFalhasPin`
- `exigirPin`

## UTILITARIOS (9)

- `mensagem`
- `texto`
- `numero`
- `normCodigo`
- `emailValido`
- `fmtData`
- `hoje`
- `normData`
- `compararData`

## PIRAMIDE - parse de listas "80/85/90" (3)

- `parseListaNumeros`
- `vdRepsVolume_`
- `volumeDoExercicio`

## ALUNOS (7)

- `listarAlunos_`
- `acharAluno_`
- `existeCodigo`
- `gerarCodigo`
- `vd4814Telefone_`
- `cadastrarAluno_`
- `atualizarAluno_`

## PRESCRICAO (13)

- `contarOrdem`
- `abaVersoesPrescVD_`
- `salvarVersaoPrescVD_`
- `listarVersoesPrescricaoVD`
- `prescrever`
- `prescreverLote`
- `abaTemplates`
- `salvarTemplate`
- `listarTemplates`
- `excluirTemplate`
- `aplicarTemplate`
- `removerItem`
- `buscarPrescricao`

## REGISTROS - com suporte a piramide (colunas K e L) (2)

- `vdRepsRegistro_`
- `historico`

## ULTIMAS CARGAS - para exibir ao lado da prescricao (1)

- `ultimasCargas`

## DICAS DE EXECUCAO - texto generico por padrao de nome (1)

- `dicaExecucao`

## MENSAGENS - avanca a cada treino concluido (nao por dia do ano) (2)

- `contarTreinosConcluidos`
- `mensagemDoDia`

## ACESSOS (2)

- `abaAcessos`
- `marcarAcesso`

## VIDEOS (9)

- `normalizarNome`
- `exercicioEstaAtivo`
- `mapaVideos`
- `linkDoExercicio`
- `anexarVideos`
- `limparCacheVideos`
- `testarMapaVideos`
- `listarSemVideo`
- `converterIconesEmTexto`

## ACEITE (4)

- `criarAbaAceites`
- `verificarAceite`
- `registrarAceite`
- `formatarDataHora`

## VOLUME DE TREINO (3)

- `getMapaGrupos`
- `getGrupoExercicio`
- `calcularVolume`

## COMPARACAO DE SEMANAS (2)

- `compararSemanas`
- `agruparExerciciosSemana`

## BACKUP - DIARIO NO DRIVE (v22) (2)

- `BACKUP_DIARIO`
- `LIMPAR_BACKUPS_ANTIGOS`

## BACKUP - DRIVE SEMANAL (retencao 90 dias) (2)

- `BACKUP_DRIVE`
- `LIMPAR_BACKUPS_DRIVE`

## BACKUP - ESPELHO SIMPLES (Registros_Backup) (1)

- `BACKUP_REGISTROS`

## CONFIGURACAO (1)

- `CONFIGURAR_PIN`

## MODULO AVALIACAO FISICA (6)

- `CRIAR_ABAS_MODULO`
- `calcularJacksonPollock7`
- `vdMedidaNumerica_`
- `salvarAvaliacao_`
- `listarAvaliacoes_`
- `dadosGraficosEvolucao_`

## MODULO ANAMNESE (3)

- `salvarAnamnese`
- `obterAnamnese`
- `obterAnamnese_`

## MODULO NOTIFICACOES (4)

- `registrarNotificacao`
- `listarNotificacoes`
- `marcarNotificacaoLida`
- `marcarTodasNotificacoesLidas`

## LINK DE ANAMNESE (WhatsApp) (1)

- `gerarLinkAnamnese`

## PDF DO PLANO DE TREINO - 8 ULTIMAS SEMANAS (3)

- `gerarPdfPlano`
- `montarHtmlPlano`
- `escaparHtml`

## LEMBRETES AUTOMATICOS - FOTOS E MENSALIDADE (15)

- `verificarLembretes`
- `verificarLembreteFotos`
- `vd143Ciclo_`
- `vd143Pago_`
- `verificarLembreteMensalidade`
- `proximoVencimento`
- `dataParaMs`
- `msParaData`
- `jaNotificado`
- `marcarNotificado`
- `INSTALAR_TRIGGERS`
- `REMOVER_TRIGGERS`
- `TESTE_LEMBRETES`
- `LIMPAR_NOTIFICACOES_ANTIGAS`
- `VER_TRIGGERS`

## AVISOS DO ALUNO - mensalidade e fotos (6)

- `avisosAluno`
- `avisoMensalidadeAluno`
- `avisoFotosAluno`
- `TESTE_AVISOS_ALUNO`
- `LIMPAR_ABAS_BACKUP`
- `REMOVER_TRIGGER_BACKUP_DRIVE`

## RELATORIO DE ADESAO (1)

- `relatorioAdesao`

## DASHBOARD DO TREINADOR - v2 (1)

- `dashboardTreinador`

## NOTIFICACAO DE ANIVERSARIO (2)

- `verificarAniversarios`
- `normDataNascimento`

## EDICAO E EXCLUSAO DE AVALIACAO FISICA (2)

- `atualizarAvaliacao_`
- `excluirAvaliacao_`

## ALUNOS NOVOS SEM TREINAR (1)

- `alunosNovosParados`

## HISTORICO DE ANAMNESE (4)

- `garantirAbaHistoricoAnamnese`
- `arquivarAnamneseAtual`
- `contarVersoesAnamnese`
- `listarHistoricoAnamnese`

## EXCLUIR ALUNO (1)

- `excluirAluno`

## MENSAGEM DE ENTREGA DO APP (1)

- `gerarMensagemEntrega`

## CATALOGO DE PRESCRICOES (5)

- `abaCatalogo`
- `listarCatalogo`
- `salvarCatalogo`
- `excluirCatalogo`
- `popularCatalogoInicial`

## SINCRONIZAR CATALOGO (2)

- `sincronizarCatalogo`
- `CATALOGO_BASE`

## CADASTRO SEGURO DE EXERCICIOS — V.DIAS (10)

- `normalizarNomeGrupoVD_`
- `garantirGrupoMuscularNaLista`
- `cadastrarNovoExercicio`
- `localizarExercicioVD_`
- `exercicioTemHistoricoVD_`
- `listarGerenciamentoExerciciosVD_`
- `alterarStatusExercicioVD_`
- `editarExercicioVD_`
- `listarExerciciosCadastrados`
- `contextosWhatsapp_`

## TESTES (30)

- `TESTE_VOLUME`
- `TESTE_COMPARAR`
- `TESTE_PIRAMIDE`
- `TESTE_DICAS`
- `TESTE_MENSAGEM`
- `TESTE_ULTIMAS_CARGAS`
- `TESTE_LINK_ANAMNESE`
- `DIAGNOSTICAR_MENSAGENS`
- `DIAGNOSTICO_COMPLETO`
- `VERIFICAR_FRASES`
- `VERIFICAR_EMAILS_ALUNOS`
- `TESTE_OBTER_ANAMNESE`
- `RASTREAR_CRIACAO_DE_ABAS`
- `testarPrescricaoLote`
- `testarBibliotecaTemplates`
- `testarAplicacaoTemplate`
- `VD73_bibliotecaCampos_`
- `VD73_validarCabecalhos_`
- `VD73_anexarBiblioteca_`
- `VD73_testarBiblioteca`
- `avaliacoesAlunoVD832_`
- `VD833_aba_`
- `VD833_listar_`
- `VD833_salvar_`
- `VD833_excluir_`
- `VD834_aba_`
- `VD834_lista_`
- `VD834_data_`
- `VD834_gravar_`
- `testarEstruturaHorariosVD`

## V.DIAS - HORARIOS CONTRATADOS (216)

- `listarHorariosContratadosVD_`
- `horariosConflitamVD`
- `lerLinhasHorariosVD_`
- `lerHorariosVD_`
- `conflitosRegistrosVD_`
- `verificarConflitosPlanilhaVD_`
- `gravarHorarioVD_`
- `testarModuloHorariosVD`
- `salvarHorariosLoteVD_`
- `agendaVD93_`
- `lerAjustesVD93_`
- `salvarAjusteVD93_`
- `vd485Aviso_`
- `vd485Calendario_`
- `operarAgendaVD93_`
- `conflitosAgenda933_`
- `jornadaVD934_`
- `calendarioProfissionalVD_`
- `testarConexaoGoogleAgendaVD`
- `criarEventoTesteGoogleAgendaVD`
- `excluirEventoTesteGoogleAgendaVD`
- `vd483DiasGoogle_`
- `resumo488_`
- `ferias488_`
- `gravar488_`
- `publicarFerias488_`
- `juntar488_`
- `conferirFerias488_`
- `importar488_`
- `estadoGoogleAgendaVD945_`
- `sincronizarGoogleAgendaVD945_`
- `instalarSincronizacaoVD945_`
- `pausarSincronizacaoVD945_`
- `vdAlertaAgenda_`
- `ATIVAR_SINCRONIZACAO_VDIAS`
- `metaSemanaVD951_`
- `vd1463GravarMeta_`
- `vd1463AtualizarAuto_`
- `metaVD951_`
- `isoDataVD95_`
- `deslocarVD95_`
- `semanaDataVD95_`
- `chaveSessaoVD95_`
- `nomeExVD95_`
- `progressoMetasVD95_`
- `vd10Data_`
- `vd10Salvar_`
- `vd104Colunas_`
- `vd105Chave_`
- `vd105Pasta_`
- `vd105Fotos_`
- `vd105ExcluirAvaliacao_`
- `vd108Hash_`
- `vd108Valido_`
- `vd108Operar_`
- `vd109EmailKey_`
- `obterModelosAnatomicosVD11`
- `vd13Pix_`
- `vd13SalvarPix_`
- `editarItemPrescVD_`
- `vd483PlanoLote_`
- `editarPrescLoteVD_`
- `vd45CopiarOrdem_`
- `vdDuplicarPresc_`
- `vdRepsTexto_`
- `vdValidarRepsSalvas_`
- `vdSomenteTecnica_`
- `vdReusarTreino_`
- `vdExcluirBlocoPresc_`
- `vd141Padrao_`
- `vd141Planos_`
- `vd142Contrato_`
- `vd144Linha_`
- `vd144Inicial_`
- `vd144Sincronizar_`
- `vd145Valor_`
- `vdRemoverLote_`
- `vdCapacidade_`
- `vd1462Hoje_`
- `vd1462Coluna_`
- `vd1462Normalizar_`
- `vd1462Perfil_`
- `vd1462PrepararPerfil_`
- `vd1462Cadastro_`
- `vd1462Feriados_`
- `vd1462Calendario_`
- `vd1462LerCalendario_`
- `vd1462ValidarCalendario_`
- `vd1462AgendaCalendario_`
- `vd1462NascimentoAnamnese_`
- `vd1463SugestoesLocais_`
- `vd483Pausa_`
- `vd1463CalendarioAluno_`
- `cadastrarExerciciosLoteVD_`
- `vd4Interno_`
- `vd4ExigirContextoInterno_`
- `vd4Aleatorio_`
- `vd4Digest_`
- `vd4Ativo_`
- `vd4SessaoKey_`
- `vd436Rev_`
- `vd436Dados_`
- `vd4LerSessao_`
- `vd436Indice_`
- `vd4DuracaoSessaoMs_`
- `vd4UltimoUso_`
- `vd4NovaSessao_`
- `vd4RenovarSessao_`
- `vd4Logout_`
- `vd4Diag_`
- `vd4DiagRegistrar_`
- `vd4RevogarAluno_`
- `vd4LimparSessoes_`
- `vd4EntradaAluno_`
- `vd4Coluna_`
- `vd4LinhasPresc_`
- `vd4LinhasReg_`
- `vd4MetaPresc_`
- `vd4MetaRegistro_`
- `vd4Catalogo_`
- `vd4ValidarAlternativas_`
- `vd4CopiarAlternativas_`
- `vd4NovaPosicao_`
- `vd4ExpandirAlternativas_`
- `vd4Registrar_`
- `vd4RegistrarLote_`
- `vd4PrepararRegistro_`
- `vd4ExigirGatilho_`
- `VERIFICAR_ESTRUTURA_R4_`
- `vdIlustracaoEducativa_`
- `vd09AcordoAluno_`
- `vd09PlanoAluno_`
- `vd03DocumentoAtual_`
- `vd03Aba_`
- `vd03Registros_`
- `vd03Copia_`
- `vd03PermiteAssinatura_`
- `vd09ContratoAluno_`
- `vd03Assinar_`
- `vd03Comprovante_`
- `vd08Item_`
- `vd08Listar_`
- `vd08Enviar_`
- `vd08Gravar_`
- `vd13AvisarTreinos_`
- `vdAvisosAtualizar_`
- `vdAvisoVisivel_`
- `vdTreinoChaveRecado_`
- `vdTreinoLerRecado_`
- `vdTreinoRecadoAluno_`
- `vdTreinoEnviarRecado_`
- `vd437Emocoes_`
- `vdTreinoPainel_`
- `vdTreinoCheckin_`
- `vd43Confirmar_`
- `vdValidarBlocos_`
- `vd44Key_`
- `vd44Ler_`
- `vd44Ordem_`
- `vd44Salvar_`
- `vd46DiaKey_`
- `vd46Contato_`
- `vd14Resumo_`
- `vd14Transporte_`
- `vd47Obs_`
- `vd47PlanoItem_`
- `vd141Plano_`
- `vd141Salvar_`
- `vd141Exec_`
- `vd462Diagnostico_`
- `vd464Tempo_`
- `vd463Conta_`
- `vd47CopiarPlano_`
- `vd476Linha_`
- `vd476Salvar_`
- `vd478LimparConfirmados_`
- `vd432Canon_`
- `vd432Extra_`
- `vd432Abrir_`
- `vd429Escrever_`
- `INSTALAR_LIMPEZA_VDIAS_`
- `vd479LimpezaDiaria_`
- `vd479Expirou_`
- `vd419Cal_`
- `vd419Meia_`
- `vd419Lista_`
- `vd420ChaveEspelho_`
- `vd420DiaGerado_`
- `vd419Legado_`
- `vd420MarcadorTecnico_`
- `vd420AtivoEspelho_`
- `vd420ChaveInterna_`
- `vd420Vinculo_`
- `vd420VinculoAtual_`
- `vd420RemoverEspelhoAvulso_`
- `vd419AvisoEvento_`
- `vd419Info_`
- `vd418AgendaDireta_`
- `vd419Datas_`
- `vd419Props_`
- `vd419Operar_`
- `vd421EventosPublicados_`
- `vd421Publicados_`
- `vd419AvisosAluno_`
- `vd422Lote_`
- `vd424Previa_`
- `vd424Cancelar_`
- `vd426Previa_`
- `vd426Gravar_`
- `vd426Interno_`
- `vd427Espelhos_`
- `obterCorpo2DVD39`
- `vd39ValidatePostura_`
- `vd39PostColumn_`
- `vd45ApagarDieta_`
- `vd44Dieta_`
