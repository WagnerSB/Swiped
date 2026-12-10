# Swiped

Aplicativo mobile de recomendação de filmes com interface de deslizar, desenvolvido como Trabalho de Conclusão de Curso (TCC) em Ciência da Computação no IFSul, Câmpus Passo Fundo.

O usuário avalia filmes deslizando os cartões. Cada gesto vira um sinal para o modelo de recomendação do backend, que devolve os próximos filmes.

> TCC finalizado em 2026, nota 10. Orientadora, Profa. Dra. Carmem Vera Scorsatto (IFSUL, Câmpus Passo Fundo).

Backend, API e modelo de recomendação, em [WagnerSB/SwipedBackend](https://github.com/WagnerSB/SwipedBackend)

![React Native](https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react&logoColor=61DAFB) ![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white) ![Expo](https://img.shields.io/badge/Expo-000020?style=for-the-badge&logo=expo&logoColor=white) ![NativeWind](https://img.shields.io/badge/NativeWind-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)

## Telas

<table>
<tr>
<td><img src="docs/screenshots/Tela_inicial.jpg" width="270" alt="Tela inicial do Swiped com o cartão de Harry Potter e as Relíquias da Morte, Parte 2"></td>
<td><img src="docs/screenshots/Tela_sinopse.jpg" width="270" alt="Sinopse aberta sobre o cartão do filme"></td>
<td><img src="docs/screenshots/Tela_filmes_salvos.jpg" width="270" alt="Lista de filmes salvos, com Ex Machina, Duna e Blade Runner 2049"></td>
</tr>
<tr>
<td>Tela inicial, com o cartão do filme e os quatro botões de avaliação</td>
<td>Sinopse aberta com um toque no pôster, sem arrastar</td>
<td>Filmes salvos, com pôster, gênero, ano, nota e sinopse</td>
</tr>
</table>

## Como funciona

A tela principal mostra um cartão por vez, com pôster, título, gênero principal, ano, duração, nota média e sinopse. O gesto decide a avaliação.

| Gesto | Ação | Nota que vai para o modelo |
|---|---|---|
| Direita | `liked`, assistiu e gostou | 5 |
| Cima | `saved`, salvar para depois | 4 |
| Baixo | `not_interested`, não assistiu e não quer ver | 2 |
| Esquerda | `disliked`, assistiu e não gostou | 1 |

Os mesmos quatro comandos existem como botões abaixo do cartão. O limiar de arraste para confirmar o gesto é de 120 px (`SWIPE_THRESHOLD` em `src/pages/Swiped.tsx`).

Os swipes são enviados para `POST /history`, com retentativas e backoff em caso de falha de rede, e uma fila de pendências que é reenviada a cada 8 segundos enquanto houver itens não confirmados.

### Aquecimento para usuários novos

O motor híbrido precisa de histórico para funcionar bem. Por isso os primeiros filmes não vêm dele.

1. Filmes 0 a 24, `GET /recommendations/popular` (ranking global).
2. Filmes 25 a 49, `GET /recommendations/popular/users/{userId}` (popularidade excluindo o que o usuário já avaliou).
3. A partir do filme 50, `GET /recommendations/hybrid/users/{userId}`.

A contagem continua entre sessões. Ela é inicializada a partir do tamanho do histórico do usuário. A fila é pré-carregada em lotes de 10, com novo carregamento quando restam 2 filmes.

### Telas

- **Swiped** (`src/pages/Swiped.tsx`). Cartão, gestos, botões, sinopse expansível e menu lateral. Tutorial de primeiro acesso na primeira vez após o login.
- **Salvos** (`src/pages/SavedMovies.tsx`). Filmes marcados com `saved`, com título, pôster, sinopse e remoção (`DELETE /history/{movieId}`). A lista já vem com os dados de exibição do backend.
- **Perfil** (`src/pages/Perfil.tsx`). Dados da conta, edição de nome, sobrenome, e-mail e senha, estatísticas de swipes (`GET /history/stats`) e sair.
- **Ajuda** (`src/pages/Ajuda.tsx`). Explicação dos gestos.
- **Autenticação** (`src/pages/SignIn.tsx`, `SignUp.tsx`, `ForgotPassword.tsx`). Login, cadastro e recuperação de senha por código enviado por e-mail.

A navegação entre as telas é manual, por estado em `App.tsx` (home, perfil, salvos, ajuda), sem pilha de navegação. O botão voltar do Android volta para a home em vez de fechar o app, exceto quando já está nela.

### Autenticação

Cadastro, login e recuperação de senha usam a API do backend (`src/services/auth.ts`). A sessão (token JWT e dados do usuário) fica salva no dispositivo em AsyncStorage, na chave `@swiped:session`, e é restaurada ao abrir o app (`src/context/AuthContext.tsx`).


## Estrutura

```
App.tsx                    # navegação manual por estado, tutorial e botão voltar
app.json                   # nome, slug, ícones, pacotes Android e iOS
eas.json                   # perfis de build EAS (development, preview, production)
vercel.json                # build web, npm run build:web, saída dist
src/
  pages/                   # Swiped, Perfil, SavedMovies, Ajuda,
                           # SignIn, SignUp, ForgotPassword
  components/              # ActionButton, AuthUI, HelpSections,
                           # PerfilActionButton, Sidebar, TutorialOverlay
  services/                # http.ts, auth.ts, movies.ts, history.ts, movieCache.ts
  context/                 # AuthContext.tsx (sessão JWT em AsyncStorage)
  config/                  # env.ts (URL base da API)
  navigation/              # AuthNavigator.tsx (login, cadastro e recuperação)
  hooks/                   # use-mobile.tsx
  lib/                     # pwa.ts (service worker), utils.ts
  assets/                  # pôsteres de exemplo, imagem "sem imagem"
assets/                    # ícone, splash, favicon
public/                    # manifest.json, sw.js, ícones PWA
scripts/                   # pwa-postbuild.mjs
docs/
  screenshots/             # prints das telas usados neste README
```

## Pré-requisitos

- Node.js e npm
- Expo Go no celular ou emulador, ou navegador para a versão web
- Backend rodando (ver `WagnerSB/SwipedBackend`)

## Configuração

Copie `.env.example` para `.env` e ajuste a URL do backend.

```bash
cp .env.example .env
```

```env
EXPO_PUBLIC_API_URL=http://localhost:8000
```

Em dispositivo físico ou emulador, `localhost` aponta para o próprio aparelho, não para a sua máquina. Use o IP da máquina na rede local, por exemplo `http://192.168.0.10:8000`.

Alguns detalhes importam.

- `EXPO_PUBLIC_*` é embutido no bundle durante o build. Mudar o valor exige novo build ou deploy.
- A versão web precisa de HTTPS no backend quando o site está em HTTPS, porque o navegador bloqueia chamadas HTTP a partir de uma página HTTPS. O backend também precisa liberar CORS para o domínio do app.

## Como rodar

```bash
npm install
npm start          # Expo, celular ou emulador
npm run web        # versão web em modo dev
npm run build:web  # gera dist/ (expo export -p web + PWA)
npm run serve:web  # serve dist/ em localhost, para testar o PWA
npm run lint       # eslint + prettier, só checagem
npm run format     # eslint --fix + prettier --write
```

## Build Android

```bash
npx eas build -p android --profile preview     # APK para testes
npx eas build -p android --profile production  # perfil de produção
```

Os perfis estão em `eas.json`. O pacote Android é `com.swiped.app` e o iOS usa `com.swiped.app` como bundle identifier (`app.json`).

## Como o frontend se conecta ao backend

A base da API é `EXPO_PUBLIC_API_URL`, com padrão `http://localhost:8000`. Ela é lida em `src/config/env.ts`. Todas as chamadas passam por `src/services/http.ts` (`request`), que envia `Authorization: Bearer <token>` quando há sessão e trata o campo `detail` de erro do FastAPI.

| Uso | Rota |
|---|---|
| Recomendações híbridas | `GET /recommendations/hybrid/users/{userId}` (`k`, `top_n`, `alpha` opcionais) |
| Popularidade global | `GET /recommendations/popular` |
| Popularidade do usuário | `GET /recommendations/popular/users/{userId}` |
| Filmes parecidos | `GET /recommendations/content/movies/{movieId}/similar` |
| Registrar swipe | `POST /history` |
| Histórico | `GET /history` |
| Salvos | `GET /history/saved` |
| Estatísticas | `GET /history/stats` |
| Remover swipe | `DELETE /history/{movieId}` |
| Login e cadastro | `POST /auth/signin`, `POST /auth/signup` |
| Dados e edição do perfil | `GET /auth/me`, `PUT /auth/me` |
| Recuperação de senha | `POST /auth/forgot-password`, `POST /auth/reset-password` |

Sobre os pôsteres, o backend devolve `poster_path` (TMDB) e o app monta a URL pública do CDN do TMDB (`https://image.tmdb.org/t/p/w500/...`). Não há chave de API no frontend.

## Resultados com usuários reais

O aplicativo foi avaliado com usuários reais depois do uso, por formulário. Foram 28 respostas, entre 23 e 28 de novembro de 2026. Os números abaixo foram calculados a partir do CSV das respostas. A monografia traz 27 respostas nas tabelas, porque foi fechada antes da última resposta, enviada em 28 de novembro.

### Quem respondeu

- 20 pessoas tinham de 18 a 24 anos (71,4%), 4 tinham de 25 a 34 e 4 tinham de 35 a 44
- 20 pessoas usaram Android (71,4%), 6 usaram iPhone pela versão web, 1 usou o computador e 1 usou a web sem especificar o aparelho
- 10 pessoas assistem filmes algumas vezes por semana, 10 algumas vezes por mês, 7 todos os dias e 1 raramente

### Swipe e botões

- 17 pessoas (60,7%) acharam o gesto de swipe intuitivo sem dificuldade, 8 (28,6%) precisaram de um tempo para se acostumar e 3 (10,7%) tiveram dificuldade
- 20 pessoas (71,4%) acharam decidir por swipe mais rápido do que rolar um catálogo, sendo 13 (46,4%) muito mais rápido e 7 (25,0%) um pouco mais rápido. Outras 4 (14,3%) acharam igual e 4 (14,3%) acharam mais lento
- 17 pessoas (60,7%) usaram mais os botões do que o swipe, 7 (25,0%) usaram mais o swipe e 4 (14,3%) usaram os dois igualmente
- Nas sessões acompanhadas presencialmente, a maioria pulou o tutorial do primeiro acesso. Isso foi observado sem contagem, então vale como sinal, não como medida do grupo todo

### Facilidade de uso, escala de 1 a 5

| Item | Média | Notas 4 ou 5 |
|---|---|---|
| Fácil de usar em geral | 4,86 | 28 de 28 (100%) |
| Resposta rápida do aplicativo | 4,86 | 27 de 28 (96,4%) |
| Fácil encontrar os filmes salvos | 4,71 | 27 de 28 (96,4%) |
| Fácil entender cada gesto ou botão | 4,57 | 26 de 28 (92,9%) |
| Informação por filme suficiente para decidir | 4,32 | 23 de 28 (82,1%) |
| Usei sem precisar de instruções | 4,21 | 23 de 28 (82,1%) |

### Recomendações, escala de 1 a 5

| Item | Média | Notas 4 ou 5 |
|---|---|---|
| Evitou repetir filmes já avaliados | 4,68 | 26 de 28 (92,9%) |
| Recomendações variadas | 4,61 | 27 de 28 (96,4%) |
| Satisfação geral com os filmes sugeridos | 4,43 | 26 de 28 (92,9%) |
| Recomendações melhoraram com o uso | 4,18 | 21 de 28 (75,0%) |
| Recomendações alinhadas ao gosto | 4,14 | 24 de 28 (85,7%) |

Sobre os primeiros filmes, 20 pessoas (71,4%) conheciam alguns mas muitos eram desconhecidos, 6 (21,4%) conheciam a maioria e 2 (7,1%) quase não reconheceram nenhum. A lista inicial vem da popularidade e só se personaliza depois de algumas interações, o que ajuda a explicar as médias menores de alinhamento e de melhora com o uso.

### Utilidade de cada tipo de feedback, escala de 1 a 5

| Tipo | Média | Notas 4 ou 5 |
|---|---|---|
| Curtir | 4,75 | 28 de 28 (100%) |
| Salvar para depois | 4,64 | 26 de 28 (92,9%) |
| Não curtir | 4,61 | 26 de 28 (92,9%) |
| Pular ou não me interessa | 4,36 | 23 de 28 (82,1%) |

### Intenção de uso e recomendação

- 11 pessoas (39,3%) trocariam a forma atual de escolher filmes pelo aplicativo com certeza e 16 (57,1%) o usariam de vez em quando como complemento. Uma pessoa (3,6%) prefere continuar como escolhe hoje
- Recomendação a um amigo, escala de 1 a 5, média 4,64. Foram 20 notas 5, 6 notas 4 e 2 notas 3
- 26 pessoas (92,9%) não relataram problema técnico e 26 (92,9%) não tiveram dificuldade para entender o aplicativo

## Resultados offline

A avaliação offline do motor está no backend, em `SwipedBackend/results/`. A base foi o MovieLens ml-32m, com 31.869.693 avaliações, 85.999 filmes e 200.952 usuários com 5 ou mais avaliações. A divisão foi de 80% treino e 20% teste por usuário, com semente 42. A Precisão@10 foi de 0,2158 no híbrido, 0,2081 no colaborativo, 0,0862 no conteúdo e 0,0592 na popularidade. Os números completos, as tabelas e as figuras estão no README do backend.
