import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';

type LoadingScreenProps = {
  /** `page` ocupa toda la ventana (arranque, guards); `inline` solo el área de contenido. */
  variant?: 'page' | 'inline';
};

export function LoadingScreen({ variant = 'page' }: LoadingScreenProps) {
  return (
    <Box
      role="status"
      aria-label="Cargando"
      sx={{
        display: 'grid',
        placeItems: 'center',
        minHeight: variant === 'page' ? '100vh' : 240,
        flex: 1,
      }}
    >
      <CircularProgress size={28} />
    </Box>
  );
}
