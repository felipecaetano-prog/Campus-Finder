// RF07 — Fila de chamados com filtro por status.
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ChevronRight, Inbox, Search } from 'lucide-react';
import type { StatusChamado } from '../../types';
import { useBanco } from '../../data/db';
import { contarChamadosPorStatus, listarChamados } from '../../services/chamados.service';
import { tentar } from '../../lib/errors';
import { STATUS_CHAMADO } from '../../lib/constants';
import { formatarDataHora, tempoRelativo } from '../../lib/format';
import { StatusChamadoBadge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Form';
import { Card, CabecalhoPagina, ErroView, EstadoVazio } from '../../components/ui/Layout';
import { cn } from '../../lib/cn';

const FILTROS: (StatusChamado | '')[] = ['', 'ABERTO', 'EM_ATENDIMENTO', 'AGUARDANDO_RETIRADA', 'FINALIZADO', 'INCOMPATIVEL'];

export default function FilaChamados() {
  useBanco();
  const navegar = useNavigate();
  const [params, setParams] = useSearchParams();
  const status = (params.get('status') ?? '') as StatusChamado | '';
  const [busca, setBusca] = useState('');

  const r = tentar(() => ({ linhas: listarChamados({ status, busca }), contagem: contarChamadosPorStatus() }));
  if (r.erro) return <ErroView erro={r.erro} />;
  const { linhas, contagem } = r.dados;

  return (
    <>
      <CabecalhoPagina titulo="Chamados" subtitulo="Solicitações abertas pelos alunos." />

      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
        {FILTROS.map((s) => {
          const ativo = status === s;
          return (
            <button
              key={s || 'todos'}
              onClick={() => setParams(s ? { status: s } : {}, { replace: true })}
              className={cn(
                'inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition',
                ativo ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300',
              )}
            >
              {s && <span className={cn('size-2 rounded-full', STATUS_CHAMADO[s].ponto)} />}
              {s ? STATUS_CHAMADO[s].rotulo : 'Todos'}
              <span className={cn('text-xs', ativo ? 'text-slate-300' : 'text-slate-400')}>{contagem[s || 'TODOS']}</span>
            </button>
          );
        })}
      </div>

      <div className="relative mb-4">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-slate-400" />
        <label htmlFor="busca-chamado" className="sr-only">Buscar chamado</label>
        <Input id="busca-chamado" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por protocolo, aluno, matrícula ou objeto…" className="pl-10" />
      </div>

      {linhas.length === 0 ? (
        <EstadoVazio icone={<Inbox className="size-7" />} titulo="Nenhum chamado encontrado" descricao={status ? `Não há chamados com status “${STATUS_CHAMADO[status].rotulo}”.` : 'Ainda não há chamados abertos pelos alunos.'} />
      ) : (
        <>
          <Card className="hidden overflow-hidden md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/80 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Protocolo</th>
                  <th className="px-4 py-3">Objeto</th>
                  <th className="px-4 py-3">Aluno</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Atualizado</th>
                  <th className="px-2 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {linhas.map((l) => (
                  <tr key={l.chamado.id} className="cursor-pointer transition hover:bg-slate-50/70" onClick={() => navegar(`/secretaria/chamados/${l.chamado.id}`)}>
                    <td className="px-5 py-3.5 font-mono text-[13px] font-semibold text-slate-700">{l.chamado.protocolo}</td>
                    <td className="px-4 py-3.5 font-semibold text-slate-900">{l.objetoNome}</td>
                    <td className="px-4 py-3.5">
                      <p className="text-slate-800">{l.alunoNome}</p>
                      <p className="text-xs text-slate-400">{l.alunoMatricula}</p>
                    </td>
                    <td className="px-4 py-3.5"><StatusChamadoBadge status={l.chamado.status} tamanho="sm" /></td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-slate-500" title={formatarDataHora(l.chamado.atualizadoEm)}>{tempoRelativo(l.chamado.atualizadoEm)}</td>
                    <td className="px-2 py-3.5"><ChevronRight className="size-4 text-slate-300" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <ul className="space-y-3 md:hidden">
            {linhas.map((l) => (
              <li key={l.chamado.id}>
                <Link to={`/secretaria/chamados/${l.chamado.id}`} className="block rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-500">{l.chamado.protocolo}</span>
                    <StatusChamadoBadge status={l.chamado.status} tamanho="sm" />
                  </div>
                  <p className="mt-1.5 font-semibold text-slate-900">{l.objetoNome}</p>
                  <p className="text-[13px] text-slate-500">{l.alunoNome} · {tempoRelativo(l.chamado.atualizadoEm)}</p>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
