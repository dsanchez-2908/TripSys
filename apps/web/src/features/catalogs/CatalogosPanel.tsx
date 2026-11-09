import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import type { GridColDef } from '@mui/x-data-grid';
import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import { Pencil, Plus, ToggleLeft, ToggleRight } from 'lucide-react';
import { useState } from 'react';
import type { CatalogDescription, CatalogItem, CatalogName } from '../../api/catalogs';
import { notify } from '../../components/AppSnackbar';
import { DataTable } from '../../components/data-table/DataTable';
import type { RowAction } from '../../components/data-table/row-actions';
import { SectionCard } from '../../components/SectionCard';
import { StateChip } from '../../components/StateChip';
import { formatMoney } from '../../lib/format';
import { ActivoChip } from '../status/StatusChips';
import { CATALOG_FIELD_LABELS, CatalogItemDialog } from './CatalogItemDialog';
import {
  catalogDescriptionsQueryOptions,
  catalogQueryOptions,
  useUpdateCatalogItem,
} from './catalogs.queries';

function columnsFor(catalog: CatalogDescription): GridColDef<CatalogItem>[] {
  return [
    { field: 'nombre', headerName: 'Nombre', flex: 1, minWidth: 200 },
    ...catalog.fields.map((field): GridColDef<CatalogItem> => {
      const headerName = CATALOG_FIELD_LABELS[field.key] ?? field.key;
      if (field.kind === 'bool') {
        return {
          field: field.key,
          headerName,
          width: 190,
          valueGetter: (_value, row) => (row[field.key] ? 'Sí' : 'No'),
          renderCell: ({ row }) => (
            <StateChip tone={row[field.key] ? 'success' : 'neutral'} label={row[field.key] ? 'Sí' : 'No'} />
          ),
        };
      }
      return {
        field: field.key,
        headerName,
        width: 170,
        align: 'right',
        headerAlign: 'right',
        valueGetter: (_value, row) => {
          const value = row[field.key];
          if (value === null || value === undefined) return '—';
          if (field.key === 'porcentaje') return `${value} %`;
          if (field.key === 'monto') return formatMoney(Number(value));
          return String(value);
        },
      };
    }),
    {
      field: 'activo',
      headerName: 'Estado',
      width: 110,
      valueGetter: (_value, row) => (row.activo ? 'Activo' : 'Inactivo'),
      renderCell: ({ row }) => <ActivoChip activo={row.activo} />,
    },
  ];
}

function CatalogTable({ catalog }: { catalog: CatalogDescription }) {
  const { data } = useQuery(catalogQueryOptions(catalog.name as CatalogName, true));
  const update = useUpdateCatalogItem(catalog.name);

  const rowActions = catalog.editable
    ? (item: CatalogItem): RowAction[] => [
        { label: 'Editar', icon: Pencil, onSelect: () => CatalogItemDialog.call({ catalog, item }) },
        {
          label: item.activo ? 'Desactivar' : 'Activar',
          icon: item.activo ? ToggleLeft : ToggleRight,
          onSelect: () =>
            update.mutate(
              { id: item.id, input: { activo: !item.activo } },
              {
                onSuccess: () => notify.success(item.activo ? 'Elemento desactivado.' : 'Elemento activado.'),
                onError: (error) => notify.error(error.message),
              },
            ),
        },
      ]
    : undefined;

  return (
    <SectionCard
      title={catalog.label}
      actions={
        catalog.editable && (
          <Button
            size="small"
            variant="contained"
            startIcon={<Plus size={14} />}
            onClick={() => CatalogItemDialog.call({ catalog })}
          >
            Nuevo
          </Button>
        )
      }
    >
      <Stack spacing={2}>
        {!catalog.editable && (
          <Alert severity="info">Este catálogo es fijo: se puede consultar pero no modificar.</Alert>
        )}
        <DataTable
          rows={data ?? []}
          columns={columnsFor(catalog)}
          rowActions={rowActions}
          fit="content"
          hideFooter
          emptyMessage="El catálogo no tiene elementos."
        />
      </Stack>
    </SectionCard>
  );
}

/** Catálogos editables (tipos, duraciones, becas, medios de pago…) con CRUD genérico. */
export function CatalogosPanel() {
  const { data: catalogs } = useSuspenseQuery(catalogDescriptionsQueryOptions);
  const [selected, setSelected] = useState(catalogs[0]?.name ?? '');
  const catalog = catalogs.find((item) => item.name === selected) ?? catalogs[0];
  if (!catalog) return null;

  return (
    <Stack spacing={2}>
      <div>
        <Select
          value={catalog.name}
          onChange={(event) => setSelected(event.target.value)}
          inputProps={{ 'aria-label': 'Catálogo' }}
          sx={{ minWidth: 260 }}
        >
          {catalogs.map((item) => (
            <MenuItem key={item.name} value={item.name}>
              {item.label}
            </MenuItem>
          ))}
        </Select>
      </div>
      <CatalogTable key={catalog.name} catalog={catalog} />
      <CatalogItemDialog />
    </Stack>
  );
}
