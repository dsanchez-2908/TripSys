import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { EmptyState } from '../../components/Section';
import { ClaseItem, ClaseList } from './ClaseItem';
import { proximasClasesQueryOptions } from './profesor.queries';

export const LIMITES_CLASES = [10, 20, 50] as const;

/** Próximas clases del profesor, de la más cercana a la más lejana, con acceso a la asistencia. */
export function ProximasClasesPage({ limite }: { limite: number }) {
  const { data: clases } = useSuspenseQuery(proximasClasesQueryOptions(limite));
  const navigate = useNavigate({ from: '/profesor/clases' });

  return (
    <Stack spacing={2} sx={{ maxWidth: 900, width: '100%' }}>
      <Stack direction="row" sx={{ justifyContent: 'flex-end', alignItems: 'center', gap: 1 }}>
        <Box component="span" sx={{ fontSize: 13, color: 'text.secondary' }}>
          Mostrar
        </Box>
        <ToggleButtonGroup
          exclusive
          size="small"
          value={limite}
          aria-label="Cantidad de clases"
          onChange={(_event, next: number | null) => {
            if (next) void navigate({ search: { limite: next }, replace: true });
          }}
        >
          {LIMITES_CLASES.map((value) => (
            <ToggleButton key={value} value={value} sx={{ px: 1.5 }}>
              {value}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Stack>
      <Paper sx={{ overflow: 'hidden' }}>
        {clases.length === 0 ? (
          <EmptyState>No tenés clases pendientes de tomar asistencia.</EmptyState>
        ) : (
          <ClaseList>
            {clases.map((clase) => (
              <ClaseItem key={clase.claseId} clase={clase} />
            ))}
          </ClaseList>
        )}
      </Paper>
    </Stack>
  );
}
