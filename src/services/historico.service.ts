// RF12 — Histórico e auditoria + números do painel da secretaria.
import type { ObjetoEncontrado } from '../types';
import { lerBanco } from '../data/db';
import { normalizarBusca } from '../lib/sanitize';
import { EQUIPE, exigirPerfil, nomeDe } from './rbac';

export interface LinhaHistorico {
  objeto: ObjetoEncontrado;
  cadastradoPor: string;
  chamado: { id: string; protocolo: string } | null;
  retirada: { nomeRecebedor: string; documento: string; dataHoraEntrega: string; entreguePor: string } | null;
}

export type FiltroHistorico = 'TODOS' | 'DEVOLVIDOS' | 'NO_ACERVO';

export function listarHistorico(filtro: FiltroHistorico = 'TODOS', busca = ''): LinhaHistorico[] {
  exigirPerfil(...EQUIPE);
  const db = lerBanco();
  const termo = normalizarBusca(busca);
  return db.objetosEncontrados
    .filter((o) => (filtro === 'DEVOLVIDOS' ? o.status === 'DEVOLVIDO' : filtro === 'NO_ACERVO' ? o.status !== 'DEVOLVIDO' : true))
    .map((objeto) => {
      const r = db.retiradas.find((x) => x.objetoEncontradoId === objeto.id);
      const c = db.chamados.find((x) => x.id === r?.chamadoId) ?? db.chamados.find((x) => x.objetoEncontradoVinculadoId === objeto.id);
      return {
        objeto,
        cadastradoPor: nomeDe(db, objeto.funcionarioCadastroId),
        chamado: c ? { id: c.id, protocolo: c.protocolo } : null,
        retirada: r
          ? { nomeRecebedor: r.nomeRecebedor, documento: r.documentoOuMatriculaRecebedor, dataHoraEntrega: r.dataHoraEntrega, entreguePor: nomeDe(db, r.funcionarioEntregaId) }
          : null,
      };
    })
    .filter(
      (l) =>
        !termo ||
        normalizarBusca(`${l.objeto.nome} ${l.cadastradoPor} ${l.chamado?.protocolo ?? ''} ${l.retirada?.nomeRecebedor ?? ''}`).includes(termo),
    )
    .sort((a, b) => (b.retirada?.dataHoraEntrega ?? b.objeto.criadoEm).localeCompare(a.retirada?.dataHoraEntrega ?? a.objeto.criadoEm));
}

export function estatisticasPainel() {
  exigirPerfil(...EQUIPE);
  const db = lerBanco();
  const mes = new Date().toISOString().slice(0, 7);
  return {
    abertos: db.chamados.filter((c) => c.status === 'ABERTO').length,
    emAtendimento: db.chamados.filter((c) => c.status === 'EM_ATENDIMENTO').length,
    aguardandoRetirada: db.chamados.filter((c) => c.status === 'AGUARDANDO_RETIRADA').length,
    disponiveis: db.objetosEncontrados.filter((o) => o.status === 'DISPONIVEL').length,
    devolvidosMes: db.retiradas.filter((r) => r.dataHoraEntrega.startsWith(mes)).length,
    totalDevolvidos: db.retiradas.length,
  };
}
