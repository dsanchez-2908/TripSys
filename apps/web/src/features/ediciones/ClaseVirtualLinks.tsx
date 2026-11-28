import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import { StateChip } from '../../components/StateChip';

/** `https://meet.google.com/abc-defg` → `meet.google.com/abc-defg`, acortado si es largo. */
export function shortLink(url: string, max = 26): string {
  const bare = url.replace(/^https?:\/\//i, '').replace(/\/$/, '');
  return bare.length > max ? `${bare.slice(0, max - 1)}…` : bare;
}

type Props = {
  esVirtual: boolean;
  linkProfesor: string | null;
  linkAlumnos: string | null;
};

/** Chip «Virtual» con los links de la videollamada (acortados y abribles en otra pestaña). */
export function ClaseVirtualLinks({ esVirtual, linkProfesor, linkAlumnos }: Props) {
  if (!esVirtual) return <>—</>;

  const links = [
    { label: 'Profesor', url: linkProfesor },
    { label: 'Alumnos', url: linkAlumnos },
  ].filter((item): item is { label: string; url: string } => Boolean(item.url));

  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
      <StateChip tone="info" label="Virtual" />
      <Stack sx={{ minWidth: 0 }}>
        {links.map((item) => (
          <Link
            key={item.label}
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            underline="hover"
            title={item.url}
            noWrap
            sx={{ fontSize: 12, lineHeight: 1.3 }}
          >
            {item.label}: {shortLink(item.url)}
          </Link>
        ))}
      </Stack>
    </Stack>
  );
}
