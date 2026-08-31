import { create } from 'zustand';

interface UiState {
  sidebarCollapsed: boolean;
  createModalOpen: boolean;
  testModalOpen: boolean;
  selectedTestPluginId: string | null;

  toggleSidebar: () => void;
  setCreateModalOpen: (open: boolean) => void;
  setTestModalOpen: (open: boolean, pluginId?: string) => void;
}

export const useUiStore = create<UiState>((set) => ({
  sidebarCollapsed: true,
  createModalOpen: false,
  testModalOpen: false,
  selectedTestPluginId: null,

  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setCreateModalOpen: (open: boolean) => set({ createModalOpen: open }),
  setTestModalOpen: (open: boolean, pluginId?: string) =>
    set({ testModalOpen: open, selectedTestPluginId: pluginId || null }),
}));
