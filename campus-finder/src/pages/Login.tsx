// RF01 — Tela de login com redirecionamento por perfil.
import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { ArrowRight, Eye, EyeOff, KeyRound, Lock, Mail, PackageSearch, ShieldCheck } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { rotaInicial } from '../services/auth.service';
import { CONTAS_DEMO } from '../data/seed';
import { AppError, mensagemErro } from '../lib/errors';
import { DOMINIO_ALUNO, INSTITUICAO } from '../lib/constants';
import { primeiroNome } from '../lib/format';
import { Botao } from '../components/ui/Button';
import { Campo, Input } from '../components/ui/Form';
import { Alerta } from '../components/ui/Layout';
import { useToast } from '../components/ui/Toast';
import { Logo } from '../components/layout/Logo';
import { cn } from '../lib/cn';

export default function Login() {
  const { usuario, entrar } = useAuth();
  const navegar = useNavigate();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [verSenha, setVerSenha] = useState(false);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [alerta, setAlerta] = useState('');
  const [carregando, setCarregando] = useState(false);

  if (usuario) return <Navigate to={rotaInicial(usuario.perfil)} replace />;

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setAlerta('');
    setErros({});
    setCarregando(true);
    try {
      const u = await entrar(email, senha);
      toast({ tipo: 'sucesso', titulo: `Bem-vindo(a), ${primeiroNome(u.nome)}!` });
      navegar(rotaInicial(u.perfil), { replace: true });
    } catch (err) {
      if (err instanceof AppError && err.campos) setErros(err.campos);
      else {
        setAlerta(mensagemErro(err));
        setSenha('');
      }
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      {/* Painel da marca */}
      <aside className="relative hidden overflow-hidden bg-brand-900 p-12 text-white lg:flex lg:flex-col">
        <div className="pointer-events-none absolute -top-32 -right-32 size-[28rem] rounded-full bg-brand-600/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -left-20 size-[26rem] rounded-full bg-amber-400/15 blur-3xl" />
        <Logo claro />
        <div className="relative mt-auto max-w-md">
          <p className="text-sm font-semibold tracking-wider text-brand-200 uppercase">{INSTITUICAO}</p>
          <h1 className="mt-3 text-4xl leading-[1.1] font-extrabold tracking-tight">Perdeu algo no campus? A gente ajuda a reencontrar.</h1>
          <p className="mt-4 text-[15px] leading-relaxed text-brand-100/80">
            Registre o objeto perdido, abra um chamado e acompanhe tudo pelo celular. A secretaria compara sua descrição com o acervo e avisa quando encontrar.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-brand-50/90">
            <li className="flex items-center gap-3"><PackageSearch className="size-5 text-amber-300" /> Acervo verificado pela secretaria</li>
            <li className="flex items-center gap-3"><ShieldCheck className="size-5 text-amber-300" /> Devolução só com conferência de propriedade</li>
          </ul>
        </div>
      </aside>

      {/* Formulário */}
      <main className="flex flex-col justify-center px-5 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-md animate-entrar">
          <Logo className="mb-10 lg:hidden" />
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">Entrar</h2>
          <p className="mt-1 text-[15px] text-slate-500">Use seu e-mail institucional e sua senha.</p>

          <form onSubmit={enviar} noValidate className="mt-8 space-y-5">
            {alerta && <Alerta tipo="erro" titulo="Não foi possível entrar">{alerta}</Alerta>}

            <Campo id="email" rotulo="E-mail institucional" erro={erros.email}>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-slate-400" />
                <Input
                  id="email"
                  type="email"
                  inputMode="email"
                  autoComplete="username"
                  placeholder={`nome.sobrenome@${DOMINIO_ALUNO}`}
                  value={email}
                  invalido={!!erros.email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10"
                />
              </div>
            </Campo>

            <Campo id="senha" rotulo="Senha" erro={erros.senha}>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-slate-400" />
                <Input
                  id="senha"
                  type={verSenha ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={senha}
                  invalido={!!erros.senha}
                  onChange={(e) => setSenha(e.target.value)}
                  className="pr-11 pl-10"
                />
                <button
                  type="button"
                  onClick={() => setVerSenha((v) => !v)}
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:text-slate-700"
                  aria-label={verSenha ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  {verSenha ? <EyeOff className="size-4.5" /> : <Eye className="size-4.5" />}
                </button>
              </div>
            </Campo>

            <Botao type="submit" tamanho="lg" larguraTotal carregando={carregando} icone={!carregando && <ArrowRight className="size-4.5" />}>
              Entrar
            </Botao>
          </form>

          <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-4">
            <p className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <KeyRound className="size-4 text-amber-500" /> Contas de demonstração
            </p>
            <p className="mt-1 text-[13px] text-slate-500">Toque em uma conta para preencher os campos.</p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {[...CONTAS_DEMO, { perfil: 'Desativada', nome: 'Rafael Moreira', email: 'rafael.moreira@aluno.horizonte.edu.br', senha: 'aluno123' }].map((c) => (
                <li key={c.email}>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail(c.email);
                      setSenha(c.senha);
                      setErros({});
                      setAlerta('');
                    }}
                    className={cn(
                      'w-full rounded-xl border px-3 py-2.5 text-left transition hover:border-brand-300 hover:bg-brand-50/40',
                      email === c.email ? 'border-brand-400 bg-brand-50/60 ring-2 ring-brand-100' : 'border-slate-200',
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-800">{c.nome}</span>
                      <span className={cn('rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase', c.perfil === 'Desativada' ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-500')}>
                        {c.perfil}
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-slate-500">senha: {c.senha}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </main>
    </div>
  );
}
