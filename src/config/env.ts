/**
 * URL base da API backend (FastAPI).
 *
 * Configurável via variável de ambiente pública do Expo, sem precisar
 * de nenhum pacote extra (Expo SDK 49+ injeta automaticamente qualquer
 * env var prefixada com EXPO_PUBLIC_ em process.env no bundle):
 *
 *   # .env na raiz do projeto
 *   EXPO_PUBLIC_API_URL=http://192.168.0.10:8000
 *
 * Importante: ao testar em dispositivo físico ou emulador, "localhost"
 * aponta para o próprio dispositivo/emulador, não para a sua máquina.
 * Use o IP da sua máquina na rede local (ex.: 192.168.x.x) nesses casos.
 */
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000';
