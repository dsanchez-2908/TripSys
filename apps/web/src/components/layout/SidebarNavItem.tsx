import ListItemButton from '@mui/material/ListItemButton';
import Tooltip from '@mui/material/Tooltip';
import { createLink } from '@tanstack/react-router';
import { NavBadgeCount, NavBadgeDot } from './NavBadge';
import type { NavItem } from './navigation';

/** `ListItemButton` de MUI que navega con TanStack Router (marca el activo con `data-status`). */
const NavLink = createLink(ListItemButton);

type SidebarNavItemProps = {
  item: NavItem;
  collapsed: boolean;
  onNavigate?: () => void;
};

export function SidebarNavItem({ item, collapsed, onNavigate }: SidebarNavItemProps) {
  const Icon = item.icon;
  return (
    <Tooltip title={collapsed ? item.label : ''} placement="right">
      <NavLink
        to={item.to}
        activeOptions={{ exact: item.exact }}
        onClick={onNavigate}
        sx={{
          flexGrow: 0,
          gap: 1.5,
          px: 1.5,
          py: 1,
          fontSize: 14,
          borderRadius: '8px',
          whiteSpace: 'nowrap', // evita que el texto se reacomode mientras el sidebar anima su ancho
          justifyContent: collapsed ? 'center' : 'flex-start',
          color: 'text.secondary',
          '&:hover': { bgcolor: 'secondary.main', color: 'text.primary' },
          '&[data-status="active"]': {
            bgcolor: 'secondary.main',
            color: 'text.primary',
            fontWeight: 500,
          },
        }}
      >
        {item.badge && collapsed ? (
          <NavBadgeDot kind={item.badge}>
            <Icon size={16} style={{ flexShrink: 0 }} />
          </NavBadgeDot>
        ) : (
          <Icon size={16} style={{ flexShrink: 0 }} />
        )}
        {!collapsed && <span>{item.label}</span>}
        {!collapsed && item.badge && <NavBadgeCount kind={item.badge} />}
      </NavLink>
    </Tooltip>
  );
}
