import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import type { AnyFieldApi } from '@tanstack/react-form';
import { useId } from 'react';
import { fieldErrorOf } from './FormFields';

type Option = { value: string; label: string };

type FormAutocompleteFieldProps = {
  field: AnyFieldApi;
  label: string;
  options: Option[];
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  helperText?: string;
  loading?: boolean;
  noOptionsText?: string;
};

/** Select con búsqueda enlazado a un `form.Field` (el valor es el `value` de la opción, o `''`). */
export function FormAutocompleteField({
  field,
  label,
  options,
  required,
  disabled,
  placeholder,
  helperText,
  loading,
  noOptionsText = 'Sin resultados',
}: FormAutocompleteFieldProps) {
  const id = useId();
  const error = fieldErrorOf(field);
  const selected = options.find((option) => option.value === field.state.value) ?? null;

  return (
    <Box sx={{ width: '100%', minWidth: 0 }}>
      <Typography component="label" htmlFor={id} sx={{ display: 'block', mb: 0.5, fontSize: 13, fontWeight: 500 }}>
        {label}
        {required && (
          <Typography component="span" aria-hidden sx={{ color: 'error.main', ml: 0.25 }}>
            *
          </Typography>
        )}
      </Typography>
      <Autocomplete
        id={id}
        options={options}
        value={selected}
        disabled={disabled}
        loading={loading}
        loadingText="Cargando…"
        noOptionsText={noOptionsText}
        isOptionEqualToValue={(option, value) => option.value === value.value}
        getOptionLabel={(option) => option.label}
        onChange={(_event, option) => field.handleChange(option?.value ?? '')}
        onBlur={field.handleBlur}
        renderInput={(params) => (
          <TextField
            {...params}
            placeholder={placeholder}
            error={Boolean(error)}
            helperText={error ?? helperText}
          />
        )}
        slotProps={{ popper: { sx: { zIndex: 'modal' } } }}
        fullWidth
      />
    </Box>
  );
}
