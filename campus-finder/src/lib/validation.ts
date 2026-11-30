// Validações compartilhadas: o formulário usa para feedback inline
// e o serviço usa de novo antes de gravar (nunca confiar só no front).
import { CATEGORIAS, DOMINIO_ALUNO, DOMINIO_EQUIPE } from './constants';
import { hojeISO } from './format';
import type { Perfil } from '../types';

export type Erros = Record<string, string>;

export const temErros = (e: Erros) => Object.keys(e).length > 0;

function texto(e: Erros, campo: string, valor: string, vazio: string, min: number, max: number, curto?: string) {
  const v = (valor ?? '').trim();
  if (!v) e[campo] = vazio;
  else if (v.length < min) e[campo] = curto ?? `Use pelo menos ${min} caracteres.`;
  else if (v.length > max) e[campo] = `Use no máximo ${max} caracteres.`;
}

function data(e: Erros, campo: string, v: string, vazio: string, futura: string) {
  if (!v) e[campo] = vazio;
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) e[campo] = 'Data inválida.';
  else if (v > hojeISO()) e[campo] = futura;
  else if (v < '2000-01-01') e[campo] = 'Data inválida.';
}

function categoria(e: Erros, v: string) {
  if (!CATEGORIAS.some((c) => c.valor === v)) e.categoria = 'Selecione uma categoria.';
}

export interface DadosObjetoPerdido {
  nome: string;
  categoria: string;
  descricaoDetalhada: string;
  localPerda: string;
  dataAproximadaPerda: string;
}

export function validarObjetoPerdido(d: DadosObjetoPerdido): Erros {
  const e: Erros = {};
  texto(e, 'nome', d.nome, 'Informe o nome do objeto.', 2, 120);
  categoria(e, d.categoria);
  texto(
    e,
    'descricaoDetalhada',
    d.descricaoDetalhada,
    'Descreva o objeto.',
    15,
    2000,
    'Descreva com pelo menos 15 caracteres: cor, marca, marcas de uso…',
  );
  texto(e, 'localPerda', d.localPerda, 'Informe onde você perdeu o objeto.', 3, 150);
  data(e, 'dataAproximadaPerda', d.dataAproximadaPerda, 'Informe a data aproximada.', 'A data não pode estar no futuro.');
  return e;
}

export interface DadosObjetoEncontrado {
  nome: string;
  categoria: string;
  descricaoDetalhada: string;
  localEncontrado: string;
  dataRecebimento: string;
}

export function validarObjetoEncontrado(d: DadosObjetoEncontrado): Erros {
  const e: Erros = {};
  texto(e, 'nome', d.nome, 'Informe o nome do objeto.', 2, 120);
  categoria(e, d.categoria);
  texto(e, 'descricaoDetalhada', d.descricaoDetalhada, 'Descreva o objeto.', 10, 2000);
  texto(e, 'localEncontrado', d.localEncontrado, 'Informe onde o objeto foi encontrado.', 3, 150);
  data(e, 'dataRecebimento', d.dataRecebimento, 'Informe a data de recebimento.', 'A data não pode estar no futuro.');
  return e;
}

export interface DadosRetirada {
  nomeRecebedor: string;
  documentoOuMatriculaRecebedor: string;
}

export function validarRetirada(d: DadosRetirada): Erros {
  const e: Erros = {};
  const nome = (d.nomeRecebedor ?? '').trim();
  if (!nome) e.nomeRecebedor = 'Informe o nome completo de quem está retirando.';
  else if (nome.split(/\s+/).length < 2 || nome.length < 5) e.nomeRecebedor = 'Informe nome e sobrenome.';
  const doc = (d.documentoOuMatriculaRecebedor ?? '').trim();
  if (!doc) e.documentoOuMatriculaRecebedor = 'Informe o documento ou a matrícula.';
  else if (!/^[A-Za-z0-9.\-/ ]{4,30}$/.test(doc)) e.documentoOuMatriculaRecebedor = 'Documento inválido (4 a 30 caracteres).';
  return e;
}

export function dominioEsperado(perfil: Perfil): string {
  return perfil === 'ALUNO' ? DOMINIO_ALUNO : DOMINIO_EQUIPE;
}

export function emailInstitucionalValido(email: string): boolean {
  const e = email.trim().toLowerCase();
  return /^[a-z0-9._%+-]+@([a-z0-9-]+\.)*horizonte\.edu\.br$/.test(e) &&
    (e.endsWith('@' + DOMINIO_ALUNO) || e.endsWith('@' + DOMINIO_EQUIPE));
}

export interface DadosUsuario {
  nome: string;
  emailInstitucional: string;
  matriculaOuSiape: string;
  perfil: string;
  senha?: string;
}

export function validarUsuario(d: DadosUsuario, novo: boolean): Erros {
  const e: Erros = {};
  const nome = (d.nome ?? '').trim();
  if (!nome) e.nome = 'Informe o nome completo.';
  else if (nome.split(/\s+/).length < 2) e.nome = 'Informe nome e sobrenome.';
  const perfilValido = ['ALUNO', 'FUNCIONARIO', 'ADMIN'].includes(d.perfil);
  if (!perfilValido) e.perfil = 'Selecione um perfil.';
  const email = (d.emailInstitucional ?? '').trim().toLowerCase();
  if (!email) e.emailInstitucional = 'Informe o e-mail institucional.';
  else if (!emailInstitucionalValido(email)) e.emailInstitucional = `Use um e-mail @${DOMINIO_ALUNO} ou @${DOMINIO_EQUIPE}.`;
  else if (perfilValido && !email.endsWith('@' + dominioEsperado(d.perfil as Perfil)))
    e.emailInstitucional = `Para este perfil, use @${dominioEsperado(d.perfil as Perfil)}.`;
  const mat = (d.matriculaOuSiape ?? '').trim();
  if (!mat) e.matriculaOuSiape = 'Informe a matrícula ou SIAPE.';
  else if (!/^[A-Za-z0-9.\-]{4,30}$/.test(mat)) e.matriculaOuSiape = 'Use de 4 a 30 letras ou números.';
  if (novo) {
    if (!d.senha) e.senha = 'Defina uma senha inicial.';
    else if (d.senha.length < 6) e.senha = 'A senha precisa ter pelo menos 6 caracteres.';
  }
  return e;
}
