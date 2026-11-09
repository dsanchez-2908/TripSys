import Box from '@mui/material/Box';
import { type ReactNode, useState } from 'react';
import { AppSnackbar } from './AppSnackbar';
import { ConfirmDialog } from './ConfirmDialog';
import { MOBILE_TOP_BAR_HEIGHT } from './layout/dimensions';
import { MobileTopBar } from './layout/MobileTopBar';
import type { NavItem } from './layout/navigation';
import { PageActionsSlotProvider } from './layout/PageActionsSlot';
import { PageHeader } from './layout/PageHeader';
import { Sidebar } from './layout/Sidebar';

type AppLayoutProps = {
  navItems: NavItem[];
  children: ReactNode;
};

/** Shell compartido por todos los portales: sidebar + encabezado con título y acciones + contenido. */
export function AppLayout({ navItems, children }: AppLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <PageActionsSlotProvider>
      <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
        <MobileTopBar onOpenMenu={() => setMobileMenuOpen(true)} />
        <Sidebar
          navItems={navItems}
          mobileOpen={mobileMenuOpen}
          onMobileClose={() => setMobileMenuOpen(false)}
        />
        <Box
          component="main"
          sx={{
            flex: 1,
            minWidth: 0,
            height: '100vh',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            pt: { xs: `${MOBILE_TOP_BAR_HEIGHT}px`, md: 0 },
          }}
        >
          <PageHeader />
          {/* Columna flex con scroll propio: los listados reparten el alto con `DataTable fit="fill"`. */}
          <Box
            sx={{
              flex: 1,
              minHeight: 0,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              px: { xs: 2, sm: 3 },
              py: 3,
            }}
          >
            {children}
          </Box>
        </Box>
        <ConfirmDialog />
        <AppSnackbar />
      </Box>
    </PageActionsSlotProvider>
  );
}
