import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { Brand } from './Brand';
import { HEADER_HEIGHT, SIDEBAR_COLLAPSED_WIDTH, SIDEBAR_EXPANDED_WIDTH } from './dimensions';
import type { NavItem } from './navigation';
import { SidebarFooter } from './SidebarFooter';
import { SidebarIconButton } from './SidebarIconButton';
import { SidebarNavItem } from './SidebarNavItem';
import { useSidebarStore } from './sidebar.store';

type SidebarContentProps = {
  navItems: NavItem[];
  collapsed: boolean;
  onToggleCollapsed?: () => void;
  onNavigate?: () => void;
};

function SidebarContent({ navItems, collapsed, onToggleCollapsed, onNavigate }: SidebarContentProps) {
  return (
    <>
      <Stack
        direction="row"
        sx={{
          alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'space-between',
          px: 2,
          height: HEADER_HEIGHT,
          boxSizing: 'border-box',
          flexShrink: 0,
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        {!collapsed && <Brand iconSize={34} fontSize={15} showSubtitle />}
        {onToggleCollapsed && (
          <SidebarIconButton
            label={collapsed ? 'Expandir menú' : 'Colapsar menú'}
            onClick={onToggleCollapsed}
          >
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </SidebarIconButton>
        )}
      </Stack>
      <Stack
        component="nav"
        aria-label="Menú principal"
        spacing={0.5}
        sx={{ flex: 1, minHeight: 0, overflowY: 'auto', overflowX: 'hidden', px: 1, py: 2 }}
      >
        {navItems.map((item, index) => {
          const showSection = item.section && item.section !== navItems[index - 1]?.section;
          return (
            <Box key={item.to} sx={{ display: 'contents' }}>
              {showSection &&
                (collapsed ? (
                  <Box sx={{ borderTop: 1, borderColor: 'divider', my: 1 }} />
                ) : (
                  <Typography
                    sx={{
                      px: 1.5,
                      pt: 1.5,
                      pb: 0.5,
                      fontSize: 11,
                      fontWeight: 600,
                      letterSpacing: '0.05em',
                      textTransform: 'uppercase',
                      color: 'text.secondary',
                    }}
                  >
                    {item.section}
                  </Typography>
                ))}
              <SidebarNavItem item={item} collapsed={collapsed} onNavigate={onNavigate} />
            </Box>
          );
        })}
      </Stack>
      <SidebarFooter collapsed={collapsed} />
    </>
  );
}

type SidebarProps = {
  navItems: NavItem[];
  mobileOpen: boolean;
  onMobileClose: () => void;
};

/** Desktop (`md+`): panel fijo colapsable. Mobile: drawer temporal con overlay. */
export function Sidebar({ navItems, mobileOpen, onMobileClose }: SidebarProps) {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const collapsed = useSidebarStore((state) => state.collapsed);
  const toggleCollapsed = useSidebarStore((state) => state.toggleCollapsed);

  if (!isDesktop) {
    return (
      <Drawer
        open={mobileOpen}
        onClose={onMobileClose}
        slotProps={{
          paper: { sx: { width: SIDEBAR_EXPANDED_WIDTH, bgcolor: 'background.default' } },
        }}
      >
        <SidebarContent navItems={navItems} collapsed={false} onNavigate={onMobileClose} />
      </Drawer>
    );
  }

  return (
    <Box
      component="aside"
      sx={{
        position: 'sticky',
        top: 0,
        height: '100vh',
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        width: collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_EXPANDED_WIDTH,
        bgcolor: 'background.default',
        borderRight: 1,
        borderColor: 'divider',
        '@media (prefers-reduced-motion: no-preference)': { transition: 'width 200ms' },
      }}
    >
      <SidebarContent navItems={navItems} collapsed={collapsed} onToggleCollapsed={toggleCollapsed} />
    </Box>
  );
}
