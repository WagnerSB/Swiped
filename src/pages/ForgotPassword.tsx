import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import { ArrowLeft, Mail, KeyRound, Lock, CheckCircle2 } from 'lucide-react-native';
import { authApi, ApiError } from '../services';
import { AuthBackground, AuthWordmark, AuthField, AuthButton } from '../components/AuthUI';

interface ForgotPasswordProps {
  onBackToSignIn: () => void;
}

type Step = 'email' | 'reset';

export default function ForgotPassword({ onBackToSignIn }: ForgotPasswordProps) {
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  async function handleRequestCode() {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      Alert.alert('Atenção', 'Informe seu e-mail.');
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.forgotPassword(trimmedEmail);
      // O backend sempre devolve a mesma mensagem genérica aqui, exista
      // ou não esse e-mail cadastrado — é assim de propósito, pra não
      // dar pra descobrir por tentativa quais e-mails têm conta. Por
      // isso a tela sempre avança pro passo 2 também, independente do
      // e-mail existir de verdade.
      Alert.alert('Verifique seu e-mail', res.message);
      setStep('reset');
    } catch (err) {
      Alert.alert('Erro', err instanceof ApiError ? err.message : 'Não foi possível enviar o código.');
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || resending) return;

    setResending(true);
    try {
      const res = await authApi.forgotPassword(trimmedEmail);
      Alert.alert('Código reenviado', res.message);
    } catch (err) {
      Alert.alert('Erro', err instanceof ApiError ? err.message : 'Não foi possível reenviar o código.');
    } finally {
      setResending(false);
    }
  }

  async function handleResetPassword() {
    const trimmedEmail = email.trim();
    const trimmedCode = code.trim();

    if (!trimmedCode || !newPassword.trim()) {
      Alert.alert('Atenção', 'Preencha o código e a nova senha.');
      return;
    }
    if (newPassword.length < 6 || newPassword.length > 128 || !/\d/.test(newPassword)) {
      Alert.alert('Senha fraca', 'A senha deve ter entre 6 e 128 caracteres e pelo menos 1 número.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Atenção', 'As senhas não coincidem.');
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.resetPassword({ email: trimmedEmail, code: trimmedCode, newPassword });
      Alert.alert('Tudo certo', res.message, [{ text: 'OK', onPress: onBackToSignIn }]);
    } catch (err) {
      // O backend devolve { detail: "Código inválido ou expirado." } —
      // o ApiError já extrai isso automaticamente (ver services/http.ts).
      Alert.alert('Erro', err instanceof ApiError ? err.message : 'Não foi possível redefinir a senha.');
    } finally {
      setLoading(false);
    }
  }

  const backTarget = step === 'reset' ? () => setStep('email') : onBackToSignIn;

  return (
    <AuthBackground>
      <View className="flex-1 items-center justify-center px-7">
        <View className="w-full" style={{ maxWidth: 360 }}>
          <TouchableOpacity onPress={backTarget} className="absolute -top-2 left-0 p-2 z-10" hitSlop={8}>
            <ArrowLeft color="#fff" size={22} />
          </TouchableOpacity>

          {step === 'email' ? (
            <>
              <AuthWordmark
                title="Esqueceu a senha?"
                subtitle="Informe seu e-mail e enviamos um código de recuperação"
              />

              <AuthField
                icon={<Mail color="#fff" size={18} />}
                placeholder="E-mail"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />

              <AuthButton onPress={handleRequestCode} loading={loading}>
                Enviar código
              </AuthButton>
            </>
          ) : (
            <>
              <AuthWordmark
                title="Digite o código"
                subtitle={`Enviamos um código para ${email.trim()}, se esse e-mail estiver cadastrado`}
              />

              <AuthField
                icon={<KeyRound color="#fff" size={18} />}
                placeholder="Código de 6 dígitos"
                value={code}
                onChangeText={setCode}
                keyboardType="number-pad"
                maxLength={6}
              />
              <AuthField
                icon={<Lock color="#fff" size={18} />}
                placeholder="Nova senha"
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry
              />
              <AuthField
                icon={<CheckCircle2 color="#fff" size={18} />}
                placeholder="Confirmar nova senha"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry
              />

              <AuthButton onPress={handleResetPassword} loading={loading}>
                Redefinir senha
              </AuthButton>

              <TouchableOpacity onPress={handleResend} disabled={resending} className="self-center mt-5">
                <Text className="text-white/50 text-xs">
                  {resending ? 'Reenviando...' : 'Não recebeu? Reenviar código'}
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </AuthBackground>
  );
}
