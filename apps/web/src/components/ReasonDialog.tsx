import DialogContentText from '@mui/material/DialogContentText';
import { useMutation } from '@tanstack/react-query';
import { useForm } from '@tanstack/react-form';
import { createCallable } from 'react-call';
import { z } from 'zod';
import { notify } from './AppSnackbar';
import { EXIT_ANIMATION_MS } from './ConfirmDialog';
import { FormTextField } from './form/FormFields';
import { FormModal } from './FormModal';

type Props = {
  title: string;
  description?: string;
  label: string;
  submitLabel: string;
  /** Con `true` (por defecto) el texto es obligatorio. */
  required?: boolean;
  destructive?: boolean;
  successMessage?: string;
  run: (text: string) => Promise<unknown>;
};

function Body({
  title,
  description,
  label,
  submitLabel,
  required = true,
  destructive,
  successMessage,
  run,
  open,
  onClose,
}: Props & { open: boolean; onClose: () => void }) {
  const mutation = useMutation({ mutationFn: run });
  const schema = z.object({
    text: required
      ? z.string().trim().min(1, `${label} es obligatorio`).max(300, 'Máximo 300 caracteres')
      : z.string().trim().max(300, 'Máximo 300 caracteres'),
  });
  const form = useForm({
    defaultValues: { text: '' },
    validators: { onChange: schema },
    onSubmit: ({ value }) =>
      mutation.mutate(schema.parse(value).text, {
        onSuccess: () => {
          if (successMessage) notify.success(successMessage);
          onClose();
        },
      }),
  });

  return (
    <FormModal
      open={open}
      title={title}
      submitLabel={submitLabel}
      destructive={destructive}
      maxWidth="xs"
      onClose={onClose}
      onSubmit={() => form.handleSubmit()}
      pending={mutation.isPending}
      error={mutation.error}
    >
      {description && <DialogContentText>{description}</DialogContentText>}
      <form.Field name="text">
        {(field) => (
          <FormTextField field={field} label={label} required={required} multiline rows={3} autoFocus />
        )}
      </form.Field>
    </FormModal>
  );
}

/**
 * Diálogo que pide un texto (motivo, observación) y ejecuta una acción con él:
 * `ReasonDialog.call({ title, label, submitLabel, run })`. Su Root se monta en la página.
 */
export const ReasonDialog = createCallable<Props, void>(({ call, ...props }) => (
  <Body {...props} open={!call.ended} onClose={() => call.end()} />
), EXIT_ANIMATION_MS);
