import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { Landmark } from 'lucide-react';
import { CopyValueButton } from '../../components/CopyValueButton';
import { datosTransferenciaQueryOptions } from './alumno.queries';

function DatoRow({ label, value }: { label: string; value: string }) {
  return (
    <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{label}</Typography>
        <Typography sx={{ fontWeight: 600, wordBreak: 'break-all' }}>{value}</Typography>
      </Box>
      <CopyValueButton value={value} label={label} />
    </Stack>
  );
}

/** Recuadro «Datos para transferir»: cuenta de la escuela, con botón de copiar en cada dato. */
export function DatosTransferenciaBox() {
  const { data, isPending, error } = useQuery(datosTransferenciaQueryOptions);

  if (isPending) return <Skeleton variant="rounded" height={120} />;
  if (error) return <Alert severity="warning">No pudimos cargar los datos para transferir. {error.message}</Alert>;

  const datos = [
    { label: 'Alias', value: data.alias },
    { label: 'CBU', value: data.cbu },
    { label: 'Titular', value: data.titular },
    { label: 'Banco', value: data.banco },
  ].filter((dato): dato is { label: string; value: string } => Boolean(dato.value));
  const configurado = Boolean(data.alias || data.cbu);

  return (
    <Box
      sx={{
        p: 2,
        borderRadius: 2,
        border: 1,
        borderColor: 'primary.main',
        bgcolor: 'brand.tint',
      }}
    >
      <Stack direction="row" spacing={1} sx={{ mb: 1, alignItems: 'center', color: 'brand.title' }}>
        <Landmark size={18} aria-hidden />
        <Typography variant="h4" sx={{ fontSize: 14, color: 'brand.title' }}>
          Datos para transferir
        </Typography>
      </Stack>
      {configurado ? (
        <Stack spacing={1}>
          {datos.map((dato) => (
            <DatoRow key={dato.label} {...dato} />
          ))}
        </Stack>
      ) : (
        <Typography>Consultá con Administración los datos para transferir.</Typography>
      )}
    </Box>
  );
}
