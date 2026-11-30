// Tipos espelham o schema Prisma em docs/schema.prisma.

export type Perfil = 'ALUNO' | 'FUNCIONARIO' | 'ADMIN';

export type Categoria =
  | 'ELETRONICOS'
  | 'DOCUMENTOS'
  | 'CARTEIRAS_E_BOLSAS'
  | 'VESTUARIO'
  | 'ACESSORIOS'
  | 'CHAVES'
  | 'MATERIAL_ESCOLAR'
  | 'GARRAFAS_E_UTENSILIOS'
  | 'OUTROS';

export type StatusObjetoEncontrado = 'DISPONIVEL' | 'EM_VERIFICACAO' | 'DEVOLVIDO';

export type StatusChamado =
  | 'ABERTO'
  | 'EM_ATENDIMENTO'
  | 'AGUARDANDO_RETIRADA'
  | 'FINALIZADO'
  | 'INCOMPATIVEL';

export type ResultadoVerificacao = 'COMPATIVEL' | 'INCOMPATIVEL';

export interface Usuario {
  id: string;
  nome: string;
  emailInstitucional: string;
  senhaHash: string;
  matriculaOuSiape: string;
  perfil: Perfil;
  ativo: boolean;
  criadoEm: string;
}

export type UsuarioPublico = Omit<Usuario, 'senhaHash'>;

export interface ObjetoPerdido {
  id: string;
  alunoId: string;
  nome: string;
  categoria: Categoria;
  descricaoDetalhada: string;
  localPerda: string;
  dataAproximadaPerda: string; // YYYY-MM-DD
  criadoEm: string;
}

export interface ObjetoEncontrado {
  id: string;
  funcionarioCadastroId: string;
  nome: string;
  categoria: Categoria;
  descricaoDetalhada: string;
  localEncontrado: string;
  dataRecebimento: string; // YYYY-MM-DD
  status: StatusObjetoEncontrado;
  criadoEm: string;
  atualizadoEm: string;
}

export interface Chamado {
  id: string;
  protocolo: string;
  alunoId: string;
  objetoPerdidoId: string;
  objetoEncontradoVinculadoId: string | null;
  status: StatusChamado;
  criadoEm: string;
  atualizadoEm: string;
}

export interface MensagemChamado {
  id: string;
  chamadoId: string;
  autorId: string;
  mensagem: string;
  /** SISTEMA = evento automático (mudança de status etc.) exibido na linha do tempo */
  tipo: 'MENSAGEM' | 'SISTEMA';
  criadoEm: string;
}

export interface VerificacaoPropriedade {
  id: string;
  chamadoId: string;
  objetoEncontradoId: string;
  funcionarioId: string;
  resultado: ResultadoVerificacao;
  observacao: string | null;
  criadoEm: string;
}

export interface Retirada {
  id: string;
  objetoEncontradoId: string;
  chamadoId: string;
  funcionarioEntregaId: string;
  nomeRecebedor: string;
  documentoOuMatriculaRecebedor: string;
  dataHoraEntrega: string;
}

export interface Notificacao {
  id: string;
  usuarioId: string;
  chamadoId: string;
  titulo: string;
  mensagem: string;
  lida: boolean;
  criadoEm: string;
}

export interface Database {
  versao: number;
  usuarios: Usuario[];
  objetosPerdidos: ObjetoPerdido[];
  objetosEncontrados: ObjetoEncontrado[];
  chamados: Chamado[];
  mensagens: MensagemChamado[];
  verificacoes: VerificacaoPropriedade[];
  retiradas: Retirada[];
  notificacoes: Notificacao[];
  /** ano -> último número de protocolo emitido */
  sequenciasProtocolo: Record<string, number>;
}
