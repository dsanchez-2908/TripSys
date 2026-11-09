import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type SidebarState = {
  collapsed: boolean;
  toggleCollapsed: () => void;
};

/** Preferencia de UI persistida: sidebar colapsado (solo aplica en desktop). */
export const useSidebarStore = create<SidebarState>()(
  persist(
    (set) => ({
      collapsed: false,
      toggleCollapsed: () => set((state) => ({ collapsed: !state.collapsed })),
    }),
    { name: 'tipsys-sidebar', partialize: ({ collapsed }) => ({ collapsed }) },
  ),
);
