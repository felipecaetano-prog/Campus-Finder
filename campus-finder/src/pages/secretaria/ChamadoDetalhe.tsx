// RF08, RF09, RF10 — Atendimento do chamado: conversa, status,
// verificação de propriedade lado a lado e registro de retirada.
import { useState } from 'react';
import { useParams } from 'react-router';
import {
  Ban,
  CalendarDays,
  Check,
  CircleCheck,
  CircleX,
  ClipboardList,
  Link2,
  MapPin,
  PackageCheck,
  Search,
  Sparkles,
  Undo2,
  UserRound,
} from 'lucide-react';
import type { Categoria, ObjetoEncontrado, StatusChamado } from '../../types';
import { useBanco } from '../../data/db';
import {
  alterarStatus,
  confirmarCorrespondencia,
  encerrarComoIncompativel,
  enviarMensagem,
  obterChamadoEquipe,
  registrarIncompatibilidade,
  registrarRetirada,
  type ChamadoDetalheEquipe,
} from '../../services/chamados.service';
import { sugerirParaChamado, type Sugestao } from '../../services/catalogo.service';
import { AppError, mensagemErro, tentar } from '../../lib/errors';
import { CATEGORIAS, ROTULO_CATEGORIA, STATUS_CHAMADO, transicoesManuais } from '../../lib/constants';
import { formatarData, formatarDataHora, formatarHora } from '../../lib/format';
import { validarRetirada, temErros, type Erros } from '../../lib/validation';
import { cn } from '../../lib/cn';
import { Botao } from '../../components/ui/Button';
import { CategoriaTag, StatusChamadoBadge, StatusObjetoBadge } from '../../components/ui/Badge';
import { Campo, Checkbox, Input, Select, Textarea } from '../../components/ui/Form';
import { Alerta, Card, CardTitulo, CabecalhoPagina, Detalhe, ErroView } from '../../components/ui/Layout';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';
import { MessageThread } from '../../components/MessageThread';

const NIVEL = {
  alta: { rotulo: 'Alta semelhança', cls: 'bg-emerald-50 text-emerald-700' },
  media: { rotulo: 'Média semelhança', cls: 'bg-amber-50 text-amber-700' },
  baixa: { rotulo: 'Baixa semelhança', cls: 'bg-slate-100 text-slate-500' },
};

export default function ChamadoDetalhe() {
  const { id = '' } = useParams();
  useBanco();
  const toast = useToast();

  const [busca, setBusca] = useState('');
  const [categoria, setCategoria] = useState<Categoria | ''>('');
  const [paraConfirmar, setParaConfirmar] = useState<ObjetoEncontrado | null>(null);
  const [paraRejeitar, setParaRejeitar] = useState<ObjetoEncontrado | null>(null);
  const [modalEncerrar, setModalEncerrar] = useState(false);
  const [modalRetirada, setModalRetirada] = useState(false);

  const r = tentar(() => obterChamadoEquipe(id));
  if (r.erro) return <ErroView erro={r.erro} voltarPara="/secretaria/chamados" />;
  const vm = r.dados;
  const { chamado, aluno, objetoPerdido, objetoVinculado } = vm;
  const podeVincular = chamado.status === 'ABERTO' || chamado.status === 'EM_ATENDIMENTO';
  const sugestoes = objetoVinculado ? [] : sugerirParaChamado(chamado.id, { texto: busca, categoria });

  const executar = (fn: () => void, sucesso: string, descricao?: string) => {
    try {
      fn();
      toast({ tipo: 'sucesso', titulo: sucesso, descricao });
      return true;
    } catch (e) {
      toast({ tipo: 'erro', titulo: 'Ação não permitida', descricao: mensagemErro(e) });
      return false;
    }
  };

  return (
    <>
      <CabecalhoPagina
        voltar={{ para: '/secretaria/chamados', rotulo: 'Chamados' }}
        titulo={
          <span className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-xl md:text-2xl">{chamado.protocolo}</span>
            <StatusChamadoBadge status={chamado.status} />
          </span>
        }
        subtitulo={`${objetoPerdido.nome} · aberto em ${formatarDataHora(chamado.criadoEm)}`}
        acoes={
          <>
            {chamado.status === 'AGUARDANDO_RETIRADA' && (
              <Botao variante="sucesso" icone={<PackageCheck className="size-4.5" />} onClick={() => setModalRetirada(true)}>
                Registrar Retirada
              </Botao>
            )}
            {podeVincular && (
              <Botao variante="perigoSuave" icone={<Ban className="size-4" />} onClick={() => setModalEncerrar(true)}>
                Nenhum item compatível
              </Botao>
            )}
          </>
        }
      />

      {/* ---------- Comparação lado a lado (RF09) ---------- */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="h-fit">
          <CardTitulo
            titulo="Descrição fornecida pelo aluno"
            icone={<UserRound className="size-5" />}
            descricao={`${aluno.nome} · matrícula ${aluno.matricula}`}
          />
          <dl className="grid gap-4 p-5 sm:grid-cols-2">
            <Detalhe rotulo="Objeto">{objetoPerdido.nome}</Detalhe>
            <Detalhe rotulo="Categoria"><CategoriaTag categoria={objetoPerdido.categoria} /></Detalhe>
            <Detalhe rotulo="Local da perda" icone={<MapPin className="size-3" />}>{objetoPerdido.localPerda}</Detalhe>
            <Detalhe rotulo="Data aproximada" icone={<CalendarDays className="size-3" />}>{formatarData(objetoPerdido.dataAproximadaPerda)}</Detalhe>
            <div className="sm:col-span-2">
              <Detalhe rotulo="Descrição detalhada">
                <span className="block rounded-xl bg-slate-50 px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap text-slate-700">{objetoPerdido.descricaoDetalhada}</span>
              </Detalhe>
            </div>
          </dl>
        </Card>

        <Card className="flex flex-col">
          {objetoVinculado ? (
            <ObjetoVinculado vm={vm} aoRetirar={() => setModalRetirada(true)} aoDesfazer={() => executar(() => alterarStatus(chamado.id, 'EM_ATENDIMENTO'), 'Correspondência desfeita', 'O objeto voltou a ficar disponível no catálogo.')} />
          ) : (
            <>
              <CardTitulo titulo="Busca rápida no catálogo interno" icone={<Search className="size-5" />} descricao="Itens disponíveis, ordenados por semelhança com a descrição do aluno." />
              <div className="flex gap-2 border-b border-slate-100 p-4">
                <label htmlFor="busca-rapida" className="sr-only">Buscar no catálogo</label>
                <Input id="busca-rapida" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Filtrar por termo…" className="h-10" />
                <label htmlFor="cat-rapida" className="sr-only">Categoria</label>
                <Select id="cat-rapida" value={categoria} onChange={(e) => setCategoria(e.target.value as Categoria | '')} className="h-10 w-40 shrink-0 sm:w-48">
                  <option value="">Todas categorias</option>
                  {CATEGORIAS.map((c) => <option key={c.valor} value={c.valor}>{c.rotulo}</option>)}
                </Select>
              </div>
              {!podeVincular && (
                <Alerta tipo="aviso" className="m-4 mb-0">
                  {chamado.status === 'INCOMPATIVEL' ? 'Chamado marcado como incompatível. Reabra-o (Em atendimento) para vincular um item.' : 'Este chamado não aceita mais vinculação.'}
                </Alerta>
              )}
              <ul className="max-h-[480px] flex-1 divide-y divide-slate-100 overflow-y-auto">
                {sugestoes.length === 0 && <li className="px-5 py-10 text-center text-sm text-slate-500">Nenhum item disponível com esses filtros.</li>}
                {sugestoes.map((s) => (
                  <ItemSugestao key={s.objeto.id} s={s} podeVincular={podeVincular} aoConfirmar={() => setParaConfirmar(s.objeto)} aoRejeitar={() => setParaRejeitar(s.objeto)} />
                ))}
              </ul>
            </>
          )}
        </Card>
      </div>

      {/* ---------- Conversa + status ---------- */}
      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_360px]">
        <Card className="self-start overflow-hidden">
          <CardTitulo titulo="Conversa com o aluno" descricao="Cada resposta notifica o aluno automaticamente." />
          <MessageThread
            visao="equipe"
            mensagens={vm.mensagens}
            aoEnviar={(t) => enviarMensagem(chamado.id, t)}
            bloqueado={chamado.status === 'FINALIZADO' ? 'Chamado finalizado.' : undefined}
            placeholder="Responder ao aluno… (Ctrl+Enter envia)"
          />
        </Card>

        <div className="space-y-5">
          <PainelStatus key={chamado.status} status={chamado.status} aoAplicar={(para, msg) => alterarStatus(chamado.id, para, msg)} />
          <Card>
            <CardTitulo titulo="Verificações de propriedade" icone={<ClipboardList className="size-5" />} />
            {vm.verificacoes.length === 0 ? (
              <p className="px-5 py-6 text-sm text-slate-500">Nenhuma comparação registrada ainda.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {vm.verificacoes.map((v) => (
                  <li key={v.id} className="flex gap-3 px-5 py-3.5">
                    {v.resultado === 'COMPATIVEL' ? <CircleCheck className="mt-0.5 size-4.5 shrink-0 text-emerald-500" /> : <CircleX className="mt-0.5 size-4.5 shrink-0 text-rose-500" />}
                    <div className="min-w-0 text-sm">
                      <p className="font-semibold text-slate-800">{v.objetoNome}</p>
                      {v.observacao && <p className="text-slate-600">{v.observacao}</p>}
                      <p className="mt-0.5 text-xs text-slate-400">{v.resultado === 'COMPATIVEL' ? 'Compatível' : 'Incompatível'} · {v.funcionarioNome} · {formatarDataHora(v.criadoEm)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      {/* ---------- Modais ---------- */}
      <ModalConfirmar
        perdido={objetoPerdido}
        encontrado={paraConfirmar}
        aoFechar={() => setParaConfirmar(null)}
        aoConfirmar={(obs) => {
          if (executar(() => confirmarCorrespondencia(chamado.id, paraConfirmar!.id, obs), 'Correspondência confirmada', 'Chamado em “Aguardando retirada”. O aluno foi notificado.')) setParaConfirmar(null);
        }}
      />
      <ModalRejeitar
        objeto={paraRejeitar}
        aoFechar={() => setParaRejeitar(null)}
        aoSalvar={(obs) => registrarIncompatibilidade(chamado.id, paraRejeitar!.id, obs)}
        aoConcluir={() => {
          setParaRejeitar(null);
          toast({ tipo: 'sucesso', titulo: 'Incompatibilidade registrada', descricao: 'Este item não poderá ser vinculado a este chamado.' });
        }}
      />
      <ModalEncerrar
        aberto={modalEncerrar}
        nomeAluno={aluno.nome}
        aoFechar={() => setModalEncerrar(false)}
        aoSalvar={(m) => encerrarComoIncompativel(chamado.id, m)}
        aoConcluir={() => {
          setModalEncerrar(false);
          toast({ tipo: 'sucesso', titulo: 'Chamado marcado como incompatível', descricao: 'O aluno foi notificado.' });
        }}
      />
      <ModalRetirada
        aberto={modalRetirada}
        vm={vm}
        aoFechar={() => setModalRetirada(false)}
        aoConcluir={(hora) => {
          setModalRetirada(false);
          toast({ tipo: 'sucesso', titulo: `Retirada registrada às ${hora}`, descricao: 'Objeto devolvido e chamado finalizado.' });
        }}
      />
    </>
  );
}

// ------------------------------------------------------------------ peças

function ItemSugestao({ s, podeVincular, aoConfirmar, aoRejeitar }: { s: Sugestao; podeVincular: boolean; aoConfirmar: () => void; aoRejeitar: () => void }) {
  const rejeitado = s.verificacao === 'INCOMPATIVEL';
  return (
    <li className={cn('px-5 py-4', rejeitado && 'bg-slate-50/80')}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={cn('font-semibold', rejeitado ? 'text-slate-500 line-through decoration-slate-300' : 'text-slate-900')}>{s.objeto.nome}</p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <CategoriaTag categoria={s.objeto.categoria} />
            {rejeitado ? (
              <span className="rounded-md bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-600">Marcado incompatível</span>
            ) : (
              <span className={cn('inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold', NIVEL[s.nivel].cls)}>
                {s.nivel === 'alta' && <Sparkles className="size-3" />} {NIVEL[s.nivel].rotulo}
              </span>
            )}
          </div>
        </div>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.objeto.descricaoDetalhada}</p>
      <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1"><MapPin className="size-3" />{s.objeto.localEncontrado}</span>
        <span className="inline-flex items-center gap-1"><CalendarDays className="size-3" />Recebido {formatarData(s.objeto.dataRecebimento)}</span>
      </p>
      {podeVincular && !rejeitado && (
        <div className="mt-3 flex gap-2">
          <Botao tamanho="sm" icone={<Link2 className="size-4" />} onClick={aoConfirmar}>Confirmar Correspondência</Botao>
          <Botao tamanho="sm" variante="secundario" icone={<CircleX className="size-4" />} onClick={aoRejeitar}>Incompatível</Botao>
        </div>
      )}
    </li>
  );
}

function ObjetoVinculado({ vm, aoRetirar, aoDesfazer }: { vm: ChamadoDetalheEquipe; aoRetirar: () => void; aoDesfazer: () => void }) {
  const o = vm.objetoVinculado!;
  const r = vm.retirada;
  return (
    <>
      <CardTitulo
        titulo={r ? 'Objeto devolvido' : 'Correspondência confirmada'}
        icone={<PackageCheck className={cn('size-5', r ? 'text-emerald-500' : 'text-violet-500')} />}
        descricao="Item do catálogo vinculado a este chamado"
        acao={<StatusObjetoBadge status={o.status} tamanho="sm" />}
      />
      <dl className="grid gap-4 p-5 sm:grid-cols-2">
        <Detalhe rotulo="Objeto">{o.nome}</Detalhe>
        <Detalhe rotulo="Categoria"><CategoriaTag categoria={o.categoria} /></Detalhe>
        <Detalhe rotulo="Local encontrado" icone={<MapPin className="size-3" />}>{o.localEncontrado}</Detalhe>
        <Detalhe rotulo="Recebido em" icone={<CalendarDays className="size-3" />}>{formatarData(o.dataRecebimento)}</Detalhe>
        <div className="sm:col-span-2">
          <Detalhe rotulo="Descrição">
            <span className="block rounded-xl bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-700">{o.descricaoDetalhada}</span>
          </Detalhe>
        </div>
      </dl>
      {r ? (
        <div className="m-5 mt-0 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
          <p className="text-xs font-bold tracking-wide text-emerald-700 uppercase">Recibo de retirada</p>
          <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
            <Detalhe rotulo="Retirado por">{r.nomeRecebedor}</Detalhe>
            <Detalhe rotulo="Documento / matrícula">{r.documentoOuMatriculaRecebedor}</Detalhe>
            <Detalhe rotulo="Data e hora">{formatarDataHora(r.dataHoraEntrega)}</Detalhe>
            <Detalhe rotulo="Entregue por">{r.funcionarioNome}</Detalhe>
          </dl>
        </div>
      ) : (
        <div className="mt-auto flex flex-col gap-2 border-t border-slate-100 p-4 sm:flex-row">
          <Botao variante="sucesso" icone={<PackageCheck className="size-4" />} onClick={aoRetirar} className="flex-1">Registrar Retirada</Botao>
          <Botao variante="secundario" icone={<Undo2 className="size-4" />} onClick={aoDesfazer}>Desfazer correspondência</Botao>
        </div>
      )}
    </>
  );
}

function PainelStatus({ status, aoAplicar }: { status: StatusChamado; aoAplicar: (para: StatusChamado, msg: string) => void }) {
  const toast = useToast();
  const opcoes = transicoesManuais(status);
  const [para, setPara] = useState<StatusChamado | ''>('');
  const [msg, setMsg] = useState('');
  const [erros, setErros] = useState<Erros>({});

  function aplicar() {
    if (!para) return setErros({ para: 'Escolha o novo status.' });
    try {
      aoAplicar(para, msg);
      toast({ tipo: 'sucesso', titulo: `Status alterado para ${STATUS_CHAMADO[para].rotulo}`, descricao: 'O aluno foi notificado.' });
      setPara('');
      setMsg('');
      setErros({});
    } catch (e) {
      if (e instanceof AppError && e.campos) setErros(e.campos);
      else toast({ tipo: 'erro', titulo: 'Transição não permitida', descricao: mensagemErro(e) });
    }
  }

  return (
    <Card>
      <CardTitulo titulo="Status do chamado" />
      <div className="space-y-4 p-5">
        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-500">Atual</span>
          <StatusChamadoBadge status={status} />
        </div>
        {opcoes.length === 0 ? (
          <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500">
            {status === 'FINALIZADO' ? 'Chamado encerrado — o status não pode mais ser alterado.' : 'Nenhuma alteração manual disponível neste status.'}
          </p>
        ) : (
          <>
            <Campo id="novo-status" rotulo="Alterar para" erro={erros.para}>
              <Select id="novo-status" value={para} invalido={!!erros.para} onChange={(e) => { setPara(e.target.value as StatusChamado); setErros({}); }}>
                <option value="">Selecione…</option>
                {opcoes.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_CHAMADO[s].rotulo}
                    {status === 'AGUARDANDO_RETIRADA' && s === 'EM_ATENDIMENTO' ? ' (desfaz correspondência)' : ''}
                    {s === 'FINALIZADO' ? ' (sem devolução)' : ''}
                  </option>
                ))}
              </Select>
            </Campo>
            <Campo id="msg-status" rotulo={para === 'FINALIZADO' ? 'Motivo (enviado ao aluno)' : 'Mensagem ao aluno (opcional)'} obrigatorio={para === 'FINALIZADO'} erro={erros.mensagem}>
              <Textarea id="msg-status" rows={2} value={msg} invalido={!!erros.mensagem} onChange={(e) => setMsg(e.target.value)} placeholder={para === 'FINALIZADO' ? 'Ex.: Aluno informou que encontrou o objeto.' : ''} />
            </Campo>
            <Botao larguraTotal variante="secundario" icone={<Check className="size-4" />} onClick={aplicar}>Aplicar status</Botao>
          </>
        )}
        <ul className="space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <li>• <strong className="text-slate-600">Aguardando retirada</strong>: só via “Confirmar Correspondência”.</li>
          <li>• <strong className="text-slate-600">Finalizado com devolução</strong>: só via “Registrar Retirada”.</li>
        </ul>
      </div>
    </Card>
  );
}

function Comparacao({ rotulo, a, b, igual }: { rotulo: string; a: string; b: string; igual?: boolean | null }) {
  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-slate-200 text-sm">
      <div className="col-span-2 flex items-center justify-between bg-slate-50 px-3 py-1.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">
        {rotulo}
        {igual === true && <span className="inline-flex items-center gap-1 text-emerald-600 normal-case"><Check className="size-3.5" /> confere</span>}
        {igual === false && <span className="text-amber-600 normal-case">diferente</span>}
      </div>
      <div className="bg-white px-3 py-2.5 text-slate-700">{a}</div>
      <div className="bg-white px-3 py-2.5 text-slate-700">{b}</div>
    </div>
  );
}

function ModalConfirmar({ perdido, encontrado, aoFechar, aoConfirmar }: { perdido: ChamadoDetalheEquipe['objetoPerdido']; encontrado: ObjetoEncontrado | null; aoFechar: () => void; aoConfirmar: (obs: string) => void }) {
  const [obs, setObs] = useState('');
  const [conferido, setConferido] = useState(false);
  const fechar = () => { setObs(''); setConferido(false); aoFechar(); };
  return (
    <Modal
      aberto={!!encontrado}
      aoFechar={fechar}
      largura="lg"
      titulo="Confirmar Correspondência"
      descricao="Compare as características antes de vincular o item ao chamado."
      rodape={
        <>
          <Botao variante="secundario" onClick={fechar}>Cancelar</Botao>
          <Botao disabled={!conferido} icone={<Link2 className="size-4" />} onClick={() => { aoConfirmar(obs); setObs(''); setConferido(false); }}>Confirmar e notificar aluno</Botao>
        </>
      }
    >
      {encontrado && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3 px-1 text-xs font-bold tracking-wide uppercase">
            <span className="text-sky-700">Relatado pelo aluno</span>
            <span className="text-brand-700">Item no catálogo</span>
          </div>
          <Comparacao rotulo="Nome" a={perdido.nome} b={encontrado.nome} />
          <Comparacao rotulo="Categoria" a={ROTULO_CATEGORIA[perdido.categoria]} b={ROTULO_CATEGORIA[encontrado.categoria]} igual={perdido.categoria === encontrado.categoria} />
          <Comparacao rotulo="Local" a={perdido.localPerda} b={encontrado.localEncontrado} />
          <Comparacao
            rotulo="Data"
            a={`Perdido ≈ ${formatarData(perdido.dataAproximadaPerda)}`}
            b={`Recebido ${formatarData(encontrado.dataRecebimento)}`}
            igual={encontrado.dataRecebimento >= perdido.dataAproximadaPerda ? null : false}
          />
          <Comparacao rotulo="Descrição" a={perdido.descricaoDetalhada} b={encontrado.descricaoDetalhada} />
          {encontrado.dataRecebimento < perdido.dataAproximadaPerda && (
            <Alerta tipo="aviso">O item foi recebido antes da data em que o aluno diz tê-lo perdido. Confira com atenção.</Alerta>
          )}
          <Campo id="obs-conf" rotulo="Observação da verificação (interna)">
            <Textarea id="obs-conf" rows={2} value={obs} onChange={(e) => setObs(e.target.value)} placeholder="Ex.: Arranhão na haste esquerda confere." />
          </Campo>
          <Checkbox id="conferido" checked={conferido} onChange={(e) => setConferido(e.target.checked)} rotulo="Conferi as características e elas correspondem" descricao="O item ficará reservado e o chamado irá para “Aguardando retirada”." />
        </div>
      )}
    </Modal>
  );
}

function ModalTexto({
  aberto, titulo, descricao, rotulo, inicial = '', campo, botao, variante = 'perigo', aoFechar, aoSalvar, aoConcluir, children,
}: {
  aberto: boolean; titulo: string; descricao?: React.ReactNode; rotulo: string; inicial?: string; campo: string; botao: string;
  variante?: 'perigo' | 'primario'; aoFechar: () => void; aoSalvar: (t: string) => void; aoConcluir: () => void; children?: React.ReactNode;
}) {
  const [texto, setTexto] = useState(inicial);
  const [erro, setErro] = useState('');
  const toast = useToast();
  const fechar = () => { setTexto(inicial); setErro(''); aoFechar(); };
  function salvar() {
    try {
      aoSalvar(texto);
      setTexto(inicial);
      setErro('');
      aoConcluir();
    } catch (e) {
      if (e instanceof AppError && e.campos?.[campo]) setErro(e.campos[campo]);
      else toast({ tipo: 'erro', titulo: 'Ação não permitida', descricao: mensagemErro(e) });
    }
  }
  return (
    <Modal aberto={aberto} aoFechar={fechar} titulo={titulo} descricao={descricao} rodape={<><Botao variante="secundario" onClick={fechar}>Cancelar</Botao><Botao variante={variante} onClick={salvar}>{botao}</Botao></>}>
      {children}
      <Campo id={`txt-${campo}`} rotulo={rotulo} obrigatorio erro={erro}>
        <Textarea id={`txt-${campo}`} rows={4} value={texto} invalido={!!erro} onChange={(e) => { setTexto(e.target.value); setErro(''); }} />
      </Campo>
    </Modal>
  );
}

function ModalRejeitar({ objeto, aoFechar, aoSalvar, aoConcluir }: { objeto: ObjetoEncontrado | null; aoFechar: () => void; aoSalvar: (t: string) => void; aoConcluir: () => void }) {
  return (
    <ModalTexto
      aberto={!!objeto}
      titulo="Registrar incompatibilidade"
      descricao={objeto && <>O item <strong>{objeto.nome}</strong> será bloqueado para este chamado. O aluno não é notificado.</>}
      rotulo="O que não confere?"
      campo="observacao"
      botao="Registrar incompatibilidade"
      aoFechar={aoFechar}
      aoSalvar={aoSalvar}
      aoConcluir={aoConcluir}
    />
  );
}

function ModalEncerrar({ aberto, nomeAluno, aoFechar, aoSalvar, aoConcluir }: { aberto: boolean; nomeAluno: string; aoFechar: () => void; aoSalvar: (t: string) => void; aoConcluir: () => void }) {
  return (
    <ModalTexto
      aberto={aberto}
      titulo="Nenhum item compatível"
      descricao="O chamado vai para “Incompatível”. Ele pode ser reaberto se o objeto for entregue depois."
      rotulo="Mensagem ao aluno"
      campo="mensagem"
      inicial={`Olá, ${nomeAluno.split(' ')[0]}. Verificamos o acervo e, por enquanto, não encontramos nenhum objeto compatível com a sua descrição. Se ele for entregue na secretaria, reabriremos seu chamado e avisaremos por aqui.`}
      botao="Marcar como incompatível"
      aoFechar={aoFechar}
      aoSalvar={aoSalvar}
      aoConcluir={aoConcluir}
    />
  );
}

function ModalRetirada({ aberto, vm, aoFechar, aoConcluir }: { aberto: boolean; vm: ChamadoDetalheEquipe; aoFechar: () => void; aoConcluir: (hora: string) => void }) {
  const toast = useToast();
  const [nome, setNome] = useState('');
  const [doc, setDoc] = useState('');
  const [erros, setErros] = useState<Erros>({});
  const [tentou, setTentou] = useState(false);
  const dados = { nomeRecebedor: nome, documentoOuMatriculaRecebedor: doc };
  const fechar = () => { setNome(''); setDoc(''); setErros({}); setTentou(false); aoFechar(); };

  function salvar() {
    setTentou(true);
    const v = validarRetirada(dados);
    setErros(v);
    if (temErros(v)) return;
    try {
      const r = registrarRetirada(vm.chamado.id, dados);
      setNome(''); setDoc(''); setTentou(false);
      aoConcluir(formatarHora(r.dataHoraEntrega));
    } catch (e) {
      if (e instanceof AppError && e.campos) setErros(e.campos);
      else toast({ tipo: 'erro', titulo: 'Não foi possível registrar', descricao: mensagemErro(e) });
    }
  }

  const reval = (n: string, d: string) => tentou && setErros(validarRetirada({ nomeRecebedor: n, documentoOuMatriculaRecebedor: d }));

  return (
    <Modal
      aberto={aberto}
      aoFechar={fechar}
      titulo="Registrar Retirada"
      descricao={<>Protocolo <span className="font-mono font-semibold">{vm.chamado.protocolo}</span> · {vm.objetoVinculado?.nome}</>}
      rodape={<><Botao variante="secundario" onClick={fechar}>Cancelar</Botao><Botao variante="sucesso" icone={<PackageCheck className="size-4" />} onClick={salvar}>Confirmar entrega</Botao></>}
    >
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => { setNome(vm.aluno.nome); setDoc(vm.aluno.matricula); reval(vm.aluno.nome, vm.aluno.matricula); }}
          className="flex w-full items-center gap-3 rounded-xl border border-dashed border-slate-300 px-4 py-3 text-left text-sm transition hover:border-brand-400 hover:bg-brand-50/40"
        >
          <UserRound className="size-5 text-slate-400" />
          <span>
            <span className="block font-semibold text-slate-800">Preencher com o aluno titular</span>
            <span className="text-slate-500">{vm.aluno.nome} · {vm.aluno.matricula}</span>
          </span>
        </button>
        <Campo id="nomeRecebedor" rotulo="Nome completo de quem retira" obrigatorio erro={erros.nomeRecebedor}>
          <Input id="nomeRecebedor" value={nome} invalido={!!erros.nomeRecebedor} maxLength={150} autoComplete="off" onChange={(e) => { setNome(e.target.value); reval(e.target.value, doc); }} />
        </Campo>
        <Campo id="documentoOuMatriculaRecebedor" rotulo="Documento ou matrícula" obrigatorio erro={erros.documentoOuMatriculaRecebedor} dica="RG, CPF ou matrícula conferidos presencialmente.">
          <Input id="documentoOuMatriculaRecebedor" value={doc} invalido={!!erros.documentoOuMatriculaRecebedor} maxLength={30} autoComplete="off" onChange={(e) => { setDoc(e.target.value); reval(nome, e.target.value); }} />
        </Campo>
        <p className="rounded-xl bg-slate-50 px-4 py-3 text-[13px] text-slate-500">
          A data e a hora exatas são registradas ao confirmar. O objeto passa para <strong>Devolvido</strong> e o chamado para <strong>Finalizado</strong> numa única operação.
        </p>
      </div>
    </Modal>
  );
}
