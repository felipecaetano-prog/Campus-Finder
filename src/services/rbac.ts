// Middleware de autorização (RF01). Todo serviço chama exigirPerfil()
// antes de ler ou gravar — o equivalente a um middleware Express/Next
// que responde 401/403. Esconder telas no front não basta.
import type { Database, Perfil, Usuario } from '../types';
import { AppError } from '../lib/errors';
import { usuarioAtual } from './auth.service';

export const EQUIPE: Perfil[] = ['FUNCIONARIO', 'ADMIN'];

export function exigirPerfil(...perfis: Perfil[]): Usuario {
  const u = usuarioAtual();
  if (!u) throw new AppError(401, 'Sua sessão expirou. Faça login novamente.');
  if (!perfis.includes(u.perfil)) {
    throw new AppError(403, '403 Forbidden — seu perfil não tem permissão para acessar este recurso.');
  }
  return u;
}

export function nomeDe(db: Database, id: string): string {
  return db.usuarios.find((u) => u.id === id)?.nome ?? 'Usuário removido';
}
