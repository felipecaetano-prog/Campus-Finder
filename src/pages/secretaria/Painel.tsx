import { Link } from 'react-router';
import { ArrowRight, Clock, Inbox, PackageCheck, PackagePlus, PackageSearch, Undo2 } from 'lucide-react';
import { useBanco } from '../../data/db';
import { useUsuario } from '../../auth/AuthContext';
import { estatisticasPainel } from '../../services/historico.service';
import { listarChamados } from '../../services/chamados.service';
import { listarCatalogo } from '../../services/catalogo.service';
import { tentar } from '../../lib/errors';
import { formatarData, primeiroNome, tempoRelativo } from '../../lib/format';
import { LinkBotao } from '../../components/ui/Button';
import { CategoriaTag, StatusChamadoBadge, StatusObjetoBadge } from '../../components/ui/Badge';
import { Card, CardTitulo, CabecalhoPagina, ErroView } from '../../components/ui/Layout';
import { cn } from '../../lib/cn';

export default function Painel() {
  useBanco();
  const usuario = useUsuario();
  const r = tentar(() => ({
    est: estatisticasPainel(),
    fila: listarChamados()
      .filter((l) => l.chamado.status === 'ABERTO' || l.chamado.status === 'EM_ATENDIMENTO')
      .sort((a, b) => a.chamado.criadoEm.localeCompare(b.chamado.criadoEm))
      .slice(0, 5),
    recentes: listarCatalogo().slice(0, 5),
  }));
  if (r.erro) return <ErroView erro={r.erro} />;
  const { est, fila, recentes } = r.dados;

  const cards = [
    { rotulo: 'Chamados abertos', valor: est.abertos, icone: Inbox, cor: 'bg-sky-50 text-sky-600', para: '/secretaria/chamados?status=ABERTO' },
    { rotulo: 'Em atendimento', valor: est.emAtendimento, icone: Clock, cor: 'bg-amber-50 text-amber-600', para: '/secretaria/chamados?status=EM_ATENDIMENTO' },
    { rotulo: 'Aguardando retirada', valor: est.aguardandoRetirada, icone: PackageCheck, cor: 'bg-violet-50 text-violet-600', para: '/secretaria/chamados?status=AGUARDANDO_RETIRADA' },
    { rotulo: 'Itens no acervo', valor: est.disponiveis, icone: PackageSearch, cor: 'bg-teal-50 text-teal-600', para: '/secretaria/catalogo' },
    { rotulo: 'Devolvidos no mês', valor: est.devolvidosMes, icone: Undo2, cor: 'bg-emerald-50 text-emerald-600', para: '/secretaria/historico' },
  ];

  return (
    <>
      <CabecalhoPagina
        titulo={`Bom trabalho, ${primeiroNome(usuario.nome)}`}
        subtitulo="Resumo dos achados e perdidos do campus."
        acoes={<LinkBotao to="/secretaria/catalogo/novo" icone={<PackagePlus className="size-4.5" />}>Cadastrar objeto encontrado</LinkBotao>}
      />

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        {cards.map((c) => (
          <Link key={c.rotulo} to={c.para} className="group rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs transition hover:border-slate-300 hover:shadow-sm">
            <span className={cn('grid size-9 place-items-center rounded-xl', c.cor)}>
              <c.icone className="size-4.5" />
            </span>
            <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">{c.valor}</p>
            <p className="text-[13px] font-medium text-slate-500">{c.rotulo}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardTitulo
            titulo="Fila de atendimento"
            descricao="Chamados mais antigos primeiro"
            acao={<Link to="/secretaria/chamados" className="text-sm font-semibold text-brand-700 hover:text-brand-800">Ver todos</Link>}
          />
          {fila.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500">Nenhum chamado pendente. 🎉</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {fila.map((l) => (
                <li key={l.chamado.id}>
                  <Link to={`/secretaria/chamados/${l.chamado.id}`} className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-slate-50">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-slate-900">{l.objetoNome}</p>
                      <p className="text-[13px] text-slate-500">
                        <span className="font-mono">{l.chamado.protocolo}</span> · {l.alunoNome} · aberto {tempoRelativo(l.chamado.criadoEm)}
                      </p>
                    </div>
                    <StatusChamadoBadge status={l.chamado.status} tamanho="sm" />
                    <ArrowRight className="size-4 text-slate-300" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardTitulo
            titulo="Recebidos recentemente"
            descricao="Últimos itens entregues na secretaria"
            acao={<Link to="/secretaria/catalogo" className="text-sm font-semibold text-brand-700 hover:text-brand-800">Catálogo</Link>}
          />
          <ul className="divide-y divide-slate-100">
            {recentes.map(({ objeto }) => (
              <li key={objeto.id}>
                <Link to={`/secretaria/catalogo/${objeto.id}/editar`} className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-slate-50">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-slate-900">{objeto.nome}</p>
                    <p className="mt-0.5 flex items-center gap-2 text-[13px] text-slate-500">
                      <CategoriaTag categoria={objeto.categoria} /> {formatarData(objeto.dataRecebimento)}
                    </p>
                  </div>
                  <StatusObjetoBadge status={objeto.status} tamanho="sm" />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
