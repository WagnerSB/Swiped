import { request } from './http';

// Shape confirmado a partir de uma resposta real de
// GET /recommendations/hybrid/users/{userId}.
export interface RecommendedMovie {
  movieId: number;
  title: string;
  mean: number;
  count: number;
  score: number;
  primary_genre: string;
  /** Caminho relativo do TMDB, ex.: "/umX3lBhHoTV7Lsci140Yr8VpXyN.jpg". Pode vir null. */
  poster_path: string | null;
  release_year: number;
  runtime_minutes: number;
  vote_average: number;
  /** Sinopse do filme. Pode vir null quando o TMDB não tem esse dado. */
  overview: string | null;
}

export type RecommendationSource = 'hybrid' | 'popularity_cold_start' | 'popularity_no_candidates';

export interface HybridRecommendationResponse {
  userId: string;
  source: RecommendationSource;
  alpha: number;
  recommendations: RecommendedMovie[];
}

export interface PopularRecommendationResponse {
  recommendations: RecommendedMovie[];
}

export const recommendationsApi = {
  /** GET /recommendations/hybrid/users/{userId} — já cai em popularidade sozinho no cold-start. */
  hybridForUser: (
    token: string,
    userId: string,
    params?: { k?: number; top_n?: number; alpha?: number }
  ) =>
    request<HybridRecommendationResponse>(`/recommendations/hybrid/users/${userId}`, {
      token,
      params,
    }),

  /** GET /recommendations/popular — ranking global, sem personalização. */
  popular: (params?: { top_n?: number }) =>
    request<PopularRecommendationResponse>('/recommendations/popular', { params }),

  /** GET /recommendations/popular/users/{userId} — ranking de popularidade ajustado ao usuário (sem ser o hybrid completo). */
  popularForUser: (token: string, userId: string, params?: { top_n?: number }) =>
    request<PopularRecommendationResponse>(`/recommendations/popular/users/${userId}`, {
      token,
      params,
    }),

  /** GET /recommendations/content/movies/{movieId}/similar — "parecidos com X". */
  similarTo: (movieId: number, params?: { top_n?: number }) =>
    request<PopularRecommendationResponse>(`/recommendations/content/movies/${movieId}/similar`, {
      params,
    }),
};

/** Monta a URL da imagem do TMDB a partir do poster_path retornado pela API. */
export function tmdbPosterUrl(posterPath: string | null, size: 'w342' | 'w500' | 'original' = 'w500') {
  if (!posterPath) return null;
  return `https://image.tmdb.org/t/p/${size}${posterPath}`;
}