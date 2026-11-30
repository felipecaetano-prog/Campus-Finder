import { useLocation } from 'react-router';
import { AppError } from '../lib/errors';
import { ErroView } from '../components/ui/Layout';

export function Proibido() {
  const loc = useLocation();
  const de = (loc.state as { de?: string } | null)?.de;
  return (
    <ErroView
      erro={new AppError(403, `Seu perfil não tem permissão para acessar ${de ? `“${de}”` : 'esta área'}. Alunos não têm acesso ao catálogo interno nem às telas da secretaria.`)}
    />
  );
}

export function NaoEncontrado() {
  return <ErroView erro={new AppError(404, 'A página que você tentou abrir não existe.')} />;
}
