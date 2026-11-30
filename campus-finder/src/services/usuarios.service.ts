// Administração de usuários e perfis (somente ADMIN).
import bcrypt from 'bcryptjs';
import type { Perfil, Usuario, UsuarioPublico } from '../types';
import { agoraISO, lerBanco, novoId, transacao } from '../data/db';
import { AppError } from '../lib/errors';
import { sanitizar } from '../lib/sanitize';
import { SALT_ROUNDS } from '../lib/constants';
import { temErros, validarUsuario, type DadosUsuario } from '../lib/validation';
import { exigirPerfil } from './rbac';

const publico = ({ senhaHash: _omit, ...resto }: Usuario): UsuarioPublico => {
  void _omit;
  return resto;
};

export function listarUsuarios(): UsuarioPublico[] {
  exigirPerfil('ADMIN');
  return lerBanco()
    .usuarios.map(publico)
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

function limpar(d: DadosUsuario): DadosUsuario {
  return {
    nome: sanitizar(d.nome, 150).replace(/\s+/g, ' '),
    emailInstitucional: sanitizar(d.emailInstitucional, 255).toLowerCase(),
    matriculaOuSiape: sanitizar(d.matriculaOuSiape, 30),
    perfil: d.perfil,
    senha: d.senha,
  };
}

function checarUnicidade(usuarios: Usuario[], d: DadosUsuario, ignorarId?: string) {
  const campos: Record<string, string> = {};
  if (usuarios.some((u) => u.id !== ignorarId && u.emailInstitucional === d.emailInstitucional))
    campos.emailInstitucional = 'Já existe um usuário com este e-mail.';
  if (usuarios.some((u) => u.id !== ignorarId && u.matriculaOuSiape === d.matriculaOuSiape))
    campos.matriculaOuSiape = 'Já existe um usuário com esta matrícula/SIAPE.';
  if (temErros(campos)) throw new AppError(409, 'Dados já cadastrados.', campos);
}

export async function criarUsuario(dados: DadosUsuario): Promise<UsuarioPublico> {
  exigirPerfil('ADMIN');
  const d = limpar(dados);
  const erros = validarUsuario(d, true);
  if (temErros(erros)) throw new AppError(422, 'Verifique os campos destacados.', erros);
  checarUnicidade(lerBanco().usuarios, d);
  const senhaHash = await bcrypt.hash(d.senha!, SALT_ROUNDS);
  return transacao((tx) => {
    checarUnicidade(tx.usuarios, d);
    const u: Usuario = {
      id: novoId(),
      nome: d.nome,
      emailInstitucional: d.emailInstitucional,
      matriculaOuSiape: d.matriculaOuSiape,
      perfil: d.perfil as Perfil,
      senhaHash,
      ativo: true,
      criadoEm: agoraISO(),
    };
    tx.usuarios.push(u);
    return publico(u);
  });
}

export function atualizarUsuario(id: string, dados: DadosUsuario & { ativo: boolean }): void {
  const eu = exigirPerfil('ADMIN');
  const d = limpar(dados);
  const erros = validarUsuario(d, false);
  if (temErros(erros)) throw new AppError(422, 'Verifique os campos destacados.', erros);

  transacao((tx) => {
    const u = tx.usuarios.find((x) => x.id === id);
    if (!u) throw new AppError(404, 'Usuário não encontrado.');
    checarUnicidade(tx.usuarios, d, id);
    if (u.id === eu.id && (d.perfil !== 'ADMIN' || !dados.ativo))
      throw new AppError(409, 'Você não pode remover seu próprio acesso de administrador.');
    const outrosAdmins = tx.usuarios.filter((x) => x.id !== id && x.perfil === 'ADMIN' && x.ativo).length;
    if (u.perfil === 'ADMIN' && (d.perfil !== 'ADMIN' || !dados.ativo) && outrosAdmins === 0)
      throw new AppError(409, 'O sistema precisa de pelo menos um administrador ativo.');
    Object.assign(u, {
      nome: d.nome,
      emailInstitucional: d.emailInstitucional,
      matriculaOuSiape: d.matriculaOuSiape,
      perfil: d.perfil as Perfil,
      ativo: dados.ativo,
    });
  });
}

export async function redefinirSenha(id: string, senha: string): Promise<void> {
  exigirPerfil('ADMIN');
  if (!senha || senha.length < 6) throw new AppError(422, 'Senha muito curta.', { senha: 'Use pelo menos 6 caracteres.' });
  const hash = await bcrypt.hash(senha, SALT_ROUNDS);
  transacao((tx) => {
    const u = tx.usuarios.find((x) => x.id === id);
    if (!u) throw new AppError(404, 'Usuário não encontrado.');
    u.senhaHash = hash;
  });
}
