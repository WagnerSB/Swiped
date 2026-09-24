import React from "react";
import { View, Text, TouchableWithoutFeedback, TouchableOpacity, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { User, Clapperboard, HelpCircle, LogOut } from "lucide-react-native";
import { useAuth } from "../context/AuthContext";

export default function Sidebar({ onClose, navigate }) {
    const { signOut, user } = useAuth();

    function handleSignOut() {
        Alert.alert(
            "Sair",
            "Tem certeza que deseja sair da sua conta?",
            [
                { text: "Cancelar", style: "cancel" },
                {
                    text: "Sair",
                    style: "destructive",
                    onPress: () => {
                        onClose();
                        signOut();
                    },
                },
            ]
        );
    }

    return (
        <View className="flex-1 flex-row">

            {/* Overlay (clicar fora fecha) */}
            <TouchableWithoutFeedback onPress={onClose}>
                <View className="flex-1" />
            </TouchableWithoutFeedback>

            {/* Sidebar */}
            <SafeAreaView className="w-72 bg-white p-6" style={{ flex: 1 }}>
                <Text className="text-2xl text-center font-bold mt-8 mb-10" onPress={onClose}>
                    Menu
                </Text>

                {/* Nome do usuário */}
                {user && (
                    <View className="mb-8 pb-6" style={{ borderBottomWidth: 1, borderBottomColor: '#f0f0f0' }}>
                        <Text className="text-base text-gray-500">Olá</Text>
                        <Text className="text-xl font-semibold text-gray-800">{user.firstName}</Text>
                        {/* <Text className="text-sm text-gray-400 mt-1">{user.email}</Text> */}
                    </View>
                )}

                <TouchableOpacity className="flex-row items-center mb-8"
                    onPress={() => {
                        navigate("perfil");
                        onClose();
                    }}
                >
                    <User size={22} color="#000" />
                    <Text className="text-xl ml-3">Perfil</Text>
                </TouchableOpacity>

                <TouchableOpacity className="flex-row items-center"
                    onPress={() => {
                        navigate("salvos");
                        onClose();
                    }}
                >
                    <Clapperboard size={22} color="#000" />
                    <Text className="text-xl ml-3">Meus filmes salvos</Text>
                </TouchableOpacity>

                {/* Espaçador empurra ajuda + logout para baixo */}
                <View style={{ flex: 1 }} />

                {/* Ajuda — fica logo acima do logout, sempre visível no rodapé do menu */}
                <TouchableOpacity className="flex-row items-center py-4"
                    onPress={() => {
                        navigate("ajuda");
                        onClose();
                    }}
                >
                    <HelpCircle size={22} color="#000" />
                    <Text className="text-xl ml-3">Ajuda</Text>
                </TouchableOpacity>

                {/* Botão de logout */}
                <TouchableOpacity
                    onPress={handleSignOut}
                    className="flex-row items-center pt-4 pb-0"
                    style={{ borderTopWidth: 1, borderTopColor: '#f0f0f0' }}
                >
                    <LogOut size={22} color="#ef4444" />
                    <Text className="text-xl ml-3" style={{ color: '#ef4444' }}>Sair</Text>
                </TouchableOpacity>
            </SafeAreaView>

        </View>
    );
}