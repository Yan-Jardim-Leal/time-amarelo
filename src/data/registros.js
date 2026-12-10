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
  campos: [],
}
// Todos os RS são rubricados, menos o RS 7 (ocorrência), que é assinado.
// O id continua 'assinatura' para os dados salvos não mudarem.
const RUBRICA = {
  ...ASSINATURA,
  nome: 'Rubrica',
  pergunta: 'Quem rubrica este registro?',
  acao: 'Rubricar e finalizar',
}

/* ---------- Registros ---------- */

export const RS = {
  RS1: {
    titulo: 'Vistoria, inspeção ou fiscalização',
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
        campos: [pessoa('responsavel', 'Quem realizou', ['Entidade', 'Nome', 'Função']), refRelatorio],
      },
      CUSTOS,
      RUBRICA,
    ],
    principal: 'tipoRelatorio',
  },
  RS2: {
    titulo: 'Anomalia nas instalações',
    resumo: 'Descrição, impacto, data de deteção e duração da reparação.',
    alvo: 'instalacoes',
    dica: 'Descreva a anomalia e o impacto (opcional).',
    relato: [],
    etapas: [INTERVENCAO, CUSTOS, RUBRICA],
  },
  RS3: {
    titulo: 'Anomalia em equipamento',
    resumo: 'Equipamento, descrição, impacto, deteção e duração da reparação.',
    alvo: 'equipamentos',
    dica: 'Descreva a anomalia e o impacto (opcional).',
    relato: [],
    etapas: [INTERVENCAO, CUSTOS, RUBRICA],
  },
  RS4: {
    titulo: 'Manutenção nas instalações',
    resumo: 'Elemento, tipo e motivo da ação, data e responsável.',
    alvo: 'instalacoes',
    dica: 'Tipo e motivo da manutenção (opcional).',
    relato: [],
    etapas: [INTERVENCAO, CUSTOS, RUBRICA],
  },
  RS5: {
    titulo: 'Manutenção em equipamento',
    resumo: 'Elemento, tipo e motivo da ação, data, responsável e relatório.',
    alvo: 'equipamentos',
    dica: 'Tipo e motivo da manutenção (opcional).',
    relato: [],
    etapas: [INTERVENCAO, CUSTOS, RUBRICA],
  },
  RS6: {
    titulo: 'Modificações, alterações e trabalhos perigosos',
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
    resumo: 'Data, cenário, avaliação e relatório sucinto.',
    relato: [
      { k: 'exercicio', tipo: 'text', rotulo: 'Exercício', obrigatorio: true, placeholder: 'Ex.: Simulacro de evacuação do galpão 2' },
      data,
      local,
    ],
    etapas: [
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
    subtitulo: 'Os equipamentos usados entram em Pendentes como manutenção (RS 5), por exemplo para recarregar um extintor.',
    opcoes: [
      { id: 'sim', nome: 'Sim', desc: 'Escolher quais', icone: 'sim', proximo: { usados: true } },
      { id: 'nao', nome: 'Não', desc: 'Nenhum equipamento foi usado', icone: 'nao', proximo: { enviar: true } },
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
export function valoresIniciais(campos) {
  const v = {}
  for (const c of campos) {
    if (c.tipo === 'date') v[c.k] = hoje()
    if (c.tipo === 'datetime' && c.k === 'inicio') v[c.k] = agora()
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
