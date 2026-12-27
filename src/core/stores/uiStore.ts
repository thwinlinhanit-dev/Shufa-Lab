import { create } from 'zustand';

interface UiState {
  theme: 'dark' | 'light';
  searchOpen: boolean;
  inspectJsonOpen: boolean;
  activeMentalModelId: string | null;

  toggleTheme: () => void;
  setTheme: (theme: 'dark' | 'light') => void;
  setSearchOpen: (open: boolean) => void;
  setInspectJsonOpen: (open: boolean) => void;
  openMentalModel: (modelId: string | null) => void;
}

export const useUiStore = create<UiState>((set) => ({
  theme: 'dark',
  searchOpen: false,
  inspectJsonOpen: false,
  activeMentalModelId: null,

  toggleTheme: () =>
    set((state) => {
      const next = state.theme === 'dark' ? 'light' : 'dark';
      if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('dark', next === 'dark');
      }
      return { theme: next };
    }),

  setTheme: (theme) => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', theme === 'dark');
    }
    set({ theme });
  },

  setSearchOpen: (open) => set({ searchOpen: open }),
  setInspectJsonOpen: (open) => set({ inspectJsonOpen: open }),
  openMentalModel: (modelId) => set({ activeMentalModelId: modelId }),
}));
