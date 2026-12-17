import { ReactNode } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { material, motion } from "../../theme";

const A = material.action;

type Props = {
  children: ReactNode;
  /** Медиа сверху (картинка). Вставляется с отступом 8px и радиусом 16, как в скилле. */
  media?: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
};

/**
 * Акцентная карточка (оливково-коричневая) — порт карточки из moss-glass-controls.
 * Наследует радиусы, цвет обода и направление света у ActionButton.
 * Обод не анимируется: бегущий градиент остаётся признаком действия (кнопки).
 * По DESIGN.md — максимум одна такая карточка на экран (лучшее совпадение).
 * Внутри ScrollView давайте горизонтальный отступ в contentContainerStyle — иначе тень обрежется по краям.
 */
export function FeatureCard({ children, media, onPress, accessibilityLabel }: Props) {
  const scale = useSharedValue(1);
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const body = (
    <LinearGradient
      colors={[A.top, A.bottom]}
      // 145° из скилла
      start={{ x: 0.2, y: 0 }}
      end={{ x: 0.8, y: 1 }}
      style={styles.card}
    >
      {media ? <View style={styles.media}>{media}</View> : null}
      <View style={styles.inside}>{children}</View>
    </LinearGradient>
  );

  if (!onPress) return <View style={styles.shadow}>{body}</View>;

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => (scale.value = withTiming(0.985, { duration: motion.pressIn }))}
      onPressOut={() => (scale.value = withTiming(1, { duration: motion.pressOut }))}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={Platform.select({ web: { cursor: "pointer" } as object, default: undefined })}
    >
      <Animated.View style={[styles.shadow, pressStyle]}>{body}</Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  shadow: { borderRadius: 24, boxShadow: `0 12px 32px ${A.shadow}` },
  card: {
    borderRadius: 24,
    padding: 8,
    borderWidth: 1,
    borderColor: "rgba(255,248,233,0.18)",
    boxShadow: `inset 0 1px 0 ${A.highlight}`,
  },
  media: { borderRadius: 16, overflow: "hidden" },
  inside: { paddingHorizontal: 12, paddingTop: 12, paddingBottom: 10, gap: 6 },
});
