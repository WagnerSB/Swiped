import React from 'react';
import { View, Text } from 'react-native';
import { Heart, X, Minus, Bookmark, Eye, Clapperboard } from 'lucide-react-native';

// Mesmas cores/ícones de src/pages/Swiped.tsx (ActionButton) e do gesto
// de arrastar (ACTION_BY_DIRECTION) — se um dia mudar lá, espelhar aqui.
const ACTIONS = [
  {
    key: 'liked',
    icon: Heart,
    color: '#22c55e',
    filled: true,
    title: 'Gostei',
    gesture: 'Arraste o cartão para a direita, ou toque no coração verde',
    desc: 'Diz pro sistema que você curtiu o filme. Ele entra nas suas avaliações positivas e ajuda o app a entender seu gosto.',
  },
  {
    key: 'disliked',
    icon: X,
    color: '#ef4444',
    filled: false,
    title: 'Não gostei',
    gesture: 'Arraste o cartão para a esquerda, ou toque no X vermelho',
    desc: 'Diz que você não curtiu o filme. Filmes parecidos com esse tendem a aparecer menos nas suas próximas recomendações.',
  },
  {
    key: 'not_interested',
    icon: Minus,
    color: '#9ca3af',
    filled: false,
    title: 'Não interessado',
    gesture: 'Arraste o cartão para baixo, ou toque no traço cinza',
    desc: 'Pra quando você não tem uma opinião forte sobre o filme, só não se interessa em vê-lo, é uma avaliação neutra.',
  },
  {
    key: 'saved',
    icon: Bookmark,
    color: '#a855f7',
    filled: true,
    title: 'Salvar',
    gesture: 'Arraste o cartão para cima, ou toque no marcador roxo',
    desc: 'Guarda o filme na lista "Meus filmes salvos", pra assistir mais tarde sem precisar decidir na hora se você curtiu ou não.',
  },
] as const;

function InfoRow({
  icon: Icon,
  color = '#fff',
  title,
  subtitle,
  children,
}: {
  icon: React.ComponentType<any>;
  color?: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <View className="flex-row items-start gap-4 mb-6">
      <View
        className="w-12 h-12 rounded-full items-center justify-center border"
        style={{ backgroundColor: color + '22', borderColor: color + '55' }}
      >
        <Icon color={color} size={22} />
      </View>
      <View className="flex-1">
        <Text className="text-white font-semibold text-base">{title}</Text>
        <Text className="text-gray-500 text-xs mt-0.5 mb-1">{subtitle}</Text>
        <Text className="text-gray-400 text-sm leading-5">{children}</Text>
      </View>
    </View>
  );
}

export function HelpSections() {
  return (
    <>
      <View className="mb-6">
        <Text className="text-white text-lg font-bold mb-2">Como funciona</Text>
        <Text className="text-gray-400 text-sm leading-5">
          A cada tela, o Swiped mostra um filme por vez. Avalie arrastando o cartão numa
          direção ou toque num dos botões logo abaixo dele. Cada direção representa uma
          avaliação diferente. Quanto mais filmes você avalia, melhores ficam as próximas
          recomendações.
        </Text>
      </View>

      {ACTIONS.map(({ key, icon: Icon, color, filled, title, gesture, desc }) => (
        <InfoRow
          key={key}
          icon={(props) => <Icon {...props} fill={filled ? color : 'none'} />}
          color={color}
          title={title}
          subtitle={gesture}
        >
          {desc}
        </InfoRow>
      ))}

      <InfoRow icon={Eye} title="Ver a sinopse" subtitle="Toque no pôster, sem arrastar">
        Um toque rápido no pôster do filme (sem arrastar) mostra a sinopse por cima do
        cartão. Toque de novo em qualquer lugar do cartão pra fechar e voltar a ver o
        pôster.
      </InfoRow>

      <View className="mb-2">
        <InfoRow icon={Clapperboard} title="Filmes salvos" subtitle="Menu (☰) → Meus filmes salvos">
          Todo filme marcado com "Salvar" (arrastando o cartão pra cima) fica guardado
          nessa lista, acessível pelo menu no canto superior direito da tela principal.
        </InfoRow>
      </View>
    </>
  );
}

export default HelpSections;
