import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import SignIn from '../pages/SignIn';
import SignUp from '../pages/SignUp';
import ForgotPassword from '../pages/ForgotPassword';

type AuthScreen = 'signIn' | 'signUp' | 'forgotPassword';

export default function AuthNavigator() {
  const { isAuthenticated } = useAuth();
  const [screen, setScreen] = useState<AuthScreen>('signIn');

  // Se já autenticado, não renderiza nada (App.tsx cuida do resto)
  if (isAuthenticated) return null;

  if (screen === 'signUp') {
    return <SignUp onNavigateToSignIn={() => setScreen('signIn')} />;
  }

  if (screen === 'forgotPassword') {
    return <ForgotPassword onBackToSignIn={() => setScreen('signIn')} />;
  }

  return (
    <SignIn
      onNavigateToSignUp={() => setScreen('signUp')}
      onNavigateToForgotPassword={() => setScreen('forgotPassword')}
    />
  );
}
