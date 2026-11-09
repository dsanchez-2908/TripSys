import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import type { ReactNode } from 'react';

type SidebarIconButtonProps = {
  label: string;
  onClick: () => void;
  children: ReactNode;
  disabled?: boolean;
};

/** Botón de ícono del sidebar con tooltip y nombre accesible. */
export function SidebarIconButton({ label, onClick, children, disabled }: SidebarIconButtonProps) {
  return (
    <Tooltip title={label}>
      <span>
        <IconButton
          size="small"
          aria-label={label}
          onClick={onClick}
          disabled={disabled}
          sx={{ color: 'text.secondary', '&:hover': { bgcolor: 'secondary.main', color: 'text.primary' } }}
        >
          {children}
        </IconButton>
      </span>
    </Tooltip>
  );
}
