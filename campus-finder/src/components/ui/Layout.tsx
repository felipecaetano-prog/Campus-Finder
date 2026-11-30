// Peças de layout pequenas: Card, cabeçalho de página, estado vazio, alerta, erro.
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { ChevronLeft, CircleAlert, Info, SearchX, ShieldAlert, TriangleAlert } from 'lucide-react';
import { cn } from '../../lib/cn';
import { AppError } from '../../lib/errors';
import { classesBotao } from './Button';

export function Card({ children, className, as: Tag = 'section' }: { children: ReactNode; className?: string; as?: 'section' | 'div' | 'article' }) {
  return <Tag className={cn('rounded-2xl border border-slate-200/80 bg-white shadow-xs', className)}>{children}</Tag>;
}

export function CardTitulo({ titulo, descricao, icone, acao }: { titulo: string; descricao?: ReactNode; icone?: ReactNode; acao?: ReactNode }) {
  return (
    <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-4">
      {icone && <div className="mt-0.5 text-slate-400">{icone}</div>}
      <div className="min-w-0 flex-1">
        <h2 className="font-bold text-slate-900">{titulo}</h2>
        {descricao && <p className="mt-0.5 text-sm text-slate-500">{descricao}</p>}
      </div>
      {acao}
    </div>
  );
}

interface CabecalhoProps {
  titulo: ReactNode;
  subtitulo?: ReactNode;
  acoes?: ReactNode;
  voltar?: { para: string; rotulo: string };
}

export function CabecalhoPagina({ titulo, subtitulo, acoes, voltar }: CabecalhoProps) {
  return (
    <header className="mb-6 animate-entrar">
      {voltar && (
        <Link to={voltar.para} className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-800">
          <ChevronLeft className="size-4" />
          {voltar.rotulo}
        </Link>
      )}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 md:text-[28px]">{titulo}</h1>
          {subtitulo && <p className="mt-1 text-[15px] text-slate-500">{subtitulo}</p>}
        </div>
        {acoes && <div className="flex shrink-0 flex-wrap gap-2">{acoes}</div>}
      </div>
    </header>
  );
}

export function EstadoVazio({ icone, titulo, descricao, acao, className }: { icone: ReactNode; titulo: string; descricao?: ReactNode; acao?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white/60 px-6 py-12 text-center', className)}>
      <div className="mb-4 grid size-14 place-items-center rounded-2xl bg-slate-100 text-slate-400">{icone}</div>
      <p className="text-base font-bold text-slate-800">{titulo}</p>
      {descricao && <p className="mt-1.5 max-w-sm text-sm text-slate-500">{descricao}</p>}
      {acao && <div className="mt-5">{acao}</div>}
    </div>
  );
}

const ALERTA = {
  erro: { cls: 'border-rose-200 bg-rose-50 text-rose-800', icone: CircleAlert },
  aviso: { cls: 'border-amber-200 bg-amber-50 text-amber-900', icone: TriangleAlert },
  info: { cls: 'border-sky-200 bg-sky-50 text-sky-900', icone: Info },
};

export function Alerta({ tipo = 'info', titulo, children, className }: { tipo?: keyof typeof ALERTA; titulo?: string; children?: ReactNode; className?: string }) {
  const { cls, icone: Icone } = ALERTA[tipo];
  return (
    <div role={tipo === 'erro' ? 'alert' : undefined} className={cn('flex gap-3 rounded-xl border px-4 py-3 text-sm animate-entrar', cls, className)}>
      <Icone className="mt-0.5 size-4.5 shrink-0" aria-hidden />
      <div className="min-w-0">
        {titulo && <p className="font-semibold">{titulo}</p>}
        {children && <div className={cn(titulo && 'mt-0.5', 'opacity-90')}>{children}</div>}
      </div>
    </div>
  );
}

/** Exibe erros de serviço (401/403/404) de forma amigável. */
export function ErroView({ erro, voltarPara = '/' }: { erro: Error; voltarPara?: string }) {
  const status = erro instanceof AppError ? erro.status : 500;
  const proibido = status === 403;
  const Icone = proibido ? ShieldAlert : SearchX;
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center animate-entrar">
      <div className={cn('mb-5 grid size-16 place-items-center rounded-2xl', proibido ? 'bg-rose-50 text-rose-500' : 'bg-slate-100 text-slate-400')}>
        <Icone className="size-8" />
      </div>
      <p className="font-mono text-sm font-semibold text-slate-400">
        {status === 403 ? '403 Forbidden' : status === 404 ? '404 Not Found' : `Erro ${status}`}
      </p>
      <h1 className="mt-1 text-xl font-bold text-slate-900">{proibido ? 'Acesso negado' : 'Não encontramos o que você procurava'}</h1>
      <p className="mt-2 text-sm text-slate-500">{erro.message}</p>
      <Link to={voltarPara} className={cn(classesBotao('secundario'), 'mt-6')}>
        Voltar ao início
      </Link>
    </div>
  );
}

export function Detalhe({ rotulo, children, icone }: { rotulo: string; children: ReactNode; icone?: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-400 uppercase">
        {icone}
        {rotulo}
      </dt>
      <dd className="mt-1 text-[15px] text-slate-800">{children}</dd>
    </div>
  );
}
