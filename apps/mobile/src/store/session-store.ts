import AsyncStorage from "@react-native-async-storage/async-storage";
import { createJSONStorage, persist } from "zustand/middleware";
import type { UserProfile } from "@/types";
import { create } from "zustand";

type SessionState = {
  token: string | null;
  isAuthenticated: boolean;
  user: UserProfile | null;
  hasHydrated: boolean;
  setToken: (token: string | null) => void;
  setUser: (user: UserProfile | null) => void;
  setSession: (token: string, user: UserProfile) => void;
  setHasHydrated: (value: boolean) => void;
  clearToken: () => void;
};

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      token: null,
      isAuthenticated: false,
      user: null,
      hasHydrated: false,
      setToken: (token) => set({ token, isAuthenticated: Boolean(token) }),
      setUser: (user) => set({ user }),
      setSession: (token, user) => set({ token, user, isAuthenticated: true }),
      setHasHydrated: (value) => set({ hasHydrated: value }),
      clearToken: () => set({ token: null, user: null, isAuthenticated: false }),
    }),
    {
      name: "karma-session",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
