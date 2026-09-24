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

export interface ResetPasswordPayload {
  email: string;
  code: string;
  newPassword: string;
}

export interface MessageResponse {
  message: string;
}

export const authApi = {
  signIn: (email: string, password: string) =>
    request<AuthResponse>('/auth/signin', { method: 'POST', body: { email, password } }),

  signUp: (payload: SignUpPayload) =>
    request<AuthResponse>('/auth/signup', { method: 'POST', body: payload }),

  me: (token: string) => request<MeResponse>('/auth/me', { token }),

  updateMe: (token: string, payload: UpdateMePayload) =>
    request<MeResponse>('/auth/me', { method: 'PUT', token, body: payload }),

  /**
   * POST /auth/forgot-password — dispara o envio do código de
   * recuperação por e-mail. A resposta é sempre a mesma mensagem
   * genérica, exista ou não esse e-mail cadastrado (não dá pra saber
   * pela resposta se o e-mail existe — é assim de propósito).
   */
  forgotPassword: (email: string) =>
    request<MessageResponse>('/auth/forgot-password', { method: 'POST', body: { email } }),

  /** POST /auth/reset-password — confirma o código e troca a senha. */
  resetPassword: (payload: ResetPasswordPayload) =>
    request<MessageResponse>('/auth/reset-password', { method: 'POST', body: payload }),
};
