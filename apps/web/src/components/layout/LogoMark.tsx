import Box from '@mui/material/Box';
import { SCHOOL_NAME, SCHOOL_SUBTITLE } from '../../brand';

/** Isotipo de la escuela: el círculo de cuatro colores del logo oficial. */
export function LogoMark({ size }: { size: number }) {
  return (
    <Box
      component="img"
      src="/logo-tip-mark.png"
      alt=""
      aria-hidden
      sx={{ width: size, height: size, display: 'block', objectFit: 'contain' }}
    />
  );
}

/** Logo oficial completo (círculo + nombre y subtítulo), para el login y el registro. */
export function LogoFull({ width = 150 }: { width?: number }) {
  return (
    <Box
      sx={(theme) => ({
        mx: 'auto',
        alignSelf: 'center',
        width: 'fit-content',
        p: 1,
        borderRadius: 3,
        // El texto gris del logo no se lee sobre fondo oscuro: se apoya en una tarjeta blanca.
        ...theme.applyStyles('dark', { bgcolor: '#FFFFFF' }),
      })}
    >
      <Box
        component="img"
        src="/logo-tip.png"
        alt={`${SCHOOL_NAME} — ${SCHOOL_SUBTITLE}`}
        sx={{ width, height: 'auto', display: 'block' }}
      />
    </Box>
  );
}
