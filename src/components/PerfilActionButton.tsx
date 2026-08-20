import { Shadow } from "react-native-shadow-2";
import { View, TouchableOpacity, Text } from "react-native";

export default function ActionButton({ icon, onPress, color }) {
  return (
    <TouchableOpacity onPress={onPress} className="items-center gap-1.5 w-full flex">

      <Shadow
        distance={13}
        startColor={color + "10"}
        finalColor="transparent"
        style={{ borderRadius: "27.9", width: "100%" }}
      >
        <View className="w-40 h-16 rounded-full bg-white/10 border items-center justify-center overflow-hidden "
          style={{
            borderWidth: 2,
            borderColor: color + "70",
          }}
        >

          {/* INNER GLOW */}
          <View
            className="absolute inset-0 rounded-full"
            style={{
              backgroundColor: color,
              opacity: 0.20,
            }}
          />

          {/* brilho suave */}
          <View className="absolute inset-0 rounded-full bg-white/5" />

          {icon}
        </View>
      </Shadow>
    </TouchableOpacity>
  );
}