import { useCallback, useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router';
import {
  ChevronDown,
  CirclePlus,
  History,
  House,
  Inbox,
  LayoutDashboard,
  LogOut,
  MessagesSquare,
  PackageSearch,
  RotateCcw,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { Perfil } from '../../types';
import { useAuth, useUsuario } from '../../auth/AuthContext';
import { restaurarDemonstracao, useBanco } from '../../data/db';
import { contarChamadosPorStatus } from '../../services/chamados.service';
import { INSTITUICAO, ROTULO_PERFIL } from '../../lib/constants';
import { iniciais } from '../../lib/format';
import { cn } from '../../lib/cn';
import { Logo } from './Logo';
import { NotificationBell } from './NotificationBell';
import { useCliqueFora } from './useCliqueFora';
import { useToast } from '../ui/Toast';

interface ItemNav {
  para: string;
  rotulo: string;
  curto?: string;
  icone: LucideIcon;
  fim?: boolean;
  contador?: number;
}

function itensNav(perfil: Perfil, abertos: number): ItemNav[] {
  if (perfil === 'ALUNO') {
    return [
      { para: '/aluno', rotulo: 'Meus objetos', curto: 'Início', icone: House, fim: true },
      { para: '/aluno/objetos/novo', rotulo: 'Registrar perda', curto: 'Registrar', icone: CirclePlus },
      { para: '/aluno/chamados', rotulo: 'Meus chamados', curto: 'Chamados', icone: MessagesSquare },
    ];
  }
  const itens: ItemNav[] = [
    { para: '/secretaria', rotulo: 'Painel', icone: LayoutDashboard, fim: true },
    { para: '/secretaria/chamados', rotulo: 'Chamados', icone: Inbox, contador: abertos },
    { para: '/secretaria/catalogo', rotulo: 'Catálogo interno', curto: 'Catálogo', icone: PackageSearch },
    { para: '/secretaria/historico', rotulo: 'Histórico', icone: History },
  ];
  if (perfil === 'ADMIN') itens.push({ para: '/admin/usuarios', rotulo: 'Usuários', icone: Users });
  return itens;
}

function MenuUsuario() {
  const usuario = useUsuario();
  const { sair } = useAuth();
  const navegar = useNavigate();
  const toast = useToast();
  const [aberto, setAberto] = useState(false);
  const [restaurando, setRestaurando] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const fechar = useCallback(() => setAberto(false), []);
  useCliqueFora(ref, aberto, fechar);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setAberto((v) => !v)}
        className="flex items-center gap-2 rounded-xl py-1 pr-2 pl-1 transition hover:bg-slate-100"
        aria-expanded={aberto}
        aria-label="Menu do usuário"
      >
        <span className="grid size-8 place-items-center rounded-lg bg-brand-100 text-xs font-bold text-brand-800">{iniciais(usuario.nome)}</span>
        <span className="hidden text-left sm:block">
          <span className="block text-sm leading-tight font-semibold text-slate-800">{usuario.nome.split(' ')[0]}</span>
          <span className="block text-xs leading-tight text-slate-500">{ROTULO_PERFIL[usuario.perfil]}</span>
        </span>
        <ChevronDown className="size-4 text-slate-400" />
      </button>
      {aberto && (
        <div className="absolute top-12 right-0 z-40 w-72 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10 animate-entrar">
          <div className="border-b border-slate-100 px-4 py-3.5">
            <p className="font-semibold text-slate-900">{usuario.nome}</p>
            <p className="truncate text-[13px] text-slate-500">{usuario.emailInstitucional}</p>
            <p className="mt-1 text-xs text-slate-400">
              {usuario.perfil === 'ALUNO' ? 'Matrícula' : 'SIAPE'} {usuario.matriculaOuSiape}
            </p>
          </div>
          <button
            disabled={restaurando}
            onClick={async () => {
              setRestaurando(true);
              await restaurarDemonstracao();
              setRestaurando(false);
              setAberto(false);
              toast({ tipo: 'sucesso', titulo: 'Dados de demonstração restaurados' });
            }}
            className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RotateCcw className={cn('size-4 text-slate-400', restaurando && 'animate-spin')} />
            Restaurar dados de demonstração
          </button>
          <button
            onClick={() => {
              sair();
              navegar('/login', { replace: true });
            }}
            className="flex w-full items-center gap-2.5 border-t border-slate-100 px-4 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50"
          >
            <LogOut className="size-4" />
            Sair
          </button>
        </div>
      )}
    </div>
  );
}

export function AppLayout() {
  const usuario = useUsuario();
  useBanco();
  const abertos = usuario.perfil === 'ALUNO' ? 0 : contarChamadosPorStatus().ABERTO;
  const itens = itensNav(usuario.perfil, abertos);

  return (
    <div className="min-h-dvh">
      {/* Barra lateral (desktop) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200/80 bg-white md:flex">
        <div className="flex h-16 items-center px-5">
          <Logo />
        </div>
        <p className="px-5 pb-2 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
          {usuario.perfil === 'ALUNO' ? 'Área do aluno' : 'Secretaria'}
        </p>
        <nav className="flex flex-1 flex-col gap-0.5 px-3">
          {itens.map((i) => (
            <NavLink
              key={i.para}
              to={i.para}
              end={i.fim}
              className={({ isActive }) =>
                cn(
                  'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14.5px] font-semibold transition',
                  isActive ? 'bg-brand-50 text-brand-800' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <i.icone className={cn('size-[18px]', isActive ? 'text-brand-600' : 'text-slate-400 group-hover:text-slate-600')} />
                  <span className="flex-1">{i.rotulo}</span>
                  {!!i.contador && (
                    <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-bold text-sky-700">{i.contador}</span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="m-3 rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-500">
          <p className="font-semibold text-slate-700">{INSTITUICAO}</p>
          <p className="mt-0.5">Protótipo — dados salvos neste navegador.</p>
        </div>
      </aside>

      <div className="md:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200/70 bg-white/85 px-4 backdrop-blur-md md:px-8">
          <Logo className="md:hidden" />
          <div className="ml-auto flex items-center gap-1.5">
            {usuario.perfil === 'ALUNO' && <NotificationBell />}
            <MenuUsuario />
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 pt-6 pb-28 md:px-8 md:pt-8 md:pb-12">
          <Outlet />
        </main>
      </div>

      {/* Navegação inferior (celular) */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 grid border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
        style={{ gridTemplateColumns: `repeat(${itens.length}, minmax(0, 1fr))` }}
      >
        {itens.map((i) => (
          <NavLink
            key={i.para}
            to={i.para}
            end={i.fim}
            className={({ isActive }) =>
              cn('relative flex flex-col items-center gap-1 pt-2.5 pb-2 text-[11px] font-semibold', isActive ? 'text-brand-700' : 'text-slate-500')
            }
          >
            {({ isActive }) => (
              <>
                <span className={cn('grid h-7 w-12 place-items-center rounded-full transition', isActive && 'bg-brand-100')}>
                  <i.icone className="size-5" />
                </span>
                {i.curto ?? i.rotulo}
                {!!i.contador && (
                  <span className="absolute top-1.5 left-1/2 ml-3 grid h-4 min-w-4 place-items-center rounded-full bg-sky-500 px-1 text-[10px] font-bold text-white">
                    {i.contador}
                  </span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
