import React from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Sparkles } from 'lucide-react-native';
import { HelpSections } from './HelpSections';

export default function TutorialOverlay({ onClose }: { onClose: () => void }) {
  return (
    <SafeAreaView
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 200, elevation: 20 }}
      className="bg-[#0f0f0f] px-5"
    >
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 16, paddingBottom: 24 }}>
        <View className="items-center mb-6">
          <View className="w-14 h-14 rounded-full bg-white/10 border border-white/20 items-center justify-center mb-3">
            <Sparkles color="#fff" size={26} />
          </View>
          <Text className="text-white text-2xl font-bold text-center">Bem-vindo ao Swiped!</Text>
          <Text className="text-gray-400 text-center mt-1 px-4">
            Antes de começar, veja rapidinho como avaliar os filmes
          </Text>
        </View>

        <HelpSections />
      </ScrollView>

      <TouchableOpacity
        onPress={onClose}
        activeOpacity={0.85}
        className="bg-white rounded-full py-4 mb-4 items-center"
      >
        <Text className="text-black font-semibold text-base">Entendi, vamos lá!</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}
