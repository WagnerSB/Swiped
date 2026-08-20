import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import SignIn from '../pages/SignIn';
import SignUp from '../pages/SignUp';

type AuthScreen = 'signIn' | 'signUp';

export default function AuthNavigator() {
  const { isAuthenticated } = useAuth();
  const [screen, setScreen] = useState<AuthScreen>('signIn');

  // Se já autenticado, não renderiza nada (App.tsx cuida do resto)
  if (isAuthenticated) return null;

  if (screen === 'signIn') {
    return <SignIn onNavigateToSignUp={() => setScreen('signUp')} />;
  }

  return <SignUp onNavigateToSignIn={() => setScreen('signIn')} />;
}
