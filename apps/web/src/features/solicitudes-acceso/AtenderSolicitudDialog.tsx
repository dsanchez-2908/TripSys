import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { useForm } from '@tanstack/react-form';
import { useState } from 'react';
import { createCallable } from 'react-call';
import { z } from 'zod';
import type { UserView } from '../../api/users';
import type { AccessRequest } from '../../api/solicitudes-acceso';
import { notify } from '../../components/AppSnackbar';
import { EXIT_ANIMATION_MS } from '../../components/ConfirmDialog';
import { FormTextField } from '../../components/form/FormFields';
import { PasswordField } from '../../components/form/PasswordField';
import { FieldList } from '../../components/FieldList';
import { FormModal } from '../../components/FormModal';
import { useDebounced } from '../../lib/useDebounced';
import { ROLE_LABELS } from '../session/role-labels';
import { usersQueryOptions } from '../users/users.queries';
import { useAttendAccessRequest } from './solicitudes-acceso.queries';

const schema = z.object({
  provisionalPassword: z.string(),
  observacion: z.string().trim().max(300, 'Máximo 300 caracteres'),
});

const userLabel = (user: UserView) =>
  `${user.apellido}, ${user.nombre} · ${user.username} (${ROLE_LABELS[user.role]})`;

/** Buscador de usuarios (servidor: `GET /usuarios?search=`). */
function UserPicker({
  initialSearch,
  value,
  onChange,
}: {
  initialSearch: string;
  value: UserView | null;
  onChange: (user: UserView | null) => void;
}) {
  const [input, setInput] = useState(initialSearch);
  const search = useDebounced(input.trim());
  const { data, isFetching } = useQuery({
    ...usersQueryOptions({ search }),
    enabled: search.length >= 2,
  });

  return (
    <Box>
      <Typography component="label" sx={{ display: 'block', mb: 0.5, fontSize: 13, fontWeight: 500 }}>
        Usuario (opcional)
      </Typography>
      <Autocomplete
        options={search.length >= 2 ? (data ?? []) : []}
        value={value}
        inputValue={input}
        loading={isFetching}
        loadingText="Buscando…"
        noOptionsText={search.length >= 2 ? 'No se encontraron usuarios' : 'Escribí al menos 2 letras'}
        filterOptions={(options) => options}
        isOptionEqualToValue={(option, selected) => option.id === selected.id}
        getOptionLabel={userLabel}
        onInputChange={(_event, text, reason) => {
          if (reason !== 'reset') setInput(text);
        }}
        onChange={(_event, user) => onChange(user)}
        renderInput={(params) => (
          <TextField {...params} placeholder="Buscá por nombre, usuario o email" />
        )}
        slotProps={{ popper: { sx: { zIndex: 'modal' } } }}
        fullWidth
      />
    </Box>
  );
}

function Body({
  request,
  open,
  onClose,
}: {
  request: AccessRequest;
  open: boolean;
  onClose: (attended: boolean) => void;
}) {
  const attend = useAttendAccessRequest();
  const [user, setUser] = useState<UserView | null>(null);
  const [userError, setUserError] = useState<string | null>(null);

  const form = useForm({
    defaultValues: { provisionalPassword: '', observacion: '' },
    validators: { onChange: schema },
    onSubmit: ({ value }) => {
      const password = value.provisionalPassword.trim();
      if (password && !user) {
        setUserError('Elegí el usuario al que le restablecés la clave');
        return;
      }
      setUserError(null);
      attend.mutate(
        {
          id: request.id,
          input: {
            ...(user ? { usuarioId: user.id } : {}),
            ...(user && password ? { provisionalPassword: value.provisionalPassword } : {}),
            ...(value.observacion.trim() ? { observacion: value.observacion.trim() } : {}),
          },
        },
        {
          onSuccess: () => {
            notify.success(
              user && password
                ? `Se restableció la clave de ${user.username} y se la enviamos por mail.`
                : 'Solicitud marcada como atendida.',
            );
            onClose(true);
          },
        },
      );
    },
  });

  return (
    <FormModal
      open={open}
      title="Atender solicitud de acceso"
      submitLabel="Atender"
      onClose={() => onClose(false)}
      onSubmit={() => form.handleSubmit()}
      pending={attend.isPending}
      error={attend.error}
    >
      <FieldList
        columns={1}
        items={[
          { label: 'Quién pide ayuda', value: `${request.nombre} · ${request.contacto}` },
          { label: 'Usuario o email que indicó', value: request.identificador },
          { label: 'Mensaje', value: request.mensaje },
        ]}
      />
      <UserPicker
        initialSearch={request.identificador ?? ''}
        value={user}
        onChange={(next) => {
          setUser(next);
          setUserError(null);
        }}
      />
      {userError && (
        <Typography role="alert" sx={{ fontSize: 12, color: 'error.main', mt: -1.5 }}>
          {userError}
        </Typography>
      )}
      <form.Field name="provisionalPassword">
        {(field) => (
          <PasswordField
            field={field}
            label="Clave provisoria (opcional)"
            autoComplete="new-password"
            helperText="Si la completás, se restablece la clave del usuario elegido y se la enviamos por mail. Si no, solo se marca la solicitud como atendida."
          />
        )}
      </form.Field>
      <form.Field name="observacion">
        {(field) => (
          <FormTextField field={field} label="Observación (opcional)" multiline rows={2} />
        )}
      </form.Field>
    </FormModal>
  );
}

/** Atiende una solicitud de acceso: `AtenderSolicitudDialog.call({ request })` resuelve `true` si se atendió. */
export const AtenderSolicitudDialog = createCallable<{ request: AccessRequest }, boolean>(
  ({ call, request }) => (
    <Body request={request} open={!call.ended} onClose={(attended) => call.end(attended)} />
  ),
  EXIT_ANIMATION_MS,
);
