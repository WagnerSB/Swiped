import React from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { ArrowLeft } from 'lucide-react-native';
import { HelpSections } from '../components/HelpSections';

export default function Ajuda({ goBack }: { goBack: () => void }) {
  return (
    <View className="flex-1 bg-[#0f0f0f] pt-14 px-5">
      {/* HEADER — mesmo padrão visual de Perfil.tsx / SavedMovies.tsx */}
      <View className="h-12 justify-center mb-4">
        <TouchableOpacity onPress={goBack} className="absolute left-0 z-10 p-2">
          <ArrowLeft color="#fff" size={24} />
        </TouchableOpacity>
        <Text className="text-white text-2xl font-bold text-center">Ajuda</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        <HelpSections />
      </ScrollView>
    </View>
  );
}
