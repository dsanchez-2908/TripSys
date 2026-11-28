import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormHelperText from '@mui/material/FormHelperText';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useId, useState } from 'react';
import type { ApiError } from '../../api/http';
import type { Setting } from '../../api/settings';
import { notify } from '../../components/AppSnackbar';
import { isTruthy, settingMetaOf, settingValueOf, validateSettingKey } from './settings.rules';
import { normalizeSettingValue, validateSettingValue } from './settings.schema';
import { useUpdateSetting } from './settings.queries';

/** Un parámetro editable: control según su tipo y "Guardar" propio (solo activo si hay cambios válidos). */
export function SettingRow({ setting }: { setting: Setting }) {
  const id = useId();
  const update = useUpdateSetting();
  const saved = settingValueOf(setting);
  const meta = settingMetaOf(setting);
  const [draft, setDraft] = useState(saved);
  const [touched, setTouched] = useState(false);
  const [apiError, setApiError] = useState<ApiError | Error | null>(null);

  const localError =
    touched ? (validateSettingValue(setting.type, draft) ?? validateSettingKey(setting.key, draft)) : null;
  const error = localError ?? apiError?.message ?? null;
  const dirty = draft !== saved;
  const label = meta?.label ?? setting.key;

  const save = () => {
    setTouched(true);
    if (validateSettingValue(setting.type, draft) ?? validateSettingKey(setting.key, draft)) return;
    const value = normalizeSettingValue(setting.type, draft);
    setApiError(null);
    update.mutate(
      { key: setting.key, value },
      {
        onSuccess: (updated) => {
          setDraft(settingValueOf(updated));
          setTouched(false);
          notify.success(`Se guardó «${label}».`);
        },
        onError: (failure) => setApiError(failure),
      },
    );
  };

  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={2}
      sx={{ alignItems: { sm: 'flex-start' }, py: 2, '&:not(:last-child)': { borderBottom: 1, borderColor: 'divider' } }}
    >
      <Box sx={{ flex: 1, minWidth: 0 }}>
        {setting.type === 'BOOLEANO' ? (
          <FormControlLabel
            sx={{ ml: 0, alignItems: 'center' }}
            label={<Typography sx={{ fontSize: 13, fontWeight: 500 }}>{label}</Typography>}
            control={
              <Switch
                checked={isTruthy(draft)}
                onChange={(event) => {
                  setDraft(event.target.checked ? 'true' : 'false');
                  setApiError(null);
                }}
                slotProps={{ input: { id } }}
              />
            }
          />
        ) : (
          <>
            <Typography component="label" htmlFor={id} sx={{ display: 'block', mb: 0.5, fontSize: 13, fontWeight: 500 }}>
              {label}
            </Typography>
            <TextField
              id={id}
              fullWidth
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value);
                setApiError(null);
              }}
              onBlur={() => setTouched(true)}
              error={Boolean(error)}
              slotProps={{ htmlInput: { inputMode: setting.type === 'NUMERO' ? 'decimal' : 'text' } }}
              sx={{ maxWidth: 480 }}
            />
          </>
        )}
        {(error ?? meta?.help ?? setting.description) && (
          <FormHelperText error={Boolean(error)} sx={{ mt: 0.5 }}>
            {error ?? meta?.help ?? setting.description}
          </FormHelperText>
        )}
        {meta && (
          <FormHelperText sx={{ mt: 0 }}>
            Parámetro: {setting.key}
          </FormHelperText>
        )}
      </Box>
      <Button
        variant="contained"
        size="small"
        disabled={!dirty || update.isPending}
        onClick={save}
        sx={{ mt: { sm: 2.75 }, alignSelf: { xs: 'flex-start', sm: setting.type === 'BOOLEANO' ? 'center' : 'flex-start' } }}
      >
        Guardar
      </Button>
    </Stack>
  );
}
