import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormHelperText from '@mui/material/FormHelperText';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Switch from '@mui/material/Switch';
import TextField, { type TextFieldProps } from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import type { AnyFieldApi } from '@tanstack/react-form';
import { type ReactNode, useId } from 'react';

/** Mensaje de error del campo; recién aparece al tocarlo o al intentar enviar el formulario. */
export function fieldErrorOf(field: AnyFieldApi): string | undefined {
  if (!field.state.meta.isTouched) return undefined;
  const error: unknown = field.state.meta.errors[0];
  if (!error) return undefined;
  return typeof error === 'string' ? error : ((error as { message?: string }).message ?? undefined);
}

type FieldProps = {
  field: AnyFieldApi;
  label: string;
  helperText?: ReactNode;
  required?: boolean;
  disabled?: boolean;
};

/** Los campos se reparten el ancho cuando van en una fila (`Stack direction="row"`). */
const FIELD_BOX_SX = { width: '100%', minWidth: 0 } as const;

function FieldLabel({
  id,
  labelId,
  label,
  required,
}: {
  id: string;
  /** Id del `<label>`: los `Select` de MUI lo usan en `labelId` para asociarse a su etiqueta. */
  labelId?: string;
  label: string;
  required?: boolean;
}) {
  return (
    <Typography
      component="label"
      id={labelId}
      htmlFor={id}
      sx={{ display: 'block', mb: 0.5, fontSize: 13, fontWeight: 500 }}
    >
      {label}
      {required && (
        <Typography component="span" aria-hidden sx={{ color: 'error.main', ml: 0.25 }}>
          *
        </Typography>
      )}
    </Typography>
  );
}

/** Dato fijo (no editable) con el mismo aspecto que un campo. */
export function ReadOnlyField({ label, value }: { label: string; value: string }) {
  const id = useId();
  return (
    <Box sx={FIELD_BOX_SX}>
      <FieldLabel id={id} label={label} />
      <TextField id={id} fullWidth disabled value={value} />
    </Box>
  );
}

type TextFieldExtra = Pick<
  TextFieldProps,
  'type' | 'placeholder' | 'autoFocus' | 'autoComplete' | 'multiline' | 'rows' | 'slotProps'
>;

/** Campo de texto (también número, clave, email…) enlazado a un `form.Field` de TanStack Form. */
export function FormTextField({
  field,
  label,
  helperText,
  required,
  disabled,
  ...textFieldProps
}: FieldProps & TextFieldExtra) {
  const id = useId();
  const error = fieldErrorOf(field);

  return (
    <Box sx={FIELD_BOX_SX}>
      <FieldLabel id={id} label={label} required={required} />
      <TextField
        id={id}
        fullWidth
        disabled={disabled}
        value={field.state.value ?? ''}
        onBlur={field.handleBlur}
        onChange={(event) => field.handleChange(event.target.value)}
        error={Boolean(error)}
        helperText={error ?? helperText}
        {...textFieldProps}
      />
    </Box>
  );
}

type SelectOption = { value: string; label: string };

/** Select de opciones fijas enlazado a un `form.Field`. */
export function FormSelectField({
  field,
  label,
  helperText,
  required,
  disabled,
  options,
}: FieldProps & { options: SelectOption[] }) {
  const id = useId();
  const error = fieldErrorOf(field);

  return (
    <FormControl fullWidth error={Boolean(error)} disabled={disabled}>
      <FieldLabel id={id} labelId={`${id}-label`} label={label} required={required} />
      <Select
        id={id}
        labelId={`${id}-label`}
        displayEmpty
        value={field.state.value ?? ''}
        onBlur={field.handleBlur}
        onChange={(event) => field.handleChange(event.target.value)}
      >
        {options.map((option) => (
          <MenuItem key={option.value} value={option.value}>
            {option.label}
          </MenuItem>
        ))}
      </Select>
      {(error ?? helperText) && <FormHelperText>{error ?? helperText}</FormHelperText>}
    </FormControl>
  );
}

/** Interruptor (on/off) enlazado a un `form.Field` booleano. */
export function FormSwitchField({
  field,
  label,
  helperText,
  disabled,
}: Omit<FieldProps, 'required'>) {
  const error = fieldErrorOf(field);

  return (
    <FormControl error={Boolean(error)} disabled={disabled}>
      <FormControlLabel
        label={label}
        control={
          <Switch
            checked={Boolean(field.state.value)}
            onBlur={field.handleBlur}
            onChange={(event) => field.handleChange(event.target.checked)}
          />
        }
      />
      {(error ?? helperText) && <FormHelperText>{error ?? helperText}</FormHelperText>}
    </FormControl>
  );
}

/** Casilla enlazada a un `form.Field` booleano. */
export function FormCheckboxField({
  field,
  label,
  helperText,
  disabled,
}: Omit<FieldProps, 'required'>) {
  const error = fieldErrorOf(field);

  return (
    <FormControl error={Boolean(error)} disabled={disabled}>
      <FormControlLabel
        label={label}
        control={
          <Checkbox
            size="small"
            checked={Boolean(field.state.value)}
            onBlur={field.handleBlur}
            onChange={(event) => field.handleChange(event.target.checked)}
          />
        }
      />
      {(error ?? helperText) && <FormHelperText>{error ?? helperText}</FormHelperText>}
    </FormControl>
  );
}

/** Fecha como `yyyy-MM-dd` (input nativo; el navegador la muestra en el formato de su idioma). */
export function FormDateField(props: FieldProps & Pick<TextFieldProps, 'autoFocus'>) {
  return <FormTextField {...props} type="date" />;
}
