import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { SCHOOL_NAME, SCHOOL_SUBTITLE } from '../../brand';
import { LogoMark } from './LogoMark';

type BrandProps = {
  iconSize?: number;
  fontSize?: number;
  /** Muestra "Escuela Politécnica de Turismo" bajo el nombre. */
  showSubtitle?: boolean;
};

/** Marca de la aplicación: isotipo + nombre de la escuela. */
export function Brand({ iconSize = 26, fontSize = 16, showSubtitle = false }: BrandProps) {
  return (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', minWidth: 0 }}>
      <Box component="span" sx={{ display: 'flex', flexShrink: 0 }}>
        <LogoMark size={iconSize} />
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography noWrap sx={{ fontSize, fontWeight: 700, letterSpacing: '-0.025em', lineHeight: 1.2 }}>
          {SCHOOL_NAME}
        </Typography>
        {showSubtitle && (
          <Typography sx={{ fontSize: 10, lineHeight: 1.15, color: 'text.secondary', mt: 0.25 }}>
            {SCHOOL_SUBTITLE}
          </Typography>
        )}
      </Box>
    </Stack>
  );
}
