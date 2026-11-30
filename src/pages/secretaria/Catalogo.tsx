// RF06 — Consulta do catálogo interno com filtros combináveis.
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { MapPin, PackagePlus, Pencil, Search, SearchX, SlidersHorizontal, X } from 'lucide-react';
import type { Categoria, StatusObjetoEncontrado } from '../../types';
import { useBanco } from '../../data/db';
import { listarCatalogo, type FiltrosCatalogo } from '../../services/catalogo.service';
import { tentar } from '../../lib/errors';
import { CATEGORIAS, STATUS_OBJETO } from '../../lib/constants';
import { formatarData, hojeISO } from '../../lib/format';
import { Botao, LinkBotao } from '../../components/ui/Button';
import { CategoriaTag, StatusObjetoBadge } from '../../components/ui/Badge';
import { Campo, Input, Select } from '../../components/ui/Form';
import { Card, CabecalhoPagina, ErroView, EstadoVazio } from '../../components/ui/Layout';
import { cn } from '../../lib/cn';

const VAZIO: Required<FiltrosCatalogo> = { nome: '', categoria: '', local: '', dataDe: '', dataAte: '', status: '' };

export default function Catalogo() {
  useBanco();
  const navegar = useNavigate();
  const [f, setF] = useState(VAZIO);
  const [mostrarFiltros, setMostrarFiltros] = useState(false);
  const set = <K extends keyof FiltrosCatalogo>(k: K, v: string) => setF((p) => ({ ...p, [k]: v }));

  const r = tentar(() => ({ itens: listarCatalogo(f), total: listarCatalogo().length }));
  if (r.erro) return <ErroView erro={r.erro} />;
  const { itens, total } = r.dados;
  const ativos = Object.entries(f).filter(([k, v]) => k !== 'nome' && v).length;

  return (
    <>
      <CabecalhoPagina
        titulo="Catálogo interno"
        subtitulo="Objetos entregues na secretaria. Visível apenas para a equipe."
        acoes={<LinkBotao to="/secretaria/catalogo/novo" icone={<PackagePlus className="size-4.5" />}>Cadastrar objeto</LinkBotao>}
      />

      <Card className="mb-4 p-4">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-slate-400" />
            <label htmlFor="busca-nome" className="sr-only">Buscar por nome</label>
            <Input id="busca-nome" value={f.nome} onChange={(e) => set('nome', e.target.value)} placeholder="Buscar por nome ou descrição…" className="pl-10" />
          </div>
          <Botao
            variante="secundario"
            className="lg:hidden"
            onClick={() => setMostrarFiltros((v) => !v)}
            icone={<SlidersHorizontal className="size-4" />}
            aria-expanded={mostrarFiltros}
          >
            Filtros{ativos > 0 && <span className="rounded-full bg-brand-600 px-1.5 text-[11px] text-white">{ativos}</span>}
          </Botao>
        </div>

        <div className={cn('mt-4 gap-3 sm:grid-cols-2 lg:grid-cols-5', mostrarFiltros ? 'grid' : 'hidden lg:grid')}>
          <Campo id="f-categoria" rotulo="Categoria">
            <Select id="f-categoria" value={f.categoria} onChange={(e) => set('categoria', e.target.value as Categoria | '')}>
              <option value="">Todas</option>
              {CATEGORIAS.map((c) => <option key={c.valor} value={c.valor}>{c.rotulo}</option>)}
            </Select>
          </Campo>
          <Campo id="f-local" rotulo="Local">
            <Input id="f-local" value={f.local} onChange={(e) => set('local', e.target.value)} placeholder="Ex.: biblioteca" />
          </Campo>
          <Campo id="f-de" rotulo="Recebido de">
            <Input id="f-de" type="date" max={f.dataAte || hojeISO()} value={f.dataDe} onChange={(e) => set('dataDe', e.target.value)} />
          </Campo>
          <Campo id="f-ate" rotulo="Até">
            <Input id="f-ate" type="date" min={f.dataDe || undefined} max={hojeISO()} value={f.dataAte} onChange={(e) => set('dataAte', e.target.value)} />
          </Campo>
          <Campo id="f-status" rotulo="Status">
            <Select id="f-status" value={f.status} onChange={(e) => set('status', e.target.value as StatusObjetoEncontrado | '')}>
              <option value="">Todos</option>
              {(Object.keys(STATUS_OBJETO) as StatusObjetoEncontrado[]).map((s) => <option key={s} value={s}>{STATUS_OBJETO[s].rotulo}</option>)}
            </Select>
          </Campo>
        </div>
      </Card>

      <div className="mb-3 flex items-center justify-between text-sm text-slate-500">
        <p>
          <strong className="text-slate-800">{itens.length}</strong> de {total} objetos
        </p>
        {(ativos > 0 || f.nome) && (
          <button onClick={() => setF(VAZIO)} className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:text-brand-800">
            <X className="size-4" /> Limpar filtros
          </button>
        )}
      </div>

      {itens.length === 0 ? (
        <EstadoVazio
          icone={<SearchX className="size-7" />}
          titulo={total === 0 ? 'Nenhum objeto cadastrado' : 'Nenhum objeto encontrado'}
          descricao={total === 0 ? 'Cadastre o primeiro item entregue na secretaria.' : 'Tente remover algum filtro ou buscar por outro termo.'}
          acao={total === 0 ? <LinkBotao to="/secretaria/catalogo/novo">Cadastrar objeto</LinkBotao> : <Botao variante="secundario" onClick={() => setF(VAZIO)}>Limpar filtros</Botao>}
        />
      ) : (
        <>
          {/* Tabela (desktop) */}
          <Card className="hidden overflow-hidden md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/80 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Objeto</th>
                  <th className="px-4 py-3">Local encontrado</th>
                  <th className="px-4 py-3">Recebido</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Cadastrado por</th>
                  <th className="px-4 py-3"><span className="sr-only">Ações</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {itens.map(({ objeto, cadastradoPor }) => (
                  <tr key={objeto.id} className="cursor-pointer transition hover:bg-slate-50/70" onClick={() => navegar(`/secretaria/catalogo/${objeto.id}/editar`)}>
                    <td className="max-w-xs px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{objeto.nome}</p>
                      <div className="mt-1 flex items-center gap-2">
                        <CategoriaTag categoria={objeto.categoria} />
                        <span className="truncate text-xs text-slate-400">{objeto.descricaoDetalhada}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">{objeto.localEncontrado}</td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-slate-600">{formatarData(objeto.dataRecebimento)}</td>
                    <td className="px-4 py-3.5"><StatusObjetoBadge status={objeto.status} tamanho="sm" /></td>
                    <td className="px-4 py-3.5 text-slate-600">{cadastradoPor}</td>
                    <td className="px-4 py-3.5 text-right">
                      <Link to={`/secretaria/catalogo/${objeto.id}/editar`} onClick={(e) => e.stopPropagation()} className="inline-flex rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label={`Editar ${objeto.nome}`}>
                        <Pencil className="size-4" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          {/* Cartões (celular) */}
          <ul className="space-y-3 md:hidden">
            {itens.map(({ objeto, cadastradoPor }) => (
              <li key={objeto.id}>
                <Link to={`/secretaria/catalogo/${objeto.id}/editar`} className="block rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-semibold text-slate-900">{objeto.nome}</p>
                    <StatusObjetoBadge status={objeto.status} tamanho="sm" />
                  </div>
                  <div className="mt-1.5"><CategoriaTag categoria={objeto.categoria} /></div>
                  <p className="mt-2 flex items-center gap-1.5 text-[13px] text-slate-500">
                    <MapPin className="size-3.5" /> {objeto.localEncontrado}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">Recebido em {formatarData(objeto.dataRecebimento)} por {cadastradoPor}</p>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
