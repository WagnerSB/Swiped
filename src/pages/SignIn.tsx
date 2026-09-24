import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import { Mail, Lock } from 'lucide-react-native';
import { useAuth } from '../context/AuthContext';
import { AuthBackground, AuthWordmark, AuthField, AuthButton, AuthFooter } from '../components/AuthUI';

interface SignInProps {
  onNavigateToSignUp: () => void;
  onNavigateToForgotPassword: () => void;
}

export default function SignIn({ onNavigateToSignUp, onNavigateToForgotPassword }: SignInProps) {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSignIn() {
    if (!email.trim() || !senha.trim()) {
      Alert.alert('Atenção', 'Preencha todos os campos.');
      return;
    }

    setLoading(true);
    try {
      await signIn(email.trim(), senha);
    } catch (err: any) {
      Alert.alert('Erro ao entrar', err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthBackground>
      <View className="flex-1 items-center justify-center px-7">
        <View className="w-full" style={{ maxWidth: 360 }}>
          <AuthWordmark title="Bem-vindo de volta" subtitle="Entre para continuar avaliando filmes" />

          <AuthField
            icon={<Mail color="#fff" size={18} />}
            placeholder="E-mail"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <AuthField
            icon={<Lock color="#fff" size={18} />}
            placeholder="Senha"
            value={senha}
            onChangeText={setSenha}
            secureTextEntry
          />

          <TouchableOpacity onPress={onNavigateToForgotPassword} className="self-end -mt-1 mb-5">
            <Text className="text-white/50 text-xs">Esqueceu a senha?</Text>
          </TouchableOpacity>

          <AuthButton onPress={handleSignIn} loading={loading}>
            Entrar
          </AuthButton>

          <AuthFooter prompt="Novo por aqui?" actionLabel="Criar conta" onPress={onNavigateToSignUp} />
        </View>
      </View>
    </AuthBackground>
  );
}
