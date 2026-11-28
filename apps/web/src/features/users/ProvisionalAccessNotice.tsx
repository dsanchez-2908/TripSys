import Alert from '@mui/material/Alert';
import { useProvisionalHours } from '../settings/settings.queries';

/** Aviso de los formularios de alta: qué pasa con el mail, la clave provisoria y el plazo. */
export function ProvisionalAccessNotice() {
  const hours = useProvisionalHours();

  return (
    <Alert severity="info" sx={{ fontSize: 13 }}>
      Le enviamos un mail con el usuario y la clave provisoria. Tiene {hours} horas para ingresar y
      elegir su clave definitiva; si no lo hace, el usuario se bloquea.
    </Alert>
  );
}
