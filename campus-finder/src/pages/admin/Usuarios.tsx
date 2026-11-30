// Administração de usuários, perfis de acesso e status da conta.
import { useState } from 'react';
import { KeyRound, Pencil, Search, UserPlus, Users } from 'lucide-react';
import type { Perfil, UsuarioPublico } from '../../types';
import { useBanco } from '../../data/db';
import { useUsuario } from '../../auth/AuthContext';
import { atualizarUsuario, criarUsuario, listarUsuarios, redefinirSenha } from '../../services/usuarios.service';
import { AppError, mensagemErro, tentar } from '../../lib/errors';
import { normalizarBusca } from '../../lib/sanitize';
import { DOMINIO_ALUNO, DOMINIO_EQUIPE, ROTULO_PERFIL } from '../../lib/constants';
import { iniciais } from '../../lib/format';
import { temErros, validarUsuario, type DadosUsuario, type Erros } from '../../lib/validation';
import { cn } from '../../lib/cn';
import { Botao } from '../../components/ui/Button';
import { PerfilBadge } from '../../components/ui/Badge';
import { Campo, Checkbox, Input, Select } from '../../components/ui/Form';
import { Card, CabecalhoPagina, ErroView, EstadoVazio } from '../../components/ui/Layout';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';

type Edicao = { modo: 'novo' } | { modo: 'editar'; usuario: UsuarioPublico } | { modo: 'senha'; usuario: UsuarioPublico };

export default function Usuarios() {
  useBanco();
  const eu = useUsuario();
  const toast = useToast();
  const [busca, setBusca] = useState('');
  const [perfil, setPerfil] = useState<Perfil | ''>('');
  const [edicao, setEdicao] = useState<Edicao | null>(null);

  const r = tentar(listarUsuarios);
  if (r.erro) return <ErroView erro={r.erro} />;
  const termo = normalizarBusca(busca);
  const usuarios = r.dados
    .filter((u) => !perfil || u.perfil === perfil)
    .filter((u) => !termo || normalizarBusca(`${u.nome} ${u.emailInstitucional} ${u.matriculaOuSiape}`).includes(termo));

  function alternarAtivo(u: UsuarioPublico) {
    try {
      atualizarUsuario(u.id, { nome: u.nome, emailInstitucional: u.emailInstitucional, matriculaOuSiape: u.matriculaOuSiape, perfil: u.perfil, ativo: !u.ativo });
      toast({ tipo: 'sucesso', titulo: u.ativo ? 'Conta desativada' : 'Conta reativada', descricao: u.nome });
    } catch (e) {
      toast({ tipo: 'erro', titulo: 'Não foi possível alterar', descricao: mensagemErro(e) });
    }
  }

  return (
    <>
      <CabecalhoPagina
        titulo="Usuários e permissões"
        subtitulo="Gerencie contas, perfis de acesso e bloqueios."
        acoes={<Botao icone={<UserPlus className="size-4.5" />} onClick={() => setEdicao({ modo: 'novo' })}>Novo usuário</Botao>}
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-slate-400" />
          <label htmlFor="busca-usuario" className="sr-only">Buscar usuário</label>
          <Input id="busca-usuario" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Nome, e-mail ou matrícula…" className="pl-10" />
        </div>
        <label htmlFor="filtro-perfil" className="sr-only">Perfil</label>
        <Select id="filtro-perfil" value={perfil} onChange={(e) => setPerfil(e.target.value as Perfil | '')} className="sm:w-52">
          <option value="">Todos os perfis</option>
          {(Object.keys(ROTULO_PERFIL) as Perfil[]).map((p) => <option key={p} value={p}>{ROTULO_PERFIL[p]}</option>)}
        </Select>
      </div>

      {usuarios.length === 0 ? (
        <EstadoVazio icone={<Users className="size-7" />} titulo="Nenhum usuário encontrado" />
      ) : (
        <Card className="divide-y divide-slate-100 overflow-hidden">
          {usuarios.map((u) => (
            <div key={u.id} className={cn('flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center', !u.ativo && 'bg-slate-50/70')}>
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl text-sm font-bold', u.ativo ? 'bg-brand-100 text-brand-800' : 'bg-slate-200 text-slate-500')}>{iniciais(u.nome)}</span>
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-semibold text-slate-900">
                    {u.nome}
                    {u.id === eu.id && <span className="text-xs font-medium text-slate-400">(você)</span>}
                    <PerfilBadge perfil={u.perfil} />
                    {!u.ativo && <span className="rounded-md bg-rose-50 px-1.5 py-0.5 text-[11px] font-bold text-rose-600">Inativo</span>}
                  </p>
                  <p className="truncate text-[13px] text-slate-500">{u.emailInstitucional} · {u.perfil === 'ALUNO' ? 'Matrícula' : 'SIAPE'} {u.matriculaOuSiape}</p>
                </div>
              </div>
              <div className="flex shrink-0 gap-1.5">
                <Botao tamanho="sm" variante="fantasma" icone={<Pencil className="size-4" />} onClick={() => setEdicao({ modo: 'editar', usuario: u })}>Editar</Botao>
                <Botao tamanho="sm" variante="fantasma" icone={<KeyRound className="size-4" />} onClick={() => setEdicao({ modo: 'senha', usuario: u })}>Senha</Botao>
                {u.id !== eu.id && (
                  <Botao tamanho="sm" variante={u.ativo ? 'perigoSuave' : 'secundario'} onClick={() => alternarAtivo(u)}>{u.ativo ? 'Desativar' : 'Reativar'}</Botao>
                )}
              </div>
            </div>
          ))}
        </Card>
      )}

      {edicao && edicao.modo !== 'senha' && (
        <ModalUsuario key={edicao.modo === 'editar' ? edicao.usuario.id : 'novo'} edicao={edicao} euId={eu.id} aoFechar={() => setEdicao(null)} />
      )}
      {edicao?.modo === 'senha' && <ModalSenha usuario={edicao.usuario} aoFechar={() => setEdicao(null)} />}
    </>
  );
}

function ModalUsuario({ edicao, euId, aoFechar }: { edicao: Exclude<Edicao, { modo: 'senha' }>; euId: string; aoFechar: () => void }) {
  const toast = useToast();
  const novo = edicao.modo === 'novo';
  const u = edicao.modo === 'editar' ? edicao.usuario : null;
  const [d, setD] = useState<DadosUsuario>({ nome: u?.nome ?? '', emailInstitucional: u?.emailInstitucional ?? '', matriculaOuSiape: u?.matriculaOuSiape ?? '', perfil: u?.perfil ?? 'ALUNO', senha: '' });
  const [ativo, setAtivo] = useState(u?.ativo ?? true);
  const [erros, setErros] = useState<Erros>({});
  const [salvando, setSalvando] = useState(false);
  const set = (k: keyof DadosUsuario, v: string) => setD((p) => ({ ...p, [k]: v }));
  const proprio = u?.id === euId;

  async function salvar() {
    const v = validarUsuario(d, novo);
    setErros(v);
    if (temErros(v)) return;
    setSalvando(true);
    try {
      if (novo) await criarUsuario(d);
      else atualizarUsuario(u!.id, { ...d, ativo });
      toast({ tipo: 'sucesso', titulo: novo ? 'Usuário criado' : 'Usuário atualizado', descricao: d.nome });
      aoFechar();
    } catch (e) {
      if (e instanceof AppError && e.campos) setErros(e.campos);
      else toast({ tipo: 'erro', titulo: 'Não foi possível salvar', descricao: mensagemErro(e) });
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo={novo ? 'Novo usuário' : 'Editar usuário'}
      rodape={<><Botao variante="secundario" onClick={aoFechar}>Cancelar</Botao><Botao onClick={salvar} carregando={salvando}>{novo ? 'Criar usuário' : 'Salvar'}</Botao></>}
    >
      <div className="space-y-4">
        <Campo id="u-nome" rotulo="Nome completo" obrigatorio erro={erros.nome}>
          <Input id="u-nome" value={d.nome} invalido={!!erros.nome} onChange={(e) => set('nome', e.target.value)} />
        </Campo>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo id="u-perfil" rotulo="Perfil de acesso" obrigatorio erro={erros.perfil} dica={proprio ? 'Você não pode alterar o próprio perfil.' : undefined}>
            <Select id="u-perfil" value={d.perfil} disabled={proprio} invalido={!!erros.perfil} onChange={(e) => set('perfil', e.target.value)}>
              {(Object.keys(ROTULO_PERFIL) as Perfil[]).map((p) => <option key={p} value={p}>{ROTULO_PERFIL[p]}</option>)}
            </Select>
          </Campo>
          <Campo id="u-mat" rotulo={d.perfil === 'ALUNO' ? 'Matrícula' : 'SIAPE'} obrigatorio erro={erros.matriculaOuSiape}>
            <Input id="u-mat" value={d.matriculaOuSiape} invalido={!!erros.matriculaOuSiape} onChange={(e) => set('matriculaOuSiape', e.target.value)} />
          </Campo>
        </div>
        <Campo id="u-email" rotulo="E-mail institucional" obrigatorio erro={erros.emailInstitucional} dica={`Alunos: @${DOMINIO_ALUNO} · Equipe: @${DOMINIO_EQUIPE}`}>
          <Input id="u-email" type="email" value={d.emailInstitucional} invalido={!!erros.emailInstitucional} onChange={(e) => set('emailInstitucional', e.target.value)} />
        </Campo>
        {novo ? (
          <Campo id="u-senha" rotulo="Senha inicial" obrigatorio erro={erros.senha} dica="Armazenada com hash bcrypt.">
            <Input id="u-senha" type="password" autoComplete="new-password" value={d.senha} invalido={!!erros.senha} onChange={(e) => set('senha', e.target.value)} />
          </Campo>
        ) : (
          !proprio && <Checkbox id="u-ativo" checked={ativo} onChange={(e) => setAtivo(e.target.checked)} rotulo="Conta ativa" descricao="Contas inativas não conseguem entrar no sistema." />
        )}
      </div>
    </Modal>
  );
}

function ModalSenha({ usuario, aoFechar }: { usuario: UsuarioPublico; aoFechar: () => void }) {
  const toast = useToast();
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  async function salvar() {
    if (senha.length < 6) return setErro('Use pelo menos 6 caracteres.');
    setSalvando(true);
    try {
      await redefinirSenha(usuario.id, senha);
      toast({ tipo: 'sucesso', titulo: 'Senha redefinida', descricao: usuario.nome });
      aoFechar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setSalvando(false);
    }
  }
  return (
    <Modal aberto aoFechar={aoFechar} largura="sm" titulo="Redefinir senha" descricao={usuario.nome} rodape={<><Botao variante="secundario" onClick={aoFechar}>Cancelar</Botao><Botao onClick={salvar} carregando={salvando}>Redefinir</Botao></>}>
      <Campo id="nova-senha" rotulo="Nova senha" obrigatorio erro={erro}>
        <Input id="nova-senha" type="password" autoComplete="new-password" value={senha} invalido={!!erro} onChange={(e) => { setSenha(e.target.value); setErro(''); }} />
      </Campo>
    </Modal>
  );
}
