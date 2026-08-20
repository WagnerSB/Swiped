import { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  Alert,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { ChevronLeft, LogOut } from "lucide-react-native";
import { useAuth } from "../context/AuthContext";
import { authApi, historyApi, ApiError, type HistoryStats } from "../services";

export default function Perfil({ goBack, focused }: { goBack: () => void; focused?: boolean }) {
  const { user, token, signOut, updateUser } = useAuth();

  function handleSignOut() {
    Alert.alert("Sair", "Tem certeza que deseja sair da sua conta?", [
      { text: "Cancelar", style: "cancel" },
      { text: "Sair", style: "destructive", onPress: signOut },
    ]);
  }

  const [editingField, setEditingField] = useState<string | null>(null);
  const [savingField, setSavingField] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    firstName: user?.firstName || "",
    lastName: user?.lastName || "",
    email: user?.email || "",
  });

  const [passwordForm, setPasswordForm] = useState({ oldPassword: "", newPassword: "" });

  const [stats, setStats] = useState<HistoryStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  const loadStats = useCallback(async () => {
    if (!token) return;
    setStatsLoading(true);
    try {
      const res = await historyApi.stats(token);
      setStats(res);
    } catch {
      // Estatísticas são um extra visual — falha aqui não bloqueia a tela.
      setStats(null);
    } finally {
      setStatsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    // Perfil e SavedMovies ficam sempre montados no App.tsx (troca de tela
    // usa display:none, não desmonta), então sem isso o useEffect só
    // rodaria uma vez, na abertura do app — as estatísticas nunca
    // seriam atualizadas depois de novos swipes.
    if (focused) loadStats();
  }, [focused, loadStats]);

  async function handleSaveField(field: "firstName" | "lastName" | "email") {
    if (!token) return;
    setSavingField(field);
    try {
      const updated = await authApi.updateMe(token, { [field]: formData[field] });
      updateUser({
        firstName: updated.firstName,
        lastName: updated.lastName,
        email: updated.email,
      });
      setEditingField(null);
      Alert.alert("Sucesso", "Campo atualizado com sucesso!");
    } catch (err) {
      Alert.alert("Erro", err instanceof ApiError ? err.message : "Não foi possível atualizar.");
    } finally {
      setSavingField(null);
    }
  }

  async function handleSavePassword() {
    if (!token) return;
    if (!passwordForm.oldPassword || !passwordForm.newPassword) {
      Alert.alert("Atenção", "Preencha a senha atual e a nova senha.");
      return;
    }
    setSavingField("senha");
    try {
      await authApi.updateMe(token, {
        oldPassword: passwordForm.oldPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({ oldPassword: "", newPassword: "" });
      setEditingField(null);
      Alert.alert("Sucesso", "Senha atualizada com sucesso!");
    } catch (err) {
      Alert.alert("Erro", err instanceof ApiError ? err.message : "Não foi possível atualizar a senha.");
    } finally {
      setSavingField(null);
    }
  }

  function renderField(label: string, field: "firstName" | "lastName" | "email") {
    const isEditing = editingField === field;
    const isSaving = savingField === field;

    return (
      <View className="bg-[#f2f2f2] rounded-3xl px-6 py-5 flex-row items-center justify-between mb-4">
        <View className="flex-1 mr-4">
          <Text className="text-gray-500 mb-1">{label}</Text>

          {isEditing ? (
            <TextInput
              value={formData[field]}
              onChangeText={(text) => setFormData((prev) => ({ ...prev, [field]: text }))}
              className="text-black text-base"
              placeholder={`Digite ${label.toLowerCase()}`}
              placeholderTextColor="#999"
              autoCapitalize={field === "email" ? "none" : "words"}
              keyboardType={field === "email" ? "email-address" : "default"}
            />
          ) : (
            <Text className="text-black text-base">{formData[field]}</Text>
          )}
        </View>

        <TouchableOpacity
          disabled={isSaving}
          onPress={() => {
            if (isEditing) handleSaveField(field);
            else setEditingField(field);
          }}
        >
          {isSaving ? (
            <ActivityIndicator size="small" color="#000" />
          ) : (
            <Text className="text-black font-semibold">{isEditing ? "Salvar" : "Editar"}</Text>
          )}
        </TouchableOpacity>
      </View>
    );
  }

  function renderPasswordField() {
    const isEditing = editingField === "senha";
    const isSaving = savingField === "senha";

    return (
      <View className="bg-[#f2f2f2] rounded-3xl px-6 py-5 mb-4">
        <View className="flex-row items-center justify-between">
          <Text className="text-gray-500">Senha</Text>
          <TouchableOpacity
            disabled={isSaving}
            onPress={() => {
              if (isEditing) handleSavePassword();
              else setEditingField("senha");
            }}
          >
            {isSaving ? (
              <ActivityIndicator size="small" color="#000" />
            ) : (
              <Text className="text-black font-semibold">{isEditing ? "Salvar" : "Editar"}</Text>
            )}
          </TouchableOpacity>
        </View>

        {isEditing ? (
          <View className="mt-3">
            <TextInput
              value={passwordForm.oldPassword}
              onChangeText={(text) => setPasswordForm((prev) => ({ ...prev, oldPassword: text }))}
              secureTextEntry
              className="text-black text-base border-b border-gray-300 pb-2 mb-3"
              placeholder="Senha atual"
              placeholderTextColor="#999"
            />
            <TextInput
              value={passwordForm.newPassword}
              onChangeText={(text) => setPasswordForm((prev) => ({ ...prev, newPassword: text }))}
              secureTextEntry
              className="text-black text-base border-b border-gray-300 pb-2"
              placeholder="Nova senha"
              placeholderTextColor="#999"
            />
          </View>
        ) : (
          <Text className="text-black text-base mt-1">••••••••</Text>
        )}
      </View>
    );
  }

  function statRow(label: string, value: number | string) {
    return (
      <View className="flex-row justify-between mb-8">
        <Text className="text-black text-base">{label}</Text>
        <Text className="text-black font-bold text-base">{value}</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-white pt-14 px-5">
      {/* HEADER */}
      <View className="relative items-center justify-center mb-10">
        <TouchableOpacity onPress={goBack} className="absolute left-0 p-2">
          <ChevronLeft size={26} color="#000" />
        </TouchableOpacity>

        <Text className="text-2xl font-semibold text-black">Meu perfil</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        {/* CAMPOS */}
        {renderField("Nome", "firstName")}
        {renderField("Sobrenome", "lastName")}
        {renderField("E-mail", "email")}
        {renderPasswordField()}

        {/* ESTATÍSTICAS */}
        <View className="bg-[#f2f2f2] rounded-3xl px-6 py-6 mt-4">
          <Text className="text-center text-black font-bold text-lg mb-8">Minhas estatísticas</Text>

          {statsLoading ? (
            <ActivityIndicator color="#000" />
          ) : stats ? (
            <>
              {statRow("Total de filmes avaliados", stats.total)}
              {statRow("Filmes curtidos", stats.liked)}
              {statRow("Não curtidos", stats.disliked)}
              {statRow("Não interessado", stats.not_interested)}
              {statRow("Salvos", stats.saved)}
              {statRow("Nota média", stats.avgRating != null ? stats.avgRating.toFixed(2) : "—")}
            </>
          ) : (
            <Text className="text-gray-500 text-center">Não foi possível carregar suas estatísticas.</Text>
          )}
        </View>

        <TouchableOpacity
          onPress={handleSignOut}
          activeOpacity={0.8}
          className="flex-row items-center justify-center gap-2.5 mx-6 mb-10 py-4 rounded-2xl border border-red-500/40 bg-red-500/10 mt-8"
        >
          <LogOut size={20} color="#ef4444" />
          <Text className="text-red-500 text-lg font-semibold">Sair da conta</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}