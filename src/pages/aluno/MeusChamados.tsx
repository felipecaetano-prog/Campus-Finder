// RF04 — Meus chamados (somente os do aluno logado).
import { Link } from 'react-router';
import { ChevronRight, CirclePlus, MessagesSquare } from 'lucide-react';
import { useBanco } from '../../data/db';
import { listarMeusChamados } from '../../services/chamados.service';
import { tentar } from '../../lib/errors';
import { resumo, tempoRelativo } from '../../lib/format';
import { STATUS_CHAMADO } from '../../lib/constants';
import { LinkBotao } from '../../components/ui/Button';
import { StatusChamadoBadge } from '../../components/ui/Badge';
import { CabecalhoPagina, ErroView, EstadoVazio } from '../../components/ui/Layout';
import { cn } from '../../lib/cn';

export default function MeusChamados() {
  useBanco();
  const r = tentar(listarMeusChamados);
  if (r.erro) return <ErroView erro={r.erro} />;
  const chamados = r.dados;

  return (
    <>
      <CabecalhoPagina titulo="Meus chamados" subtitulo="Acompanhe o status e as respostas da secretaria." />

      {chamados.length === 0 ? (
        <EstadoVazio
          icone={<MessagesSquare className="size-7" />}
          titulo="Você ainda não possui chamados registrados"
          descricao="Registre um objeto perdido e abra um chamado para a secretaria procurar no acervo."
          acao={<LinkBotao to="/aluno/objetos/novo" icone={<CirclePlus className="size-4.5" />}>Registrar objeto perdido</LinkBotao>}
        />
      ) : (
        <ul className="space-y-3">
          {chamados.map(({ chamado, objetoPerdido, ultimaResposta, naoLidas }) => (
            <li key={chamado.id}>
              <Link
                to={`/aluno/chamados/${chamado.id}`}
                className={cn(
                  'group flex items-center gap-4 rounded-2xl border bg-white p-4 shadow-xs transition hover:border-slate-300 hover:shadow-sm md:p-5 animate-entrar',
                  naoLidas ? 'border-brand-200' : 'border-slate-200/80',
                )}
              >
                <span className={cn('hidden h-12 w-1.5 shrink-0 rounded-full sm:block', STATUS_CHAMADO[chamado.status].ponto)} aria-hidden />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-mono text-xs font-semibold text-slate-500">{chamado.protocolo}</span>
                    <StatusChamadoBadge status={chamado.status} tamanho="sm" />
                    {naoLidas > 0 && (
                      <span className="rounded-full bg-brand-600 px-2 py-0.5 text-[11px] font-bold text-white">
                        {naoLidas} nova{naoLidas > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 font-bold text-slate-900">{objetoPerdido.nome}</p>
                  <p className="mt-0.5 line-clamp-1 text-sm text-slate-500">
                    {ultimaResposta ? <>Secretaria: “{resumo(ultimaResposta, 90)}”</> : STATUS_CHAMADO[chamado.status].descricaoAluno}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="text-xs text-slate-400">{tempoRelativo(chamado.atualizadoEm)}</span>
                  <ChevronRight className="size-5 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500" />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
