import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { CircleCheck, CircleX, Info, X } from 'lucide-react';
import { cn } from '../../lib/cn';

type TipoToast = 'sucesso' | 'erro' | 'info';
interface Toast {
  tipo: TipoToast;
  titulo: string;
  descricao?: string;
  duracao?: number;
}
interface ToastInterno extends Toast {
  id: number;
}

const Ctx = createContext<(t: Toast) => void>(() => {});
export const useToast = () => useContext(Ctx);

const ESTILO: Record<TipoToast, { icone: typeof Info; cor: string }> = {
  sucesso: { icone: CircleCheck, cor: 'text-emerald-500' },
  erro: { icone: CircleX, cor: 'text-rose-500' },
  info: { icone: Info, cor: 'text-sky-500' },
};

let seq = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [itens, setItens] = useState<ToastInterno[]>([]);

  const remover = useCallback((id: number) => setItens((p) => p.filter((t) => t.id !== id)), []);

  const mostrar = useCallback(
    (t: Toast) => {
      const id = ++seq;
      setItens((p) => [...p.slice(-3), { ...t, id }]);
      setTimeout(() => remover(id), t.duracao ?? (t.tipo === 'erro' ? 6000 : 4200));
    },
    [remover],
  );

  return (
    <Ctx.Provider value={mostrar}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex flex-col items-center gap-2 px-3 md:top-auto md:bottom-6 md:items-end md:px-6"
      >
        {itens.map((t) => {
          const { icone: Icone, cor } = ESTILO[t.tipo];
          return (
            <div
              key={t.id}
              role={t.tipo === 'erro' ? 'alert' : 'status'}
              className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl bg-slate-900 px-4 py-3.5 text-white shadow-xl shadow-slate-900/20 animate-subir"
            >
              <Icone className={cn('mt-0.5 size-5 shrink-0', cor)} aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{t.titulo}</p>
                {t.descricao && <p className="mt-0.5 text-[13px] text-slate-300">{t.descricao}</p>}
              </div>
              <button onClick={() => remover(t.id)} className="rounded p-0.5 text-slate-400 hover:text-white" aria-label="Fechar aviso">
                <X className="size-4" />
              </button>
            </div>
          );
        })}
      </div>
    </Ctx.Provider>
  );
}
