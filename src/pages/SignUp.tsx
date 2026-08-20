import React, { useState } from 'react';
import { View, ScrollView, Alert } from 'react-native';
import { User, AtSign, Mail, Lock } from 'lucide-react-native';
import { useAuth } from '../context/AuthContext';
import { AuthBackground, AuthWordmark, AuthField, AuthButton, AuthFooter } from '../components/AuthUI';

interface SignUpProps {
  onNavigateToSignIn: () => void;
}

export default function SignUp({ onNavigateToSignIn }: SignUpProps) {
  const { signUp } = useAuth();
  const [nome, setNome] = useState('');
  const [sobrenome, setSobrenome] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSignUp() {
    const firstName = nome.trim();
    const lastName = sobrenome.trim();
    const user = username.trim();
    const mail = email.trim();

    if (!firstName || !lastName || !user || !mail || !senha.trim()) {
      Alert.alert('Atenção', 'Preencha todos os campos.');
      return;
    }
    if (firstName.length > 50 || lastName.length > 50) {
      Alert.alert('Nome muito longo', 'Nome e sobrenome devem ter no máximo 50 caracteres.');
      return;
    }
    if (user.length < 3 || user.length > 30) {
      Alert.alert('Usuário inválido', 'O usuário deve ter entre 3 e 30 caracteres.');
      return;
    }
    if (!/^[a-zA-Z0-9_]+$/.test(user)) {
      Alert.alert('Usuário inválido', 'O usuário só pode ter letras, números e "_".');
      return;
    }
    if (senha.length < 6 || senha.length > 128 || !/\d/.test(senha)) {
      Alert.alert('Senha fraca', 'A senha deve ter entre 6 e 128 caracteres e pelo menos 1 número.');
      return;
    }

    setLoading(true);
    try {
      await signUp(firstName, lastName, user, mail, senha);
    } catch (err: any) {
      Alert.alert('Erro ao criar conta', err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthBackground>
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          alignItems: 'center',
          paddingHorizontal: 28,
          paddingVertical: 40,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full" style={{ maxWidth: 360 }}>
          <AuthWordmark title="Criar conta" subtitle="Leva menos de um minuto" />

          <AuthField
            icon={<User color="#fff" size={18} />}
            placeholder="Nome"
            value={nome}
            onChangeText={setNome}
            autoCapitalize="words"
          />
          <AuthField
            icon={<User color="#fff" size={18} />}
            placeholder="Sobrenome"
            value={sobrenome}
            onChangeText={setSobrenome}
            autoCapitalize="words"
          />
          <AuthField
            icon={<AtSign color="#fff" size={18} />}
            placeholder="Usuário"
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
          />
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

          <AuthButton onPress={handleSignUp} loading={loading}>
            Criar conta
          </AuthButton>

          <AuthFooter prompt="Já tem conta?" actionLabel="Entrar" onPress={onNavigateToSignIn} />
        </View>
      </ScrollView>
    </AuthBackground>
  );
}
