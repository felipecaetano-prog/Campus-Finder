// Dados de demonstração. As datas são relativas a "hoje" para o
// protótipo sempre parecer recente.
import bcrypt from 'bcryptjs';
import type {
  Chamado,
  Database,
  MensagemChamado,
  Notificacao,
  ObjetoEncontrado,
  ObjetoPerdido,
  Usuario,
} from '../types';
import { SALT_ROUNDS, VERSAO_BANCO } from '../lib/constants';
import { toISODate } from '../lib/format';

function dia(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return toISODate(d);
}

function ts(n: number, h: number, m = 0): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
}

export const CONTAS_DEMO = [
  { perfil: 'Aluno', nome: 'Ana Souza', email: 'ana.souza@aluno.horizonte.edu.br', senha: 'aluno123' },
  { perfil: 'Aluno', nome: 'Pedro Alves', email: 'pedro.alves@aluno.horizonte.edu.br', senha: 'aluno123' },
  { perfil: 'Secretaria', nome: 'Carlos Lima', email: 'carlos.lima@horizonte.edu.br', senha: 'func123' },
  { perfil: 'Admin', nome: 'Mariana Costa', email: 'admin@horizonte.edu.br', senha: 'admin123' },
] as const;

export async function criarSeed(): Promise<Database> {
  const [hAdmin, hFunc, hAluno] = await Promise.all([
    bcrypt.hash('admin123', SALT_ROUNDS),
    bcrypt.hash('func123', SALT_ROUNDS),
    bcrypt.hash('aluno123', SALT_ROUNDS),
  ]);
  const ano = String(new Date().getFullYear());
  const p = (n: number) => `CF-${ano}-${String(n).padStart(4, '0')}`;

  const usuarios: Usuario[] = [
    { id: 'u-admin', nome: 'Mariana Costa', emailInstitucional: 'admin@horizonte.edu.br', senhaHash: hAdmin, matriculaOuSiape: '1000001', perfil: 'ADMIN', ativo: true, criadoEm: ts(120, 9) },
    { id: 'u-carlos', nome: 'Carlos Lima', emailInstitucional: 'carlos.lima@horizonte.edu.br', senhaHash: hFunc, matriculaOuSiape: '2034517', perfil: 'FUNCIONARIO', ativo: true, criadoEm: ts(110, 9) },
    { id: 'u-juliana', nome: 'Juliana Prado', emailInstitucional: 'juliana.prado@horizonte.edu.br', senhaHash: hFunc, matriculaOuSiape: '2034588', perfil: 'FUNCIONARIO', ativo: true, criadoEm: ts(100, 9) },
    { id: 'u-ana', nome: 'Ana Souza', emailInstitucional: 'ana.souza@aluno.horizonte.edu.br', senhaHash: hAluno, matriculaOuSiape: '2023104567', perfil: 'ALUNO', ativo: true, criadoEm: ts(90, 10) },
    { id: 'u-pedro', nome: 'Pedro Henrique Alves', emailInstitucional: 'pedro.alves@aluno.horizonte.edu.br', senhaHash: hAluno, matriculaOuSiape: '2022209876', perfil: 'ALUNO', ativo: true, criadoEm: ts(85, 10) },
    { id: 'u-beatriz', nome: 'Beatriz Nogueira', emailInstitucional: 'beatriz.nogueira@aluno.horizonte.edu.br', senhaHash: hAluno, matriculaOuSiape: '2024100321', perfil: 'ALUNO', ativo: true, criadoEm: ts(60, 10) },
    { id: 'u-rafael', nome: 'Rafael Moreira', emailInstitucional: 'rafael.moreira@aluno.horizonte.edu.br', senhaHash: hAluno, matriculaOuSiape: '2021307788', perfil: 'ALUNO', ativo: false, criadoEm: ts(200, 10) },
  ];

  const enc = (
    id: string, nome: string, categoria: ObjetoEncontrado['categoria'], descricaoDetalhada: string,
    localEncontrado: string, dias: number, status: ObjetoEncontrado['status'] = 'DISPONIVEL', por = 'u-carlos',
  ): ObjetoEncontrado => ({
    id, funcionarioCadastroId: por, nome, categoria, descricaoDetalhada, localEncontrado,
    dataRecebimento: dia(dias), status, criadoEm: ts(dias, 11), atualizadoEm: ts(dias, 11),
  });

  const objetosEncontrados: ObjetoEncontrado[] = [
    enc('oe-carregador', 'Carregador de notebook Dell 65W', 'ELETRONICOS', 'Fonte Dell 65W com ponta fina, cabo com fita isolante azul perto do plugue.', 'Bloco C — sala 101', 31, 'DEVOLVIDO'),
    enc('oe-oculos', 'Óculos de grau com estojo vermelho', 'ACESSORIOS', 'Armação preta retangular, lente com leve risco no canto direito. Estojo rígido vermelho com flanela cinza.', 'Auditório principal — fileira G', 20, 'EM_VERIFICACAO', 'u-juliana'),
    enc('oe-calc', 'Calculadora científica Casio fx-82', 'MATERIAL_ESCOLAR', 'Calculadora cinza, tampa deslizante, nome raspado no verso.', 'Bloco A — laboratório 3', 15, 'DISPONIVEL', 'u-juliana'),
    enc('oe-carteira', 'Carteira de couro marrom', 'CARTEIRAS_E_BOLSAS', 'Carteira masculina marrom, dobrável, sem documentos. Contém dois cartões-fidelidade de cafeteria.', 'Cantina central', 10),
    enc('oe-moletom', 'Moletom cinza com capuz', 'VESTUARIO', 'Moletom cinza mescla tamanho M, estampa "Engenharia Horizonte" nas costas, punho esquerdo descosturado.', 'Ginásio poliesportivo', 8),
    enc('oe-jbl', 'Fone de ouvido Bluetooth JBL preto', 'ELETRONICOS', 'Fone JBL Tune preto, dobrável, arranhão visível na haste esquerda. Sem case.', 'Biblioteca — 2º andar, mesas coletivas', 6),
    enc('oe-fone-fio', 'Fone de ouvido com fio branco', 'ELETRONICOS', 'Fone intra-auricular branco com conector P2, borrachas gastas.', 'Biblioteca — térreo', 5),
    enc('oe-caderno', 'Caderno universitário capa verde', 'MATERIAL_ESCOLAR', 'Caderno 10 matérias, capa verde, anotações de Cálculo II na primeira seção.', 'Biblioteca — térreo', 4, 'DISPONIVEL', 'u-juliana'),
    enc('oe-garrafa', 'Garrafa térmica inox azul', 'GARRAFAS_E_UTENSILIOS', 'Garrafa térmica 500 ml azul-marinho, adesivo de planeta na lateral, tampa com pequeno amassado.', 'Bloco B — sala 204', 3),
    enc('oe-chaves', 'Chaveiro com 3 chaves', 'CHAVES', 'Três chaves (uma tetra) em argola prateada com pingente de coruja de metal.', 'Estacionamento — portão 2', 2),
    enc('oe-guarda', 'Guarda-chuva preto automático', 'OUTROS', 'Guarda-chuva preto, cabo curvo de plástico, abertura automática.', 'Recepção', 1, 'DISPONIVEL', 'u-juliana'),
  ];

  const per = (id: string, alunoId: string, nome: string, categoria: ObjetoPerdido['categoria'], descricaoDetalhada: string, localPerda: string, dias: number): ObjetoPerdido => ({
    id, alunoId, nome, categoria, descricaoDetalhada, localPerda, dataAproximadaPerda: dia(dias), criadoEm: ts(dias - 1 < 0 ? 0 : dias - 1, 18),
  });

  const objetosPerdidos: ObjetoPerdido[] = [
    per('op-carregador', 'u-ana', 'Carregador de notebook Dell', 'ELETRONICOS', 'Carregador Dell 65W, ponta fina. Coloquei uma fita isolante azul no cabo perto do plugue porque estava descascando.', 'Bloco C, sala 101', 32),
    per('op-oculos', 'u-pedro', 'Óculos de grau', 'ACESSORIOS', 'Óculos com armação preta retangular, dentro de um estojo vermelho rígido. Tem um risquinho na lente direita.', 'Auditório principal', 21),
    per('op-fone', 'u-ana', 'Fone Bluetooth JBL preto', 'ELETRONICOS', 'Fone JBL Tune 510BT preto, dobrável. Tem um arranhão na haste esquerda. Estava sem o case.', 'Biblioteca, segundo andar', 7),
    per('op-garrafa', 'u-ana', 'Garrafa térmica azul', 'GARRAFAS_E_UTENSILIOS', 'Garrafa térmica azul-marinho de 500 ml com um adesivo de planeta. A tampa tem um amassadinho.', 'Bloco B, sala 204', 4),
    per('op-carteirinha', 'u-pedro', 'Carteirinha estudantil', 'DOCUMENTOS', 'Carteirinha da Horizonte com minha foto e matrícula 2022209876, dentro de um porta-cartão transparente.', 'Restaurante universitário', 2),
  ];

  const chamados: Chamado[] = [
    { id: 'ch-1', protocolo: p(1), alunoId: 'u-ana', objetoPerdidoId: 'op-carregador', objetoEncontradoVinculadoId: 'oe-carregador', status: 'FINALIZADO', criadoEm: ts(31, 9), atualizadoEm: ts(29, 15, 40) },
    { id: 'ch-2', protocolo: p(2), alunoId: 'u-pedro', objetoPerdidoId: 'op-oculos', objetoEncontradoVinculadoId: 'oe-oculos', status: 'AGUARDANDO_RETIRADA', criadoEm: ts(20, 8, 30), atualizadoEm: ts(1, 10, 5) },
    { id: 'ch-3', protocolo: p(3), alunoId: 'u-ana', objetoPerdidoId: 'op-fone', objetoEncontradoVinculadoId: null, status: 'EM_ATENDIMENTO', criadoEm: ts(6, 19, 10), atualizadoEm: ts(1, 9, 20) },
    { id: 'ch-4', protocolo: p(4), alunoId: 'u-pedro', objetoPerdidoId: 'op-carteirinha', objetoEncontradoVinculadoId: null, status: 'ABERTO', criadoEm: ts(1, 13, 45), atualizadoEm: ts(1, 13, 45) },
  ];

  let m = 0;
  const msg = (chamadoId: string, autorId: string, mensagem: string, criadoEm: string, tipo: MensagemChamado['tipo'] = 'MENSAGEM'): MensagemChamado => ({
    id: `m-${++m}`, chamadoId, autorId, mensagem, tipo, criadoEm,
  });

  const mensagens: MensagemChamado[] = [
    msg('ch-1', 'u-ana', `Chamado ${p(1)} aberto pelo aluno.`, ts(31, 9), 'SISTEMA'),
    msg('ch-1', 'u-carlos', 'Status alterado: Aberto → Em atendimento.', ts(30, 14), 'SISTEMA'),
    msg('ch-1', 'u-carlos', 'Olá, Ana! Recebemos um carregador Dell com fita azul no cabo. Pode confirmar a potência?', ts(30, 14)),
    msg('ch-1', 'u-ana', 'É de 65W! A fita azul fui eu que coloquei.', ts(30, 16)),
    msg('ch-1', 'u-carlos', 'Correspondência confirmada com um item do acervo. Status: Em atendimento → Aguardando retirada.', ts(30, 16, 30), 'SISTEMA'),
    msg('ch-1', 'u-carlos', 'Retirada registrada. Chamado finalizado.', ts(29, 15, 40), 'SISTEMA'),
    msg('ch-2', 'u-pedro', `Chamado ${p(2)} aberto pelo aluno.`, ts(20, 8, 30), 'SISTEMA'),
    msg('ch-2', 'u-juliana', 'Status alterado: Aberto → Em atendimento.', ts(19, 10), 'SISTEMA'),
    msg('ch-2', 'u-juliana', 'Bom dia, Pedro. Você lembra se o estojo tem alguma marca por dentro?', ts(19, 10)),
    msg('ch-2', 'u-pedro', 'Tem uma flanela cinza dentro, sem marca.', ts(18, 11)),
    msg('ch-2', 'u-juliana', 'Correspondência confirmada com um item do acervo. Status: Em atendimento → Aguardando retirada.', ts(1, 10, 5), 'SISTEMA'),
    msg('ch-2', 'u-juliana', 'Seus óculos estão na secretaria. Pode retirar de segunda a sexta, das 8h às 20h, com documento.', ts(1, 10, 5)),
    msg('ch-3', 'u-ana', `Chamado ${p(3)} aberto pelo aluno.`, ts(6, 19, 10), 'SISTEMA'),
    msg('ch-3', 'u-carlos', 'Status alterado: Aberto → Em atendimento.', ts(5, 9), 'SISTEMA'),
    msg('ch-3', 'u-carlos', 'Oi, Ana. Estamos verificando os fones recebidos. Você lembra de algum detalhe além do arranhão?', ts(1, 9, 20)),
    msg('ch-4', 'u-pedro', `Chamado ${p(4)} aberto pelo aluno.`, ts(1, 13, 45), 'SISTEMA'),
  ];

  const notificacoes: Notificacao[] = [
    { id: 'n-1', usuarioId: 'u-ana', chamadoId: 'ch-1', titulo: `Retirada confirmada (${p(1)})`, mensagem: 'Seu carregador foi retirado na secretaria. Chamado finalizado.', lida: true, criadoEm: ts(29, 15, 40) },
    { id: 'n-2', usuarioId: 'u-ana', chamadoId: 'ch-3', titulo: `Chamado ${p(3)}: Em atendimento`, mensagem: 'A secretaria está procurando seu objeto no acervo.', lida: true, criadoEm: ts(5, 9) },
    { id: 'n-3', usuarioId: 'u-ana', chamadoId: 'ch-3', titulo: `Nova resposta no chamado ${p(3)}`, mensagem: 'Oi, Ana. Estamos verificando os fones recebidos. Você lembra de algum detalhe além do arranhão?', lida: false, criadoEm: ts(1, 9, 20) },
    { id: 'n-4', usuarioId: 'u-pedro', chamadoId: 'ch-2', titulo: `Objeto localizado! (${p(2)})`, mensagem: 'Encontramos um objeto compatível com sua descrição. Compareça à secretaria para retirar.', lida: false, criadoEm: ts(1, 10, 5) },
  ];

  return {
    versao: VERSAO_BANCO,
    usuarios,
    objetosPerdidos,
    objetosEncontrados,
    chamados,
    mensagens,
    verificacoes: [
      { id: 'v-1', chamadoId: 'ch-1', objetoEncontradoId: 'oe-carregador', funcionarioId: 'u-carlos', resultado: 'COMPATIVEL', observacao: 'Fita azul e potência conferem.', criadoEm: ts(30, 16, 30) },
      { id: 'v-2', chamadoId: 'ch-2', objetoEncontradoId: 'oe-oculos', funcionarioId: 'u-juliana', resultado: 'COMPATIVEL', observacao: 'Estojo vermelho com flanela cinza, risco na lente direita.', criadoEm: ts(1, 10, 5) },
      { id: 'v-3', chamadoId: 'ch-3', objetoEncontradoId: 'oe-fone-fio', funcionarioId: 'u-carlos', resultado: 'INCOMPATIVEL', observacao: 'Aluna relatou fone Bluetooth preto; este é com fio e branco.', criadoEm: ts(5, 9, 10) },
    ],
    retiradas: [
      { id: 'r-1', objetoEncontradoId: 'oe-carregador', chamadoId: 'ch-1', funcionarioEntregaId: 'u-carlos', nomeRecebedor: 'Ana Souza', documentoOuMatriculaRecebedor: '2023104567', dataHoraEntrega: ts(29, 15, 40) },
    ],
    notificacoes,
    sequenciasProtocolo: { [ano]: 4 },
  };
}
