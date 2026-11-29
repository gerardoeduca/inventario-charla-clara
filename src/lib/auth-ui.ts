import { createContext, useContext } from "react";
import type { User } from "@supabase/supabase-js";

export type AuthUiState = { user: User | null; ready: boolean };

export const AuthUiContext = createContext<AuthUiState>({ user: null, ready: false });

export function useAuthUi() {
  return useContext(AuthUiContext);
}
