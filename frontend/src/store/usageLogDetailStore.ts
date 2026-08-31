import { create } from 'zustand';
import { UsageLogRow } from '../types';

interface UsageLogDetailStore {
    selectedLog: UsageLogRow | null;
    setSelectedLog: (log: UsageLogRow) => void;
    clearSelectedLog: () => void;
}

/**
 * Transient store used to pass a selected usage log row from the listing page
 * to the detail page without a server round-trip. Static export means we can't
 * use dynamic [id] routes, so we hold the selection client-side.
 */
export const useUsageLogDetailStore = create<UsageLogDetailStore>((set) => ({
    selectedLog: null,
    setSelectedLog: (log) => set({ selectedLog: log }),
    clearSelectedLog: () => set({ selectedLog: null }),
}));
