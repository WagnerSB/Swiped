import { useState, useEffect } from "react";
import { View, ActivityIndicator, BackHandler } from "react-native";
import AsyncStorage from '@react-native-async-storage/async-storage';
import Swiped from "./src/pages/Swiped";
import Perfil from "./src/pages/Perfil";
import SavedMovies from "./src/pages/SavedMovies";
import Ajuda from "./src/pages/Ajuda";
import TutorialOverlay from "./src/components/TutorialOverlay";
import AuthNavigator from "./src/navigation/AuthNavigator";
import { AuthProvider, useAuth } from "./src/context/AuthContext";
import { registerServiceWorker } from "./src/lib/pwa";

import './global.css';
import { SafeAreaProvider } from 'react-native-safe-area-context';

function AppContent() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const [screen, setScreen] = useState<"home" | "perfil" | "salvos" | "ajuda">("home");

  // Tutorial de primeiro acesso: mostra uma vez por usuário (guardado no
  // dispositivo) assim que ele loga, e não incomoda mais depois disso —
  // quem quiser rever, encontra a mesma explicação em Menu > Ajuda.
  const [showTutorial, setShowTutorial] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || !user) return;
    let cancelled = false;
    AsyncStorage.getItem(`@swiped:tutorial_seen:${user.id}`)
      .then((seen) => {
        if (!cancelled && !seen) setShowTutorial(true);
      })
      .catch(() => {
        // Se der erro pra ler a flag, não é grave o suficiente pra travar
        // o app nem pra forçar o tutorial — só segue sem mostrar.
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, user]);

  function dismissTutorial() {
    setShowTutorial(false);
    if (user) {
      AsyncStorage.setItem(`@swiped:tutorial_seen:${user.id}`, '1').catch(() => {});
    }
  }

  // Botão/gesto de voltar do Android: sem isso, como essa navegação é
  // toda feita à mão (sem React Navigation), o Android não tem nenhuma
  // pilha de telas pra voltar — o comportamento padrão é sair do app
  // direto, de qualquer tela. Aqui a gente intercepta: se não estiver
  // na home, "voltar" leva pra home em vez de fechar o app; só sai de
  // verdade quando já está na home (que é o comportamento esperado).
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (showTutorial) {
        // Com o tutorial de primeiro acesso aberto, volta fecha o
        // tutorial em vez de fechar o app.
        dismissTutorial();
        return true;
      }
      if (screen !== 'home') {
        setScreen('home');
        return true; // tratado — não deixa o Android sair do app
      }
      return false; // já na home: comportamento padrão (sai do app)
    });

    return () => subscription.remove();
  }, [screen, showTutorial]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#000" }}>
        <ActivityIndicator color="#fff" size="large" />
      </View>
    );
  }

  if (!isAuthenticated) {
    return <AuthNavigator />;
  }

  return (
    <View style={{ flex: 1 }}>
      <View
        style={{
          position: "absolute",
          top: 0, left: 0, right: 0, bottom: 0,
          opacity: screen === "home" ? 1 : 0,
          zIndex: screen === "home" ? 1 : 0,
        }}
        pointerEvents={screen === "home" ? "auto" : "none"}
      >
        <Swiped navigate={setScreen} />
      </View>

      <View style={{ flex: 1, display: screen === "perfil" ? "flex" : "none" }}>
        <Perfil goBack={() => setScreen("home")} focused={screen === "perfil"} />
      </View>

      <View style={{ flex: 1, display: screen === "salvos" ? "flex" : "none" }}>
        <SavedMovies goBack={() => setScreen("home")} focused={screen === "salvos"} />
      </View>

      <View style={{ flex: 1, display: screen === "ajuda" ? "flex" : "none" }}>
        <Ajuda goBack={() => setScreen("home")} />
      </View>

      {showTutorial && <TutorialOverlay onClose={dismissTutorial} />}
    </View>
  );
}

export default function App() {
  // No build web (PWA), ativa o service worker de cache offline depois que a
  // página carrega. Em nativo e no modo de desenvolvimento isso não faz nada.
  useEffect(() => {
    registerServiceWorker();
  }, []);

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </SafeAreaProvider>
  );
}