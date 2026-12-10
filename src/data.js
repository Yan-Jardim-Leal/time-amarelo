/* Dados fictícios e regras do protótipo (Loja Rua Direita / Ana Costa).
   Os arrays EQ, R, FX e S.G são mutáveis: as ações alteram-nos e chamam render(). */

export const T0 = new Date(); T0.setHours(0, 0, 0, 0);
export const day = n => { const d = new Date(T0); d.setDate(d.getDate() + n); return d };
export const fmt = n => day(n).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short', year: 'numeric' });
export const fmtS = n => day(n).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short' });
export const rel = n => n === 0 ? 'hoje' : n > 0 ? `em ${n} dia${n > 1 ? 's' : ''}` : `há ${-n} dia${n < -1 ? 's' : ''}`;
export const eur = n => '€' + n.toLocaleString('pt-PT');
export const isoD = n => { const d = day(n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` };
export const ddmm = n => { const d = day(n); return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}` };
export const noon = n => { const d = day(n); d.setHours(12); return d };

export const TY = { EXT: { n: 'Extintor', pl: 'extintores', per: 365 }, CAR: { n: 'Carretel', pl: 'carretéis', per: 365 }, SADI: { n: 'Deteção', pl: 'elementos de deteção', per: 182 }, PCF: { n: 'Porta corta-fogo', pl: 'portas corta-fogo', per: 182 } };
export const ANOM = { EXT: ['Fora do lugar', 'Selo partido', 'Manómetro no vermelho', 'Usado ou descarregado'], CAR: ['Mangueira danificada', 'Fuga de água', 'Armário não abre', 'Obstruído'], SADI: ['Avaria na central', 'Falso alarme', 'Detetor tapado', 'Botoneira partida'], PCF: ['Não fecha sozinha', 'Mola avariada', 'Aberta sem íman', 'Bloqueada'] };
export const RSN = { RS1: 'Fiscalização', RS2: 'Anomalia técnica', RS3: 'Anomalia', RS4: 'Manutenção técnica', RS5: 'Manutenção', RS6: 'Modificação', RS7: 'Ocorrência', RS8: 'Bombeiros', RS9: 'Formação', RS10: 'Simulacro' };
export const RSF = { RS1: 'Vistorias e inspeções', RS2: 'Anomalias nas instalações técnicas', RS3: 'Anomalias nos equipamentos de segurança', RS4: 'Manutenção das instalações técnicas', RS5: 'Manutenção dos equipamentos de segurança', RS6: 'Modificações e trabalhos perigosos', RS7: 'Ocorrências e incêndios', RS8: 'Intervenções dos bombeiros', RS9: 'Ações de formação', RS10: 'Simulacros' };
export const RSK = Object.keys(RSF);
export const FLOORS = [{ n: 'Piso 0', rooms: [[20, 20, 300, 260, 'Loja'], [320, 20, 180, 140, 'Armazém'], [320, 160, 180, 120, 'Cozinha']] }, { n: 'Piso 1', rooms: [[20, 20, 300, 260, 'Escritório'], [320, 20, 180, 260, 'Escada']] }];

export const EQ = [
  { id: 'EXT-01', t: 'EXT', d: 'Pó químico ABC 6 kg', f: 0, x: 70, y: 236, next: 230 },
  { id: 'EXT-02', t: 'EXT', d: 'CO₂ 5 kg, quadro elétrico', f: 0, x: 460, y: 70, next: 42 },
  { id: 'EXT-04', t: 'EXT', d: 'Água aditivada 6 L', f: 0, x: 456, y: 236, next: 190 },
  { id: 'CAR-01', t: 'CAR', d: 'Carretel DN25, 20 m', f: 0, x: 250, y: 70, next: 58 },
  { id: 'SADI-01', t: 'SADI', d: 'Central de deteção', f: 0, x: 120, y: 130, next: -7 },
  { id: 'SADI-02', t: 'SADI', d: 'Detetor ótico de fumo', f: 0, x: 380, y: 110, next: 120, anom: 'Falsos alarmes repetidos' },
  { id: 'PCF-02', t: 'PCF', d: 'Porta EI30', f: 0, x: 350, y: 132, next: 210 },
  { id: 'EXT-03', t: 'EXT', d: 'Pó químico ABC 6 kg', f: 1, x: 170, y: 150, next: 13 },
  { id: 'CAR-02', t: 'CAR', d: 'Carretel DN25, 20 m', f: 1, x: 430, y: 236, next: 160 },
  { id: 'PCF-01', t: 'PCF', d: 'Porta EI60 da escada', f: 1, x: 350, y: 80, next: 200, anom: 'Não fecha sozinha' }];
EQ.forEach(e => e.last = e.next - TY[e.t].per);
export const room = e => FLOORS[e.f].rooms.find(([x, y, w, h]) => e.x >= x && e.x <= x + w && e.y >= y && e.y <= y + h)?.[4] || '';
export const loc = e => e ? `${FLOORS[e.f].n} · ${room(e)}` : 'Equipamento removido';

export const R = [
  { id: 'RS3-2026-014', rs: 'RS3', ti: 'Porta não fecha sozinha', eq: ['PCF-01'], d: -3, st: 'Pendente', by: 'Rui, funcionário', files: ['foto_porta.jpg'] },
  { id: 'RS3-2026-013', rs: 'RS3', ti: 'Detetor com 3 falsos alarmes', eq: ['SADI-02'], d: -12, st: 'Pendente', by: 'Regra automática', files: [] },
  { id: 'RS3-2026-012', rs: 'RS3', ti: 'Extintor fora do lugar', eq: ['EXT-03'], d: -40, st: 'Resolvido', by: 'Morador, sem conta', files: ['foto_ext03.jpg'] },
  { id: 'RS7-2026-002', rs: 'RS7', ti: 'Princípio de incêndio na cozinha', eq: ['EXT-04'], d: -60, st: 'Resolvido', by: 'Ana Costa', files: ['ocorrencia.jpg'] },
  { id: 'RS9-2026-001', rs: 'RS9', ti: 'Formação em extintores, 6 pessoas', eq: [], d: -90, st: 'Resolvido', by: 'Ana Costa', files: ['presencas.pdf'] },
  { id: 'RS5-2026-031', rs: 'RS5', ti: 'Manutenção anual de extintores', eq: ['EXT-01', 'EXT-04', 'CAR-02'], d: -135, st: 'Resolvido', by: 'ExtinNorte, Lda', files: ['folha_servico.pdf'] },
  { id: 'RS5-2026-030', rs: 'RS5', ti: 'Verificação semestral do SADI', eq: ['SADI-01', 'SADI-02'], d: -189, st: 'Resolvido', by: 'AlarmTec', files: ['relatorio_sadi.pdf'] },
  { id: 'RS6-2026-001', rs: 'RS6', ti: 'Substituição da tubagem de gás da cozinha', eq: [], d: -100, st: 'Resolvido', by: 'Gás Norte', files: ['termo_responsabilidade.pdf'] },
  { id: 'RS1-2026-001', rs: 'RS1', ti: 'Inspeção regular', eq: [], d: -150, st: 'Resolvido', by: 'Entidade credenciada', files: ['relatorio_inspecao.pdf'] }];
export const FX = {
  'RS3-2026-014': { inst: 'Porta corta-fogo PCF-01', ref: 'Foto do funcionário', anom: 'Não fecha sozinha. A mola parece solta.', local: 'Piso 1 · Escada', obs: 'Reportado por Rui Santos (funcionário).' },
  'RS3-2026-013': { inst: 'Detetor ótico SADI-02', ref: 'Registo da central', anom: '3 falsos alarmes em 30 dias.', local: 'Piso 0 · Armazém', obs: 'Aberto por regra automática.' },
  'RS3-2026-012': { inst: 'Extintor EXT-03', ref: 'Reporte sem conta', anom: 'Fora do suporte, no chão.', local: 'Piso 1 · Escritório', empresa: 'Formação interna', nome: 'Rui Santos', funcao: 'Funcionário', custo: 0, obs: 'Recolocado no suporte.' },
  'RS7-2026-002': { desc: 'Princípio de incêndio na fritadeira, extinto com o EXT-04 em menos de 1 minuto. Sem feridos.', prev: 'Limpeza semanal do exaustor e formação da equipa de cozinha.', corr: 'Extintor EXT-04 recarregado (RS5) e fritadeira revista.' },
  'RS9-2026-001': { ref: 'FOR-2026-01', empresa: 'ExtinNorte, Lda', formador: 'Carlos Pires', ffuncao: 'Técnico de SCIE', local: 'Loja', tipo: 'Manuseamento de extintores (teórica e prática)', n: 6, custo: 180, obs: 'Folha de presenças em anexo.' },
  'RS5-2026-031': { inst: 'Extintores EXT-01, EXT-04 e carretel CAR-02', ref: 'FS-0412', acao: 'Manutenção anual (NP 4413 e NP EN 671-3)', local: 'Piso 0 e piso 1', empresa: 'ExtinNorte, Lda', nome: 'Carlos Pires', funcao: 'Técnico', custo: 105, obs: 'Selos e etiquetas renovados.' },
  'RS5-2026-030': { inst: 'SADI: central e detetores', ref: 'AT-2291', acao: 'Verificação semestral', local: 'Piso 0', empresa: 'AlarmTec', nome: 'Marta Lopes', funcao: 'Técnica', custo: 140, obs: 'Detetor SADI-02 limpo.' },
  'RS6-2026-001': { ini: '10:00', fim: '16:30', trab: 'Trabalhos perigosos: substituição da tubagem de gás da cozinha, com corte de gás.', local: 'Piso 0 · Cozinha', entidade: 'Gás Norte, Lda', nome: 'João Dias', funcao: 'Técnico de gás credenciado', custo: 320 },
  'RS1-2026-001': { tipo: 'Inspeção', ref: 'IR-2026/117', entidade: 'Entidade credenciada pela ANEPC', nome: 'Eng. Paulo Reis', funcao: 'Inspetor', custo: 250, obs: 'Sem não conformidades graves. Recomenda rever a sinalética da saída do armazém.' }};
R.forEach(r => { if (r.st === 'Resolvido') r.rub = 'Ana Costa' });

const inter = [['g', 'Intervenção realizada', 'group'], ['empresa', 'Empresa'], ['nome', 'Nome'], ['funcao', 'Função'], ['custo', 'Custo', 'eur'], ['obs', 'Observações', 'long'], ['rub', 'Rúbrica', 'rub']];
const RS23 = [['inst', 'Instalação'], ['data', 'Data', 'date'], ['ref', 'Ref. do relatório'], ['anom', 'Anomalia', 'long'], ['local', 'Local'], ...inter];
const RS45 = [['inst', 'Instalação'], ['data', 'Data', 'date'], ['ref', 'Ref. do relatório'], ['acao', 'Ação', 'long'], ['local', 'Local'], ...inter];
/* Campos oficiais de cada livro: [chave, rótulo, tipo, opções] */
export const SCH = {
  RS1: [['data', 'Data', 'date'], ['tipo', 'Tipo', 'choice', ['Vistoria', 'Inspeção', 'Fiscalização']], ['ref', 'Ref. do relatório'], ['anexos', 'Outros anexos', 'file'], ['g', 'Vistoria, inspeção ou fiscalização', 'group'], ['entidade', 'Entidade'], ['nome', 'Nome'], ['funcao', 'Função'], ['custo', 'Custo', 'eur'], ['obs', 'Observações', 'long'], ['rub', 'Rúbrica', 'rub']],
  RS2: RS23, RS3: RS23, RS4: RS45, RS5: RS45,
  RS6: [['ini', 'Início', 'dt'], ['fim', 'Fim', 'dt'], ['trab', 'Modificação, alteração ou trabalhos perigosos', 'long'], ['local', 'Local'], ['g', 'Intervenção', 'group'], ['entidade', 'Entidade'], ['nome', 'Nome'], ['funcao', 'Função'], ['custo', 'Custo', 'eur'], ['rub', 'Rúbrica', 'rub']],
  RS7: [['desc', 'Descrição da ocorrência', 'long'], ['prev', 'Medida(s) preventiva(s)', 'long'], ['corr', 'Ação(ões) corretiva(s)', 'long'], ['data', 'Data', 'date'], ['rub', 'Assinatura', 'rub']],
  RS8: [['ini', 'Início', 'dt'], ['fim', 'Fim', 'dt'], ['interv', 'Intervenção ou emergência', 'long'], ['ref', 'Referência do relatório'], ['local', 'Local'], ['rub', 'Rúbrica', 'rub']],
  RS9: [['data', 'Data', 'date'], ['ref', 'Referência do relatório'], ['g', 'Ação de formação', 'group'], ['empresa', 'Empresa ou formação interna'], ['formador', 'Nome do formador'], ['ffuncao', 'Função do formador'], ['local', 'Local'], ['tipo', 'Tipo de ação'], ['n', 'N.º de formandos', 'num'], ['custo', 'Custo', 'eur'], ['obs', 'Observações', 'long'], ['rub', 'Rúbrica', 'rub']],
  RS10: [['data', 'Data', 'date'], ['ref', 'Referência do relatório'], ['exer', 'Exercício', 'long'], ['local', 'Local'], ['ents', 'Entidades participantes'], ['n', 'N.º de participantes', 'num'], ['custo', 'Custo', 'eur'], ['obs', 'Observações', 'long'], ['rub', 'Rúbrica', 'rub']]};
/* Campo que dá o título ao registo */
export const TIK = { RS1: 'tipo', RS2: 'anom', RS3: 'anom', RS4: 'acao', RS5: 'acao', RS6: 'trab', RS7: 'desc', RS8: 'interv', RS9: 'tipo', RS10: 'exer' };
export const RS1N = { Vistoria: 'Verificação dos projetos para a licença de utilização, ou dos projetos de alterações em espaços já licenciados.', Inspeção: 'Inspeção regular ao cumprimento das condições de segurança contra incêndio, ao longo da vida do espaço.', Fiscalização: 'Feita pela ANEPC (Proteção Civil) e pela ASAE.' };

export const byId = id => EQ.find(e => e.id === id);

export function getF(r) {
  if (r._f) return r._f;
  const e = byId(r.eq[0]), inst = r.eq.length > 1 ? `${r.eq.length} equipamentos: ${r.eq.join(', ')}` : e ? `${TY[e.t].n} ${e.id}` : r.eq[0] || '', local = e ? loc(e) : '';
  const d = { RS1: { tipo: 'Inspeção', entidade: r.by }, RS6: { trab: r.ti }, RS7: { desc: r.ti }, RS8: { interv: r.ti }, RS9: { tipo: r.ti }, RS10: { exer: r.ti, local: 'Todo o edifício' } }[r.rs] || (['RS2', 'RS3'].includes(r.rs) ? { inst, anom: r.ti, local, obs: r.by ? 'Registado por ' + r.by + '.' : '' } : { inst, acao: r.ti, local, empresa: r.by });
  return r._f = Object.assign(d, FX[r.id] || {});
}
export function fval(r, [k, , t]) {
  const f = getF(r), v = f[k];
  if (t === 'date') return fmt(r.d);
  if (t === 'dt') return v ? `${fmt(r.d)}, ${v}` : '';
  if (t === 'rub') return r.rub ? `Ana Costa · ${fmt(r.d)}` : '';
  if (t === 'file') return r.files.join(', ');
  if (t === 'eur') return v === '' || v == null ? '' : eur(+v);
  return v == null ? '' : String(v);
}

export const lvl = e => e.fora || e.anom || e.next < 0 ? 'bad' : e.next <= 60 ? 'soon' : 'ok';
export const stTxt = e => e.fora ? 'Fora de serviço' : e.anom ? e.anom : e.next < 0 ? 'Manutenção vencida' : e.next <= 60 ? 'Manutenção ' + rel(e.next) : 'Em dia';
export const nextId = rs => { const n = Math.max(0, ...R.filter(r => r.id.startsWith(rs + '-')).map(r => +r.id.split('-')[2])) + 1; return `${rs}-${day(0).getFullYear()}-${String(n).padStart(3, '0')}` };

/* Risco e coimas (RJ-SCIE art. 25.º, pessoa coletiva, máximo do intervalo) */
export function issues() {
  const a = [];
  EQ.forEach(e => {
    if (e.next < 0) a.push({ e, w: 3, t: `${TY[e.t].n} ${e.id} com manutenção vencida`, al: 'n.º 4, alínea w', max: 11000 });
    if (e.fora) a.push({ e, w: 3, t: `${e.id} usado e sem recarga`, al: 'n.º 4, alínea w', max: 11000 });
    if (e.anom) a.push({ e, w: e.t === 'EXT' ? 2 : 2.5, t: `${e.id}: ${e.anom.toLowerCase()}`, al: null, max: 0 });
    else if (e.next >= 0 && e.next <= 15) a.push({ e, w: 1, t: `${e.id} vence ${rel(e.next)}`, al: null, max: 0 });
  });
  return a.sort((x, y) => y.w - x.w);
}
export const risk = () => { const s = issues().reduce((t, i) => t + i.w, 0); return s <= 2 ? 'baixo' : s <= 6 ? 'médio' : s <= 11 ? 'alto' : 'crítico' };
export const fine = () => issues().reduce((t, i) => t + i.max, 0);

export const url = id => 'https://mdl.pt/q/' + id;

export const OB = ['Cada equipamento do seu espaço ganha um QR Code.', 'Escaneie e diga se é manutenção ou anomalia. O registo fica feito.', 'Avisamos antes de cada prazo, para nunca ficar fora da lei.'];
export const REG = [
  { k: 'nome', q: 'Como se chama?', ph: 'Nome e apelido' },
  { k: 'email', q: 'Qual é o seu e-mail?', ph: 'nome@exemplo.pt', type: 'email' },
  { k: 'pass', q: 'Crie uma palavra-passe', ph: 'Pelo menos 8 caracteres', type: 'password', sub: 'Use pelo menos 8 caracteres.' },
  { k: 'tipo', q: 'Que espaço vai gerir?', opts: ['Casa', 'Condomínio', 'Loja ou restaurante', 'Empresa'] },
  { k: 'espaco', q: 'Como se chama o espaço?', ph: 'Ex.: Loja Rua Direita' },
  { k: 'planta', q: 'Tem a planta de incêndio?', sub: 'Está nas Medidas de Autoproteção. Uma imagem ou PDF por piso.' },
  { k: 'marcar', q: 'Toque onde há equipamentos', sub: 'Escolha o tipo e toque na planta. Criamos um QR para cada um.' },
  { k: 'antigos', q: 'Tem relatórios antigos?', sub: 'Folhas de serviço, inspeções, faturas. Guardamos tudo e a IA organiza-os em registos.' }];
export const GT = [['dossie', 'Dossiê para fiscalização', 'RS1 a RS10, com um separador por registo'], ['anual', 'Relatório anual', 'Todos os registos do ano'], ['livro', 'Um livro de registo', 'Só um RS, por exemplo o RS5']];
export const GP = [[90, 'Últimos 3 meses'], [365, 'Últimos 12 meses'], [3650, 'Desde o início']];
export const SIGN = { digital: 'Assinado digitalmente', papel: 'Assinado em papel', imprimir: 'Impresso, falta carregar a cópia assinada' };
export const ENT = [['Entidade', 'Loja Rua Direita, Lda'], ['Edifício', 'Rua Direita, Bragança'], ['Utilização-tipo e categoria', 'UT VIII, 1.ª categoria de risco'], ['Responsável de segurança', 'Ana Costa']];

/* Registos do período de um relatório gerado */
export const docScope = g => { const from = g.base - g.per, recs = R.filter(r => r.d <= g.base && r.d > from), keys = g.k === 'dossie' ? RSK : g.k === 'livro' ? [g.rs] : RSK.filter(k => recs.some(r => r.rs === k)); return { from, recs, keys } };
