import Box from '@mui/material/Box';
import { useTheme } from '@mui/material/styles';

export type Tone = 'neutral' | 'info' | 'warning' | 'success' | 'error';

type StateChipProps = {
  tone: Tone;
  label: string;
  /** Punto pulsante para estados "en curso" (respeta prefers-reduced-motion). */
  pulse?: boolean;
};

/** Pill de estado con punto de 6 px. Los colores salen de `palette.tones` (claro y oscuro). */
export function StateChip({ tone, label, pulse = false }: StateChipProps) {
  const theme = useTheme();
  const colors = (theme.vars ?? theme).palette.tones[tone];

  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.75,
        height: 22,
        px: 1,
        borderRadius: 9999,
        fontSize: 12,
        fontWeight: 500,
        lineHeight: 1,
        whiteSpace: 'nowrap',
        bgcolor: colors.bg,
        color: colors.fg,
      }}
    >
      <Box
        component="span"
        aria-hidden
        sx={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          bgcolor: colors.dot,
          '@keyframes state-chip-pulse': { '50%': { opacity: 0.35 } },
          '@media (prefers-reduced-motion: no-preference)': pulse
            ? { animation: 'state-chip-pulse 2s ease-in-out infinite' }
            : {},
        }}
      />
      {label}
    </Box>
  );
}
