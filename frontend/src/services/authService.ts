import { apiClient, setCsrfToken } from '@/services/apiClient';
import type {
  AuthSessionResponse,
  AuthUser,
  LoginPayload,
  MessageResponse,
  RegisterPayload,
} from '@/types/auth';
import { env } from '@/utils/env';

const AUTH_PREFIX = `${env.apiV1Prefix}/auth`;

export async function registerUser(payload: RegisterPayload): Promise<AuthUser> {
  return apiClient.post<AuthUser>(`${AUTH_PREFIX}/register`, payload);
}

export async function loginUser(payload: LoginPayload): Promise<AuthSessionResponse> {
  const session = await apiClient.post<AuthSessionResponse>(
    `${AUTH_PREFIX}/login`,
    payload,
  );
  setCsrfToken(session.csrf_token);
  return session;
}

export async function fetchCurrentUser(): Promise<AuthUser> {
  return apiClient.get<AuthUser>(`${AUTH_PREFIX}/me`);
}

export async function logoutUser(): Promise<MessageResponse> {
  const result = await apiClient.post<MessageResponse>(`${AUTH_PREFIX}/logout`);
  setCsrfToken(null);
  return result;
}
