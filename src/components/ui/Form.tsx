import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { CircleAlert } from 'lucide-react';
import { cn } from '../../lib/cn';

interface CampoProps {
  id: string;
  rotulo: string;
  erro?: string;
  dica?: ReactNode;
  obrigatorio?: boolean;
  children: ReactNode;
  className?: string;
  extra?: ReactNode;
}

export function Campo({ id, rotulo, erro, dica, obrigatorio, children, className, extra }: CampoProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-semibold text-slate-700">
          {rotulo}
          {obrigatorio && (
            <span className="ml-0.5 text-rose-500" aria-hidden>
              *
            </span>
          )}
        </label>
        {extra}
      </div>
      {children}
      {erro ? (
        <p id={`${id}-erro`} className="flex items-start gap-1.5 text-[13px] font-medium text-rose-600 animate-entrar" role="alert">
          <CircleAlert className="mt-px size-3.5 shrink-0" aria-hidden />
          {erro}
        </p>
      ) : dica ? (
        <p id={`${id}-dica`} className="text-[13px] text-slate-500">
          {dica}
        </p>
      ) : null}
    </div>
  );
}

const baseCampo =
  'w-full rounded-xl border bg-white px-3.5 text-[15px] text-slate-900 shadow-xs transition placeholder:text-slate-400 focus:outline-none focus:ring-4 disabled:bg-slate-50 disabled:text-slate-500';

function estado(invalido?: boolean) {
  return invalido
    ? 'border-rose-400 bg-rose-50/30 focus:border-rose-500 focus:ring-rose-100'
    : 'border-slate-200 hover:border-slate-300 focus:border-brand-500 focus:ring-brand-100';
}

type ComInvalido = { invalido?: boolean };

export function Input({ invalido, className, id, ...rest }: InputHTMLAttributes<HTMLInputElement> & ComInvalido) {
  return (
    <input
      id={id}
      aria-invalid={invalido || undefined}
      aria-describedby={invalido ? `${id}-erro` : undefined}
      className={cn(baseCampo, 'h-11', estado(invalido), className)}
      {...rest}
    />
  );
}

export function Select({ invalido, className, id, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & ComInvalido) {
  return (
    <select
      id={id}
      aria-invalid={invalido || undefined}
      aria-describedby={invalido ? `${id}-erro` : undefined}
      className={cn(
        baseCampo,
        'h-11 appearance-none bg-[url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2020%2020%27%20fill%3D%27%2364748b%27%3E%3Cpath%20d%3D%27M5.5%207.5l4.5%204.5%204.5-4.5%27%20stroke%3D%27%2364748b%27%20stroke-width%3D%271.6%27%20fill%3D%27none%27%20stroke-linecap%3D%27round%27/%3E%3C/svg%3E")] bg-[length:18px] bg-[right_12px_center] bg-no-repeat pr-10',
        estado(invalido),
        className,
      )}
      {...rest}
    >
      {children}
    </select>
  );
}

export function Textarea({ invalido, className, id, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & ComInvalido) {
  return (
    <textarea
      id={id}
      aria-invalid={invalido || undefined}
      aria-describedby={invalido ? `${id}-erro` : undefined}
      className={cn(baseCampo, 'min-h-24 resize-y py-2.5 leading-relaxed', estado(invalido), className)}
      {...rest}
    />
  );
}

export function Checkbox({ id, rotulo, descricao, ...rest }: InputHTMLAttributes<HTMLInputElement> & { rotulo: string; descricao?: string }) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 transition hover:border-slate-300 has-[:checked]:border-brand-300 has-[:checked]:bg-brand-50/50">
      <input id={id} type="checkbox" className="mt-0.5 size-4.5 shrink-0 accent-brand-600" {...rest} />
      <span>
        <span className="block text-sm font-semibold text-slate-800">{rotulo}</span>
        {descricao && <span className="mt-0.5 block text-[13px] text-slate-500">{descricao}</span>}
      </span>
    </label>
  );
}

/** Move o foco para o primeiro campo inválido após o envio. */
export function focarPrimeiroErro() {
  requestAnimationFrame(() => {
    const el = document.querySelector<HTMLElement>('[aria-invalid="true"]');
    el?.focus();
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  });
}
