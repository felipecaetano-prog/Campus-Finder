// Linha do tempo do chamado: mensagens + eventos de status.
import { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import type { MensagemVM } from '../services/chamados.service';
import { formatarDataHora, iniciais, tempoRelativo } from '../lib/format';
import { mensagemErro } from '../lib/errors';
import { cn } from '../lib/cn';
import { Botao } from './ui/Button';
import { Textarea } from './ui/Form';
import { useToast } from './ui/Toast';

interface Props {
  mensagens: MensagemVM[];
  aoEnviar?: (texto: string) => void;
  bloqueado?: string;
  placeholder?: string;
  visao: 'aluno' | 'equipe';
}

export function MessageThread({ mensagens, aoEnviar, bloqueado, placeholder, visao }: Props) {
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState('');
  const lista = useRef<HTMLOListElement>(null);
  const toast = useToast();
  const total = mensagens.length;

  useEffect(() => {
    if (lista.current) lista.current.scrollTop = lista.current.scrollHeight;
  }, [total]);

  function enviar() {
    if (!aoEnviar) return;
    if (!texto.trim()) {
      setErro('Escreva uma mensagem antes de enviar.');
      return;
    }
    try {
      aoEnviar(texto);
      setTexto('');
      setErro('');
    } catch (e) {
      toast({ tipo: 'erro', titulo: 'Não foi possível enviar', descricao: mensagemErro(e) });
    }
  }

  return (
    <div className="flex flex-col">
      <ol ref={lista} className="flex max-h-[520px] flex-col gap-4 overflow-y-auto px-4 py-5 md:px-5">
        {mensagens.map((m) =>
          m.tipo === 'SISTEMA' ? (
            <li key={m.id} className="flex justify-center">
              <span className="rounded-full bg-slate-100 px-3 py-1 text-center text-xs text-slate-500" title={formatarDataHora(m.criadoEm)}>
                {m.mensagem} · {tempoRelativo(m.criadoEm)}
              </span>
            </li>
          ) : (
            <li key={m.id} className={cn('flex gap-2.5', m.minha && 'flex-row-reverse')}>
              <span
                className={cn(
                  'grid size-8 shrink-0 place-items-center rounded-full text-[11px] font-bold',
                  m.autorEquipe ? 'bg-brand-100 text-brand-800' : 'bg-sky-100 text-sky-800',
                )}
                aria-hidden
              >
                {iniciais(m.autorNome)}
              </span>
              <div className={cn('flex max-w-[82%] flex-col', m.minha && 'items-end')}>
                <p className="mb-1 text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">
                    {m.minha ? 'Você' : m.autorEquipe && visao === 'aluno' ? `Secretaria · ${m.autorNome.split(' ')[0]}` : m.autorNome}
                  </span>{' '}
                  · <time title={formatarDataHora(m.criadoEm)}>{tempoRelativo(m.criadoEm)}</time>
                </p>
                <div
                  className={cn(
                    'rounded-2xl px-4 py-2.5 text-[14.5px] leading-relaxed whitespace-pre-wrap break-words',
                    m.minha ? 'rounded-tr-md bg-brand-600 text-white' : 'rounded-tl-md border border-slate-200 bg-white text-slate-800',
                  )}
                >
                  {m.mensagem}
                </div>
              </div>
            </li>
          ),
        )}
      </ol>

      {aoEnviar && (
        <div className="border-t border-slate-100 p-3 md:p-4">
          {bloqueado ? (
            <p className="rounded-xl bg-slate-50 px-4 py-3 text-center text-sm text-slate-500">{bloqueado}</p>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                enviar();
              }}
              className="flex items-end gap-2"
            >
              <div className="flex-1">
                <label htmlFor="nova-mensagem" className="sr-only">
                  Mensagem
                </label>
                <Textarea
                  id="nova-mensagem"
                  rows={2}
                  value={texto}
                  invalido={!!erro}
                  maxLength={2000}
                  onChange={(e) => {
                    setTexto(e.target.value);
                    if (erro) setErro('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                      e.preventDefault();
                      enviar();
                    }
                  }}
                  placeholder={placeholder ?? 'Escreva uma mensagem…'}
                  className="min-h-0"
                />
                {erro && (
                  <p id="nova-mensagem-erro" className="mt-1 text-[13px] font-medium text-rose-600">
                    {erro}
                  </p>
                )}
              </div>
              <Botao type="submit" icone={<Send className="size-4" />} className="h-[62px]" aria-label="Enviar mensagem">
                <span className="hidden sm:inline">Enviar</span>
              </Botao>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
