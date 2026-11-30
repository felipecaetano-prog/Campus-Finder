// RF12 — Histórico e auditoria de objetos cadastrados e devolvidos.
import { useState } from 'react';
import { Link } from 'react-router';
import { Download, History, Search } from 'lucide-react';
import { useBanco } from '../../data/db';
import { listarHistorico, type FiltroHistorico, type LinhaHistorico } from '../../services/historico.service';
import { tentar } from '../../lib/errors';
import { formatarData, formatarDataHora } from '../../lib/format';
import { ROTULO_CATEGORIA, STATUS_OBJETO } from '../../lib/constants';
import { Botao } from '../../components/ui/Button';
import { CategoriaTag, StatusObjetoBadge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Form';
import { Card, CabecalhoPagina, ErroView, EstadoVazio } from '../../components/ui/Layout';
import { cn } from '../../lib/cn';

const FILTROS: { valor: FiltroHistorico; rotulo: string }[] = [
  { valor: 'TODOS', rotulo: 'Todas as movimentações' },
  { valor: 'DEVOLVIDOS', rotulo: 'Devolvidos' },
  { valor: 'NO_ACERVO', rotulo: 'No acervo' },
];

function exportarCSV(linhas: LinhaHistorico[]) {
  const cab = ['Objeto', 'Categoria', 'Status', 'Recebido em', 'Cadastrado por', 'Chamado', 'Retirado por', 'Documento', 'Entregue por', 'Data/hora entrega'];
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const corpo = linhas.map((l) =>
    [l.objeto.nome, ROTULO_CATEGORIA[l.objeto.categoria], STATUS_OBJETO[l.objeto.status].rotulo, formatarData(l.objeto.dataRecebimento), l.cadastradoPor, l.chamado?.protocolo ?? '', l.retirada?.nomeRecebedor ?? '', l.retirada?.documento ?? '', l.retirada?.entreguePor ?? '', l.retirada ? formatarDataHora(l.retirada.dataHoraEntrega) : '']
      .map(esc)
      .join(';'),
  );
  const blob = new Blob(['﻿' + [cab.join(';'), ...corpo].join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `campus-finder-historico-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export default function Historico() {
  useBanco();
  const [filtro, setFiltro] = useState<FiltroHistorico>('TODOS');
  const [busca, setBusca] = useState('');
  const r = tentar(() => ({ linhas: listarHistorico(filtro, busca), total: listarHistorico().length }));
  if (r.erro) return <ErroView erro={r.erro} />;
  const { linhas, total } = r.dados;

  return (
    <>
      <CabecalhoPagina
        titulo="Histórico e auditoria"
        subtitulo="Quem cadastrou, quem retirou e quando cada objeto foi entregue."
        acoes={linhas.length > 0 && <Botao variante="secundario" icone={<Download className="size-4" />} onClick={() => exportarCSV(linhas)}>Exportar CSV</Botao>}
      />

      {total === 0 ? (
        <EstadoVazio icone={<History className="size-7" />} titulo="Ainda não existem movimentações" descricao="Os objetos cadastrados e as devoluções aparecerão aqui." />
      ) : (
        <>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="inline-flex shrink-0 rounded-xl bg-slate-100 p-1">
              {FILTROS.map((f) => (
                <button key={f.valor} onClick={() => setFiltro(f.valor)} className={cn('rounded-lg px-3 py-1.5 text-sm font-semibold transition', filtro === f.valor ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800')}>
                  {f.rotulo}
                </button>
              ))}
            </div>
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-slate-400" />
              <label htmlFor="busca-hist" className="sr-only">Buscar no histórico</label>
              <Input id="busca-hist" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Objeto, funcionário, protocolo ou recebedor…" className="pl-10" />
            </div>
          </div>

          {linhas.length === 0 ? (
            <EstadoVazio icone={<History className="size-7" />} titulo="Nenhuma movimentação encontrada" descricao="Ajuste o filtro ou a busca." />
          ) : (
            <Card className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/80 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  <tr>
                    <th className="px-5 py-3">Objeto</th>
                    <th className="px-4 py-3">Cadastro</th>
                    <th className="px-4 py-3">Chamado</th>
                    <th className="px-4 py-3">Retirado por</th>
                    <th className="px-4 py-3">Entrega</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {linhas.map((l) => (
                    <tr key={l.objeto.id} className="align-top">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{l.objeto.nome}</p>
                        <div className="mt-1 flex items-center gap-2"><CategoriaTag categoria={l.objeto.categoria} /><StatusObjetoBadge status={l.objeto.status} tamanho="sm" /></div>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-slate-800">{l.cadastradoPor}</p>
                        <p className="text-xs text-slate-400">Recebido {formatarData(l.objeto.dataRecebimento)}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        {l.chamado ? (
                          <Link to={`/secretaria/chamados/${l.chamado.id}`} className="font-mono text-[13px] font-semibold text-brand-700 hover:underline">{l.chamado.protocolo}</Link>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {l.retirada ? (
                          <>
                            <p className="text-slate-800">{l.retirada.nomeRecebedor}</p>
                            <p className="text-xs text-slate-400">Doc. {l.retirada.documento}</p>
                          </>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {l.retirada ? (
                          <>
                            <p className="whitespace-nowrap text-slate-800">{formatarDataHora(l.retirada.dataHoraEntrega)}</p>
                            <p className="text-xs text-slate-400">por {l.retirada.entreguePor}</p>
                          </>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
        </>
      )}
    </>
  );
}
