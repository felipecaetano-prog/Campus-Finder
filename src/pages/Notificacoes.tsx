// RF11 — Central de notificações (página completa).
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Bell, CheckCheck } from 'lucide-react';
import { useBanco } from '../data/db';
import { marcarComoLida, marcarTodasComoLidas, minhasNotificacoes } from '../services/notificacoes.service';
import { tentar } from '../lib/errors';
import { formatarDataHora, tempoRelativo } from '../lib/format';
import { cn } from '../lib/cn';
import { Botao } from '../components/ui/Button';
import { Card, CabecalhoPagina, ErroView, EstadoVazio } from '../components/ui/Layout';

export default function Notificacoes() {
  useBanco();
  const navegar = useNavigate();
  const [filtro, setFiltro] = useState<'todas' | 'naoLidas'>('todas');
  const r = tentar(minhasNotificacoes);
  if (r.erro) return <ErroView erro={r.erro} />;
  const todas = r.dados;
  const naoLidas = todas.filter((n) => !n.lida).length;
  const lista = filtro === 'todas' ? todas : todas.filter((n) => !n.lida);

  return (
    <div className="mx-auto max-w-3xl">
      <CabecalhoPagina
        titulo="Notificações"
        subtitulo={naoLidas ? `${naoLidas} não lida${naoLidas > 1 ? 's' : ''}` : 'Tudo em dia'}
        acoes={
          naoLidas > 0 && (
            <Botao variante="secundario" tamanho="sm" icone={<CheckCheck className="size-4" />} onClick={() => marcarTodasComoLidas()}>
              Marcar todas como lidas
            </Botao>
          )
        }
      />
      <div className="mb-4 inline-flex rounded-xl bg-slate-100 p-1">
        {(['todas', 'naoLidas'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFiltro(f)}
            className={cn('rounded-lg px-3.5 py-1.5 text-sm font-semibold transition', filtro === f ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800')}
          >
            {f === 'todas' ? 'Todas' : `Não lidas (${naoLidas})`}
          </button>
        ))}
      </div>

      {lista.length === 0 ? (
        <EstadoVazio icone={<Bell className="size-7" />} titulo="Nenhuma notificação" descricao="Avisaremos aqui sempre que a secretaria responder ou mudar o status de um chamado." />
      ) : (
        <Card className="divide-y divide-slate-100 overflow-hidden">
          {lista.map((n) => (
            <button
              key={n.id}
              onClick={() => {
                marcarComoLida(n.id);
                navegar(`/aluno/chamados/${n.chamadoId}`);
              }}
              className={cn('flex w-full gap-3 px-5 py-4 text-left transition hover:bg-slate-50', !n.lida && 'bg-brand-50/40')}
            >
              <span className={cn('mt-1.5 size-2.5 shrink-0 rounded-full', n.lida ? 'bg-slate-200' : 'bg-brand-500')} aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-3">
                  <span className={cn('text-[15px]', n.lida ? 'font-medium text-slate-700' : 'font-bold text-slate-900')}>{n.titulo}</span>
                  <time className="shrink-0 text-xs text-slate-400" title={formatarDataHora(n.criadoEm)}>{tempoRelativo(n.criadoEm)}</time>
                </span>
                <span className="mt-0.5 block text-sm text-slate-500">{n.mensagem}</span>
              </span>
            </button>
          ))}
        </Card>
      )}
    </div>
  );
}
