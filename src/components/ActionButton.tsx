import { forwardRef, useImperativeHandle, useRef } from "react";
import { Animated, TouchableOpacity, Text, View } from "react-native";
import { Shadow } from "react-native-shadow-2";

export interface ActionButtonHandle {
  /** Dispara o brilho + pulso, mesmo sem o usuário ter tocado no botão. */
  flash: () => void;
}

interface ActionButtonProps {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
  color: string;
}

const REST_GLOW_OPACITY = 0.2;
const FLASH_GLOW_OPACITY = 0.9;

const ActionButton = forwardRef<ActionButtonHandle, ActionButtonProps>(
  ({ icon, label, onPress, color }, ref) => {
    // Opacidade do preenchimento interno (o "brilho") e escala do botão
    // como um todo — os dois animam juntos quando flash() é chamado.
    const glow = useRef(new Animated.Value(REST_GLOW_OPACITY)).current;
    const scale = useRef(new Animated.Value(1)).current;

    useImperativeHandle(ref, () => ({
      flash: () => {
        // Sobe na hora (sem animação) pra reagir instantaneamente ao
        // swipe, e só a volta ao normal é suave.
        glow.setValue(FLASH_GLOW_OPACITY);
        scale.setValue(1.2);
        Animated.parallel([
          Animated.timing(glow, {
            toValue: REST_GLOW_OPACITY,
            duration: 450,
            useNativeDriver: true,
          }),
          Animated.spring(scale, {
            toValue: 1,
            friction: 4,
            tension: 60,
            useNativeDriver: true,
          }),
        ]).start();
      },
    }));

    return (
      <TouchableOpacity onPress={onPress} className="items-center gap-1.5">
        <Animated.View style={{ transform: [{ scale }] }}>
          <Shadow
            distance={15}
            startColor={color + "25"}
            finalColor="transparent"
            style={{ borderRadius: 999 }}
          >
            <View
              className="w-16 h-16 rounded-full bg-white/10 border items-center justify-center overflow-hidden"
              style={{
                borderWidth: 1,
                borderColor: color + "20",
              }}
            >
              {/* INNER GLOW — a opacidade é quem anima no flash() */}
              <Animated.View
                className="absolute inset-0 rounded-full"
                style={{
                  backgroundColor: color,
                  opacity: glow,
                }}
              />

              {/* brilho suave */}
              <View className="absolute inset-0 rounded-full bg-white/5" />

              {icon}
            </View>
          </Shadow>
        </Animated.View>

        <Text className="text-[11px] text-gray-400 font-medium">
          {label}
        </Text>
      </TouchableOpacity>
    );
  }
);

ActionButton.displayName = "ActionButton";

export default ActionButton;
