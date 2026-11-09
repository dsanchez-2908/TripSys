import Avatar from '@mui/material/Avatar';
import { initialsOf } from '../lib/format';

type UserAvatarProps = {
  nombre: string;
  apellido?: string;
  size?: number;
};

/** Avatar con iniciales sobre círculo verde pálido (sidebar y tablas). */
export function UserAvatar({ nombre, apellido, size = 32 }: UserAvatarProps) {
  return (
    <Avatar
      sx={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.4),
        fontWeight: 600,
        bgcolor: 'brand.tint',
        color: 'brand.tintText',
      }}
    >
      {initialsOf(nombre, apellido)}
    </Avatar>
  );
}
