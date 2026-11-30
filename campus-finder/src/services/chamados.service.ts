// RF03, RF04, RF07, RF08, RF09, RF10 — ciclo de vida do chamado.
import type {
  Chamado,
  Database,
  ObjetoEncontrado,
  ObjetoPerdido,
  Retirada,
  StatusChamado,
  VerificacaoPropriedade,
} from '../types';
import { agoraISO, lerBanco, novoId, transacao } from '../data/db';
import { AppError } from '../lib/errors';
import { sanitizar, normalizarBusca } from '../lib/sanitize';
import { STATUS_CHAMADO, STATUS_EDITAVEIS, transicaoPermitida, type ViaTransicao } from '../lib/constants';
import { temErros, validarObjetoPerdido, validarRetirada, type DadosRetirada } from '../lib/validation';
import { formatarDataHora, resumo } from '../lib/format';
import { EQUIPE, exigirPerfil, nomeDe } from './rbac';

const rot = (s: StatusChamado) => STATUS_CHAMADO[s].rotulo;

// ---------------------------------------------------------------- helpers

function gerarProtocolo(tx: Database): string {
  const ano = String(new Date().getFullYear());
  const n = (tx.sequenciasProtocolo[ano] ?? 0) + 1;
  tx.sequenciasProtocolo[ano] = n;
  return `CF-${ano}-${String(n).padStart(4, '0')}`;
}

function evento(tx: Database, chamadoId: string, autorId: string, texto: string) {
  tx.mensagens.push({ id: novoId(), chamadoId, autorId, mensagem: texto, tipo: 'SISTEMA', criadoEm: agoraISO() });
}

function notificar(tx: Database, usuarioId: string, chamadoId: string, titulo: string, mensagem: string) {
  tx.notificacoes.push({ id: novoId(), usuarioId, chamadoId, titulo, mensagem, lida: false, criadoEm: agoraISO() });
}

function aplicarStatus(c: Chamado, para: StatusChamado, via: ViaTransicao): StatusChamado {
  if (!transicaoPermitida(c.status, para, via)) {
    throw new AppError(422, `Transição de status inválida: ${rot(c.status)} → ${rot(para)}.`);
  }
  const de = c.status;
  c.status = para;
  c.atualizadoEm = agoraISO();
  return de;
}

function buscarChamado(db: Database, id: string): Chamado {
  const c = db.chamados.find((x) => x.id === id);
  if (!c) throw new AppError(404, 'Chamado não encontrado.');
  return c;
}

function upsertVerificacao(
  tx: Database,
  dados: Omit<VerificacaoPropriedade, 'id' | 'criadoEm'>,
): VerificacaoPropriedade {
  const existente = tx.verificacoes.find(
    (v) => v.chamadoId === dados.chamadoId && v.objetoEncontradoId === dados.objetoEncontradoId,
  );
  if (existente) {
    Object.assign(existente, dados, { criadoEm: agoraISO() });
    return existente;
  }
  const nova = { id: novoId(), criadoEm: agoraISO(), ...dados };
  tx.verificacoes.push(nova);
  return nova;
}

export interface MensagemVM {
  id: string;
  tipo: 'MENSAGEM' | 'SISTEMA';
  mensagem: string;
  criadoEm: string;
  autorNome: string;
  autorEquipe: boolean;
  minha: boolean;
}

function montarMensagens(db: Database, chamadoId: string, eu: string): MensagemVM[] {
  return db.mensagens
    .filter((m) => m.chamadoId === chamadoId)
    .sort((a, b) => a.criadoEm.localeCompare(b.criadoEm))
    .map((m) => {
      const autor = db.usuarios.find((u) => u.id === m.autorId);
      return {
        id: m.id,
        tipo: m.tipo,
        mensagem: m.mensagem,
        criadoEm: m.criadoEm,
        autorNome: autor?.nome ?? 'Usuário removido',
        autorEquipe: autor ? autor.perfil !== 'ALUNO' : false,
        minha: m.autorId === eu,
      };
    });
}

// ---------------------------------------------------------------- aluno

/** RF03 — abre chamado a partir de um objeto perdido do próprio aluno. */
export function abrirChamado(objetoPerdidoId: string): Chamado {
  const u = exigirPerfil('ALUNO');
  return transacao((tx) => {
    const obj = tx.objetosPerdidos.find((o) => o.id === objetoPerdidoId);
    if (!obj) throw new AppError(404, 'Objeto perdido não encontrado.');
    if (obj.alunoId !== u.id) throw new AppError(403, '403 Forbidden — este objeto pertence a outro aluno.');
    if (temErros(validarObjetoPerdido(obj)))
      throw new AppError(422, 'Os dados do objeto estão incompletos. Corrija o registro antes de abrir o chamado.');
    if (tx.chamados.some((c) => c.objetoPerdidoId === obj.id))
      throw new AppError(409, 'Já existe um chamado para este objeto.');

    const agora = agoraISO();
    const chamado: Chamado = {
      id: novoId(),
      protocolo: gerarProtocolo(tx),
      alunoId: u.id,
      objetoPerdidoId: obj.id,
      objetoEncontradoVinculadoId: null,
      status: 'ABERTO',
      criadoEm: agora,
      atualizadoEm: agora,
    };
    tx.chamados.push(chamado);
    evento(tx, chamado.id, u.id, `Chamado ${chamado.protocolo} aberto pelo aluno.`);
    return chamado;
  });
}

export interface ChamadoResumoAluno {
  chamado: Chamado;
  objetoPerdido: ObjetoPerdido;
  ultimaResposta: string | null;
  naoLidas: number;
}

/** RF04 — somente chamados do aluno logado. */
export function listarMeusChamados(): ChamadoResumoAluno[] {
  const u = exigirPerfil('ALUNO');
  const db = lerBanco();
  return db.chamados
    .filter((c) => c.alunoId === u.id)
    .sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm))
    .map((chamado) => {
      const respostas = db.mensagens
        .filter((m) => m.chamadoId === chamado.id && m.tipo === 'MENSAGEM' && m.autorId !== u.id)
        .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
      return {
        chamado,
        objetoPerdido: db.objetosPerdidos.find((o) => o.id === chamado.objetoPerdidoId)!,
        ultimaResposta: respostas[0]?.mensagem ?? null,
        naoLidas: db.notificacoes.filter((n) => n.chamadoId === chamado.id && n.usuarioId === u.id && !n.lida).length,
      };
    });
}

export interface ChamadoDetalheAluno {
  chamado: Chamado;
  objetoPerdido: ObjetoPerdido;
  mensagens: MensagemVM[];
  /** O aluno só sabe QUE foi localizado; nunca vê dados do catálogo. */
  objetoLocalizado: boolean;
  retirada: Pick<Retirada, 'dataHoraEntrega' | 'nomeRecebedor'> | null;
}

export function obterChamadoAluno(id: string): ChamadoDetalheAluno {
  const u = exigirPerfil('ALUNO');
  const db = lerBanco();
  const chamado = buscarChamado(db, id);
  if (chamado.alunoId !== u.id) throw new AppError(403, '403 Forbidden — este chamado pertence a outro aluno.');
  const r = db.retiradas.find((x) => x.chamadoId === id);
  return {
    chamado,
    objetoPerdido: db.objetosPerdidos.find((o) => o.id === chamado.objetoPerdidoId)!,
    mensagens: montarMensagens(db, id, u.id),
    objetoLocalizado: chamado.objetoEncontradoVinculadoId !== null,
    retirada: r ? { dataHoraEntrega: r.dataHoraEntrega, nomeRecebedor: r.nomeRecebedor } : null,
  };
}

/** Aluno ou equipe enviam mensagem. Resposta da equipe notifica o aluno (RF11). */
export function enviarMensagem(chamadoId: string, texto: string): void {
  const u = exigirPerfil('ALUNO', 'FUNCIONARIO', 'ADMIN');
  const mensagem = sanitizar(texto, 2000);
  if (!mensagem) throw new AppError(422, 'Escreva uma mensagem.', { mensagem: 'Escreva uma mensagem.' });

  transacao((tx) => {
    const c = buscarChamado(tx, chamadoId);
    const equipe = u.perfil !== 'ALUNO';
    if (!equipe && c.alunoId !== u.id) throw new AppError(403, '403 Forbidden — este chamado pertence a outro aluno.');
    if (c.status === 'FINALIZADO') throw new AppError(409, 'Este chamado está finalizado e não aceita novas mensagens.');

    tx.mensagens.push({ id: novoId(), chamadoId, autorId: u.id, mensagem, tipo: 'MENSAGEM', criadoEm: agoraISO() });
    c.atualizadoEm = agoraISO();

    if (equipe) {
      if (c.status === 'ABERTO') {
        aplicarStatus(c, 'EM_ATENDIMENTO', 'RESPOSTA');
        evento(tx, c.id, u.id, 'Status alterado: Aberto → Em atendimento.');
      }
      notificar(tx, c.alunoId, c.id, `Nova resposta no chamado ${c.protocolo}`, resumo(mensagem));
    }
  });
}

// ---------------------------------------------------------------- secretaria

export interface ChamadoLinhaEquipe {
  chamado: Chamado;
  alunoNome: string;
  alunoMatricula: string;
  objetoNome: string;
}

export function listarChamados(filtros: { status?: StatusChamado | ''; busca?: string } = {}): ChamadoLinhaEquipe[] {
  exigirPerfil(...EQUIPE);
  const db = lerBanco();
  const termo = normalizarBusca(filtros.busca ?? '');
  return db.chamados
    .map((chamado) => {
      const aluno = db.usuarios.find((u) => u.id === chamado.alunoId);
      return {
        chamado,
        alunoNome: aluno?.nome ?? '—',
        alunoMatricula: aluno?.matriculaOuSiape ?? '—',
        objetoNome: db.objetosPerdidos.find((o) => o.id === chamado.objetoPerdidoId)?.nome ?? '—',
      };
    })
    .filter((l) => !filtros.status || l.chamado.status === filtros.status)
    .filter(
      (l) =>
        !termo ||
        normalizarBusca(`${l.chamado.protocolo} ${l.alunoNome} ${l.alunoMatricula} ${l.objetoNome}`).includes(termo),
    )
    .sort((a, b) => b.chamado.atualizadoEm.localeCompare(a.chamado.atualizadoEm));
}

export function contarChamadosPorStatus(): Record<StatusChamado | 'TODOS', number> {
  exigirPerfil(...EQUIPE);
  const db = lerBanco();
  const r = { TODOS: db.chamados.length, ABERTO: 0, EM_ATENDIMENTO: 0, AGUARDANDO_RETIRADA: 0, FINALIZADO: 0, INCOMPATIVEL: 0 };
  db.chamados.forEach((c) => (r[c.status] += 1));
  return r;
}

export interface VerificacaoVM extends VerificacaoPropriedade {
  objetoNome: string;
  funcionarioNome: string;
}

export interface ChamadoDetalheEquipe {
  chamado: Chamado;
  aluno: { id: string; nome: string; email: string; matricula: string };
  objetoPerdido: ObjetoPerdido;
  objetoVinculado: ObjetoEncontrado | null;
  mensagens: MensagemVM[];
  verificacoes: VerificacaoVM[];
  retirada: (Retirada & { funcionarioNome: string }) | null;
}

export function obterChamadoEquipe(id: string): ChamadoDetalheEquipe {
  const u = exigirPerfil(...EQUIPE);
  const db = lerBanco();
  const chamado = buscarChamado(db, id);
  const aluno = db.usuarios.find((x) => x.id === chamado.alunoId)!;
  const r = db.retiradas.find((x) => x.chamadoId === id);
  return {
    chamado,
    aluno: { id: aluno.id, nome: aluno.nome, email: aluno.emailInstitucional, matricula: aluno.matriculaOuSiape },
    objetoPerdido: db.objetosPerdidos.find((o) => o.id === chamado.objetoPerdidoId)!,
    objetoVinculado: db.objetosEncontrados.find((o) => o.id === chamado.objetoEncontradoVinculadoId) ?? null,
    mensagens: montarMensagens(db, id, u.id),
    verificacoes: db.verificacoes
      .filter((v) => v.chamadoId === id)
      .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
      .map((v) => ({
        ...v,
        objetoNome: db.objetosEncontrados.find((o) => o.id === v.objetoEncontradoId)?.nome ?? '—',
        funcionarioNome: nomeDe(db, v.funcionarioId),
      })),
    retirada: r ? { ...r, funcionarioNome: nomeDe(db, r.funcionarioEntregaId) } : null,
  };
}

/** RF08 — alteração manual de status, com transições validadas. */
export function alterarStatus(chamadoId: string, para: StatusChamado, mensagemAluno?: string): void {
  const u = exigirPerfil(...EQUIPE);
  if (!STATUS_EDITAVEIS.includes(para)) throw new AppError(422, 'Status não permitido.');
  const mensagem = sanitizar(mensagemAluno ?? '', 2000);
  if (para === 'FINALIZADO' && mensagem.length < 5) {
    throw new AppError(422, 'Explique ao aluno o motivo do encerramento.', {
      mensagem: 'Obrigatório ao finalizar sem registrar retirada.',
    });
  }

  transacao((tx) => {
    const c = buscarChamado(tx, chamadoId);
    const de = aplicarStatus(c, para, 'MANUAL');

    if (de === 'AGUARDANDO_RETIRADA' && para === 'EM_ATENDIMENTO') {
      const obj = tx.objetosEncontrados.find((o) => o.id === c.objetoEncontradoVinculadoId);
      if (obj && obj.status === 'EM_VERIFICACAO') {
        obj.status = 'DISPONIVEL';
        obj.atualizadoEm = agoraISO();
      }
      c.objetoEncontradoVinculadoId = null;
      evento(tx, c.id, u.id, 'Correspondência desfeita pela secretaria.');
    }
    evento(tx, c.id, u.id, `Status alterado: ${rot(de)} → ${rot(para)}.`);
    if (mensagem) tx.mensagens.push({ id: novoId(), chamadoId, autorId: u.id, mensagem, tipo: 'MENSAGEM', criadoEm: agoraISO() });
    notificar(tx, c.alunoId, c.id, `Chamado ${c.protocolo}: ${rot(para)}`, mensagem ? resumo(mensagem) : STATUS_CHAMADO[para].descricaoAluno);
  });
}

/** RF09 — Confirmar Correspondência. */
export function confirmarCorrespondencia(chamadoId: string, objetoEncontradoId: string, observacao?: string): void {
  const u = exigirPerfil(...EQUIPE);
  const obs = sanitizar(observacao ?? '', 500);

  transacao((tx) => {
    const c = buscarChamado(tx, chamadoId);
    const obj = tx.objetosEncontrados.find((o) => o.id === objetoEncontradoId);
    if (!obj) throw new AppError(404, 'Objeto do catálogo não encontrado.');
    if (c.objetoEncontradoVinculadoId) throw new AppError(409, 'Este chamado já tem um objeto vinculado.');
    if (obj.status !== 'DISPONIVEL')
      throw new AppError(409, 'Este objeto não está disponível: já foi vinculado a outro chamado ou devolvido.');
    const anterior = tx.verificacoes.find((v) => v.chamadoId === c.id && v.objetoEncontradoId === obj.id);
    if (anterior?.resultado === 'INCOMPATIVEL')
      throw new AppError(409, 'Este item foi marcado como incompatível para este chamado e não pode ser vinculado.');

    const de = aplicarStatus(c, 'AGUARDANDO_RETIRADA', 'CORRESPONDENCIA');
    c.objetoEncontradoVinculadoId = obj.id;
    obj.status = 'EM_VERIFICACAO';
    obj.atualizadoEm = agoraISO();
    upsertVerificacao(tx, { chamadoId: c.id, objetoEncontradoId: obj.id, funcionarioId: u.id, resultado: 'COMPATIVEL', observacao: obs || null });
    evento(tx, c.id, u.id, `Correspondência confirmada com um item do acervo. Status: ${rot(de)} → Aguardando retirada.`);
    notificar(
      tx, c.alunoId, c.id, `Objeto localizado! (${c.protocolo})`,
      'Encontramos um objeto compatível com sua descrição. Compareça à secretaria com documento com foto ou matrícula para retirar.',
    );
  });
}

/** RF09 — registra que um item específico NÃO corresponde e bloqueia o vínculo. */
export function registrarIncompatibilidade(chamadoId: string, objetoEncontradoId: string, observacao: string): void {
  const u = exigirPerfil(...EQUIPE);
  const obs = sanitizar(observacao, 500);
  if (obs.length < 5) throw new AppError(422, 'Descreva a divergência.', { observacao: 'Descreva o que não confere (mín. 5 caracteres).' });

  transacao((tx) => {
    const c = buscarChamado(tx, chamadoId);
    if (!tx.objetosEncontrados.some((o) => o.id === objetoEncontradoId)) throw new AppError(404, 'Objeto não encontrado.');
    if (c.status === 'FINALIZADO') throw new AppError(409, 'Chamado finalizado.');
    if (c.objetoEncontradoVinculadoId === objetoEncontradoId)
      throw new AppError(409, 'Este item está vinculado ao chamado. Desfaça a correspondência primeiro.');
    upsertVerificacao(tx, { chamadoId, objetoEncontradoId, funcionarioId: u.id, resultado: 'INCOMPATIVEL', observacao: obs });
    c.atualizadoEm = agoraISO();
  });
}

/** Encerra o chamado como INCOMPATIVEL quando nenhum item do acervo corresponde. */
export function encerrarComoIncompativel(chamadoId: string, mensagemAluno: string): void {
  const u = exigirPerfil(...EQUIPE);
  const mensagem = sanitizar(mensagemAluno, 2000);
  if (mensagem.length < 5) throw new AppError(422, 'Escreva uma mensagem ao aluno.', { mensagem: 'Explique ao aluno (mín. 5 caracteres).' });

  transacao((tx) => {
    const c = buscarChamado(tx, chamadoId);
    const de = aplicarStatus(c, 'INCOMPATIVEL', 'INCOMPATIBILIDADE');
    evento(tx, c.id, u.id, `Status alterado: ${rot(de)} → Incompatível.`);
    tx.mensagens.push({ id: novoId(), chamadoId, autorId: u.id, mensagem, tipo: 'MENSAGEM', criadoEm: agoraISO() });
    notificar(tx, c.alunoId, c.id, `Chamado ${c.protocolo}: nenhum objeto compatível`, resumo(mensagem));
  });
}

/**
 * RF10 — Registrar Retirada. Transação atômica: recibo, objeto (DEVOLVIDO)
 * e chamado (FINALIZADO) são gravados juntos ou nada é gravado.
 */
export function registrarRetirada(chamadoId: string, dados: DadosRetirada): Retirada {
  const u = exigirPerfil(...EQUIPE);
  const limpo: DadosRetirada = {
    nomeRecebedor: sanitizar(dados.nomeRecebedor, 150).replace(/\s+/g, ' '),
    documentoOuMatriculaRecebedor: sanitizar(dados.documentoOuMatriculaRecebedor, 30),
  };
  const erros = validarRetirada(limpo);
  if (temErros(erros)) throw new AppError(422, 'Verifique os campos destacados.', erros);

  return transacao((tx) => {
    const c = buscarChamado(tx, chamadoId);
    if (c.status !== 'AGUARDANDO_RETIRADA' || !c.objetoEncontradoVinculadoId)
      throw new AppError(409, 'A retirada só pode ser registrada após a confirmação de correspondência.');
    const obj = tx.objetosEncontrados.find((o) => o.id === c.objetoEncontradoVinculadoId);
    if (!obj || obj.status !== 'EM_VERIFICACAO') throw new AppError(409, 'O objeto vinculado está em um estado inconsistente.');
    if (tx.retiradas.some((r) => r.chamadoId === c.id || r.objetoEncontradoId === obj.id))
      throw new AppError(409, 'Já existe uma retirada registrada para este chamado ou objeto.');

    const retirada: Retirada = {
      id: novoId(),
      objetoEncontradoId: obj.id,
      chamadoId: c.id,
      funcionarioEntregaId: u.id,
      ...limpo,
      dataHoraEntrega: agoraISO(),
    };
    tx.retiradas.push(retirada);
    obj.status = 'DEVOLVIDO';
    obj.atualizadoEm = retirada.dataHoraEntrega;
    aplicarStatus(c, 'FINALIZADO', 'RETIRADA');
    evento(tx, c.id, u.id, `Retirada registrada em ${formatarDataHora(retirada.dataHoraEntrega)}. Chamado finalizado.`);
    notificar(
      tx, c.alunoId, c.id, `Retirada confirmada (${c.protocolo})`,
      `Objeto retirado por ${limpo.nomeRecebedor} em ${formatarDataHora(retirada.dataHoraEntrega)}. Chamado finalizado.`,
    );
    return retirada;
  });
}
