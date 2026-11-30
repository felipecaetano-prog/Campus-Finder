import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import type { Perfil, Usuario } from '../types';
import { useBanco } from '../data/db';
import * as auth from '../services/auth.service';

interface AuthCtx {
  usuario: Usuario | null;
  entrar: (email: string, senha: string) => Promise<Usuario>;
  sair: () => void;
}

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [sessaoId, setSessaoId] = useState<string | null>(() => auth.lerSessaoId());
  const db = useBanco();
  // Se o admin desativar a conta, a sessão cai na próxima renderização.
  const usuario = useMemo(
    () => (sessaoId ? (db.usuarios.find((u) => u.id === sessaoId && u.ativo) ?? null) : null),
    [db, sessaoId],
  );

  const entrar = useCallback(async (email: string, senha: string) => {
    const u = await auth.login(email, senha);
    setSessaoId(u.id);
    return u;
  }, []);

  const sair = useCallback(() => {
    auth.logout();
    setSessaoId(null);
  }, []);

  return <Ctx.Provider value={{ usuario, entrar, sair }}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth fora do AuthProvider');
  return c;
}

/** Usuário logado garantido (usar só dentro de rotas protegidas). */
export function useUsuario(): Usuario {
  const { usuario } = useAuth();
  if (!usuario) throw new Error('Sem sessão');
  return usuario;
}

// ------------------------------------------------ proteção de rotas (front)

export function ExigirLogin() {
  const { usuario } = useAuth();
  const loc = useLocation();
  if (!usuario) return <Navigate to="/login" replace state={{ de: loc.pathname }} />;
  return <Outlet />;
}

export function ExigirPerfil({ perfis }: { perfis: Perfil[] }) {
  const { usuario } = useAuth();
  const loc = useLocation();
  if (!usuario) return <Navigate to="/login" replace />;
  if (!perfis.includes(usuario.perfil)) return <Navigate to="/403" replace state={{ de: loc.pathname }} />;
  return <Outlet />;
}

export function RedirecionarInicio() {
  const { usuario } = useAuth();
  return <Navigate to={usuario ? auth.rotaInicial(usuario.perfil) : '/login'} replace />;
}
