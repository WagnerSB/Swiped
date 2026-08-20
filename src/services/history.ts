import { request } from './http';

export type SwipeAction = 'liked' | 'saved' | 'not_interested' | 'disliked';

// Confirmado pelo código real de app/api/history.py (schema SwipeOut).
// GET /history NÃO traz dados do filme (title/genres/overview) — só o
// movieId e os metadados do swipe. Pra mostrar título/pôster de um
// filme salvo, é preciso outra fonte de dados (hoje não existe um
// GET /movies/{movieId} exposto pela API).
export interface HistoryItem {
  movieId: number;
  action: SwipeAction;
  rating: number; // derivado da ação: liked=5, saved=4, not_interested=2, disliked=1
  watched: boolean; // true quando action é "liked" ou "disliked"
  updatedAt: number; // timestamp Unix
}

export interface HistoryStats {
  total: number;
  liked: number;
  saved: number;
  not_interested: number;
  disliked: number;
  /** Pode vir null quando o usuário ainda não tem nenhum swipe registrado. */
  avgRating: number | null;
}

export interface SavedMovie {
  movieId: number;
  savedAt: number;
  title: string;
  primary_genre: string;
  poster_path: string | null;
  release_year: number;
  runtime_minutes: number;
  vote_average: number;
  overview: string | null;
}

export interface HistorySaved {
  total: number;
  skip: number;
  limit: number;
  movies: SavedMovie[];
}


export const historyApi = {
  /** POST /history — registra/atualiza o swipe (upsert por usuário+filme). */
  register: (token: string, movieId: number, action: SwipeAction) =>
    request<HistoryItem>('/history', { method: 'POST', token, body: { movieId, action } }),

  /** GET /history — histórico do usuário, filtro opcional por ação. */
  list: (token: string, params?: { action?: SwipeAction; skip?: number; limit?: number }) =>
    request<HistoryItem[]>('/history', { token, params }),

  /** GET /history/stats */
  stats: (token: string) => request<HistoryStats>('/history/stats', { token }),

  saved: (token: string) => request<HistorySaved>('/history/saved', { token }),

  /** DELETE /history/{movieId} — 204 sem corpo. */
  remove: (token: string, movieId: number) =>
    request<void>(`/history/${movieId}`, { method: 'DELETE', token }),
};
