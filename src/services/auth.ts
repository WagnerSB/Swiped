import { request } from './http';

export interface AuthResponse {
  token: string;
  userId: string;
  username: string;
  firstName: string;
  lastName: string;
  email: string;
}

export interface MeResponse {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  createdAt: number; // timestamp Unix (confirmado no schema MeOut do backend)
}

export interface SignUpPayload {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  password: string;
}

export interface UpdateMePayload {
  firstName?: string;
  lastName?: string;
  email?: string;
  oldPassword?: string;
  newPassword?: string;
}

export const authApi = {
  signIn: (email: string, password: string) =>
    request<AuthResponse>('/auth/signin', { method: 'POST', body: { email, password } }),

  signUp: (payload: SignUpPayload) =>
    request<AuthResponse>('/auth/signup', { method: 'POST', body: payload }),

  me: (token: string) => request<MeResponse>('/auth/me', { token }),

  updateMe: (token: string, payload: UpdateMePayload) =>
    request<MeResponse>('/auth/me', { method: 'PUT', token, body: payload }),
};
