import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import { Breadcrumbs } from './Breadcrumbs';
import { HEADER_HEIGHT } from './dimensions';
import { usePageActionsSlot } from './PageActionsSlot';
import { useBreadcrumbs } from './useBreadcrumbs';

/**
 * Encabezado de página (64 px): breadcrumb cuya última miga es el título en verde de marca;
 * a la derecha, las acciones que cada página declara con `<PageActions>`.
 */
export function PageHeader() {
  const breadcrumbs = useBreadcrumbs();
  const { setSlot } = usePageActionsSlot();

  return (
    <Stack
      component="header"
      direction="row"
      sx={{
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 2,
        height: HEADER_HEIGHT,
        boxSizing: 'border-box',
        flexShrink: 0,
        px: { xs: 2, sm: 3 },
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Breadcrumbs items={breadcrumbs} />
      </Box>
      <Stack ref={setSlot} direction="row" spacing={1} sx={{ flexShrink: 0, alignItems: 'center' }} />
    </Stack>
  );
}
