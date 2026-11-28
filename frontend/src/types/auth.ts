export interface AuthUser {
  id: string;
  full_name: string;
  email: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface RegisterPayload {
  full_name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
  remember_me: boolean;
}

export interface AuthSessionResponse {
  user: AuthUser;
  csrf_token: string;
  message: string;
}

export interface MessageResponse {
  message: string;
}
