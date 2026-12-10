// Registros de segurança RS 1 a RS 10 (Art. 201.º).
//
// Cada registro começa com um RELATO curto (o mínimo para abrir o registro) e entra em
// Pendentes. Dali avança por ETAPAS, cada uma com seus campos, observações e anexos,
// até ser rubricado (ou assinado, no RS 7) e ir para Finalizados.

export const MOEDA = 'R$'

/* ---------- Campos ---------- */

const data = { k: 'data', tipo: 'date', rotulo: 'Data', obrigatorio: true }
const local = { k: 'local', tipo: 'text', rotulo: 'Local', placeholder: 'Ex.: Galpão 2, coluna C4', obrigatorio: true }
const inicio = { k: 'inicio', tipo: 'datetime', rotulo: 'Início', obrigatorio: true }
const fim = { k: 'fim', tipo: 'datetime', rotulo: 'Fim', obrigatorio: true }
const refRelatorio = { k: 'refRelatorio', tipo: 'text', rotulo: 'Referência do relatório', placeholder: 'Ex.: REL-2026-014' }
const pessoa = (k, rotulo, partes = ['Empresa', 'Nome', 'Função']) => ({ k, tipo: 'pessoa', rotulo, partes, obrigatorio: true })

/* ---------- Etapas reutilizadas ---------- */

const INTERVENCAO = {
  id: 'intervencao',
  nome: 'Intervenção',
  pergunta: 'Quem fez a intervenção?',
  acao: 'Concluir intervenção',
  campos: [pessoa('intervencao', 'Intervenção realizada')],
}
// Anomalias (RS 2 e RS 3): o relato diz o impacto e até quando resolver,
// e a intervenção exige foto do que foi feito
const IMPACTO = {
  k: 'impacto',
  tipo: 'opcoes',
  rotulo: 'Impacto',
  obrigatorio: true,
  opcoes: [
    { valor: 'Baixo', nota: 'Não compromete a segurança. Pode esperar a próxima manutenção.' },
    { valor: 'Médio', nota: 'Reduz a proteção de uma área. Resolver em poucos dias.' },
    { valor: 'Alto', nota: 'Deixa uma área sem proteção ou bloqueia a evacuação. Resolver já.' },
  ],
}
const PRAZO = { k: 'prazo', tipo: 'prazo', rotulo: 'Prazo para ser feito', obrigatorio: true }
const INTERVENCAO_FOTO = {
  ...INTERVENCAO,
  campos: [...INTERVENCAO.campos, { k: 'fotos', tipo: 'fotos', rotulo: 'Fotos do que foi feito', obrigatorio: true }],
}
// Manutenções (RS 4 e RS 5): qual operação foi feita, e na intervenção a data, o resultado
// de cada item e o relatório da empresa, que vale para todos os itens do registro
const OPERACAO = { k: 'operacao', tipo: 'operacao', rotulo: 'Operação feita', obrigatorio: true }
const INTERVENCAO_OPERACAO = {
  ...INTERVENCAO,
  pergunta: 'Quem fez e qual foi o resultado?',
  dicaAnexos: 'Um relatório só para todos os itens deste registro. Anexe a cópia que a empresa entregou.',
  campos: [
    ...INTERVENCAO.campos,
    { k: 'dataOperacao', tipo: 'date', rotulo: 'Data em que foi feita', obrigatorio: true },
    { k: 'resultados', tipo: 'resultados', rotulo: 'Resultado de cada item', obrigatorio: true },
    refRelatorio,
  ],
}
const CUSTOS = {
  id: 'custos',
  nome: 'Custos',
  pergunta: 'Quanto custou?',
  acao: 'Salvar custos',
  campos: [{ k: 'custo', tipo: 'money', rotulo: 'Custo', obrigatorio: true }],
}
const ASSINATURA = {
  id: 'assinatura',
  nome: 'Assinatura',
  pergunta: 'Quem assina este registro?',
  acao: 'Assinar e finalizar',
  assinatura: true,
  // O RS 7 exige assinatura formal: só vale a assinatura à mão no documento impresso
  soPapel: true,
  campos: [],
}
// Todos os RS são rubricados, menos o RS 7 (ocorrência), que é assinado.
// O id continua 'assinatura' para os dados salvos não mudarem.
const RUBRICA = {
  ...ASSINATURA,
  soPapel: false,
  nome: 'Rubrica',
  pergunta: 'Quem rubrica este registro?',
  acao: 'Rubricar e finalizar',
}

/* ---------- RS 10: etapas do exercício ou simulacro (Registos de Segurança, págs. 104 a 110) ---------- */

const txt = (k, rotulo, placeholder, extra = {}) => ({ k, tipo: 'textarea', rotulo, placeholder, ...extra })
const secao = (k, rotulo) => ({ k, tipo: 'secao', rotulo })
const minutos = (k, rotulo) => ({ k, tipo: 'minutos', rotulo })

const SIMULACRO = [
  {
    id: 'preparacao',
    nome: 'Preparação',
    pergunta: 'Como o simulacro foi preparado?',
    acao: 'Salvar preparação',
    campos: [
      txt('natureza', 'Natureza da ocorrência simulada', 'Ex.: incêndio no quadro elétrico do galpão 2', { obrigatorio: true }),
      { k: 'dataHora', tipo: 'datetime', rotulo: 'Data e hora da ocorrência' },
      { k: 'localOcorrencia', tipo: 'text', rotulo: 'Local da ocorrência', copiar: 'local' },
      { k: 'abrangencia', tipo: 'opcoes', rotulo: 'Simulacro geral ou parcial', obrigatorio: true, opcoes: [{ valor: 'Geral' }, { valor: 'Parcial' }] },
      txt('comExternas', 'Comunicação a entidades externas', 'Bombeiros, PSP ou GNR, Proteção Civil municipal, INEM e outros ocupantes do edifício'),
      txt('comInternas', 'Comunicação a funcionários, colaboradores e utentes'),
      txt('observadores', 'Observadores internos e externos'),
      txt('estadoMeios', 'Estado de conservação e operacionalidade dos meios', 'Meios de combate a incêndio, caminhos de evacuação, entre outros'),
    ],
  },
  {
    id: 'relatorio',
    nome: 'Relatório',
    pergunta: 'Como correu a evacuação?',
    acao: 'Salvar relatório',
    nota: 'Depois do simulacro, faça uma reunião de avaliação o quanto antes para montar um plano de ações de melhoria com as falhas encontradas.',
    campos: [
      { k: 'local', tipo: 'text', rotulo: 'Local (estabelecimento e concelho)', copiar: 'local' },
      { k: 'dataEvacuacao', tipo: 'date', rotulo: 'Data da evacuação', obrigatorio: true, copiar: 'data' },
      { k: 'horaEvacuacao', tipo: 'time', rotulo: 'Hora da evacuação', obrigatorio: true },
      { k: 'funcionarios', tipo: 'number', rotulo: 'Nº de funcionários que participaram na evacuação' },
      minutos('tempoDecisao', 'Tempo entre a deteção do sinistro e a decisão de evacuar'),
      minutos('tempoAlarme', 'Tempo de alarme'),
      txt('modoEvacuacao', 'Como decorreu a evacuação', 'Quem deu a ordem, tempo, percurso utilizado, coordenação'),
      { k: 'concentracao', tipo: 'text', rotulo: 'Onde se concentraram', placeholder: 'Ex.: ponto de encontro do estacionamento' },
      txt('eficaciaMeios', 'Eficácia dos meios de combate a incêndio'),
      txt('contactos', 'Contactos internos e externos efetuados'),
      txt('socorroExterno', 'Eficácia e rapidez da resposta do socorro externo'),
      txt('avaliacaoGeral', 'Avaliação do simulacro'),
    ],
  },
  {
    id: 'avaliacao',
    nome: 'Avaliação',
    pergunta: 'Como foi o exercício?',
    acao: 'Salvar avaliação',
    campos: [
      { k: 'local', tipo: 'text', rotulo: 'Local', copiar: 'local' },
      { k: 'data', tipo: 'date', rotulo: 'Data', copiar: 'data' },
      { k: 'hora', tipo: 'time', rotulo: 'Hora' },
      minutos('tempoEvacuacao', 'Tempo de evacuação'),
      { k: 'modalidade', tipo: 'opcoes', rotulo: 'Modalidade de organização', obrigatorio: true, opcoes: [{ valor: 'Exercício' }, { valor: 'Simulacro' }] },
      txt('modalidadeObs', 'Observações sobre a modalidade'),
      secao('sec-entidades', 'Entidades intervenientes'),
      { k: 'bv', tipo: 'text', rotulo: 'Bombeiros Voluntários (BV)' },
      { k: 'psp', tipo: 'text', rotulo: 'PSP' },
      { k: 'smpc', tipo: 'text', rotulo: 'Proteção Civil municipal (SMPC)' },
      { k: 'outrasEntidades', tipo: 'text', rotulo: 'Outras' },
      {
        k: 'instrucoesGerais',
        tipo: 'checklist',
        rotulo: 'Aplicação das instruções gerais',
        perguntas: [
          'Todos ouviram o sinal de alarme?',
          'Foi dado o alerta?',
          'As instalações foram totalmente evacuadas?',
          'Foram usados os meios de 1ª intervenção?',
          'Foi feito o corte de energia?',
          'Todos respeitaram o conselho de não voltar atrás?',
          'Compareceram todos no local de reunião?',
          'Foi feita a contagem dos ocupantes?',
          'A informação foi adequada?',
          'A vigilância foi feita de forma correta?',
        ],
      },
      {
        k: 'ocupantes',
        tipo: 'checklist',
        rotulo: 'Comportamento dos ocupantes',
        perguntas: ['A evacuação foi imediata?', 'Foi feita de forma correta?'],
      },
      {
        k: 'instrucoesParticulares',
        tipo: 'checklist',
        rotulo: 'Aplicação das instruções particulares',
        perguntas: ['Foram aplicadas de forma correta?'],
      },
      {
        k: 'instalacoesTecnicas',
        tipo: 'checklist',
        rotulo: 'Instalações técnicas',
        perguntas: ['Os equipamentos de alarme ou de deteção de incêndio funcionaram?', 'Os extintores funcionaram?'],
      },
      txt('aMelhorar', 'Aspetos a melhorar'),
    ],
  },
  {
    id: 'medidas',
    nome: 'Medidas',
    pergunta: 'O que muda depois do simulacro?',
    acao: 'Salvar medidas',
    campos: [
      { k: 'data', tipo: 'date', rotulo: 'Data', obrigatorio: true },
      { k: 'relatorios', tipo: 'text', rotulo: 'Relatórios', placeholder: 'Referência do relatório a anexar aos registos' },
      txt('entidades', 'Entidades participantes'),
      txt('corretivas', 'Medidas corretivas'),
      txt('preventivas', 'Medidas preventivas'),
      { k: 'autor', tipo: 'pessoa', rotulo: 'Quem produziu este relatório', partes: ['Nome', 'Função'] },
      { k: 'assinaturaAutor', tipo: 'signature', rotulo: 'Assinatura de quem produziu' },
    ],
  },
]

/* ---------- Registros ---------- */

export const RS = {
  RS1: {
    titulo: 'Vistoria, inspeção ou fiscalização',
    // Nome do grupo no Art. 201.º, usado nos relatórios formais
    oficial: 'Relatórios de vistoria, inspeção e fiscalização',
    resumo: 'Data, entidade, conclusões, relatório e medidas a adotar.',
    relato: [
      data,
      {
        k: 'tipoRelatorio',
        tipo: 'opcoes',
        rotulo: 'Tipo de relatório',
        obrigatorio: true,
        opcoes: [
          {
            valor: 'Vistoria',
            nota: 'Verifica os projetos para atribuir a licença de utilização, antes de o estabelecimento funcionar, ou confirma alterações em estabelecimentos já licenciados.',
          },
          { valor: 'Inspeção', nota: 'Inspeção regular das condições de segurança contra incêndio ao longo da vida útil do estabelecimento.' },
          { valor: 'Fiscalização', nota: 'Feita pela autoridade de proteção civil ou pela autoridade de segurança alimentar e económica.' },
        ],
      },
    ],
    etapas: [
      {
        id: 'entidade',
        nome: 'Entidade',
        pergunta: 'Quem realizou?',
        acao: 'Salvar entidade',
        campos: [
          pessoa('responsavel', 'Quem realizou', ['Entidade', 'Nome', 'Função']),
          refRelatorio,
          // Cada não conformidade com prazo vira uma anomalia (DL 220/2008, art. 19.º, n.º 7)
          { k: 'naoConformidades', tipo: 'naoConformidades', rotulo: 'Não conformidades apontadas no relatório' },
        ],
      },
      CUSTOS,
      RUBRICA,
    ],
    principal: 'tipoRelatorio',
  },
  RS2: {
    titulo: 'Anomalia nas instalações',
    // Nome do grupo no Art. 201.º, usado nos relatórios formais
    oficial: 'Relatórios de anomalias relacionadas com as instalações técnicas',
    resumo: 'Descrição, impacto, data de deteção e duração da reparação.',
    alvo: 'instalacoes',
    dica: 'Descreva a anomalia (opcional).',
    relato: [IMPACTO, PRAZO],
    etapas: [INTERVENCAO_FOTO, CUSTOS, RUBRICA],
  },
  RS3: {
    titulo: 'Anomalia em equipamento',
    // Nome do grupo no Art. 201.º, usado nos relatórios formais
    oficial: 'Relatórios de anomalias relacionadas com os equipamentos e sistemas de segurança',
    resumo: 'Equipamento, descrição, impacto, deteção e duração da reparação.',
    alvo: 'equipamentos',
    dica: 'Descreva a anomalia (opcional).',
    relato: [IMPACTO, PRAZO],
    etapas: [INTERVENCAO_FOTO, CUSTOS, RUBRICA],
  },
  RS4: {
    titulo: 'Manutenção nas instalações',
    // Nome do grupo no Art. 201.º, usado nos relatórios formais
    oficial: 'Relação das ações de manutenção efetuadas nas instalações técnicas',
    resumo: 'Elemento, tipo e motivo da ação, data e responsável.',
    alvo: 'instalacoes',
    dica: 'Tipo e motivo da manutenção (opcional).',
    relato: [OPERACAO],
    etapas: [INTERVENCAO_OPERACAO, CUSTOS, RUBRICA],
  },
  RS5: {
    titulo: 'Manutenção em equipamento',
    // Nome do grupo no Art. 201.º, usado nos relatórios formais
    oficial: 'Relação das ações de manutenção efetuadas nos equipamentos e sistemas de segurança',
    resumo: 'Elemento, tipo e motivo da ação, data, responsável e relatório.',
    alvo: 'equipamentos',
    dica: 'Tipo e motivo da manutenção (opcional).',
    relato: [OPERACAO],
    etapas: [INTERVENCAO_OPERACAO, CUSTOS, RUBRICA],
  },
  RS6: {
    titulo: 'Modificações, alterações e trabalhos perigosos',
    // Nome do grupo no Art. 201.º, usado nos relatórios formais
    oficial: 'Descrição das modificações, alterações e trabalhos perigosos efetuados',
    resumo: 'Descrição, localização, datas de início e fim.',
    relato: [
      {
        k: 'tipoTrabalho',
        tipo: 'opcoes',
        rotulo: 'Tipo',
        obrigatorio: true,
        opcoes: [{ valor: 'Modificação' }, { valor: 'Alteração' }, { valor: 'Trabalhos perigosos' }],
      },
      inicio,
      local,
    ],
    etapas: [
      { ...INTERVENCAO, campos: [pessoa('intervencao', 'Intervenção', ['Entidade', 'Nome', 'Função'])] },
      { id: 'conclusao', nome: 'Conclusão', pergunta: 'Quando terminou?', acao: 'Concluir trabalho', campos: [fim] },
      CUSTOS,
      RUBRICA,
    ],
    principal: 'tipoTrabalho',
  },
  RS7: {
    titulo: 'Ocorrência',
    // Nome do grupo no Art. 201.º, usado nos relatórios formais
    oficial: 'Relatórios de ocorrências relacionadas com a segurança contra incêndio',
    resumo: 'Data, ocorrência e relatório.',
    dica: 'O que aconteceu, onde e se alguém se feriu.',
    relato: [data],
    obsObrigatoria: true,
    etapas: [
      {
        id: 'medidas',
        nome: 'Medidas',
        pergunta: 'O que foi feito e o que evitar?',
        acao: 'Salvar medidas',
        campos: [
          { k: 'preventivas', tipo: 'textarea', rotulo: 'Medidas preventivas', obrigatorio: true },
          { k: 'corretivas', tipo: 'textarea', rotulo: 'Ações corretivas da ocorrência', obrigatorio: true },
        ],
      },
      ASSINATURA,
    ],
  },
  RS8: {
    titulo: 'Intervenção dos bombeiros ou emergência',
    // Nome do grupo no Art. 201.º, usado nos relatórios formais
    oficial: 'Cópias dos relatórios de intervenção dos bombeiros ou de outras emergências na entidade',
    resumo: 'Data, ocorrência e cópia do relatório de intervenção.',
    relato: [
      { k: 'tipoIntervencao', tipo: 'opcoes', rotulo: 'Tipo', obrigatorio: true, opcoes: [{ valor: 'Intervenção' }, { valor: 'Emergência' }] },
      inicio,
      local,
    ],
    etapas: [
      {
        id: 'conclusao',
        nome: 'Conclusão',
        pergunta: 'Quando terminou?',
        acao: 'Concluir atendimento',
        campos: [fim, refRelatorio],
        dicaAnexos: 'Anexe a cópia do relatório de intervenção.',
      },
      RUBRICA,
    ],
    principal: 'tipoIntervencao',
  },
  RS9: {
    titulo: 'Ação de formação',
    // Nome do grupo no Art. 201.º, usado nos relatórios formais
    oficial: 'Relatórios das ações de formação',
    resumo: 'Data, conteúdo, participantes e relatório sucinto.',
    relato: [
      { k: 'tipoAcao', tipo: 'text', rotulo: 'Tipo de ação', obrigatorio: true, placeholder: 'Ex.: Uso de extintores' },
      data,
      local,
    ],
    etapas: [
      {
        id: 'formador',
        nome: 'Formador',
        pergunta: 'Quem deu a formação?',
        acao: 'Salvar formador',
        campos: [pessoa('formacao', 'Ação de formação', ['Empresa ou formação interna', 'Nome do formador', 'Função do formador'])],
      },
      {
        id: 'participantes',
        nome: 'Participantes',
        pergunta: 'Quantos participaram?',
        acao: 'Salvar participantes',
        campos: [{ k: 'formandos', tipo: 'number', rotulo: 'Número de formandos', obrigatorio: true }],
      },
      CUSTOS,
      RUBRICA,
    ],
    principal: 'tipoAcao',
  },
  RS10: {
    titulo: 'Exercício de simulação',
    // Nome do grupo no Art. 201.º, usado nos relatórios formais
    oficial: 'Relatórios dos exercícios de simulação',
    resumo: 'Data, cenário, avaliação e relatório sucinto.',
    relato: [
      { k: 'exercicio', tipo: 'text', rotulo: 'Exercício', obrigatorio: true, placeholder: 'Ex.: Simulacro de evacuação do galpão 2' },
      data,
      local,
    ],
    etapas: [...SIMULACRO,
      {
        id: 'participantes',
        nome: 'Participantes',
        pergunta: 'Quem participou?',
        acao: 'Salvar participantes',
        campos: [
          { k: 'entidades', tipo: 'text', rotulo: 'Entidades participantes', obrigatorio: true },
          { k: 'participantes', tipo: 'number', rotulo: 'Número de participantes', obrigatorio: true },
        ],
      },
      CUSTOS,
      RUBRICA,
    ],
    principal: 'exercicio',
  },
}

/* ---------- Perguntas do quiz ---------- */

export const PERGUNTAS = {
  inicio: {
    titulo: 'O que você quer registrar?',
    opcoes: [
      { id: 'anomalia', nome: 'Anomalia', desc: 'Algo com defeito ou fora do normal', icone: 'anomalia', proximo: { pergunta: 'anomalia' } },
      { id: 'manutencao', nome: 'Manutenção', desc: 'Um serviço que foi feito', icone: 'manutencao', proximo: { pergunta: 'manutencao' } },
      { id: 'ocorrencia', nome: 'Ocorrência', desc: 'Incidente ligado a incêndio', icone: 'ocorrencia', proximo: { rs: 'RS7' } },
      { id: 'outros', nome: 'Outros', desc: 'Vistorias, obras, emergências, formações e simulados', icone: 'outros', proximo: { pergunta: 'outros' } },
    ],
  },
  anomalia: {
    titulo: 'Onde está a anomalia?',
    opcoes: [
      { id: 'instalacao', nome: 'Na instalação', desc: 'Rede de hidrantes, SADI, elétrica, portas corta-fogo', icone: 'instalacao', proximo: { rs: 'RS2' } },
      { id: 'equipamento', nome: 'Em equipamento ou sistema', desc: 'Extintor, hidrante, luz de emergência, detector', icone: 'equipamento', proximo: { rs: 'RS3' } },
    ],
  },
  manutencao: {
    titulo: 'O que recebeu manutenção?',
    opcoes: [
      { id: 'instalacao', nome: 'A instalação', desc: 'Rede de hidrantes, SADI, elétrica, portas corta-fogo', icone: 'instalacao', proximo: { rs: 'RS4' } },
      { id: 'equipamento', nome: 'Equipamento ou sistema', desc: 'Extintor, hidrante, luz de emergência, detector', icone: 'equipamento', proximo: { rs: 'RS5' } },
    ],
  },
  outros: {
    titulo: 'Qual é o registro?',
    opcoes: ['RS1', 'RS6', 'RS8', 'RS9', 'RS10'].map((rs) => ({
      id: rs,
      nome: RS[rs].titulo,
      desc: RS[rs].resumo,
      codigo: rs,
      proximo: { rs },
    })),
  },
  usouEquipamentos: {
    titulo: 'Usaram equipamentos na ocorrência?',
    subtitulo: 'Os equipamentos usados entram em Pendentes como manutenção (RS 5), por exemplo para recarregar um extintor. Depois: chamaram os bombeiros?',
    opcoes: [
      { id: 'sim', nome: 'Sim', desc: 'Escolher quais', icone: 'sim', proximo: { usados: true } },
      { id: 'nao', nome: 'Não', rotulo: 'Sem equipamentos', desc: 'Nenhum equipamento foi usado', icone: 'nao', proximo: { pergunta: 'chamouBombeiros' } },
    ],
  },
  chamouBombeiros: {
    titulo: 'Chamaram os bombeiros?',
    subtitulo: 'A intervenção deles fica num registro próprio (RS 8), ligado a esta ocorrência, com a cópia do relatório que deixarem.',
    opcoes: [
      { id: 'sim', nome: 'Sim', rotulo: 'Com bombeiros', desc: 'Registrar a intervenção (RS 8)', icone: 'sim', proximo: { rs: 'RS8' } },
      { id: 'nao', nome: 'Não', rotulo: 'Sem bombeiros', desc: 'Só a ocorrência', icone: 'nao', proximo: { enviar: true } },
    ],
  },
}

/* ---------- Utilidades ---------- */

const pad = (n) => String(n).padStart(2, '0')

export function hoje() {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function agora() {
  const d = new Date()
  return `${hoje()}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Palavras da etapa final: rubrica em todos os RS, assinatura no RS 7. */
export function termos(rs) {
  return rs === 'RS7'
    ? { nome: 'Assinatura', plural: 'assinaturas', verbo: 'assinar', Verbo: 'Assinar', passado: 'assinou', passadoPl: 'assinaram', feito: 'assinado', Feito: 'Assinado', imperativo: 'Assine' }
    : { nome: 'Rubrica', plural: 'rubricas', verbo: 'rubricar', Verbo: 'Rubricar', passado: 'rubricou', passadoPl: 'rubricaram', feito: 'rubricado', Feito: 'Rubricado', imperativo: 'Rubrique' }
}

export function rotuloRS(rs) {
  return rs.replace('RS', 'RS ')
}

/** Valores iniciais: datas de hoje e início agora. */
export function valoresIniciais(campos, base = {}) {
  const v = {}
  for (const c of campos) {
    if (c.tipo === 'date') v[c.k] = hoje()
    if (c.tipo === 'datetime' && c.k === 'inicio') v[c.k] = agora()
    if (c.copiar && base[c.copiar]) v[c.k] = base[c.copiar]
  }
  return v
}

function preenchido(campo, valor) {
  if (campo.tipo === 'pessoa') return Object.values(valor || {}).some((x) => String(x).trim())
  return String(valor ?? '').trim() !== ''
}

export function camposFaltando(campos, valores) {
  return campos.filter((c) => c.obrigatorio && !preenchido(c, valores[c.k]))
}
