import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { usePageActionsSlot } from './PageActionsSlot';

/**
 * Declara las acciones de la página (botones); se muestran a la derecha del título, en el header.
 * Uso: `<PageActions><Button variant="contained">Nuevo</Button></PageActions>`.
 */
export function PageActions({ children }: { children: ReactNode }) {
  const { slot } = usePageActionsSlot();
  return slot ? createPortal(children, slot) : null;
}
