// "Banco de dados" do protótipo: um objeto em memória persistido no
// localStorage. Toda escrita passa por transacao(), que trabalha numa
// cópia e só grava se nada falhar — o mesmo comportamento de uma
// transação atômica no PostgreSQL (HU14).
import { useSyncExternalStore } from 'react';
import type { Database } from '../types';
import { VERSAO_BANCO } from '../lib/constants';
import { criarSeed } from './seed';

const CHAVE = 'campus-finder:db';
let estado: Database | null = null;
const ouvintes = new Set<() => void>();

function salvar() {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(estado));
  } catch {
    /* navegação privada ou cota cheia: segue só em memória */
  }
}

function emitir() {
  ouvintes.forEach((fn) => fn());
}

function carregarSalvo(): Database | null {
  try {
    const bruto = localStorage.getItem(CHAVE);
    if (!bruto) return null;
    const db = JSON.parse(bruto) as Database;
    return db.versao === VERSAO_BANCO ? db : null;
  } catch {
    return null;
  }
}

export async function iniciarBanco(): Promise<void> {
  estado = carregarSalvo() ?? (await criarSeed());
  salvar();
  // Sincroniza abas: aluno numa aba e secretaria na outra veem as
  // notificações chegarem em tempo real.
  window.addEventListener('storage', (ev) => {
    if (ev.key !== CHAVE) return;
    const novo = carregarSalvo();
    if (novo) {
      estado = novo;
      emitir();
    }
  });
}

export async function restaurarDemonstracao(): Promise<void> {
  estado = await criarSeed();
  salvar();
  emitir();
}

export function lerBanco(): Database {
  if (!estado) throw new Error('Banco não iniciado');
  return estado;
}

export function assinar(fn: () => void): () => void {
  ouvintes.add(fn);
  return () => {
    ouvintes.delete(fn);
  };
}

/**
 * Executa fn sobre um rascunho. Se fn lançar erro, nada é gravado.
 * Se terminar, todas as alterações são aplicadas de uma vez.
 */
export function transacao<T>(fn: (tx: Database) => T): T {
  const rascunho = structuredClone(lerBanco());
  const resultado = fn(rascunho);
  estado = rascunho;
  salvar();
  emitir();
  return resultado;
}

/** Hook que re-renderiza o componente a cada alteração no banco. */
export function useBanco(): Database {
  return useSyncExternalStore(assinar, lerBanco);
}

export function novoId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function agoraISO(): string {
  return new Date().toISOString();
}
