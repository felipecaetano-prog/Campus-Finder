// RF02 — Formulário de objeto perdido com validação obrigatória.
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { Lightbulb, Send } from 'lucide-react';
import { registrarObjetoPerdido } from '../../services/objetosPerdidos.service';
import { abrirChamado } from '../../services/chamados.service';
import { AppError, mensagemErro } from '../../lib/errors';
import { CATEGORIAS } from '../../lib/constants';
import { hojeISO } from '../../lib/format';
import { temErros, validarObjetoPerdido, type DadosObjetoPerdido, type Erros } from '../../lib/validation';
import { Botao, LinkBotao } from '../../components/ui/Button';
import { Campo, Checkbox, focarPrimeiroErro, Input, Select, Textarea } from '../../components/ui/Form';
import { Alerta, Card, CabecalhoPagina } from '../../components/ui/Layout';
import { useToast } from '../../components/ui/Toast';

const VAZIO: DadosObjetoPerdido = { nome: '', categoria: '', descricaoDetalhada: '', localPerda: '', dataAproximadaPerda: '' };

export default function NovoObjetoPerdido() {
  const navegar = useNavigate();
  const toast = useToast();
  const [dados, setDados] = useState(VAZIO);
  const [erros, setErros] = useState<Erros>({});
  const [tentou, setTentou] = useState(false);
  const [abrirAgora, setAbrirAgora] = useState(true);
  const [enviando, setEnviando] = useState(false);

  function alterar<K extends keyof DadosObjetoPerdido>(campo: K, valor: string) {
    const novo = { ...dados, [campo]: valor };
    setDados(novo);
    if (tentou) setErros(validarObjetoPerdido(novo)); // revalida ao vivo após a 1ª tentativa
  }

  function enviar(e: FormEvent) {
    e.preventDefault();
    setTentou(true);
    const v = validarObjetoPerdido(dados);
    setErros(v);
    if (temErros(v)) {
      focarPrimeiroErro();
      return;
    }
    setEnviando(true);
    try {
      const obj = registrarObjetoPerdido(dados);
      if (abrirAgora) {
        const c = abrirChamado(obj.id);
        toast({ tipo: 'sucesso', titulo: `Chamado ${c.protocolo} aberto`, descricao: 'Objeto registrado e enviado à secretaria.' });
        navegar(`/aluno/chamados/${c.id}`);
      } else {
        toast({ tipo: 'sucesso', titulo: 'Objeto registrado', descricao: 'Você pode abrir o chamado quando quiser.' });
        navegar('/aluno');
      }
    } catch (err) {
      if (err instanceof AppError && err.campos) {
        setErros(err.campos);
        focarPrimeiroErro();
      } else toast({ tipo: 'erro', titulo: 'Não foi possível salvar', descricao: mensagemErro(err) });
    } finally {
      setEnviando(false);
    }
  }

  const qtdErros = Object.keys(erros).length;

  return (
    <div className="mx-auto max-w-2xl">
      <CabecalhoPagina
        voltar={{ para: '/aluno', rotulo: 'Meus objetos' }}
        titulo="Registrar objeto perdido"
        subtitulo="Quanto mais detalhes, mais fácil confirmar que o objeto é seu."
      />

      <form onSubmit={enviar} noValidate>
        <Card className="space-y-5 p-5 md:p-6">
          {tentou && qtdErros > 0 && (
            <Alerta tipo="erro" titulo={qtdErros === 1 ? 'Falta 1 campo obrigatório' : `Faltam ${qtdErros} campos obrigatórios`}>
              Corrija os campos destacados para continuar.
            </Alerta>
          )}

          <Campo id="nome" rotulo="Nome do objeto" obrigatorio erro={erros.nome}>
            <Input id="nome" value={dados.nome} invalido={!!erros.nome} maxLength={120} placeholder="Ex.: Fone de ouvido Bluetooth" onChange={(e) => alterar('nome', e.target.value)} />
          </Campo>

          <div className="grid gap-5 sm:grid-cols-2">
            <Campo id="categoria" rotulo="Categoria" obrigatorio erro={erros.categoria}>
              <Select id="categoria" value={dados.categoria} invalido={!!erros.categoria} onChange={(e) => alterar('categoria', e.target.value)}>
                <option value="">Selecione…</option>
                {CATEGORIAS.map((c) => (
                  <option key={c.valor} value={c.valor}>{c.rotulo}</option>
                ))}
              </Select>
            </Campo>
            <Campo id="dataAproximadaPerda" rotulo="Data aproximada da perda" obrigatorio erro={erros.dataAproximadaPerda}>
              <Input id="dataAproximadaPerda" type="date" max={hojeISO()} value={dados.dataAproximadaPerda} invalido={!!erros.dataAproximadaPerda} onChange={(e) => alterar('dataAproximadaPerda', e.target.value)} />
            </Campo>
          </div>

          <Campo id="localPerda" rotulo="Onde você perdeu?" obrigatorio erro={erros.localPerda} dica="Bloco, sala, andar ou ponto de referência.">
            <Input id="localPerda" value={dados.localPerda} invalido={!!erros.localPerda} maxLength={150} placeholder="Ex.: Biblioteca, 2º andar" onChange={(e) => alterar('localPerda', e.target.value)} />
          </Campo>

          <Campo
            id="descricaoDetalhada"
            rotulo="Descrição detalhada"
            obrigatorio
            erro={erros.descricaoDetalhada}
            extra={<span className="text-xs text-slate-400">{dados.descricaoDetalhada.length}/2000</span>}
          >
            <Textarea
              id="descricaoDetalhada"
              rows={5}
              maxLength={2000}
              value={dados.descricaoDetalhada}
              invalido={!!erros.descricaoDetalhada}
              placeholder="Cor, marca, modelo, adesivos, arranhões, o que tinha dentro…"
              onChange={(e) => alterar('descricaoDetalhada', e.target.value)}
            />
          </Campo>

          <div className="flex gap-3 rounded-xl bg-amber-50 px-4 py-3 text-[13px] text-amber-900">
            <Lightbulb className="mt-0.5 size-4 shrink-0 text-amber-500" />
            <p>Inclua características que só o dono saberia (um arranhão, um adesivo, o conteúdo de uma carteira). Elas são usadas para confirmar a propriedade na retirada.</p>
          </div>

          <Checkbox
            id="abrirAgora"
            checked={abrirAgora}
            onChange={(e) => setAbrirAgora(e.target.checked)}
            rotulo="Abrir chamado na secretaria agora"
            descricao="Gera um protocolo e envia o pedido para a equipe procurar no acervo."
          />
        </Card>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <LinkBotao to="/aluno" variante="secundario">Cancelar</LinkBotao>
          <Botao type="submit" carregando={enviando} icone={<Send className="size-4" />}>
            {abrirAgora ? 'Registrar e abrir chamado' : 'Registrar objeto'}
          </Botao>
        </div>
      </form>
    </div>
  );
}
