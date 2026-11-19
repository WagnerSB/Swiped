# SwipedMovieFinder

App de descoberta de filmes (estilo "swipe"), feito com Expo + React Native Web.

## Desenvolvimento

```bash
npm install
npm start          # Expo (celular/emulador)
npm run web        # versão web em modo dev
```

Copie `.env.example` para `.env` e ajuste `EXPO_PUBLIC_API_URL` (URL do backend FastAPI).

## Build web / PWA

```bash
npm run build:web   # gera dist/ e injeta manifest + service worker
npm run serve:web   # serve dist/ em localhost (necessário para testar o PWA)
```

O build roda `expo export -p web` e depois `scripts/pwa-postbuild.mjs`, que adiciona as tags
de PWA no `index.html` e versiona o service worker com um hash do conteúdo.

## Deploy na Vercel

O projeto já inclui `vercel.json`. Duas formas:

**Pelo dashboard:** importe o repositório no [vercel.com/new](https://vercel.com/new). O
`vercel.json` já define build (`npm run build:web`) e pasta de saída (`dist`) — não precisa
mexer em nada além das variáveis de ambiente.

**Pela CLI:**

```bash
npx vercel          # deploy de preview
npx vercel --prod   # deploy de produção
```

### Variável de ambiente obrigatória

Em **Settings → Environment Variables**, adicione:

```
EXPO_PUBLIC_API_URL=https://sua-api.exemplo.com
```

Detalhes importantes:

- `EXPO_PUBLIC_*` é **inlinado no bundle durante o build**. Alterar o valor exige um novo deploy.
- Use **HTTPS**: a Vercel serve o app por HTTPS e o navegador bloqueia chamadas HTTP (mixed content).
- O backend precisa liberar **CORS** para o domínio da Vercel.

## Build Android

```bash
npx eas-cli build -p android --profile preview     # APK para testes
npx eas-cli build -p android --profile production  # AAB para a Play Store
```
