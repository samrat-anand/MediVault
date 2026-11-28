import { createContext } from 'react';
import type { AuthUser, LoginPayload, RegisterPayload } from '@/types/auth';

export interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<AuthUser>;
  register: (payload: RegisterPayload) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<AuthUser | null>;
  setUserFullName: (fullName: string) => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
