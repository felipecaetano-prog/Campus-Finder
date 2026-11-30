// RF11 — sino com contador de não lidas.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Bell, BellRing, CheckCheck } from 'lucide-react';
import { useBanco } from '../../data/db';
import { contarNaoLidas, marcarComoLida, marcarTodasComoLidas, minhasNotificacoes } from '../../services/notificacoes.service';
import { tempoRelativo } from '../../lib/format';
import { cn } from '../../lib/cn';
import { useToast } from '../ui/Toast';
import { useCliqueFora } from './useCliqueFora';

export function NotificationBell() {
  useBanco();
  const [aberto, setAberto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const navegar = useNavigate();
  const toast = useToast();
  const fechar = useCallback(() => setAberto(false), []);
  useCliqueFora(ref, aberto, fechar);

  const naoLidas = contarNaoLidas();
  const recentes = minhasNotificacoes().slice(0, 6);

  // Avisa com toast quando chega notificação nova (ex.: secretaria em outra aba).
  const anterior = useRef(naoLidas);
  const ultima = recentes[0];
  useEffect(() => {
    if (naoLidas > anterior.current && ultima && !ultima.lida) {
      toast({ tipo: 'info', titulo: ultima.titulo, descricao: ultima.mensagem });
    }
    anterior.current = naoLidas;
  }, [naoLidas, ultima, toast]);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setAberto((v) => !v)}
        className={cn(
          'relative grid size-10 place-items-center rounded-xl text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100',
          aberto && 'bg-slate-100 text-slate-900',
        )}
        aria-label={naoLidas ? `Notificações: ${naoLidas} não lidas` : 'Notificações'}
        aria-expanded={aberto}
      >
        {naoLidas ? <BellRing className="size-5" /> : <Bell className="size-5" />}
        {naoLidas > 0 && (
          <span className="absolute -top-0.5 -right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1 text-[11px] font-bold text-white ring-2 ring-white">
            {naoLidas > 9 ? '9+' : naoLidas}
          </span>
        )}
      </button>

      {aberto && (
        <div className="fixed inset-x-3 top-16 z-40 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10 animate-entrar sm:absolute sm:inset-x-auto sm:top-12 sm:right-0 sm:w-96">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <p className="font-bold text-slate-900">Notificações</p>
            {naoLidas > 0 && (
              <button onClick={() => marcarTodasComoLidas()} className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-800">
                <CheckCheck className="size-3.5" /> Marcar todas como lidas
              </button>
            )}
          </div>
          <ul className="max-h-[60vh] divide-y divide-slate-100 overflow-y-auto">
            {recentes.length === 0 && <li className="px-4 py-8 text-center text-sm text-slate-500">Nenhuma notificação por enquanto.</li>}
            {recentes.map((n) => (
              <li key={n.id}>
                <button
                  onClick={() => {
                    marcarComoLida(n.id);
                    setAberto(false);
                    navegar(`/aluno/chamados/${n.chamadoId}`);
                  }}
                  className={cn('flex w-full gap-3 px-4 py-3 text-left transition hover:bg-slate-50', !n.lida && 'bg-brand-50/40')}
                >
                  <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', n.lida ? 'bg-transparent' : 'bg-brand-500')} aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className={cn('block text-sm', n.lida ? 'font-medium text-slate-700' : 'font-bold text-slate-900')}>{n.titulo}</span>
                    <span className="mt-0.5 line-clamp-2 block text-[13px] text-slate-500">{n.mensagem}</span>
                    <span className="mt-1 block text-xs text-slate-400">{tempoRelativo(n.criadoEm)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <Link to="/notificacoes" onClick={() => setAberto(false)} className="block border-t border-slate-100 px-4 py-3 text-center text-sm font-semibold text-brand-700 hover:bg-slate-50">
            Ver todas
          </Link>
        </div>
      )}
    </div>
  );
}
