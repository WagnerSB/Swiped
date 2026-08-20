import { Shadow } from "react-native-shadow-2";
import { View, TouchableOpacity, Text } from "react-native";

export default function ActionButton({ icon, label, onPress, color }) {
  return (
    <TouchableOpacity onPress={onPress} className="items-center gap-1.5">

      <Shadow
        distance={15}
        startColor={color + "25"}
        finalColor="transparent"
        style={{ borderRadius: 999 }}
      >
        <View className="w-16 h-16 rounded-full bg-white/10 border items-center justify-center overflow-hidden"
          style={{
            borderWidth: 1,
            borderColor: color + "20",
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

      <Text className="text-[11px] text-gray-400 font-medium">
        {label}
      </Text>
    </TouchableOpacity>
  );
}