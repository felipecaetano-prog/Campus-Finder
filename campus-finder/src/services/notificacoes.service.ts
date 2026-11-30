// RF11 — Central de notificações (cada usuário vê apenas as suas).
import type { Notificacao } from '../types';
import { lerBanco, transacao } from '../data/db';
import { AppError } from '../lib/errors';
import { exigirPerfil } from './rbac';

export function minhasNotificacoes(): Notificacao[] {
  const u = exigirPerfil('ALUNO', 'FUNCIONARIO', 'ADMIN');
  return lerBanco()
    .notificacoes.filter((n) => n.usuarioId === u.id)
    .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
}

export function contarNaoLidas(): number {
  const u = exigirPerfil('ALUNO', 'FUNCIONARIO', 'ADMIN');
  return lerBanco().notificacoes.filter((n) => n.usuarioId === u.id && !n.lida).length;
}

export function marcarComoLida(id: string): void {
  const u = exigirPerfil('ALUNO', 'FUNCIONARIO', 'ADMIN');
  const n = lerBanco().notificacoes.find((x) => x.id === id);
  if (!n) throw new AppError(404, 'Notificação não encontrada.');
  if (n.usuarioId !== u.id) throw new AppError(403, '403 Forbidden');
  if (n.lida) return;
  transacao((tx) => {
    tx.notificacoes.find((x) => x.id === id)!.lida = true;
  });
}

export function marcarTodasComoLidas(chamadoId?: string): void {
  const u = exigirPerfil('ALUNO', 'FUNCIONARIO', 'ADMIN');
  const alvo = (n: Notificacao) => n.usuarioId === u.id && !n.lida && (!chamadoId || n.chamadoId === chamadoId);
  if (!lerBanco().notificacoes.some(alvo)) return; // evita gravação desnecessária
  transacao((tx) => {
    tx.notificacoes.filter(alvo).forEach((n) => (n.lida = true));
  });
}
