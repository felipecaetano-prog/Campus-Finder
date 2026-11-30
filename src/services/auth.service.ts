// RF01 — Autenticação. Em produção isto vira um endpoint POST /auth/login
// que devolve um cookie de sessão httpOnly.
import bcrypt from 'bcryptjs';
import type { Perfil, Usuario } from '../types';
import { lerBanco } from '../data/db';
import { AppError } from '../lib/errors';
import { sanitizar } from '../lib/sanitize';
import { emailInstitucionalValido } from '../lib/validation';
import { DOMINIO_ALUNO, DOMINIO_EQUIPE } from '../lib/constants';

// sessionStorage: cada aba tem sua sessão, então dá para testar
// aluno e secretaria lado a lado em abas diferentes.
const CHAVE_SESSAO = 'campus-finder:sessao';
const MAX_TENTATIVAS = 5;
const BLOQUEIO_MS = 30_000;
let falhas = 0;
let bloqueadoAte = 0;

export function lerSessaoId(): string | null {
  try {
    const bruto = sessionStorage.getItem(CHAVE_SESSAO);
    return bruto ? (JSON.parse(bruto) as { usuarioId: string }).usuarioId : null;
  } catch {
    return null;
  }
}

/** Equivale a ler a sessão do cookie no middleware do back-end. */
export function usuarioAtual(): Usuario | null {
  const id = lerSessaoId();
  if (!id) return null;
  const u = lerBanco().usuarios.find((x) => x.id === id);
  return u && u.ativo ? u : null;
}

export async function login(emailBruto: string, senha: string): Promise<Usuario> {
  const email = sanitizar(emailBruto, 255).toLowerCase();
  const campos: Record<string, string> = {};
  if (!email) campos.email = 'Informe seu e-mail institucional.';
  else if (!emailInstitucionalValido(email))
    campos.email = `Use seu e-mail institucional (@${DOMINIO_ALUNO} ou @${DOMINIO_EQUIPE}).`;
  if (!senha) campos.senha = 'Informe sua senha.';
  if (Object.keys(campos).length) throw new AppError(422, 'Preencha os campos destacados.', campos);

  if (Date.now() < bloqueadoAte) {
    const s = Math.ceil((bloqueadoAte - Date.now()) / 1000);
    throw new AppError(429, `Muitas tentativas seguidas. Aguarde ${s}s para tentar novamente.`);
  }

  const u = lerBanco().usuarios.find((x) => x.emailInstitucional === email);
  const ok = u ? await bcrypt.compare(senha, u.senhaHash) : false;
  if (!u || !ok) {
    falhas += 1;
    if (falhas >= MAX_TENTATIVAS) {
      bloqueadoAte = Date.now() + BLOQUEIO_MS;
      falhas = 0;
    }
    // Mensagem genérica: não revela se o e-mail existe.
    throw new AppError(401, 'E-mail ou senha incorretos. Verifique os dados e tente novamente.');
  }
  if (!u.ativo) throw new AppError(403, 'Sua conta está desativada. Procure a secretaria acadêmica.');

  falhas = 0;
  try {
    sessionStorage.setItem(CHAVE_SESSAO, JSON.stringify({ usuarioId: u.id, inicio: Date.now() }));
  } catch {
    throw new AppError(400, 'Seu navegador bloqueou o armazenamento de sessão.');
  }
  return u;
}

export function logout(): void {
  try {
    sessionStorage.removeItem(CHAVE_SESSAO);
  } catch {
    /* ignora */
  }
}

export function rotaInicial(perfil: Perfil): string {
  return perfil === 'ALUNO' ? '/aluno' : '/secretaria';
}
