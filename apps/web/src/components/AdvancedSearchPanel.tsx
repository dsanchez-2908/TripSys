import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Collapse from '@mui/material/Collapse';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react';
import { type ReactNode, useEffect, useId, useState } from 'react';
import { formatDate, formatMoney } from '../lib/format';

type Option = { value: string; label: string };

type BaseField = { label: string };

/** Un campo del panel: cada `key` guarda su valor como texto (vacío = sin filtro). */
export type SearchField =
  | (BaseField & { type: 'text'; key: string; placeholder?: string })
  | (BaseField & { type: 'select'; key: string; options: Option[] })
  | (BaseField & { type: 'boolean'; key: string; trueLabel?: string; falseLabel?: string })
  | (BaseField & { type: 'autocomplete'; key: string; options: Option[]; loading?: boolean })
  | (BaseField & { type: 'dateRange'; fromKey: string; toKey: string })
  | (BaseField & { type: 'numberRange'; fromKey: string; toKey: string; money?: boolean });

export type SearchValues = Record<string, string>;

type AdvancedSearchPanelProps = {
  fields: SearchField[];
  /** Filtros aplicados (los que usa la consulta al API). */
  value: SearchValues;
  onApply: (values: SearchValues) => void;
  /** Abre el panel de entrada (por defecto, colapsado). */
  defaultOpen?: boolean;
  title?: string;
};

const keysOf = (field: SearchField): string[] =>
  'key' in field ? [field.key] : [field.fromKey, field.toKey];

const clean = (values: SearchValues): SearchValues =>
  Object.fromEntries(Object.entries(values).filter(([, value]) => value.trim() !== ''));

function chipLabelOf(field: SearchField, values: SearchValues): string | null {
  switch (field.type) {
    case 'text':
      return values[field.key] ? `${field.label}: ${values[field.key]}` : null;
    case 'select':
    case 'autocomplete': {
      const value = values[field.key];
      if (!value) return null;
      return `${field.label}: ${field.options.find((option) => option.value === value)?.label ?? value}`;
    }
    case 'boolean': {
      const value = values[field.key];
      if (!value) return null;
      return `${field.label}: ${value === 'true' ? (field.trueLabel ?? 'Sí') : (field.falseLabel ?? 'No')}`;
    }
    case 'dateRange': {
      const from = values[field.fromKey];
      const to = values[field.toKey];
      if (!from && !to) return null;
      return `${field.label}: ${from ? formatDate(from) : '…'} – ${to ? formatDate(to) : '…'}`;
    }
    case 'numberRange': {
      const from = values[field.fromKey];
      const to = values[field.toKey];
      if (!from && !to) return null;
      const show = (raw: string) => (field.money ? formatMoney(Number(raw.replace(',', '.'))) : raw);
      return `${field.label}: ${from ? show(from) : '…'} – ${to ? show(to) : '…'}`;
    }
  }
}

function FieldBox({ label, htmlFor, children }: { label: string; htmlFor?: string; children: ReactNode }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography
        component="label"
        htmlFor={htmlFor}
        sx={{ display: 'block', mb: 0.5, fontSize: 13, fontWeight: 500 }}
      >
        {label}
      </Typography>
      {children}
    </Box>
  );
}

function RangeFields({
  label,
  type,
  fromValue,
  toValue,
  onFrom,
  onTo,
}: {
  label: string;
  type: 'date' | 'number';
  fromValue: string;
  toValue: string;
  onFrom: (value: string) => void;
  onTo: (value: string) => void;
}) {
  const id = useId();
  return (
    <FieldBox label={label} htmlFor={`${id}-from`}>
      <Stack direction="row" spacing={1}>
        <TextField
          id={`${id}-from`}
          type={type}
          value={fromValue}
          onChange={(event) => onFrom(event.target.value)}
          slotProps={{ htmlInput: { 'aria-label': `${label}: desde`, ...(type === 'number' ? { min: 0, step: 'any' } : {}) } }}
          placeholder="Desde"
          fullWidth
        />
        <TextField
          type={type}
          value={toValue}
          onChange={(event) => onTo(event.target.value)}
          slotProps={{ htmlInput: { 'aria-label': `${label}: hasta`, ...(type === 'number' ? { min: 0, step: 'any' } : {}) } }}
          placeholder="Hasta"
          fullWidth
        />
      </Stack>
    </FieldBox>
  );
}

function FieldInput({
  field,
  draft,
  set,
}: {
  field: SearchField;
  draft: SearchValues;
  set: (key: string, value: string) => void;
}) {
  const id = useId();

  switch (field.type) {
    case 'text':
      return (
        <FieldBox label={field.label} htmlFor={id}>
          <TextField
            id={id}
            value={draft[field.key] ?? ''}
            onChange={(event) => set(field.key, event.target.value)}
            placeholder={field.placeholder}
            fullWidth
          />
        </FieldBox>
      );
    case 'select':
    case 'boolean': {
      const options =
        field.type === 'select'
          ? field.options
          : [
              { value: 'true', label: field.trueLabel ?? 'Sí' },
              { value: 'false', label: field.falseLabel ?? 'No' },
            ];
      return (
        <FieldBox label={field.label} htmlFor={id}>
          <Select
            id={id}
            value={draft[field.key] ?? ''}
            displayEmpty
            onChange={(event) => set(field.key, event.target.value)}
            renderValue={(selected) =>
              options.find((option) => option.value === selected)?.label ?? 'Todos'
            }
            fullWidth
          >
            <MenuItem value="">Todos</MenuItem>
            {options.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </Select>
        </FieldBox>
      );
    }
    case 'autocomplete': {
      const selected = field.options.find((option) => option.value === draft[field.key]) ?? null;
      return (
        <FieldBox label={field.label} htmlFor={id}>
          <Autocomplete
            id={id}
            options={field.options}
            value={selected}
            loading={field.loading}
            loadingText="Cargando…"
            noOptionsText="Sin resultados"
            isOptionEqualToValue={(option, value) => option.value === value.value}
            getOptionLabel={(option) => option.label}
            onChange={(_event, option) => set(field.key, option?.value ?? '')}
            renderInput={(params) => <TextField {...params} placeholder="Todos" />}
            fullWidth
          />
        </FieldBox>
      );
    }
    case 'dateRange':
      return (
        <RangeFields
          label={field.label}
          type="date"
          fromValue={draft[field.fromKey] ?? ''}
          toValue={draft[field.toKey] ?? ''}
          onFrom={(value) => set(field.fromKey, value)}
          onTo={(value) => set(field.toKey, value)}
        />
      );
    case 'numberRange':
      return (
        <RangeFields
          label={field.label}
          type="number"
          fromValue={draft[field.fromKey] ?? ''}
          toValue={draft[field.toKey] ?? ''}
          onFrom={(value) => set(field.fromKey, value)}
          onTo={(value) => set(field.toKey, value)}
        />
      );
  }
}

/**
 * Sección colapsable «Búsqueda avanzada» para arriba de un listado. Cada pantalla declara sus
 * `fields`; el panel guarda los valores como texto y los entrega con «Buscar» (`onApply`).
 * Los filtros activos se ven siempre como chips con ✕, aun con el panel cerrado.
 * El filtrado es del servidor: la pantalla convierte `value` con `lib/search-filters` y lo incluye
 * en la query key.
 */
export function AdvancedSearchPanel({
  fields,
  value,
  onApply,
  defaultOpen = false,
  title = 'Búsqueda avanzada',
}: AdvancedSearchPanelProps) {
  const [open, setOpen] = useState(defaultOpen);
  const [draft, setDraft] = useState<SearchValues>(value);
  const panelId = useId();

  useEffect(() => setDraft(value), [value]);

  const chips = fields.flatMap((field) => {
    const label = chipLabelOf(field, value);
    return label ? [{ field, label }] : [];
  });

  const set = (key: string, next: string) => setDraft((current) => ({ ...current, [key]: next }));

  const apply = () => onApply(clean(draft));
  const clear = () => {
    setDraft({});
    onApply({});
  };
  const removeChip = (field: SearchField) => {
    const next = { ...value };
    for (const key of keysOf(field)) delete next[key];
    onApply(clean(next));
  };

  return (
    <Paper sx={{ overflow: 'hidden' }}>
      <Stack
        direction="row"
        sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1, px: 1.5, py: 0.75 }}
      >
        <Button
          color="inherit"
          onClick={() => setOpen((current) => !current)}
          aria-expanded={open}
          aria-controls={panelId}
          startIcon={<SlidersHorizontal size={16} />}
          endIcon={
            <ChevronDown
              size={16}
              style={{ transform: open ? 'rotate(180deg)' : undefined, transition: 'transform 150ms' }}
            />
          }
          sx={{ fontWeight: 600 }}
        >
          {title}
          {chips.length > 0 ? ` (${chips.length})` : ''}
        </Button>
        {chips.length > 0 && !open && (
          <Button size="small" color="inherit" onClick={clear}>
            Limpiar
          </Button>
        )}
      </Stack>

      <Collapse in={open} unmountOnExit>
        <Box
          id={panelId}
          component="form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            apply();
          }}
          sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}
        >
          <Box
            sx={{
              display: 'grid',
              gap: 2,
              gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
            }}
          >
            {fields.map((field) => (
              <FieldInput key={keysOf(field).join('|')} field={field} draft={draft} set={set} />
            ))}
          </Box>
          <Stack direction="row" spacing={1} sx={{ mt: 2, justifyContent: 'flex-end' }}>
            <Button color="inherit" onClick={clear}>
              Limpiar
            </Button>
            <Button type="submit" variant="contained" startIcon={<Search size={16} />}>
              Buscar
            </Button>
          </Stack>
        </Box>
      </Collapse>

      {chips.length > 0 && (
        <Stack
          direction="row"
          sx={{ flexWrap: 'wrap', gap: 0.75, px: 1.5, pb: 1.25, pt: open ? 1.25 : 0 }}
          aria-label="Filtros activos"
        >
          {chips.map(({ field, label }) => (
            <Chip
              key={keysOf(field).join('|')}
              size="small"
              label={label}
              onDelete={() => removeChip(field)}
              deleteIcon={<X size={14} aria-label={`Quitar filtro ${field.label}`} />}
            />
          ))}
        </Stack>
      )}
    </Paper>
  );
}
