import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router';
import { LoaderCircle } from 'lucide-react';
import { cn } from '../../lib/cn';

type Variante = 'primario' | 'secundario' | 'fantasma' | 'perigo' | 'perigoSuave' | 'sucesso';
type Tamanho = 'sm' | 'md' | 'lg';

const VARIANTES: Record<Variante, string> = {
  primario: 'bg-brand-600 text-white shadow-sm shadow-brand-900/15 hover:bg-brand-700 focus-visible:ring-brand-200',
  secundario: 'bg-white text-slate-700 ring-1 ring-inset ring-slate-200 hover:bg-slate-50 hover:ring-slate-300 focus-visible:ring-slate-200',
  fantasma: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:ring-slate-200',
  perigo: 'bg-rose-600 text-white hover:bg-rose-700 focus-visible:ring-rose-200',
  perigoSuave: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200 hover:bg-rose-100 focus-visible:ring-rose-200',
  sucesso: 'bg-emerald-600 text-white shadow-sm hover:bg-emerald-700 focus-visible:ring-emerald-200',
};

const TAMANHOS: Record<Tamanho, string> = {
  sm: 'h-9 px-3 text-sm rounded-lg',
  md: 'h-11 px-4 text-sm rounded-xl',
  lg: 'h-12 px-5 text-[15px] rounded-xl',
};

export function classesBotao(variante: Variante = 'primario', tamanho: Tamanho = 'md', larguraTotal = false) {
  return cn(
    'inline-flex items-center justify-center gap-2 font-semibold whitespace-nowrap transition select-none',
    'focus-visible:outline-none focus-visible:ring-4 active:scale-[.98]',
    'disabled:pointer-events-none disabled:opacity-50',
    VARIANTES[variante],
    TAMANHOS[tamanho],
    larguraTotal && 'w-full',
  );
}

interface BotaoProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante;
  tamanho?: Tamanho;
  carregando?: boolean;
  icone?: ReactNode;
  larguraTotal?: boolean;
}

export function Botao({
  variante,
  tamanho,
  carregando,
  icone,
  larguraTotal,
  className,
  children,
  disabled,
  type = 'button',
  ...rest
}: BotaoProps) {
  return (
    <button
      type={type}
      className={cn(classesBotao(variante, tamanho, larguraTotal), className)}
      disabled={disabled || carregando}
      aria-busy={carregando || undefined}
      {...rest}
    >
      {carregando ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : icone}
      {children}
    </button>
  );
}

interface LinkBotaoProps extends LinkProps {
  variante?: Variante;
  tamanho?: Tamanho;
  icone?: ReactNode;
  larguraTotal?: boolean;
}

export function LinkBotao({ variante, tamanho, icone, larguraTotal, className, children, ...rest }: LinkBotaoProps) {
  return (
    <Link className={cn(classesBotao(variante, tamanho, larguraTotal), className)} {...rest}>
      {icone}
      {children}
    </Link>
  );
}
