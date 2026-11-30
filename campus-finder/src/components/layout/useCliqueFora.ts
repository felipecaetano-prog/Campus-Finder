import { useEffect, type RefObject } from 'react';

export function useCliqueFora(ref: RefObject<HTMLElement | null>, ativo: boolean, aoFechar: () => void) {
  useEffect(() => {
    if (!ativo) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) aoFechar();
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && aoFechar();
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [ref, ativo, aoFechar]);
}
