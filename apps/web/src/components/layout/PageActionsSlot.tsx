import { type ReactNode, createContext, useContext, useState } from 'react';

type PageActionsSlotValue = {
  slot: HTMLElement | null;
  setSlot: (element: HTMLElement | null) => void;
};

const PageActionsSlotContext = createContext<PageActionsSlotValue | null>(null);

/** Aloja el nodo del encabezado donde `PageActions` monta las acciones de la página. */
export function PageActionsSlotProvider({ children }: { children: ReactNode }) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);

  return <PageActionsSlotContext value={{ slot, setSlot }}>{children}</PageActionsSlotContext>;
}

export function usePageActionsSlot(): PageActionsSlotValue {
  const value = useContext(PageActionsSlotContext);
  if (!value) throw new Error('PageActions y PageHeader deben renderizarse dentro de AppLayout.');
  return value;
}
