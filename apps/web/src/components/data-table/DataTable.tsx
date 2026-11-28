import InputAdornment from '@mui/material/InputAdornment';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { DataGrid } from '@mui/x-data-grid';
import type { DataGridProps, GridColDef, GridValidRowModel } from '@mui/x-data-grid';
import { Search } from 'lucide-react';
import { type ReactNode, useMemo, useState } from 'react';
import { useDebounced } from '../../lib/useDebounced';
import { DEFAULT_PAGE_SIZE, GRID_LOCALE_TEXT, PAGE_SIZE_OPTIONS } from './data-table.config';
import type { RowActionsBuilder } from './row-actions';
import { buildActionsColumn, ROW_ACTION_CLASS, ROW_ACTION_OPEN_CLASS } from './RowActionsCell';

/**
 * `fill` (por defecto): ocupa el alto restante del padre, que debe ser una columna flex con alto definido.
 * `content`: el alto lo da el contenido (tablas embebidas en detalles o formularios).
 */
export type DataTableFit = 'content' | 'fill';

type DataTableProps<Row extends GridValidRowModel> = Omit<
  DataGridProps<Row>,
  'columns' | 'rows' | 'autoHeight' | 'pageSizeOptions' | 'pagination' | 'filterModel'
> & {
  rows: Row[];
  columns: GridColDef<Row>[];
  /** Acciones de fila en el menú de tres puntos. Sin ninguna fila con acciones, no hay columna. */
  rowActions?: RowActionsBuilder<Row>;
  /** Muestra la búsqueda rápida sobre las columnas visibles (con su `valueGetter`, si lo tienen). */
  searchPlaceholder?: string;
  /** Contenido a la derecha de la búsqueda (filtros, botones). */
  toolbarExtra?: ReactNode;
  emptyMessage?: string;
  fit?: DataTableFit;
  /**
   * Para grillas anchas (con scroll horizontal): la columna de acciones queda fija a la derecha y
   * su botón siempre visible.
   */
  pinActions?: boolean;
};

const FILL_PAPER_SX = {
  flex: 1,
  minHeight: 320,
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
} as const;

/** Los botones de acción de fila aparecen al pasar el mouse o enfocar la fila; en táctiles siempre se ven. */
const REVEAL_ROW_ACTIONS_SX = {
  '@media (hover: hover)': {
    [`& .${ROW_ACTION_CLASS}:not(.${ROW_ACTION_OPEN_CLASS})`]: { opacity: 0 },
    [`& .MuiDataGrid-row:hover .${ROW_ACTION_CLASS}, & .MuiDataGrid-row:focus-within .${ROW_ACTION_CLASS}`]:
      { opacity: 1 },
  },
} as const;

const PINNED_ACTIONS_SX = {
  '& .MuiDataGrid-cell[data-field="__actions"], & .MuiDataGrid-columnHeader[data-field="__actions"]': {
    position: 'sticky',
    right: 0,
    zIndex: 2,
    bgcolor: 'background.paper',
    borderLeft: 1,
    borderColor: 'divider',
  },
  '& .MuiDataGrid-row:hover .MuiDataGrid-cell[data-field="__actions"]': { bgcolor: 'secondary.main' },
} as const;

const GRID_LOOK_SX = {
  border: 0,
  borderRadius: 0,
  fontSize: 14,
  '--DataGrid-t-color-border-base': 'var(--mui-palette-divider)',
  '--DataGrid-t-header-background-base': 'transparent',
  '--DataGrid-t-color-background-base': 'transparent',
  '& .MuiDataGrid-columnHeaders': { borderTop: 0 },
  '& .MuiDataGrid-columnHeaderTitle': { fontWeight: 500 },
  '& .MuiDataGrid-columnSeparator': { display: 'none' },
  '& .MuiDataGrid-row:hover': { bgcolor: 'secondary.main' },
  '& .MuiDataGrid-cell:focus, & .MuiDataGrid-columnHeader:focus': { outline: 'none' },
  '& .MuiDataGrid-cell:focus-within, & .MuiDataGrid-columnHeader:focus-within': { outline: 'none' },
} as const;

/** Listado estándar: densidad compacta, español, búsqueda opcional, paginado y acciones de fila. */
export function DataTable<Row extends GridValidRowModel>({
  rows,
  columns,
  rowActions,
  searchPlaceholder,
  toolbarExtra,
  emptyMessage,
  fit = 'fill',
  pinActions = false,
  localeText,
  initialState,
  sx,
  ...gridProps
}: DataTableProps<Row>) {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search);
  const quickFilterValues = useMemo(
    () => debouncedSearch.split(/\s+/).filter(Boolean),
    [debouncedSearch],
  );

  const hasActions = rowActions !== undefined && rows.some((row) => rowActions(row).length > 0);
  const allColumns = [...columns, ...(hasActions ? [buildActionsColumn(rowActions)] : [])];
  const hasToolbar = searchPlaceholder !== undefined || toolbarExtra !== undefined;

  return (
    <Paper sx={fit === 'fill' ? FILL_PAPER_SX : { overflow: 'hidden' }}>
      {hasToolbar && (
        <Stack
          direction="row"
          spacing={1.5}
          sx={{ alignItems: 'center', p: 1.5, borderBottom: 1, borderColor: 'divider' }}
        >
          {searchPlaceholder !== undefined && (
            <TextField
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={searchPlaceholder}
              slotProps={{
                htmlInput: { 'aria-label': searchPlaceholder },
                input: {
                  startAdornment: (
                    <InputAdornment position="start" sx={{ ml: 1, mr: 0 }}>
                      <Search size={16} />
                    </InputAdornment>
                  ),
                },
              }}
              sx={{ width: { xs: '100%', sm: 320 } }}
            />
          )}
          {toolbarExtra}
        </Stack>
      )}
      <DataGrid
        disableRowSelectionOnClick
        density="compact"
        sx={[
          GRID_LOOK_SX,
          pinActions ? PINNED_ACTIONS_SX : REVEAL_ROW_ACTIONS_SX,
          fit === 'fill' && { flex: 1, minHeight: 0 },
          ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
        ]}
        {...gridProps}
        rows={rows}
        columns={allColumns}
        autoHeight={fit === 'content'}
        pagination
        pageSizeOptions={PAGE_SIZE_OPTIONS}
        filterModel={{ items: [], quickFilterValues }}
        initialState={{
          ...initialState,
          pagination: { paginationModel: { pageSize: DEFAULT_PAGE_SIZE } },
        }}
        localeText={{
          ...GRID_LOCALE_TEXT,
          ...(emptyMessage && { noRowsLabel: emptyMessage }),
          ...localeText,
        }}
      />
    </Paper>
  );
}
