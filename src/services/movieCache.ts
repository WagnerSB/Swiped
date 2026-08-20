import AsyncStorage from '@react-native-async-storage/async-storage';
import type { RecommendedMovie } from './movies';

const STORAGE_KEY = '@swiped:movieCache';
const MAX_ENTRIES = 500;

export type CachedMovie = Pick<
  RecommendedMovie,
  'movieId' | 'title' | 'poster_path' | 'primary_genre' | 'release_year' | 'overview'
>;

/**
 * Cache local (memória + AsyncStorage) de dados básicos de filme
 * (título, pôster, gênero, ano), indexado por movieId.
 *
 * Por quê: a API não expõe uma rota de detalhe de filme (GET /movies/{id})
 * e o GET /history não embute esses dados — só devolve {movieId, action,
 * rating, watched, updatedAt}. Sem isso, a tela de "Salvos" só teria o
 * número do filme pra mostrar.
 *
 * A mitigação: toda vez que a tela de recomendações (Swiped) carrega
 * filmes, guardamos os dados aqui. Assim, quando um desses filmes
 * aparece no histórico depois, a tela de Salvos consegue mostrar título
 * e pôster reais. Só cobre filmes que já passaram pelo swipe neste
 * dispositivo — o fix definitivo é o backend expor os dados do filme.
 */
let memoryCache: Record<number, CachedMovie> | null = null;

async function loadCache(): Promise<Record<number, CachedMovie>> {
  if (memoryCache) return memoryCache;
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    memoryCache = raw ? JSON.parse(raw) : {};
  } catch {
    memoryCache = {};
  }
  return memoryCache!;
}

export async function cacheMovies(movies: RecommendedMovie[]): Promise<void> {
  if (!movies.length) return;
  const cache = await loadCache();

  for (const m of movies) {
    cache[m.movieId] = {
      movieId: m.movieId,
      title: m.title,
      poster_path: m.poster_path,
      primary_genre: m.primary_genre,
      release_year: m.release_year,
      overview: m.overview,
    };
  }

  // Evita o cache crescer pra sempre — mantém só as entradas mais recentes.
  const ids = Object.keys(cache);
  if (ids.length > MAX_ENTRIES) {
    ids.slice(0, ids.length - MAX_ENTRIES).forEach((id) => delete cache[Number(id)]);
  }

  memoryCache = cache;
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(cache)).catch(() => { });
}

export async function getCachedMovies(movieIds: number[]): Promise<Record<number, CachedMovie>> {
  const cache = await loadCache();
  const result: Record<number, CachedMovie> = {};
  movieIds.forEach((id) => {
    if (cache[id]) result[id] = cache[id];
  });
  return result;
}