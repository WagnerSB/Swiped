import { Platform } from 'react-native';

/**
 * Registra o service worker (`public/sw.js`) e transforma o build web em uma
 * PWA instalável, com cache offline.
 *
 * Só roda no build de produção: em `expo start --web` o service worker
 * guardaria bundles antigos em cache e atrapalharia o Fast Refresh.
 */
export function registerServiceWorker(): void {
  if (Platform.OS !== 'web') return;
  if (__DEV__) return;
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
  if (!('serviceWorker' in navigator)) return;

  const register = () => {
    // Caminho relativo para funcionar tanto na raiz do domínio quanto em
    // subpastas (ex.: GitHub Pages servindo /SwipedMovieFinder/).
    navigator.serviceWorker.register('sw.js').catch((error) => {
      console.warn('[PWA] Não foi possível registrar o service worker:', error);
    });
  };

  if (document.readyState === 'complete') {
    register();
  } else {
    window.addEventListener('load', register, { once: true });
  }
}
