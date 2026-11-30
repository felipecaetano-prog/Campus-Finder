import { Check, X } from 'lucide-react';
import type { StatusChamado } from '../types';
import { cn } from '../lib/cn';

const ETAPAS: { status: StatusChamado; rotulo: string }[] = [
  { status: 'ABERTO', rotulo: 'Aberto' },
  { status: 'EM_ATENDIMENTO', rotulo: 'Em atendimento' },
  { status: 'AGUARDANDO_RETIRADA', rotulo: 'Para retirar' },
  { status: 'FINALIZADO', rotulo: 'Finalizado' },
];

export function StatusStepper({ status }: { status: StatusChamado }) {
  const incompat = status === 'INCOMPATIVEL';
  const atual = incompat ? 1 : ETAPAS.findIndex((e) => e.status === status);

  return (
    <ol className="flex items-start" aria-label="Andamento do chamado">
      {ETAPAS.map((e, i) => {
        const feito = i < atual || status === 'FINALIZADO';
        const corrente = i === atual && status !== 'FINALIZADO';
        const falhou = incompat && i === 1;
        return (
          <li key={e.status} className="flex flex-1 flex-col items-center text-center" aria-current={corrente ? 'step' : undefined}>
            <div className="flex w-full items-center">
              <span className={cn('h-0.5 flex-1', i === 0 ? 'bg-transparent' : i <= atual ? 'bg-brand-500' : 'bg-slate-200')} />
              <span
                className={cn(
                  'grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold ring-4 ring-white transition',
                  falhou ? 'bg-rose-500 text-white' : feito ? 'bg-brand-600 text-white' : corrente ? 'bg-brand-100 text-brand-800 ring-brand-50' : 'bg-slate-100 text-slate-400',
                )}
              >
                {falhou ? <X className="size-4" /> : feito ? <Check className="size-4" /> : i + 1}
              </span>
              <span className={cn('h-0.5 flex-1', i === ETAPAS.length - 1 ? 'bg-transparent' : i < atual ? 'bg-brand-500' : 'bg-slate-200')} />
            </div>
            <span className={cn('mt-2 text-[11px] font-semibold sm:text-xs', corrente || falhou ? 'text-slate-900' : 'text-slate-500')}>
              {falhou ? 'Incompatível' : e.rotulo}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
