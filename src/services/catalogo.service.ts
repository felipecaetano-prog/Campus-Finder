// RF05, RF06 — Catálogo interno de objetos encontrados (somente equipe).
import type {
  Categoria,
  ObjetoEncontrado,
  ResultadoVerificacao,
  StatusObjetoEncontrado,
} from '../types';
import { agoraISO, lerBanco, novoId, transacao } from '../data/db';
import { AppError } from '../lib/errors';
import { normalizarBusca, sanitizar } from '../lib/sanitize';
import { temErros, validarObjetoEncontrado, type DadosObjetoEncontrado } from '../lib/validation';
import { EQUIPE, exigirPerfil, nomeDe } from './rbac';

export interface FiltrosCatalogo {
  nome?: string;
  categoria?: Categoria | '';
  local?: string;
  dataDe?: string;
  dataAte?: string;
  status?: StatusObjetoEncontrado | '';
}

export interface ItemCatalogo {
  objeto: ObjetoEncontrado;
  cadastradoPor: string;
}

export function listarCatalogo(f: FiltrosCatalogo = {}): ItemCatalogo[] {
  exigirPerfil(...EQUIPE);
  const db = lerBanco();
  const nome = normalizarBusca(f.nome ?? '');
  const local = normalizarBusca(f.local ?? '');
  return db.objetosEncontrados
    .filter((o) => !nome || normalizarBusca(`${o.nome} ${o.descricaoDetalhada}`).includes(nome))
    .filter((o) => !f.categoria || o.categoria === f.categoria)
    .filter((o) => !local || normalizarBusca(o.localEncontrado).includes(local))
    .filter((o) => !f.dataDe || o.dataRecebimento >= f.dataDe)
    .filter((o) => !f.dataAte || o.dataRecebimento <= f.dataAte)
    .filter((o) => !f.status || o.status === f.status)
    .sort((a, b) => b.dataRecebimento.localeCompare(a.dataRecebimento) || b.criadoEm.localeCompare(a.criadoEm))
    .map((objeto) => ({ objeto, cadastradoPor: nomeDe(db, objeto.funcionarioCadastroId) }));
}

export function obterObjetoEncontrado(id: string): ItemCatalogo {
  exigirPerfil(...EQUIPE);
  const db = lerBanco();
  const objeto = db.objetosEncontrados.find((o) => o.id === id);
  if (!objeto) throw new AppError(404, 'Objeto não encontrado no catálogo.');
  return { objeto, cadastradoPor: nomeDe(db, objeto.funcionarioCadastroId) };
}

function limpar(d: DadosObjetoEncontrado): DadosObjetoEncontrado {
  return {
    nome: sanitizar(d.nome, 120),
    categoria: d.categoria,
    descricaoDetalhada: sanitizar(d.descricaoDetalhada, 2000),
    localEncontrado: sanitizar(d.localEncontrado, 150),
    dataRecebimento: sanitizar(d.dataRecebimento, 10),
  };
}

export function cadastrarObjetoEncontrado(dados: DadosObjetoEncontrado): ObjetoEncontrado {
  const u = exigirPerfil(...EQUIPE);
  const limpo = limpar(dados);
  const erros = validarObjetoEncontrado(limpo);
  if (temErros(erros)) throw new AppError(422, 'Verifique os campos destacados.', erros);
  return transacao((tx) => {
    const agora = agoraISO();
    const objeto: ObjetoEncontrado = {
      id: novoId(),
      funcionarioCadastroId: u.id,
      ...limpo,
      categoria: limpo.categoria as Categoria,
      status: 'DISPONIVEL',
      criadoEm: agora,
      atualizadoEm: agora,
    };
    tx.objetosEncontrados.push(objeto);
    return objeto;
  });
}

export function atualizarObjetoEncontrado(id: string, dados: DadosObjetoEncontrado): ObjetoEncontrado {
  exigirPerfil(...EQUIPE);
  const limpo = limpar(dados);
  const erros = validarObjetoEncontrado(limpo);
  if (temErros(erros)) throw new AppError(422, 'Verifique os campos destacados.', erros);
  return transacao((tx) => {
    const obj = tx.objetosEncontrados.find((o) => o.id === id);
    if (!obj) throw new AppError(404, 'Objeto não encontrado no catálogo.');
    if (obj.status === 'DEVOLVIDO') throw new AppError(409, 'Objetos devolvidos não podem ser editados (registro de auditoria).');
    Object.assign(obj, limpo, { categoria: limpo.categoria as Categoria, atualizadoEm: agoraISO() });
    return obj;
  });
}

// ---------------------------------------------------- busca rápida (RF09)

const STOP = new Set(['com', 'sem', 'para', 'por', 'uma', 'umas', 'uns', 'dos', 'das', 'que', 'meu', 'minha', 'tem', 'estava', 'perto', 'dentro', 'cor', 'the']);

function palavras(s: string): Set<string> {
  return new Set(
    normalizarBusca(s)
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 2 && !STOP.has(w)),
  );
}

function intersecao(a: Set<string>, b: Set<string>): number {
  let n = 0;
  a.forEach((w) => b.has(w) && n++);
  return n;
}

export interface Sugestao {
  objeto: ObjetoEncontrado;
  pontuacao: number;
  nivel: 'alta' | 'media' | 'baixa';
  verificacao: ResultadoVerificacao | null;
}

/**
 * Lista itens DISPONÍVEIS ordenados por semelhança com o objeto perdido do
 * chamado (categoria, palavras em comum, local e data). Só para a equipe.
 */
export function sugerirParaChamado(chamadoId: string, f: { texto?: string; categoria?: Categoria | '' } = {}): Sugestao[] {
  exigirPerfil(...EQUIPE);
  const db = lerBanco();
  const chamado = db.chamados.find((c) => c.id === chamadoId);
  if (!chamado) throw new AppError(404, 'Chamado não encontrado.');
  const perdido = db.objetosPerdidos.find((o) => o.id === chamado.objetoPerdidoId)!;
  const pPerdido = palavras(`${perdido.nome} ${perdido.descricaoDetalhada}`);
  const pLocal = palavras(perdido.localPerda);
  const termo = normalizarBusca(f.texto ?? '');

  return db.objetosEncontrados
    .filter((o) => o.status === 'DISPONIVEL')
    .filter((o) => !f.categoria || o.categoria === f.categoria)
    .filter((o) => !termo || normalizarBusca(`${o.nome} ${o.descricaoDetalhada} ${o.localEncontrado}`).includes(termo))
    .map((objeto) => {
      let pontos = objeto.categoria === perdido.categoria ? 4 : 0;
      pontos += intersecao(pPerdido, palavras(`${objeto.nome} ${objeto.descricaoDetalhada}`));
      pontos += intersecao(pLocal, palavras(objeto.localEncontrado)) * 1.5;
      // Recebido antes da data da perda? Improvável que seja o mesmo.
      if (objeto.dataRecebimento < perdido.dataAproximadaPerda) pontos -= 3;
      const v = db.verificacoes.find((x) => x.chamadoId === chamadoId && x.objetoEncontradoId === objeto.id);
      return {
        objeto,
        pontuacao: pontos,
        nivel: (pontos >= 9 ? 'alta' : pontos >= 5 ? 'media' : 'baixa') as Sugestao['nivel'],
        verificacao: v?.resultado ?? null,
      };
    })
    .sort((a, b) => (a.verificacao === 'INCOMPATIVEL' ? 1 : 0) - (b.verificacao === 'INCOMPATIVEL' ? 1 : 0) || b.pontuacao - a.pontuacao);
}
