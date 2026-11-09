import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';

export type FieldItem = {
  label: string;
  value: ReactNode;
  /** Ocupa toda la fila (textos largos). */
  wide?: boolean;
};

/** Pares etiqueta/valor en una grilla de lectura; los valores vacíos se muestran como "—". */
export function FieldList({ items, columns = 2 }: { items: FieldItem[]; columns?: 1 | 2 | 3 }) {
  return (
    <Box
      component="dl"
      sx={{
        m: 0,
        display: 'grid',
        gap: 2,
        gridTemplateColumns: { xs: '1fr', sm: `repeat(${columns}, minmax(0, 1fr))` },
      }}
    >
      {items.map((item) => (
        <Box key={item.label} sx={{ gridColumn: item.wide ? '1 / -1' : undefined, minWidth: 0 }}>
          <Typography
            component="dt"
            sx={{ fontSize: 12, fontWeight: 500, color: 'text.secondary', mb: 0.25 }}
          >
            {item.label}
          </Typography>
          <Typography component="dd" sx={{ m: 0, fontSize: 14, whiteSpace: 'pre-line', wordBreak: 'break-word' }}>
            {item.value === null || item.value === undefined || item.value === '' ? '—' : item.value}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}
