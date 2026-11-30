import type { Categoria, Perfil, StatusChamado, StatusObjetoEncontrado } from '../../types';
import { ROTULO_CATEGORIA, ROTULO_PERFIL, STATUS_CHAMADO, STATUS_OBJETO } from '../../lib/constants';
import { cn } from '../../lib/cn';

function Pilula({ classe, ponto, children, tamanho = 'md' }: { classe: string; ponto?: string; children: React.ReactNode; tamanho?: 'sm' | 'md' }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full font-semibold whitespace-nowrap ring-1 ring-inset',
        tamanho === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs',
        classe,
      )}
    >
      {ponto && <span className={cn('size-1.5 rounded-full', ponto)} aria-hidden />}
      {children}
    </span>
  );
}

export function StatusChamadoBadge({ status, tamanho }: { status: StatusChamado; tamanho?: 'sm' | 'md' }) {
  const m = STATUS_CHAMADO[status];
  return (
    <Pilula classe={m.classe} ponto={m.ponto} tamanho={tamanho}>
      {m.rotulo}
    </Pilula>
  );
}

export function StatusObjetoBadge({ status, tamanho }: { status: StatusObjetoEncontrado; tamanho?: 'sm' | 'md' }) {
  const m = STATUS_OBJETO[status];
  return (
    <Pilula classe={m.classe} ponto={m.ponto} tamanho={tamanho}>
      {m.rotulo}
    </Pilula>
  );
}

const COR_PERFIL: Record<Perfil, string> = {
  ALUNO: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  FUNCIONARIO: 'bg-brand-50 text-brand-700 ring-brand-600/20',
  ADMIN: 'bg-slate-900 text-white ring-slate-900',
};

export function PerfilBadge({ perfil }: { perfil: Perfil }) {
  return <Pilula classe={COR_PERFIL[perfil]} tamanho="sm">{ROTULO_PERFIL[perfil]}</Pilula>;
}

export function CategoriaTag({ categoria }: { categoria: Categoria }) {
  return (
    <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
      {ROTULO_CATEGORIA[categoria]}
    </span>
  );
}
