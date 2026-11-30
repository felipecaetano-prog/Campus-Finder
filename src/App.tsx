import { HashRouter, Route, Routes, useParams } from 'react-router';
import { AuthProvider, ExigirLogin, ExigirPerfil, RedirecionarInicio } from './auth/AuthContext';
import { ToastProvider } from './components/ui/Toast';
import { AppLayout } from './components/layout/AppLayout';
import Login from './pages/Login';
import { NaoEncontrado, Proibido } from './pages/Erros';
import Notificacoes from './pages/Notificacoes';
import AlunoInicio from './pages/aluno/AlunoInicio';
import NovoObjetoPerdido from './pages/aluno/NovoObjetoPerdido';
import MeusChamados from './pages/aluno/MeusChamados';
import ChamadoAluno from './pages/aluno/ChamadoAluno';
import Painel from './pages/secretaria/Painel';
import Catalogo from './pages/secretaria/Catalogo';
import ObjetoEncontradoForm from './pages/secretaria/ObjetoEncontradoForm';
import FilaChamados from './pages/secretaria/FilaChamados';
import ChamadoDetalhe from './pages/secretaria/ChamadoDetalhe';
import Historico from './pages/secretaria/Historico';
import Usuarios from './pages/admin/Usuarios';

function EditarObjeto() {
  const { id } = useParams();
  return <ObjetoEncontradoForm key={id} />;
}

function DetalheChamado() {
  const { id } = useParams();
  return <ChamadoDetalhe key={id} />;
}

// HashRouter: URLs como /#/aluno funcionam no GitHub Pages sem
// configuração de servidor (não há fallback para index.html lá).
export default function App() {
  return (
    <HashRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route element={<ExigirLogin />}>
              <Route element={<AppLayout />}>
                <Route index element={<RedirecionarInicio />} />
                <Route path="403" element={<Proibido />} />

                <Route element={<ExigirPerfil perfis={['ALUNO']} />}>
                  <Route path="aluno" element={<AlunoInicio />} />
                  <Route path="aluno/objetos/novo" element={<NovoObjetoPerdido />} />
                  <Route path="aluno/chamados" element={<MeusChamados />} />
                  <Route path="aluno/chamados/:id" element={<ChamadoAluno />} />
                  <Route path="notificacoes" element={<Notificacoes />} />
                </Route>

                <Route element={<ExigirPerfil perfis={['FUNCIONARIO', 'ADMIN']} />}>
                  <Route path="secretaria" element={<Painel />} />
                  <Route path="secretaria/catalogo" element={<Catalogo />} />
                  <Route path="secretaria/catalogo/novo" element={<ObjetoEncontradoForm />} />
                  <Route path="secretaria/catalogo/:id/editar" element={<EditarObjeto />} />
                  <Route path="secretaria/chamados" element={<FilaChamados />} />
                  <Route path="secretaria/chamados/:id" element={<DetalheChamado />} />
                  <Route path="secretaria/historico" element={<Historico />} />
                </Route>

                <Route element={<ExigirPerfil perfis={['ADMIN']} />}>
                  <Route path="admin/usuarios" element={<Usuarios />} />
                </Route>

                <Route path="*" element={<NaoEncontrado />} />
              </Route>
            </Route>
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </HashRouter>
  );
}
