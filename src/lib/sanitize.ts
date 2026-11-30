// Sanitização de entrada (HU14).
// O React já escapa tudo que é renderizado (proteção contra XSS na saída);
// aqui limpamos a entrada antes de gravar: removemos caracteres de controle,
// tags HTML e limitamos o tamanho. No back-end real, o Prisma usa consultas
// parametrizadas, o que elimina SQL Injection.

// eslint-disable-next-line no-control-regex
const CONTROLE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const TAGS = /<\/?[a-z!][^>]*>/gi;

export function sanitizar(valor: unknown, max = 2000): string {
  if (typeof valor !== 'string') return '';
  return valor.normalize('NFC').replace(CONTROLE, '').replace(TAGS, '').trim().slice(0, max);
}

/** Normaliza para busca: sem acento, minúsculo. */
export function normalizarBusca(v: string): string {
  return v
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}
