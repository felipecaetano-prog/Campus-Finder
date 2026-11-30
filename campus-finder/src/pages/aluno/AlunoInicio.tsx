// Área do aluno — objetos perdidos registrados + abertura de chamado (RF03).
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ArrowRight, CalendarDays, CirclePlus, ClipboardList, MapPin, PackageCheck, PackageSearch, ShieldCheck } from 'lucide-react';
import { useBanco } from '../../data/db';
import { useUsuario } from '../../auth/AuthContext';
import { listarMeusObjetos, type ObjetoPerdidoComChamado } from '../../services/objetosPerdidos.service';
import { abrirChamado } from '../../services/chamados.service';
import { mensagemErro, tentar } from '../../lib/errors';
import { formatarData, primeiroNome } from '../../lib/format';
import { ROTULO_CATEGORIA } from '../../lib/constants';
import { Botao, LinkBotao } from '../../components/ui/Button';
import { CategoriaTag, StatusChamadoBadge } from '../../components/ui/Badge';
import { Card, CabecalhoPagina, Detalhe, ErroView, EstadoVazio } from '../../components/ui/Layout';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';

export default function AlunoInicio() {
  useBanco();
  const usuario = useUsuario();
  const navegar = useNavigate();
  const toast = useToast();
  const [confirmar, setConfirmar] = useState<ObjetoPerdidoComChamado | null>(null);
  const [abrindo, setAbrindo] = useState(false);

  const r = tentar(listarMeusObjetos);
  if (r.erro) return <ErroView erro={r.erro} />;
  const itens = r.dados;
  const ativos = itens.filter((i) => i.chamado && !['FINALIZADO'].includes(i.chamado.status)).length;
  const prontos = itens.filter((i) => i.chamado?.status === 'AGUARDANDO_RETIRADA');

  function confirmarAbertura() {
    if (!confirmar) return;
    setAbrindo(true);
    try {
      const c = abrirChamado(confirmar.objeto.id);
      toast({ tipo: 'sucesso', titulo: `Chamado ${c.protocolo} aberto`, descricao: 'A secretaria vai analisar sua solicitação.' });
      setConfirmar(null);
      navegar(`/aluno/chamados/${c.id}`);
    } catch (e) {
      toast({ tipo: 'erro', titulo: 'Não foi possível abrir o chamado', descricao: mensagemErro(e) });
    } finally {
      setAbrindo(false);
    }
  }

  return (
    <>
      <CabecalhoPagina
        titulo={`Olá, ${primeiroNome(usuario.nome)}`}
        subtitulo="Acompanhe os objetos que você registrou como perdidos."
        acoes={
          <LinkBotao to="/aluno/objetos/novo" icone={<CirclePlus className="size-4.5" />} larguraTotal className="sm:w-auto">
            Registrar objeto perdido
          </LinkBotao>
        }
      />

      {prontos.map((p) => (
        <Link
          key={p.chamado!.id}
          to={`/aluno/chamados/${p.chamado!.id}`}
          className="mb-4 flex items-center gap-4 rounded-2xl border border-violet-200 bg-gradient-to-r from-violet-50 to-white p-4 transition hover:border-violet-300 animate-entrar"
        >
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-violet-600 text-white">
            <PackageCheck className="size-5.5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-bold text-violet-900">Seu objeto foi localizado!</span>
            <span className="block text-sm text-violet-800/80">
              {p.objeto.nome} — retire na secretaria com documento. Protocolo {p.chamado!.protocolo}.
            </span>
          </span>
          <ArrowRight className="size-5 shrink-0 text-violet-500" />
        </Link>
      ))}

      <div className="mb-6 grid grid-cols-3 gap-3">
        {[
          { rotulo: 'Registrados', valor: itens.length },
          { rotulo: 'Chamados ativos', valor: ativos },
          { rotulo: 'Para retirar', valor: prontos.length },
        ].map((s) => (
          <Card key={s.rotulo} as="div" className="px-4 py-3.5">
            <p className="text-2xl font-extrabold text-slate-900">{s.valor}</p>
            <p className="text-xs font-medium text-slate-500">{s.rotulo}</p>
          </Card>
        ))}
      </div>

      {itens.length === 0 ? (
        <EstadoVazio
          icone={<PackageSearch className="size-7" />}
          titulo="Nenhum objeto registrado"
          descricao="Perdeu algo no campus? Registre o objeto com o máximo de detalhes e abra um chamado para a secretaria."
          acao={<LinkBotao to="/aluno/objetos/novo" icone={<CirclePlus className="size-4.5" />}>Registrar objeto perdido</LinkBotao>}
        />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {itens.map((item) => (
            <li key={item.objeto.id}>
              <Card as="article" className="flex h-full flex-col p-5 animate-entrar">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-bold text-slate-900">{item.objeto.nome}</h2>
                    <div className="mt-1.5">
                      <CategoriaTag categoria={item.objeto.categoria} />
                    </div>
                  </div>
                  {item.chamado && <StatusChamadoBadge status={item.chamado.status} />}
                </div>
                <p className="mt-3 line-clamp-2 text-sm text-slate-600">{item.objeto.descricaoDetalhada}</p>
                <dl className="mt-4 grid grid-cols-2 gap-3">
                  <Detalhe rotulo="Local" icone={<MapPin className="size-3" />}>
                    <span className="text-sm">{item.objeto.localPerda}</span>
                  </Detalhe>
                  <Detalhe rotulo="Perdido em" icone={<CalendarDays className="size-3" />}>
                    <span className="text-sm">≈ {formatarData(item.objeto.dataAproximadaPerda)}</span>
                  </Detalhe>
                </dl>
                <div className="mt-auto pt-4">
                  {item.chamado ? (
                    <LinkBotao to={`/aluno/chamados/${item.chamado.id}`} variante="secundario" larguraTotal icone={<ClipboardList className="size-4" />}>
                      Ver chamado <span className="font-mono text-xs text-slate-500">{item.chamado.protocolo}</span>
                    </LinkBotao>
                  ) : (
                    <Botao larguraTotal onClick={() => setConfirmar(item)} icone={<ArrowRight className="size-4" />}>
                      Abrir chamado na secretaria
                    </Botao>
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <Card as="div" className="mt-8 flex gap-3 border-brand-100 bg-brand-50/50 p-4 text-sm text-brand-900">
        <ShieldCheck className="mt-0.5 size-5 shrink-0 text-brand-600" />
        <p>
          Por segurança, o catálogo de objetos encontrados não fica visível para alunos. A secretaria compara a sua descrição com o acervo e avisa você por aqui quando encontrar algo compatível.
        </p>
      </Card>

      <Modal
        aberto={!!confirmar}
        aoFechar={() => setConfirmar(null)}
        titulo="Abrir chamado"
        descricao="Confira os dados. Um número de protocolo será gerado para acompanhamento."
        rodape={
          <>
            <Botao variante="secundario" onClick={() => setConfirmar(null)}>Cancelar</Botao>
            <Botao onClick={confirmarAbertura} carregando={abrindo}>Confirmar abertura</Botao>
          </>
        }
      >
        {confirmar && (
          <dl className="grid gap-4 sm:grid-cols-2">
            <Detalhe rotulo="Objeto">{confirmar.objeto.nome}</Detalhe>
            <Detalhe rotulo="Categoria">{ROTULO_CATEGORIA[confirmar.objeto.categoria]}</Detalhe>
            <Detalhe rotulo="Local da perda">{confirmar.objeto.localPerda}</Detalhe>
            <Detalhe rotulo="Data aproximada">{formatarData(confirmar.objeto.dataAproximadaPerda)}</Detalhe>
            <div className="sm:col-span-2">
              <Detalhe rotulo="Descrição">{confirmar.objeto.descricaoDetalhada}</Detalhe>
            </div>
          </dl>
        )}
      </Modal>
    </>
  );
}
