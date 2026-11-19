import React, { useState, useEffect, useCallback } from "react";
import { View, Text, Image, FlatList, TouchableOpacity, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BlurView } from "expo-blur";
import { Heart, Trash2, ArrowLeft, Star } from "lucide-react-native";
import PerfilActionButton from "@/components/PerfilActionButton";
import { useAuth } from "../context/AuthContext";
import { historyApi, ApiError, tmdbPosterUrl, SavedMovie } from "../services";



function posterFor(movieId: number, posterPath: string | null) {
  const url = tmdbPosterUrl(posterPath, "w342");
  if (url) return { uri: url };
  return require('../assets/no-image-available.png');
}

function ExpandableText({ text, maxChars = 90 }: { text: string; maxChars?: number }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = text.length > maxChars;

  return (
    <Text className="text-gray-400 mt-2 text-sm" onPress={() => setExpanded(!expanded)}>
      <Text className="text-gray-300 font-semibold">Sinopse: </Text>
      {expanded || !isLong ? text : text.slice(0, maxChars) + "... "}
      {isLong && <Text className="text-green-400">{expanded ? " ver menos" : " ver mais"}</Text>}
    </Text>
  );
}

interface SavedMoviesProps {
  goBack: () => void;
  focused?: boolean;
}

export default function SavedMoviesScreen({ goBack, focused }: SavedMoviesProps) {
  const { token } = useAuth();

  const [items, setItems] = useState<SavedMovie[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSaved = useCallback(async () => {
    if (!token) return;

    setLoading(true);
    setError(null);

    try {
      const res = await historyApi.saved(token);
      setItems(res.movies ?? []);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Não foi possível carregar seus filmes salvos."
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    // SavedMovies fica sempre montada no App.tsx (troca de tela usa
    // display:none, não desmonta), então sem isso a lista só seria
    // buscada uma vez, na abertura do app.
    if (focused) loadSaved();
  }, [focused, loadSaved]);

  async function handleLike(movieId: number) {
    if (!token) return;
    // "Curtir" tira o filme de "salvos" e move pra "curtidos" no backend.
    setItems((prev) => prev.filter((i) => i.movieId !== movieId));
    try {
      await historyApi.register(token, movieId, "liked");
    } catch {
      loadSaved();
    }
  }

  async function handleRemove(movieId: number) {
    if (!token) return;
    setItems((prev) => prev.filter((i) => i.movieId !== movieId));
    try {
      await historyApi.remove(token, movieId);
    } catch {
      loadSaved();
    }
  }

  const renderItem = ({ item }: { item: SavedMovie }) => {
    const overview = item.overview;
    const title = item.title ?? `Filme #${item.movieId}`;

    const subtitleParts = [
      item.primary_genre,
      item.release_year ? String(item.release_year) : null,
    ].filter(Boolean);

    return (
      <BlurView
        intensity={40}
        tint="dark"
        className="rounded-2xl p-3 mb-5 overflow-hidden border border-white/10"
      >
        <View className="flex-row">
          <Image
            source={posterFor(item.movieId, item.poster_path)}
            className="w-28 aspect-[9/15] rounded-lg"
          />

          <View className="flex-1 ml-3">
            <Text className="text-white font-bold text-lg">
              {title}
            </Text>

            {subtitleParts.length > 0 && (
              <Text className="text-gray-400 mt-1">
                {subtitleParts.join(" • ")}
              </Text>
            )}

            <View className="flex-row items-center mt-2 gap-1.5">
              <Star color="#FFDE21" fill="#FFDE21" size={14} />
              <Text className="text-gray-300 text-sm font-semibold">
                {item.vote_average.toFixed(1)}
              </Text>
            </View>

            {overview ? (
              <ExpandableText text={overview?.trim() ? overview : "Sem sinopse disponível."} />
            ) : (
              <Text className="text-gray-500 text-xs mt-2">
                Sem sinopse disponível.
              </Text>
            )}
          </View>
        </View>

        <View className="flex-row mt-5 mb-3 gap-3">
          <View className="flex-1">
            <PerfilActionButton
              onPress={() => handleLike(item.movieId)}
              color="#00ff99"
              icon={
                <Heart
                  color="#00ff99"
                  size={26}
                  fill="#00ff99"
                />
              }
            />
          </View>

          <View className="flex-1">
            <PerfilActionButton
              onPress={() => handleRemove(item.movieId)}
              color="#ff4d4d"
              icon={<Trash2 color="#ff4d4d" size={26} />}
            />
          </View>
        </View>
      </BlurView>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-[#0f0f0f] pt-4 px-4">
      {/* HEADER */}
      <View className="h-12 justify-center mb-4">
        <TouchableOpacity onPress={goBack} className="absolute left-0 z-10 p-2">
          <ArrowLeft color="#fff" size={24} />
        </TouchableOpacity>

        <Text className="text-white text-2xl font-bold text-center">Seus Filmes Salvos</Text>
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#fff" size="large" />
        </View>
      ) : error ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-gray-400 text-center mb-4">{error}</Text>
          <TouchableOpacity
            onPress={loadSaved}
            className="bg-white/10 border border-white/20 rounded-full px-6 py-3"
          >
            <Text className="text-white font-semibold">Tentar novamente</Text>
          </TouchableOpacity>
        </View>
      ) : items.length === 0 ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-gray-400 text-center">
            Você ainda não salvou nenhum filme. Dê um swipe para cima em algum filme para salvá-lo aqui.
          </Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.movieId.toString()}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: 20 }}
        />
      )}
    </SafeAreaView>
  );
}