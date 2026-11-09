import type { LucideIcon } from 'lucide-react';

/** Acción de fila: se muestra en el menú de tres puntos (o como ícono si es la única). */
export type RowAction = {
  label: string;
  icon: LucideIcon;
  onSelect: () => void;
  tone?: 'default' | 'destructive';
  disabled?: boolean;
};

/** Devuelve las acciones disponibles para la fila; vacío si ninguna aplica (p. ej. por permisos). */
export type RowActionsBuilder<Row> = (row: Row) => RowAction[];
