import React, { useRef, useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Animated,
  type TextInputProps,
} from 'react-native';
import { Clapperboard } from 'lucide-react-native';

// Mesmo pôster usado como fallback nas outras telas (Swiped.tsx,
// SavedMovies.tsx) — reaproveitado aqui desfocado como fundo, em vez de
// um gradiente genérico. É o que faz o login parecer a porta de entrada
// do Swiped, e não uma landing page qualquer colada na frente dele.
const HERO_POSTER = require('../assets/movie-poster-2.jpg');

// Dourado usado na nota dos filmes (Star, em Swiped.tsx) — vira o
// acento de marca aqui em vez de inventar uma cor nova sem relação com
// o resto do app.
export const AUTH_ACCENT = '#FFDE21';

/** Fundo + KeyboardAvoidingView compartilhados por SignIn e SignUp. */
export function AuthBackground({ children }: { children: React.ReactNode }) {
  return (
    <View className="flex-1 bg-black">
      <ImageBackground
        source={HERO_POSTER}
        className="absolute inset-0 opacity-25"
        blurRadius={35}
        style={{ transform: [{ scale: 1.15 }] }}
      />
      <View className="absolute inset-0 bg-black/70" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        {children}
      </KeyboardAvoidingView>
    </View>
  );
}

/**
 * Selo + nome do app, com um traço dourado que "abre" (iris) por baixo
 * do título ao montar a tela — uma referência discreta à cortina/iris
 * de projetor, e o único movimento orquestrado da tela (o resto fica
 * parado de propósito).
 */
export function AuthWordmark({ title, subtitle }: { title: string; subtitle: string }) {
  const iris = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(iris, { toValue: 1, duration: 450, delay: 150, useNativeDriver: true }).start();
  }, [iris]);

  return (
    <View className="items-center mb-8">
      <View className="w-14 h-14 rounded-full items-center justify-center mb-4 border border-white/15 bg-white/5">
        <Clapperboard color={AUTH_ACCENT} size={24} />
      </View>
      <Text className="text-white text-4xl font-bold tracking-wide">Swiped</Text>
      <Animated.View
        className="mt-3 mb-4 rounded-full"
        style={{ width: 56, height: 2, backgroundColor: AUTH_ACCENT, transform: [{ scaleX: iris }] }}
      />
      <Text className="text-white/90 text-lg font-semibold text-center">{title}</Text>
      <Text className="text-white/50 text-sm text-center mt-1.5 leading-5 px-4">{subtitle}</Text>
    </View>
  );
}

interface AuthFieldProps extends TextInputProps {
  icon: React.ReactNode;
}

/**
 * Campo de formulário com ícone (mesma linguagem lucide do resto do
 * app) e contorno que acende em dourado no foco — um formulário escuro
 * sem esse feedback fica sem nenhuma pista de onde o cursor está.
 */
export function AuthField({ icon, style, ...props }: AuthFieldProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View
      className="flex-row items-center rounded-2xl px-4 mb-3 border"
      style={{
        height: 52,
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderColor: focused ? 'rgba(255,222,33,0.5)' : 'rgba(255,255,255,0.12)',
      }}
    >
      <View className="mr-3 opacity-70">{icon}</View>
      <TextInput
        {...props}
        onFocus={(e) => {
          setFocused(true);
          props.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          props.onBlur?.(e);
        }}
        placeholderTextColor="rgba(255,255,255,0.4)"
        className="flex-1 text-white text-[15px]"
        style={style}
      />
    </View>
  );
}

/**
 * Botão primário — o mesmo branco sólido com texto preto do botão
 * "Entendi, vamos lá!" do TutorialOverlay, reaproveitado em vez de um
 * terceiro estilo de botão só pra essas duas telas.
 */
export function AuthButton({
  onPress,
  loading,
  children,
}: {
  onPress: () => void;
  loading?: boolean;
  children: React.ReactNode;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={loading}
      activeOpacity={0.85}
      className="bg-white rounded-full py-4 items-center mt-2"
    >
      {loading ? (
        <ActivityIndicator color="#000" />
      ) : (
        <Text className="text-black font-semibold text-base">{children}</Text>
      )}
    </TouchableOpacity>
  );
}

export function AuthFooter({
  prompt,
  actionLabel,
  onPress,
}: {
  prompt: string;
  actionLabel: string;
  onPress: () => void;
}) {
  return (
    <View className="flex-row justify-center flex-wrap mt-6">
      <Text className="text-white/50 text-sm">{prompt} </Text>
      <TouchableOpacity onPress={onPress}>
        <Text style={{ color: AUTH_ACCENT }} className="text-sm font-semibold">
          {actionLabel}
        </Text>
      </TouchableOpacity>
    </View>
  );
}
