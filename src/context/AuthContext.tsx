import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authApi, ApiError } from '../services';

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
}

interface AuthContextData {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  /** true enquanto a sessão salva está sendo restaurada do storage. */
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (
    firstName: string,
    lastName: string,
    username: string,
    email: string,
    password: string
  ) => Promise<void>;
  signOut: () => Promise<void>;
  updateUser: (data: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextData>({} as AuthContextData);

const STORAGE_KEY = '@swiped:session';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Restaura a sessão salva ao abrir o app.
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const saved = JSON.parse(raw) as { token: string; user: User };
          setToken(saved.token);
          setUser(saved.user);
        }
      } catch {
        // Sessão corrompida ou storage indisponível — segue deslogado.
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  async function persist(newToken: string, newUser: User) {
    setToken(newToken);
    setUser(newUser);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ token: newToken, user: newUser }));
  }

  async function signIn(email: string, password: string) {
    const res = await authApi.signIn(email, password);
    await persist(res.token, {
      id: res.userId,
      firstName: res.firstName,
      lastName: res.lastName,
      username: res.username,
      email: res.email,
    });
  }

  async function signUp(
    firstName: string,
    lastName: string,
    username: string,
    email: string,
    password: string
  ) {
    const res = await authApi.signUp({ firstName, lastName, username, email, password });
    await persist(res.token, {
      id: res.userId,
      firstName: res.firstName,
      lastName: res.lastName,
      username: res.username,
      email: res.email,
    });
  }

  async function signOut() {
    setUser(null);
    setToken(null);
    await AsyncStorage.removeItem(STORAGE_KEY);
  }

  function updateUser(data: Partial<User>) {
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...data };
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ token, user: next })).catch(() => {});
      return next;
    });
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user && !!token,
        isLoading,
        signIn,
        signUp,
        signOut,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return context;
}

// Reexportado para as telas poderem checar `err instanceof ApiError`
// e mostrar a mensagem vinda do backend (`err.message`).
export { ApiError };
