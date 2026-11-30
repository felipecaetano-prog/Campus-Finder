// RF02 — Registro de objeto perdido (aluno).
import type { Categoria, Chamado, ObjetoPerdido } from '../types';
import { agoraISO, lerBanco, novoId, transacao } from '../data/db';
import { AppError } from '../lib/errors';
import { sanitizar } from '../lib/sanitize';
import { temErros, validarObjetoPerdido, type DadosObjetoPerdido } from '../lib/validation';
import { exigirPerfil } from './rbac';

export interface ObjetoPerdidoComChamado {
  objeto: ObjetoPerdido;
  chamado: Chamado | null;
}

export function listarMeusObjetos(): ObjetoPerdidoComChamado[] {
  const u = exigirPerfil('ALUNO');
  const db = lerBanco();
  return db.objetosPerdidos
    .filter((o) => o.alunoId === u.id)
    .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
    .map((objeto) => ({ objeto, chamado: db.chamados.find((c) => c.objetoPerdidoId === objeto.id) ?? null }));
}

export function registrarObjetoPerdido(dados: DadosObjetoPerdido): ObjetoPerdido {
  const u = exigirPerfil('ALUNO');
  const limpo: DadosObjetoPerdido = {
    nome: sanitizar(dados.nome, 120),
    categoria: dados.categoria,
    descricaoDetalhada: sanitizar(dados.descricaoDetalhada, 2000),
    localPerda: sanitizar(dados.localPerda, 150),
    dataAproximadaPerda: sanitizar(dados.dataAproximadaPerda, 10),
  };
  const erros = validarObjetoPerdido(limpo);
  if (temErros(erros)) throw new AppError(422, 'Verifique os campos destacados.', erros);

  return transacao((tx) => {
    const objeto: ObjetoPerdido = {
      id: novoId(),
      alunoId: u.id,
      ...limpo,
      categoria: limpo.categoria as Categoria,
      criadoEm: agoraISO(),
    };
    tx.objetosPerdidos.push(objeto);
    return objeto;
  });
}
