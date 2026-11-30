// RF05 — Cadastro / edição de objeto encontrado (exclusivo da equipe).
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Save } from 'lucide-react';
import { useBanco } from '../../data/db';
import { atualizarObjetoEncontrado, cadastrarObjetoEncontrado, obterObjetoEncontrado } from '../../services/catalogo.service';
import { AppError, mensagemErro, tentar } from '../../lib/errors';
import { CATEGORIAS } from '../../lib/constants';
import { formatarDataHora, hojeISO } from '../../lib/format';
import { temErros, validarObjetoEncontrado, type DadosObjetoEncontrado, type Erros } from '../../lib/validation';
import { Botao, LinkBotao } from '../../components/ui/Button';
import { StatusObjetoBadge } from '../../components/ui/Badge';
import { Campo, focarPrimeiroErro, Input, Select, Textarea } from '../../components/ui/Form';
import { Alerta, Card, CabecalhoPagina, ErroView } from '../../components/ui/Layout';
import { useToast } from '../../components/ui/Toast';

export default function ObjetoEncontradoForm() {
  const { id } = useParams();
  const editando = !!id;
  useBanco();
  const navegar = useNavigate();
  const toast = useToast();

  const existente = editando ? tentar(() => obterObjetoEncontrado(id)) : null;
  const inicial: DadosObjetoEncontrado = existente?.dados
    ? {
        nome: existente.dados.objeto.nome,
        categoria: existente.dados.objeto.categoria,
        descricaoDetalhada: existente.dados.objeto.descricaoDetalhada,
        localEncontrado: existente.dados.objeto.localEncontrado,
        dataRecebimento: existente.dados.objeto.dataRecebimento,
      }
    : { nome: '', categoria: '', descricaoDetalhada: '', localEncontrado: '', dataRecebimento: hojeISO() };

  const [dados, setDados] = useState(inicial);
  const [erros, setErros] = useState<Erros>({});
  const [tentou, setTentou] = useState(false);

  if (existente?.erro) return <ErroView erro={existente.erro} voltarPara="/secretaria/catalogo" />;
  const obj = existente?.dados?.objeto;
  const bloqueado = obj?.status === 'DEVOLVIDO';

  function alterar(campo: keyof DadosObjetoEncontrado, valor: string) {
    const novo = { ...dados, [campo]: valor };
    setDados(novo);
    if (tentou) setErros(validarObjetoEncontrado(novo));
  }

  function salvar(e: FormEvent) {
    e.preventDefault();
    setTentou(true);
    const v = validarObjetoEncontrado(dados);
    setErros(v);
    if (temErros(v)) return focarPrimeiroErro();
    try {
      if (editando) {
        atualizarObjetoEncontrado(id, dados);
        toast({ tipo: 'sucesso', titulo: 'Objeto atualizado' });
      } else {
        const o = cadastrarObjetoEncontrado(dados);
        toast({ tipo: 'sucesso', titulo: 'Objeto cadastrado no catálogo', descricao: o.nome });
      }
      navegar('/secretaria/catalogo');
    } catch (err) {
      if (err instanceof AppError && err.campos) {
        setErros(err.campos);
        focarPrimeiroErro();
      } else toast({ tipo: 'erro', titulo: 'Não foi possível salvar', descricao: mensagemErro(err) });
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <CabecalhoPagina
        voltar={{ para: '/secretaria/catalogo', rotulo: 'Catálogo interno' }}
        titulo={editando ? 'Editar objeto' : 'Cadastrar objeto encontrado'}
        subtitulo={editando ? `Cadastrado por ${existente?.dados?.cadastradoPor} em ${formatarDataHora(obj!.criadoEm)}` : 'Registre o item entregue na secretaria.'}
        acoes={obj && <StatusObjetoBadge status={obj.status} />}
      />

      <form onSubmit={salvar} noValidate>
        <Card className="space-y-5 p-5 md:p-6">
          {bloqueado && (
            <Alerta tipo="info" titulo="Objeto já devolvido">
              Os dados ficam congelados para auditoria. Veja a retirada no <Link to="/secretaria/historico" className="font-semibold underline">histórico</Link>.
            </Alerta>
          )}
          {obj?.status === 'EM_VERIFICACAO' && (
            <Alerta tipo="aviso">Este objeto está vinculado a um chamado aguardando retirada.</Alerta>
          )}
          {tentou && temErros(erros) && <Alerta tipo="erro" titulo="Preencha os campos obrigatórios destacados" />}

          <fieldset disabled={bloqueado} className="space-y-5">
            <Campo id="nome" rotulo="Nome do objeto" obrigatorio erro={erros.nome}>
              <Input id="nome" value={dados.nome} invalido={!!erros.nome} maxLength={120} placeholder="Ex.: Garrafa térmica azul" onChange={(e) => alterar('nome', e.target.value)} />
            </Campo>
            <div className="grid gap-5 sm:grid-cols-2">
              <Campo id="categoria" rotulo="Categoria" obrigatorio erro={erros.categoria}>
                <Select id="categoria" value={dados.categoria} invalido={!!erros.categoria} onChange={(e) => alterar('categoria', e.target.value)}>
                  <option value="">Selecione…</option>
                  {CATEGORIAS.map((c) => <option key={c.valor} value={c.valor}>{c.rotulo}</option>)}
                </Select>
              </Campo>
              <Campo id="dataRecebimento" rotulo="Data de recebimento" obrigatorio erro={erros.dataRecebimento}>
                <Input id="dataRecebimento" type="date" max={hojeISO()} value={dados.dataRecebimento} invalido={!!erros.dataRecebimento} onChange={(e) => alterar('dataRecebimento', e.target.value)} />
              </Campo>
            </div>
            <Campo id="localEncontrado" rotulo="Local onde foi encontrado" obrigatorio erro={erros.localEncontrado}>
              <Input id="localEncontrado" value={dados.localEncontrado} invalido={!!erros.localEncontrado} maxLength={150} placeholder="Ex.: Bloco B — sala 204" onChange={(e) => alterar('localEncontrado', e.target.value)} />
            </Campo>
            <Campo id="descricaoDetalhada" rotulo="Descrição detalhada" obrigatorio erro={erros.descricaoDetalhada} dica="Registre marcas, cores e sinais de uso. Esses detalhes não são mostrados aos alunos.">
              <Textarea id="descricaoDetalhada" rows={5} maxLength={2000} value={dados.descricaoDetalhada} invalido={!!erros.descricaoDetalhada} onChange={(e) => alterar('descricaoDetalhada', e.target.value)} />
            </Campo>
          </fieldset>
        </Card>

        {!bloqueado && (
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <LinkBotao to="/secretaria/catalogo" variante="secundario">Cancelar</LinkBotao>
            <Botao type="submit" icone={<Save className="size-4" />}>{editando ? 'Salvar alterações' : 'Cadastrar objeto'}</Botao>
          </div>
        )}
      </form>
    </div>
  );
}
