// RF04 — Detalhe do chamado na visão do aluno (status + histórico de mensagens).
import { useEffect } from 'react';
import { useParams } from 'react-router';
import { CalendarDays, Clock, MapPin, PackageCheck, Tag } from 'lucide-react';
import { useBanco } from '../../data/db';
import { enviarMensagem, obterChamadoAluno } from '../../services/chamados.service';
import { marcarTodasComoLidas } from '../../services/notificacoes.service';
import { tentar } from '../../lib/errors';
import { formatarData, formatarDataHora } from '../../lib/format';
import { ROTULO_CATEGORIA, STATUS_CHAMADO } from '../../lib/constants';
import { StatusChamadoBadge } from '../../components/ui/Badge';
import { Card, CardTitulo, CabecalhoPagina, Detalhe, ErroView } from '../../components/ui/Layout';
import { StatusStepper } from '../../components/StatusStepper';
import { MessageThread } from '../../components/MessageThread';
import { cn } from '../../lib/cn';

export default function ChamadoAluno() {
  const { id = '' } = useParams();
  const db = useBanco();
  const r = tentar(() => obterChamadoAluno(id));
  const naoLidas = db.notificacoes.filter((n) => n.chamadoId === id && !n.lida).length;

  // Abrir o chamado marca as notificações dele como lidas.
  useEffect(() => {
    if (!r.erro && naoLidas > 0) marcarTodasComoLidas(id);
  }, [id, naoLidas, r.erro]);

  if (r.erro) return <ErroView erro={r.erro} voltarPara="/aluno/chamados" />;
  const { chamado, objetoPerdido, mensagens, retirada } = r.dados;
  const meta = STATUS_CHAMADO[chamado.status];

  return (
    <>
      <CabecalhoPagina
        voltar={{ para: '/aluno/chamados', rotulo: 'Meus chamados' }}
        titulo={objetoPerdido.nome}
        subtitulo={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-mono text-sm font-semibold text-slate-600">{chamado.protocolo}</span>
            <span className="text-sm">Aberto em {formatarDataHora(chamado.criadoEm)}</span>
          </span>
        }
        acoes={<StatusChamadoBadge status={chamado.status} />}
      />

      <Card className="mb-5 p-5">
        <StatusStepper status={chamado.status} />
        <div
          className={cn(
            'mt-5 flex gap-3 rounded-xl px-4 py-3 text-sm',
            chamado.status === 'AGUARDANDO_RETIRADA' ? 'bg-violet-50 text-violet-900' : chamado.status === 'INCOMPATIVEL' ? 'bg-rose-50 text-rose-900' : 'bg-slate-50 text-slate-700',
          )}
        >
          {chamado.status === 'AGUARDANDO_RETIRADA' ? <PackageCheck className="size-5 shrink-0 text-violet-600" /> : <Clock className="size-5 shrink-0 text-slate-400" />}
          <p>
            {retirada
              ? `Objeto retirado por ${retirada.nomeRecebedor} em ${formatarDataHora(retirada.dataHoraEntrega)}.`
              : chamado.status === 'AGUARDANDO_RETIRADA'
                ? 'Encontramos um objeto compatível! Vá à secretaria acadêmica (Bloco A, térreo), de segunda a sexta, das 8h às 20h, com documento com foto ou matrícula. Informe o protocolo.'
                : meta.descricaoAluno}
          </p>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <Card className="order-2 self-start overflow-hidden lg:order-1">
          <CardTitulo titulo="Conversa com a secretaria" descricao="Responda às perguntas para ajudar a confirmar a propriedade." />
          <MessageThread
            visao="aluno"
            mensagens={mensagens}
            aoEnviar={(t) => enviarMensagem(chamado.id, t)}
            bloqueado={chamado.status === 'FINALIZADO' ? 'Chamado finalizado. Não é possível enviar novas mensagens.' : undefined}
            placeholder="Escreva para a secretaria…"
          />
        </Card>

        <Card className="order-1 h-fit lg:order-2">
          <CardTitulo titulo="O que você informou" />
          <dl className="space-y-4 p-5">
            <Detalhe rotulo="Categoria" icone={<Tag className="size-3" />}>{ROTULO_CATEGORIA[objetoPerdido.categoria]}</Detalhe>
            <Detalhe rotulo="Local da perda" icone={<MapPin className="size-3" />}>{objetoPerdido.localPerda}</Detalhe>
            <Detalhe rotulo="Data aproximada" icone={<CalendarDays className="size-3" />}>{formatarData(objetoPerdido.dataAproximadaPerda)}</Detalhe>
            <Detalhe rotulo="Descrição">
              <span className="text-sm leading-relaxed whitespace-pre-wrap text-slate-700">{objetoPerdido.descricaoDetalhada}</span>
            </Detalhe>
          </dl>
        </Card>
      </div>
    </>
  );
}
