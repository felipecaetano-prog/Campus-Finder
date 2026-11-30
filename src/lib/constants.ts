import type { Categoria, Perfil, StatusChamado, StatusObjetoEncontrado } from '../types';

export const INSTITUICAO = 'Faculdade Horizonte';
export const DOMINIO_EQUIPE = 'horizonte.edu.br';
export const DOMINIO_ALUNO = 'aluno.horizonte.edu.br';

export const SALT_ROUNDS = 10;
export const VERSAO_BANCO = 1;

export const CATEGORIAS: { valor: Categoria; rotulo: string }[] = [
  { valor: 'ELETRONICOS', rotulo: 'Eletrônicos' },
  { valor: 'DOCUMENTOS', rotulo: 'Documentos e cartões' },
  { valor: 'CARTEIRAS_E_BOLSAS', rotulo: 'Carteiras e bolsas' },
  { valor: 'VESTUARIO', rotulo: 'Vestuário' },
  { valor: 'ACESSORIOS', rotulo: 'Acessórios' },
  { valor: 'CHAVES', rotulo: 'Chaves' },
  { valor: 'MATERIAL_ESCOLAR', rotulo: 'Material escolar' },
  { valor: 'GARRAFAS_E_UTENSILIOS', rotulo: 'Garrafas e utensílios' },
  { valor: 'OUTROS', rotulo: 'Outros' },
];

export const ROTULO_CATEGORIA = Object.fromEntries(
  CATEGORIAS.map((c) => [c.valor, c.rotulo]),
) as Record<Categoria, string>;

export const ROTULO_PERFIL: Record<Perfil, string> = {
  ALUNO: 'Aluno',
  FUNCIONARIO: 'Secretaria',
  ADMIN: 'Administrador',
};

interface MetaStatus {
  rotulo: string;
  classe: string;
  ponto: string;
}

export const STATUS_CHAMADO: Record<StatusChamado, MetaStatus & { descricaoAluno: string }> = {
  ABERTO: {
    rotulo: 'Aberto',
    classe: 'bg-sky-50 text-sky-700 ring-sky-600/20',
    ponto: 'bg-sky-500',
    descricaoAluno: 'Recebemos seu chamado. Em breve a secretaria vai analisá-lo.',
  },
  EM_ATENDIMENTO: {
    rotulo: 'Em atendimento',
    classe: 'bg-amber-50 text-amber-800 ring-amber-600/25',
    ponto: 'bg-amber-500',
    descricaoAluno: 'A secretaria está procurando seu objeto no acervo.',
  },
  AGUARDANDO_RETIRADA: {
    rotulo: 'Aguardando retirada',
    classe: 'bg-violet-50 text-violet-700 ring-violet-600/20',
    ponto: 'bg-violet-500',
    descricaoAluno:
      'Encontramos um objeto compatível! Compareça à secretaria com documento com foto ou matrícula.',
  },
  FINALIZADO: {
    rotulo: 'Finalizado',
    classe: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    ponto: 'bg-emerald-500',
    descricaoAluno: 'Chamado encerrado.',
  },
  INCOMPATIVEL: {
    rotulo: 'Incompatível',
    classe: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    ponto: 'bg-rose-500',
    descricaoAluno:
      'Nenhum objeto compatível foi encontrado até agora. Se ele for entregue, seu chamado será reaberto.',
  },
};

export const STATUS_OBJETO: Record<StatusObjetoEncontrado, MetaStatus> = {
  DISPONIVEL: { rotulo: 'Disponível', classe: 'bg-teal-50 text-teal-700 ring-teal-600/20', ponto: 'bg-teal-500' },
  EM_VERIFICACAO: {
    rotulo: 'Em verificação',
    classe: 'bg-amber-50 text-amber-800 ring-amber-600/25',
    ponto: 'bg-amber-500',
  },
  DEVOLVIDO: { rotulo: 'Devolvido', classe: 'bg-slate-100 text-slate-600 ring-slate-500/20', ponto: 'bg-slate-400' },
};

// ---------------------------------------------------------------
// Máquina de estados do chamado
// Cada transição diz por qual ação ela pode acontecer.
// ---------------------------------------------------------------
export type ViaTransicao = 'MANUAL' | 'RESPOSTA' | 'CORRESPONDENCIA' | 'INCOMPATIBILIDADE' | 'RETIRADA';

export const GRAFO_TRANSICOES: Record<StatusChamado, Partial<Record<StatusChamado, ViaTransicao[]>>> = {
  ABERTO: {
    EM_ATENDIMENTO: ['MANUAL', 'RESPOSTA'],
    AGUARDANDO_RETIRADA: ['CORRESPONDENCIA'],
    FINALIZADO: ['MANUAL'],
    INCOMPATIVEL: ['INCOMPATIBILIDADE'],
  },
  EM_ATENDIMENTO: {
    AGUARDANDO_RETIRADA: ['CORRESPONDENCIA'],
    FINALIZADO: ['MANUAL'],
    INCOMPATIVEL: ['INCOMPATIBILIDADE'],
  },
  AGUARDANDO_RETIRADA: {
    EM_ATENDIMENTO: ['MANUAL'], // desfaz a correspondência
    FINALIZADO: ['RETIRADA'],
  },
  INCOMPATIVEL: {
    EM_ATENDIMENTO: ['MANUAL'], // reabre quando chega um item novo
    FINALIZADO: ['MANUAL'],
  },
  FINALIZADO: {},
};

/** Status que o funcionário pode escolher manualmente (RF08). */
export const STATUS_EDITAVEIS: StatusChamado[] = ['ABERTO', 'EM_ATENDIMENTO', 'AGUARDANDO_RETIRADA', 'FINALIZADO'];

export function transicaoPermitida(de: StatusChamado, para: StatusChamado, via: ViaTransicao): boolean {
  return GRAFO_TRANSICOES[de][para]?.includes(via) ?? false;
}

export function transicoesManuais(de: StatusChamado): StatusChamado[] {
  return (Object.keys(GRAFO_TRANSICOES[de]) as StatusChamado[]).filter(
    (s) => STATUS_EDITAVEIS.includes(s) && transicaoPermitida(de, s, 'MANUAL'),
  );
}
