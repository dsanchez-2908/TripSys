import { createTheme } from '@mui/material/styles';
import { esES } from '@mui/x-data-grid/locales';

type Tone = { bg: string; fg: string; dot: string };

type BrandTokens = {
  /** Fondo del botón primario (reposo y hover). */
  button: string;
  buttonHover: string;
  /** Título de página en el header. */
  title: string;
  /** Fondo y texto de elementos tintados (avatar, ícono de StatCard). */
  tint: string;
  tintText: string;
};

type ToneTokens = {
  neutral: Tone;
  info: Tone;
  warning: Tone;
  success: Tone;
  error: Tone;
};

declare module '@mui/material/styles' {
  interface Palette {
    brand: BrandTokens;
    tones: ToneTokens;
    /** Borde de inputs (más marcado que el divisor en modo claro). */
    input: string;
  }
  interface PaletteOptions {
    brand?: BrandTokens;
    tones?: ToneTokens;
    input?: string;
  }
}

const CONTROL_HEIGHT = 32;

/** Clave donde MUI persiste el modo. Debe coincidir con el script inline de `index.html`. */
export const THEME_MODE_STORAGE_KEY = 'tipsys-theme-mode';

const lightPalette = {
  primary: { main: '#0061B2', dark: '#004F94', contrastText: '#FFFFFF' },
  secondary: { main: '#F3F1EC', contrastText: '#0A0A0A' },
  error: { main: '#E7000B' },
  success: { main: '#166534' },
  warning: { main: '#B45309' },
  info: { main: '#0369A1' },
  background: { default: '#FBFAF6', paper: '#FFFFFF' },
  text: { primary: '#0A0A0A', secondary: '#55534E' },
  divider: '#E9E7E3',
  input: '#DDDAD3',
  // Azul del logo de Tip Travel School (#0061B2) y su variante oscura para títulos.
  brand: {
    button: '#0061B2',
    buttonHover: '#004F94',
    title: '#0A4C8F',
    tint: '#DCEAF7',
    tintText: '#004F94',
  },
  tones: {
    neutral: { bg: '#F3F4F6', fg: '#374151', dot: '#9CA3AF' },
    info: { bg: '#EFF6FF', fg: '#1D4ED8', dot: '#3B82F6' },
    warning: { bg: '#FEFCE8', fg: '#A16207', dot: '#EAB308' },
    success: { bg: '#F0FDF4', fg: '#15803D', dot: '#22C55E' },
    error: { bg: '#FEF2F2', fg: '#B91C1C', dot: '#EF4444' },
  },
};

const darkPalette = {
  primary: { main: '#4DA3E8', dark: '#2F8AD1', contrastText: '#FFFFFF' },
  secondary: { main: '#353638', contrastText: '#F3F4F5' },
  error: { main: '#FF6467' },
  success: { main: '#4AC240' },
  warning: { main: '#FBBF24' },
  info: { main: '#38BDF8' },
  background: { default: '#1D1E20', paper: '#2A2B2D' },
  text: { primary: '#F3F4F5', secondary: '#A8A9AC' },
  divider: 'rgba(255, 255, 255, 0.12)',
  input: 'rgba(255, 255, 255, 0.15)',
  brand: {
    button: '#0061B2',
    buttonHover: '#1176C9',
    title: '#6DB6F2',
    tint: 'rgba(77, 163, 232, 0.16)',
    tintText: '#6DB6F2',
  },
  tones: {
    neutral: { bg: 'rgba(255, 255, 255, 0.08)', fg: '#A8A9AC', dot: '#6B7280' },
    info: { bg: 'rgba(23, 37, 84, 0.4)', fg: '#60A5FA', dot: '#3B82F6' },
    warning: { bg: 'rgba(66, 32, 6, 0.4)', fg: '#FACC15', dot: '#EAB308' },
    success: { bg: 'rgba(5, 46, 22, 0.4)', fg: '#4ADE80', dot: '#22C55E' },
    error: { bg: 'rgba(69, 10, 10, 0.4)', fg: '#F87171', dot: '#EF4444' },
  },
};

export const theme = createTheme(
  {
    cssVariables: { colorSchemeSelector: 'class' },
    colorSchemes: {
      light: { palette: lightPalette },
      dark: { palette: darkPalette },
    },
    shape: { borderRadius: 10 },
    typography: {
      fontFamily: '"Poppins", ui-sans-serif, system-ui, sans-serif',
      fontSize: 14,
      body1: { fontSize: '0.875rem' },
      body2: { fontSize: '0.8125rem' },
      button: { textTransform: 'none', fontWeight: 500, fontSize: '0.875rem' },
      h1: { fontWeight: 600, fontSize: '1.5rem' },
      h2: { fontWeight: 600, fontSize: '1.25rem' },
      h3: { fontWeight: 600, fontSize: '1.125rem' },
      h4: { fontWeight: 600, fontSize: '1rem' },
      h5: { fontWeight: 600, fontSize: '0.9375rem' },
      h6: { fontWeight: 600, fontSize: '0.875rem' },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: `
          body { -webkit-font-smoothing: antialiased; }
          @media (prefers-reduced-motion: no-preference) {
            body { transition: background-color 0.25s ease, color 0.25s ease; }
          }
        `,
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: ({ theme: t, ownerState }) => ({
            minHeight: CONTROL_HEIGHT,
            borderRadius: 10,
            padding: '4px 14px',
            '&:active': { transform: 'translateY(1px)' },
            ...(ownerState.variant === 'contained' &&
              ownerState.color === 'primary' && {
                color: '#FFFFFF',
                backgroundColor: t.vars.palette.brand.button,
                '&:hover': { backgroundColor: t.vars.palette.brand.buttonHover },
              }),
            ...(ownerState.variant === 'outlined' &&
              ownerState.color === 'primary' && {
                color: t.vars.palette.text.primary,
                borderColor: t.vars.palette.input,
                '&:hover': {
                  backgroundColor: t.vars.palette.secondary.main,
                  borderColor: t.vars.palette.input,
                },
              }),
          }),
          sizeSmall: { minHeight: 28, padding: '2px 10px', fontSize: '0.8125rem' },
          sizeLarge: { minHeight: 36 },
        },
      },
      MuiIconButton: {
        styleOverrides: { root: { borderRadius: 8 } },
      },
      MuiPaper: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          root: { borderRadius: 14, boxShadow: 'none', backgroundImage: 'none' },
          elevation: ({ theme: t }) => ({ border: `1px solid ${t.vars.palette.divider}` }),
        },
      },
      MuiPopover: { styleOverrides: { paper: { borderRadius: 10 } } },
      MuiDrawer: { styleOverrides: { paper: { borderRadius: 0 } } },
      MuiCard: { defaultProps: { variant: 'outlined' } },
      MuiTextField: { defaultProps: { variant: 'outlined', size: 'small' } },
      MuiFormControl: { defaultProps: { size: 'small' } },
      MuiOutlinedInput: {
        styleOverrides: {
          root: ({ theme: t }) => ({
            borderRadius: 10,
            fontSize: '0.875rem',
            '& .MuiOutlinedInput-notchedOutline': { borderColor: t.vars.palette.input },
            '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: t.vars.palette.text.secondary },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
              borderColor: t.vars.palette.primary.main,
              borderWidth: 1,
            },
            '&.Mui-focused': {
              boxShadow: `0 0 0 3px color-mix(in srgb, ${t.vars.palette.primary.main} 25%, transparent)`,
            },
            '&.Mui-error.Mui-focused': {
              boxShadow: `0 0 0 3px color-mix(in srgb, ${t.vars.palette.error.main} 20%, transparent)`,
            },
            '&.Mui-disabled': { opacity: 0.6 },
          }),
          input: { height: 22, padding: '5px 10px', boxSizing: 'content-box' },
          multiline: { padding: '5px 0', '& textarea': { height: 'auto' } },
          adornedEnd: { paddingRight: 4 },
        },
      },
      MuiSelect: {
        defaultProps: { size: 'small' },
        styleOverrides: {
          select: { display: 'flex', alignItems: 'center', minHeight: 'unset' },
        },
      },
      MuiFormHelperText: {
        styleOverrides: { root: { marginLeft: 2, marginRight: 2, fontSize: '0.75rem' } },
      },
      MuiDialog: {
        styleOverrides: { paper: { borderRadius: 14 } },
      },
      MuiDialogTitle: {
        styleOverrides: { root: { fontSize: '1rem', fontWeight: 600, padding: '16px 24px 8px' } },
      },
      MuiDialogActions: { styleOverrides: { root: { padding: '12px 24px 20px' } } },
      MuiChip: {
        styleOverrides: { root: { borderRadius: 9999, fontWeight: 500 } },
      },
      MuiTabs: {
        defaultProps: { textColor: 'inherit', indicatorColor: 'primary' },
        styleOverrides: {
          root: ({ theme: t }) => ({
            minHeight: 36,
            borderBottom: `1px solid ${t.vars.palette.divider}`,
          }),
          indicator: { height: 2 },
          // Sin flechas activas no se reserva el hueco de los botones de desplazamiento.
          scrollButtons: { '&.Mui-disabled': { width: 0, opacity: 0, overflow: 'hidden' } },
        },
      },
      MuiTab: {
        styleOverrides: {
          root: ({ theme: t }) => ({
            minHeight: 36,
            padding: '6px 16px',
            fontSize: '0.875rem',
            fontWeight: 500,
            color: t.vars.palette.text.secondary,
            '&.Mui-selected': { color: t.vars.palette.text.primary },
          }),
        },
      },
      MuiTooltip: {
        styleOverrides: { tooltip: { fontSize: '0.75rem', fontFamily: 'inherit' } },
      },
      MuiMenuItem: {
        styleOverrides: { root: { fontSize: '0.875rem', minHeight: 32 } },
      },
      MuiAlert: {
        styleOverrides: {
          root: ({ theme: t, ownerState }) => {
            if (ownerState.variant !== 'standard') return { borderRadius: 10 };
            const tone = t.vars.palette.tones[ownerState.severity ?? 'success'];
            return {
              borderRadius: 10,
              alignItems: 'center',
              color: tone.fg,
              backgroundColor: t.vars.palette.background.paper,
              backgroundImage: `linear-gradient(${tone.bg}, ${tone.bg})`,
              border: `1px solid color-mix(in srgb, ${tone.dot} 30%, transparent)`,
              '& .MuiAlert-icon': { color: tone.dot },
            };
          },
        },
      },
      MuiSwitch: {
        styleOverrides: {
          root: ({ theme: t }) =>
            t.applyStyles('dark', {
              '& .MuiSwitch-switchBase .MuiSwitch-thumb': { color: t.vars.palette.text.secondary },
              '& .MuiSwitch-switchBase.Mui-checked .MuiSwitch-thumb': { color: '#FFFFFF' },
              '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': {
                backgroundColor: t.vars.palette.brand.button,
                opacity: 1,
              },
            }),
        },
      },
    },
  },
  esES,
);
