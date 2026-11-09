import MuiBreadcrumbs from '@mui/material/Breadcrumbs';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { createLink } from '@tanstack/react-router';
import { ChevronRight } from 'lucide-react';
import type { BreadcrumbItem } from './useBreadcrumbs';

const BreadcrumbLink = createLink(Link);

/** Intermedios como link; el último (página actual) es el `h1` en verde de marca. */
export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  return (
    <MuiBreadcrumbs
      aria-label="Ruta de navegación"
      separator={<ChevronRight size={14} />}
      sx={{ fontSize: 14 }}
    >
      {items.map((item, index) =>
        index === items.length - 1 ? (
          <Typography
            key={item.to}
            component="h1"
            aria-current="page"
            noWrap
            sx={{ fontSize: 18, fontWeight: 600, color: 'brand.title' }}
          >
            {item.label}
          </Typography>
        ) : (
          <BreadcrumbLink key={item.to} to={item.to} underline="hover" color="text.secondary">
            {item.label}
          </BreadcrumbLink>
        ),
      )}
    </MuiBreadcrumbs>
  );
}
