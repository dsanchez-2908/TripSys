import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';

type FilterOption = { value: string; label: string };

type FilterSelectProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: FilterOption[];
  /** Texto de la opción que limpia el filtro. */
  allLabel?: string;
  minWidth?: number;
};

/** Select compacto para filtros de listados; el valor `''` significa "todos". */
export function FilterSelect({
  label,
  value,
  onChange,
  options,
  allLabel = 'Todos',
  minWidth = 160,
}: FilterSelectProps) {
  return (
    <Select
      value={value}
      displayEmpty
      onChange={(event) => onChange(event.target.value)}
      inputProps={{ 'aria-label': label }}
      renderValue={(selected) => {
        const text = options.find((option) => option.value === selected)?.label ?? allLabel;
        return selected === '' ? `${label}: ${allLabel}` : text;
      }}
      sx={{ minWidth }}
    >
      <MenuItem value="">{allLabel}</MenuItem>
      {options.map((option) => (
        <MenuItem key={option.value} value={option.value}>
          {option.label}
        </MenuItem>
      ))}
    </Select>
  );
}
