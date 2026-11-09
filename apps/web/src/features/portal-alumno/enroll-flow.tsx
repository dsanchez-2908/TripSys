import Button from '@mui/material/Button';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import { useNavigate } from '@tanstack/react-router';
import { createCallable } from 'react-call';
import { ApiError } from '../../api/http';
import type { PropuestaDisponible } from '../../api/portal-alumno';
import { notify } from '../../components/AppSnackbar';
import { ConfirmDialog, EXIT_ANIMATION_MS } from '../../components/ConfirmDialog';
import Dialog from '../../components/Dialog';
import { useEnroll } from './alumno.queries';
import { isGratuita } from './portal-alumno.rules';

type EnrolledProps = { propuesta: string };

/** Tras inscribirse con arancel: la reserva se confirma recién cuando se informa y valida el pago. */
export const EnrolledDialog = createCallable<EnrolledProps, boolean>(
  ({ call, propuesta }) => (
    <Dialog open={!call.ended} onClose={() => call.end(false)} fullWidth maxWidth="xs">
      <DialogTitle>Lugar reservado</DialogTitle>
      <DialogContent>
        <DialogContentText>
          Reservaste tu lugar en «{propuesta}». Para confirmar la inscripción informá tu pago con el
          comprobante; Administración lo valida y te habilita la cursada.
        </DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={() => call.end(false)}>
          Ahora no
        </Button>
        <Button variant="contained" onClick={() => call.end(true)}>
          Informar pago
        </Button>
      </DialogActions>
    </Dialog>
  ),
  EXIT_ANIMATION_MS,
);

/** Flujo completo de inscripción: confirmar → inscribir → derivar según el resultado. */
export function useEnrollFlow() {
  const enroll = useEnroll();
  const navigate = useNavigate();

  async function run(propuesta: PropuestaDisponible): Promise<void> {
    const waitlist = propuesta.accion === 'LISTA_ESPERA';
    const paid = !isGratuita(propuesta.arancel);
    const confirmed = await ConfirmDialog.call({
      title: waitlist ? 'Anotarme en la lista de espera' : 'Confirmar inscripción',
      message: waitlist
        ? `No hay cupo en «${propuesta.propuesta}» (${propuesta.edicion}): quedás en lista de espera. Si se libera un lugar, tu inscripción avanza automáticamente.`
        : `¿Querés inscribirte en «${propuesta.propuesta}» (${propuesta.edicion})?${paid ? ' Vas a reservar tu lugar y tendrás que informar el pago para confirmarlo.' : ''}`,
      confirmLabel: waitlist ? 'Anotarme' : 'Inscribirme',
    });
    if (!confirmed) return;

    try {
      const inscripcion = await enroll.mutateAsync(propuesta.edicionId);
      if (inscripcion.estado === 'LISTA_ESPERA') {
        notify.success(
          `Quedaste en lista de espera${inscripcion.ordenEspera ? ` (posición ${inscripcion.ordenEspera})` : ''}.`,
        );
        await navigate({ to: '/alumno/mis-propuestas' });
      } else if (inscripcion.estado === 'PENDIENTE_PAGO') {
        const pay = await EnrolledDialog.call({ propuesta: propuesta.propuesta });
        await navigate(
          pay
            ? { to: '/alumno/pagos', search: { inscripcion: inscripcion.id } }
            : { to: '/alumno/mis-propuestas' },
        );
      } else {
        notify.success('Inscripción confirmada. ¡Nos vemos en clase!');
        await navigate({ to: '/alumno/mis-propuestas' });
      }
    } catch (error) {
      if (error instanceof ApiError && error.code === 'PERFIL_INCOMPLETO') {
        notify.warning('Completá tu perfil académico y laboral para poder inscribirte.');
        await navigate({ to: '/alumno/legajo', search: { tab: 'perfil' } });
      } else {
        notify.error(error instanceof Error ? error.message : 'No se pudo completar la inscripción.');
      }
    }
  }

  return { run, pending: enroll.isPending };
}
