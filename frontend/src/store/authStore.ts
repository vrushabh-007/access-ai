import { create } from 'zustand';
import { User, UserRole } from '../types';
import { mockCurrentUser } from '../utils/mockData';

interface AuthState {
  user: User;
  setRole: (role: UserRole) => void;
  setUser: (user: User) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: mockCurrentUser,
  setRole: (role: UserRole) =>
    set((state) => ({
      user: { ...state.user, role },
    })),
  setUser: (user: User) => set({ user }),
}));
