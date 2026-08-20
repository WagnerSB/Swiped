import React, { useState, useRef, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, Image, ImageBackground, SafeAreaView, PanResponder, Animated, ActivityIndicator } from 'react-native';
import { X, Heart, Minus, Bookmark, Star } from 'lucide-react-native';
import ActionButton from '../components/ActionButton';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';
import { recommendationsApi, historyApi, ApiError, tmdbPosterUrl, type RecommendedMovie, type SwipeAction } from '../services';

const SWIPE_THRESHOLD = 120;
const TAP_THRESHOLD = 10;

// Quantos filmes buscar por vez.
const PAGE_SIZE = 10;
// Dispara um pré-carregamento assim que a fila local cair pra esse
// tamanho (ou menos) — mantém filmes prontos antes do usuário chegar
// ao fim da lista.
const PREFETCH_WHEN_REMAINING = 3;
// Se a fila zerar e o backend voltar sem nenhum filme novo, tenta de
// novo algumas vezes (com um intervalo curto) antes de desistir de
// verdade — cobre casos passageiros, como o histórico de um swipe
// muito recente ainda não ter sido processado no momento do pedido.
const MAX_EMPTY_RETRIES = 4;
const RETRY_DELAY_MS = 900;


function posterFor(movie: RecommendedMovie) {
  const url = tmdbPosterUrl(movie.poster_path, 'w500');
  if (url) return { uri: url };
  return require('../assets/no-image-available.png');
}

const ACTION_BY_DIRECTION: Record<'left' | 'right' | 'up' | 'down', SwipeAction> = {
  right: 'liked',
  up: 'saved',
  down: 'not_interested',
  left: 'disliked',
};

type ScreenStatus = 'loading' | 'ready' | 'error';

const Swiped = ({ navigate }) => {
  const { token, user } = useAuth();

  // A fila guarda só os filmes que ainda faltam avaliar — o atual é
  // sempre queue[0]. Sem índice separado: swipe = tira o primeiro item
  // (queue.slice(1)), então "quantos faltam" é sempre queue.length, sem
  // precisar cruzar dois estados que podem ficar fora de sincronia.
  const [queue, setQueue] = useState<RecommendedMovie[]>([]);
  const [status, setStatus] = useState<ScreenStatus>('loading');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  // true = já tentamos buscar mais e não veio nada de novo, mesmo depois
  // de algumas tentativas — só aí mostramos a tela de "sem mais
  // recomendações". Enquanto isso, o usuário só vê um spinner comum.
  const [exhausted, setExhausted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showSinopse, setShowSinopse] = useState(false);

  const sidebarAnim = useRef(new Animated.Value(0)).current;
  const position = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;

  const mountedRef = useRef(true);
  useEffect(() => () => { mountedRef.current = false; }, []);

  // Espelha `queue` numa ref, atualizada a cada render — assim, dentro
  // de um `.then()`/`catch` de fetch que resolve depois de o usuário já
  // ter avaliado mais filmes, dá pra checar o estado REAL no momento em
  // que a resposta chegou, em vez do que a fila tinha quando o fetch foi
  // disparado (era exatamente esse descompasso que travava a tela e
  // repetia filme já mostrado).
  const queueRef = useRef(queue);
  queueRef.current = queue;

  // IDs de filmes que o usuário já deu algum swipe nesta sessão (curtiu,
  // descartou, salvou etc.). Atualizado de forma síncrona no momento do
  // swipe — não espera o POST /history terminar — porque é essa checagem
  // local que evita o mesmo filme reaparecer numa busca seguinte antes
  // do backend ter processado o histórico.
  const excludedIdsRef = useRef<Set<number>>(new Set());

  // Só um fetch de pré-carregamento por vez.
  const fetchingRef = useRef(false);
  // Quantas vezes seguidas a busca voltou sem nenhum filme novo com a
  // fila já vazia — vira o critério pra desistir (ver MAX_EMPTY_RETRIES).
  const emptyStreakRef = useRef(0);
  const retryTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearPendingRetry = () => {
    if (retryTimeoutRef.current) {
      clearTimeout(retryTimeoutRef.current);
      retryTimeoutRef.current = null;
    }
  };

  const loadInitial = useCallback(async () => {
    if (!token || !user) return;
    clearPendingRetry();
    fetchingRef.current = false;
    emptyStreakRef.current = 0;
    setStatus('loading');
    setErrorMsg(null);
    setExhausted(false);
    try {
      // Recarrega o histórico do zero a cada load — garante que a
      // exclusão local bate com a verdade do backend nesse instante, em
      // vez de confiar num cache que pode ter ficado velho.
      const [history, res] = await Promise.all([
        historyApi.list(token, { limit: 200 }),
        recommendationsApi.hybridForUser(token, user.id, { top_n: PAGE_SIZE }),
      ]);
      if (!mountedRef.current) return;
      excludedIdsRef.current = new Set(history.map((h) => h.movieId));
      const fresh = (res.recommendations ?? []).filter((m) => !excludedIdsRef.current.has(m.movieId));
      setQueue(fresh);
      setShowSinopse(false);
      setStatus('ready');
    } catch (err) {
      if (!mountedRef.current) return;
      setErrorMsg(err instanceof ApiError ? err.message : 'Não foi possível carregar recomendações.');
      setStatus('error');
    }
  }, [token, user]);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  // Busca mais filmes e SEMPRE termina em um estado consistente: ou
  // filmes novos entram na fila (o que já dispara o efeito de
  // pré-carregamento de novo, via mudança de queue.length), ou — se a
  // fila estiver realmente vazia — agenda uma nova tentativa, ou desiste
  // de vez (setExhausted). Nunca sai sem fazer nenhuma das três coisas,
  // que era a brecha que deixava a tela presa num spinner sem ninguém
  // nunca mais tentar de novo.
  const fetchMore = useCallback(async () => {
    if (!token || !user) return;
    if (fetchingRef.current) return;
    fetchingRef.current = true;

    const stillEmpty = () => queueRef.current.length === 0;

    try {
      const res = await recommendationsApi.hybridForUser(token, user.id, { top_n: PAGE_SIZE });
      if (!mountedRef.current) return;

      // exclusão calculada AGORA, com o estado mais atual possível —
      // não com o que a fila tinha quando o fetch começou.
      const excludeNow = () => new Set([...excludedIdsRef.current, ...queueRef.current.map((m) => m.movieId)]);
      let fresh = (res.recommendations ?? []).filter((m) => !excludeNow().has(m.movieId));

      // Se o hybrid não trouxe nada de novo e já não é a primeira
      // tentativa, tenta o ranking de popularidade como reforço antes
      // de desistir — pode ser só o hybrid que ficou sem candidato novo
      // pra esse usuário no momento, não que acabaram os filmes.
      if (fresh.length === 0 && emptyStreakRef.current >= 1) {
        const fallback = await recommendationsApi.popular({ top_n: PAGE_SIZE });
        if (!mountedRef.current) return;
        fresh = (fallback.recommendations ?? []).filter((m) => !excludeNow().has(m.movieId));
      }

      if (fresh.length > 0) {
        emptyStreakRef.current = 0;
        setQueue((prev) => {
          const prevIds = new Set(prev.map((m) => m.movieId));
          const deduped = fresh.filter((m) => !prevIds.has(m.movieId));
          return deduped.length > 0 ? [...prev, ...deduped] : prev;
        });
        setExhausted(false);
        return;
      }

      if (stillEmpty()) {
        emptyStreakRef.current += 1;
        if (emptyStreakRef.current >= MAX_EMPTY_RETRIES) {
          setExhausted(true);
        } else {
          clearPendingRetry();
          retryTimeoutRef.current = setTimeout(() => {
            fetchMoreRef.current?.();
          }, RETRY_DELAY_MS);
        }
      }
    } catch {
      if (!mountedRef.current) return;
      if (stillEmpty()) {
        emptyStreakRef.current += 1;
        if (emptyStreakRef.current >= MAX_EMPTY_RETRIES) {
          setExhausted(true);
        } else {
          clearPendingRetry();
          retryTimeoutRef.current = setTimeout(() => {
            fetchMoreRef.current?.();
          }, RETRY_DELAY_MS);
        }
      }
      // Se ainda sobra filme na fila, uma falha pontual do prefetch não
      // precisa aparecer pro usuário — ele nem percebe.
    } finally {
      fetchingRef.current = false;
    }
  }, [token, user]);

  // Permite que o retry agendado via setTimeout sempre chame a versão
  // mais recente de fetchMore, sem depender de closure velha.
  const fetchMoreRef = useRef(fetchMore);
  fetchMoreRef.current = fetchMore;

  useEffect(() => () => clearPendingRetry(), []);

  // Dispara o pré-carregamento quando a fila está curta. Como "quantos
  // faltam" é só queue.length (sem índice separado pra ficar
  // dessincronizado), essa condição sempre reflete o estado real no
  // momento do render.
  useEffect(() => {
    if (!token || !user) return;
    if (status !== 'ready') return;
    if (exhausted) return;
    if (queue.length > PREFETCH_WHEN_REMAINING) return;
    if (fetchingRef.current) return;
    fetchMore();
  }, [queue.length, token, user, status, exhausted, fetchMore]);

  const handleSwipe = (direction: 'left' | 'right' | 'up' | 'down') => {
    const movie = queue[0];
    if (!movie) return;
    const action = ACTION_BY_DIRECTION[direction];

    // Exclui na hora, sem esperar o POST /history terminar — evita que
    // um pré-carregamento disparado logo em seguida traga esse mesmo
    // filme de volta antes do histórico do backend estar atualizado.
    excludedIdsRef.current.add(movie.movieId);
    if (token) {
      historyApi.register(token, movie.movieId, action).catch(() => {
        // Silencioso de propósito: não bloqueia a experiência de swipe
        // por causa de uma falha de rede pontual.
      });
    }

    setShowSinopse(false);
    setQueue((prev) => prev.slice(1));
  };

  // O PanResponder abaixo é criado uma única vez (useRef), então os
  // handlers dele fecham sobre os valores do primeiro render. Sem essa
  // ref, o gesto de arrastar chamaria sempre a versão "congelada" de
  // handleSwipe (com queue vazia) — os botões funcionavam porque cada
  // um recebe a função atual a cada render, mas o gesto não. Guardando
  // a função mais recente numa ref, o gesto passa a usar exatamente a
  // mesma lógica atualizada que os botões.
  const handleSwipeRef = useRef(handleSwipe);
  handleSwipeRef.current = handleSwipe;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) =>
        Math.abs(gestureState.dx) > 5 || Math.abs(gestureState.dy) > 5,
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, gestureState) => {
        position.setValue({ x: gestureState.dx, y: gestureState.dy });
      },
      onPanResponderRelease: (_, gestureState) => {
        const absDx = Math.abs(gestureState.dx);
        const absDy = Math.abs(gestureState.dy);

        if (absDx > SWIPE_THRESHOLD || absDy > SWIPE_THRESHOLD) {
          const direction = absDx > absDy
            ? gestureState.dx > 0 ? 'right' : 'left'
            : gestureState.dy > 0 ? 'down' : 'up';

          handleSwipeRef.current(direction);
        } else if (absDx < TAP_THRESHOLD && absDy < TAP_THRESHOLD) {
          // Sem arrasto de verdade — foi um toque no pôster, mostra a sinopse.
          setShowSinopse((prev) => !prev);
        }

        Animated.spring(position, {
          toValue: { x: 0, y: 0 },
          useNativeDriver: true,
          friction: 7,
          tension: 40,
        }).start();
      },
    }),
  ).current;

  const openMenu = () => {
    setMenuOpen(true);
    Animated.timing(sidebarAnim, {
      toValue: 1,
      duration: 250,
      useNativeDriver: true,
    }).start();
  };

  const closeMenu = () => {
    Animated.timing(sidebarAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => setMenuOpen(false));
  };

  const translateX = sidebarAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [300, 0],
  });

  const currentMovie = queue[0];

  const cardStyle = {
    transform: [
      ...position.getTranslateTransform(),
      {
        rotate: position.x.interpolate({
          inputRange: [-200, 0, 200],
          outputRange: ['-12deg', '0deg', '12deg'],
        }),
      },
    ],
  };

  const Header = () => (
    <View className="flex-row items-center justify-between w-full pt-14 pb-4">
      <View className="w-8" />
      <Text className="text-3xl font-semibold tracking-wide text-white">Swiped</Text>
      <TouchableOpacity
        onPress={() => {
          if (menuOpen) closeMenu();
          else openMenu();
        }}
        className="w-8 h-8 flex flex-col justify-center items-center gap-[5px]"
      >
        <View className="w-5 h-[2px] bg-white rounded-full" />
        <View className="w-5 h-[2px] bg-white rounded-full" />
        <View className="w-5 h-[2px] bg-white rounded-full" />
      </TouchableOpacity>
    </View>
  );

  const renderMenu = () =>
    menuOpen && (
      <Animated.View
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 100,
          elevation: 10,
          transform: [{ translateX }],
        }}
      >
        <Sidebar onClose={closeMenu} navigate={navigate} />
      </Animated.View>
    );

  if (status === 'loading') {
    return (
      <SafeAreaView className="flex-1 bg-black">
        {renderMenu()}
        <View className="flex-1 items-center px-4">
          <Header />
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color="#fff" size="large" />
            <Text className="text-gray-400 mt-4">Buscando recomendações para você...</Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (status === 'error') {
    return (
      <SafeAreaView className="flex-1 bg-black">
        {renderMenu()}
        <View className="flex-1 items-center justify-center px-8">
          <Header />
          <Text className="text-white text-lg text-center mb-2">Ops, algo deu errado</Text>
          <Text className="text-gray-400 text-center mb-6">{errorMsg}</Text>
          <TouchableOpacity
            onPress={loadInitial}
            className="bg-white/10 border border-white/20 rounded-full px-6 py-3"
          >
            <Text className="text-white font-semibold">Tentar novamente</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (!currentMovie && exhausted) {
    return (
      <SafeAreaView className="flex-1 bg-black">
        {renderMenu()}
        <View className="flex-1 items-center justify-center px-8">
          <Header />
          <Text className="text-white text-lg text-center mb-2">Sem mais recomendações por agora</Text>
          <Text className="text-gray-400 text-center mb-6">
            Continue avaliando filmes para o motor de recomendação aprender mais sobre você.
          </Text>
          <TouchableOpacity
            onPress={loadInitial}
            className="bg-white/10 border border-white/20 rounded-full px-6 py-3"
          >
            <Text className="text-white font-semibold">Buscar mais filmes</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (!currentMovie) {
    // Fila local zerou, mas ainda não desistimos (ver fetchMore acima) —
    // não é "sem mais recomendações" de verdade, só um instante buscando
    // ou tentando de novo o próximo lote.
    return (
      <SafeAreaView className="flex-1 bg-black">
        {renderMenu()}
        <View className="flex-1 items-center px-4">
          <Header />
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color="#fff" size="large" />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-black relative">
      <ImageBackground
        source={posterFor(currentMovie)}
        className="absolute inset-0 opacity-20"
        blurRadius={30}
        style={{ transform: [{ scale: 1.1 }] }}
      />
      <View className="absolute inset-0 bg-black/40" />
      {renderMenu()}

      <View className="relative flex flex-col items-center w-full max-w-md mx-auto h-screen px-4">
        <Header />

        <View className="relative flex-1 w-full items-center justify-center">
          <Animated.View
            {...panResponder.panHandlers}
            style={[{ width: '80%', height: '100%' }, cardStyle]}
            className="rounded-3xl overflow-hidden border border-white/20"
          >
            <Image
              source={posterFor(currentMovie)}
              className="w-full h-full"
              resizeMode="cover"
            />
            <View className="absolute inset-0 bg-black/30" />

            {showSinopse && (
              <View className="absolute inset-0 bg-black/85 px-5 py-6 justify-center">
                <Text className="text-white text-lg font-bold text-center mb-3">Sinopse</Text>
                <Text className="text-gray-200 text-center leading-5">
                  {currentMovie.overview?.trim()
                    ? currentMovie.overview
                    : 'Este filme não possui sinopse disponível.'}
                </Text>
                <Text className="text-gray-500 text-center text-xs mt-6">Toque novamente para fechar</Text>
              </View>
            )}
          </Animated.View>
        </View>

        <View className="pb-2 mb-4 w-[85%]">
          {/* TÍTULO */}
          <Text className="text-3xl pt-4 font-bold text-white text-center">
            {currentMovie.title}
          </Text>

          {/* GÊNERO / ANO / DURAÇÃO */}
          <Text className="text-gray-400 text-center mt-2">
            {[
              currentMovie.primary_genre,
              currentMovie.release_year ? String(currentMovie.release_year) : null,
              currentMovie.runtime_minutes ? `${currentMovie.runtime_minutes} min` : null,
            ]
              .filter(Boolean)
              .join(' • ')}
          </Text>

          {/* NOTA (TMDB) */}
          {!!currentMovie.vote_average && (
            <View className="flex-row items-center justify-center gap-1.5 mt-2">
              <Star color="#FFDE21" fill="#FFDE21" size={16} />
              <Text className="text-gray-300 text-sm font-semibold">
                {currentMovie.vote_average.toFixed(1)}
              </Text>
            </View>
          )}
        </View>

        <View className="flex-row items-center justify-center gap-6 pb-12 pt-4">
          <ActionButton
            label="Não gostei"
            onPress={() => handleSwipe('left')}
            color="#ef4444"
            icon={<X color="#ef4444" size={28} />}
          />

          <ActionButton
            label="Gostei"
            onPress={() => handleSwipe('right')}
            color="#22c55e"
            icon={<Heart color="#22c55e" size={32} fill="#22c55e" />}
          />

          <ActionButton
            label="Não interessado"
            onPress={() => handleSwipe('down')}
            color="#9ca3af"
            icon={<Minus color="#9ca3af" size={28} />}
          />

          <ActionButton
            label="Salvar"
            onPress={() => handleSwipe('up')}
            color="#a855f7"
            icon={<Bookmark color="#a855f7" size={28} fill="#a855f7" />}
          />
        </View>
      </View>
    </SafeAreaView>
  );
};

export default Swiped;
