import IconButton from '@mui/material/IconButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Tooltip from '@mui/material/Tooltip';
import type { GridColDef, GridValidRowModel } from '@mui/x-data-grid';
import { EllipsisVertical } from 'lucide-react';
import { type MouseEvent, useState } from 'react';
import type { RowAction, RowActionsBuilder } from './row-actions';

/** Clases que `DataTable` usa para mostrar el botón solo al pasar el mouse por la fila. */
export const ROW_ACTION_CLASS = 'row-action';
/** Mantiene visible el botón mientras su menú está abierto. */
export const ROW_ACTION_OPEN_CLASS = 'row-action--open';

function SingleActionButton({ action }: { action: RowAction }) {
  const Icon = action.icon;
  return (
    <Tooltip title={action.label}>
      <span>
        <IconButton
          size="small"
          className={ROW_ACTION_CLASS}
          aria-label={action.label}
          color={action.tone === 'destructive' ? 'error' : 'default'}
          disabled={action.disabled}
          onClick={action.onSelect}
        >
          <Icon size={16} />
        </IconButton>
      </span>
    </Tooltip>
  );
}

function RowActionsCell({ actions }: { actions: RowAction[] }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  if (actions.length === 0) return null;
  if (actions.length === 1) return <SingleActionButton action={actions[0]} />;

  const close = () => setAnchor(null);

  return (
    <>
      <IconButton
        size="small"
        className={anchor ? `${ROW_ACTION_CLASS} ${ROW_ACTION_OPEN_CLASS}` : ROW_ACTION_CLASS}
        aria-label="Acciones"
        aria-haspopup="menu"
        onClick={(event: MouseEvent<HTMLElement>) => setAnchor(event.currentTarget)}
      >
        <EllipsisVertical size={16} />
      </IconButton>
      <Menu
        open={anchor !== null}
        anchorEl={anchor}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <MenuItem
              key={action.label}
              disabled={action.disabled}
              onClick={() => {
                close();
                action.onSelect();
              }}
              sx={action.tone === 'destructive' ? { color: 'error.main' } : undefined}
            >
              <ListItemIcon sx={{ color: 'inherit', minWidth: 28 }}>
                <Icon size={16} />
              </ListItemIcon>
              {action.label}
            </MenuItem>
          );
        })}
      </Menu>
    </>
  );
}

export function buildActionsColumn<Row extends GridValidRowModel>(
  rowActions: RowActionsBuilder<Row>,
): GridColDef<Row> {
  return {
    field: '__actions',
    headerName: '',
    width: 56,
    align: 'right',
    sortable: false,
    filterable: false,
    disableColumnMenu: true,
    disableExport: true,
    resizable: false,
    renderCell: ({ row }) => <RowActionsCell actions={rowActions(row)} />,
  };
}
