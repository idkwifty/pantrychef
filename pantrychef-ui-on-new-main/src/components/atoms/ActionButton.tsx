import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, LayoutChangeEvent, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { colors, material, motion, type } from "../../theme";
import { Icon } from "./Icon";

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  loadingLabel?: string;
  accessibilityHint?: string;
};

const RIM = 2;
// Прозрачный тон столешницы, а не "transparent": иначе градиент тянется через серый.
const GOLD_0 = "rgba(224,137,73,0)";
const A = material.action;
const HEIGHT = 56;

/**
 * Главное действие экрана — порт скилла moss-glass-controls (материал: оливково-коричневый).
 *
 * Обод: под лицом кнопки вращается градиентная подложка, лицо закрывает её,
 * оставляя видимым кольцо 2px («solid face over a rotating undersurface» из скилла).
 * Обод бежит только во время взаимодействия: удержание (телефон), hover/фокус (веб)
 * и один круг, когда кнопка стала доступной. В покое — только статичный обод.
 */
export function ActionButton({ label, onPress, disabled, loading, loadingLabel, accessibilityHint }: Props) {
  const reduceMotion = useReducedMotion();
  const inactive = disabled || loading;
  const [size, setSize] = useState({ w: 0, h: HEIGHT });
  const [focused, setFocused] = useState(false);

  const scale = useSharedValue(1);
  const angle = useSharedValue(0);
  const glow = useSharedValue(0);
  const wasDisabled = useRef(disabled);

  function startLoop() {
    if (inactive) return;
    glow.value = withTiming(1, { duration: motion.pressOut });
    if (reduceMotion) return; // статичный блик вместо вращения
    angle.value = 0;
    angle.value = withRepeat(withTiming(360, { duration: motion.rimLap, easing: Easing.linear }), -1, false);
  }

  function stopLoop() {
    glow.value = withTiming(0, { duration: motion.pressOut });
    cancelAnimation(angle);
  }

  // Объясняющее движение: кнопка стала доступной — обод проходит один круг.
  useEffect(() => {
    if (wasDisabled.current && !disabled) {
      if (reduceMotion) {
        glow.value = withTiming(1, { duration: motion.pressOut }, () => {
          glow.value = withDelay(600, withTiming(0, { duration: motion.pressOut }));
        });
      } else {
        angle.value = 0;
        glow.value = withTiming(1, { duration: motion.pressOut });
        angle.value = withTiming(360, { duration: motion.rimLap, easing: Easing.inOut(Easing.quad) }, () => {
          glow.value = withTiming(0, { duration: motion.pressOut });
        });
      }
    }
    if (disabled) stopLoop();
    wasDisabled.current = disabled;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [disabled, reduceMotion]);

  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const rimStyle = useAnimatedStyle(() => ({
    opacity: glow.value,
    transform: [{ rotate: `${angle.value}deg` }],
  }));

  // Квадрат-подложка должен перекрывать кнопку при любом угле поворота.
  const diag = Math.ceil(Math.hypot(size.w, size.h));

  function onLayout(e: LayoutChangeEvent) {
    const { width, height } = e.nativeEvent.layout;
    if (width !== size.w || height !== size.h) setSize({ w: width, h: height });
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      onPressIn={() => {
        scale.value = withTiming(0.975, { duration: motion.pressIn });
        startLoop();
      }}
      onPressOut={() => {
        scale.value = withTiming(1, { duration: motion.pressOut });
        if (!focused) stopLoop();
      }}
      onHoverIn={startLoop}
      onHoverOut={() => !focused && stopLoop()}
      onFocus={() => {
        setFocused(true);
        startLoop();
      }}
      onBlur={() => {
        setFocused(false);
        stopLoop();
      }}
      accessibilityRole="button"
      accessibilityLabel={loading && loadingLabel ? loadingLabel : label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      style={styles.hit}
    >
      <Animated.View style={[styles.shadow, inactive && styles.noShadow, pressStyle]}>
        <View onLayout={onLayout} style={[styles.ring, inactive && styles.ringDisabled]}>
          {!inactive && size.w > 0 && (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.sweep,
                { width: diag, height: diag, left: (size.w - diag) / 2, top: (size.h - diag) / 2 },
                rimStyle,
              ]}
            >
              <LinearGradient
                colors={[GOLD_0, GOLD_0, A.glow, A.glowLight]}
                locations={[0, 0.45, 0.8, 1]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
          )}
          <LinearGradient
            colors={inactive ? [colors.bgAlt, colors.bgAlt] : [A.top, A.bottom]}
            start={{ x: 0.3, y: 0 }}
            end={{ x: 0.7, y: 1 }}
            style={[styles.face, !inactive && styles.faceLit]}
          >
            <Text numberOfLines={1} style={[styles.label, inactive && styles.labelDisabled]}>
              {loading && loadingLabel ? loadingLabel : label}
            </Text>
            <View style={[styles.well, inactive && styles.wellDisabled]}>
              {loading ? (
                <ActivityIndicator size="small" color={colors.olive} />
              ) : (
                <Icon name="arrow-right-up" size={20} color={inactive ? colors.muted : colors.olive} secondaryOpacity={1} />
              )}
            </View>
          </LinearGradient>
        </View>
      </Animated.View>
      {focused && <View pointerEvents="none" style={styles.focusRing} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hit: {
    minHeight: 44,
    ...Platform.select({ web: { outlineStyle: "none" } as object, default: {} }),
  },
  shadow: { borderRadius: HEIGHT / 2, boxShadow: `0 6px 18px ${A.shadow}` },
  noShadow: { boxShadow: "none" },
  ring: {
    height: HEIGHT,
    borderRadius: HEIGHT / 2,
    overflow: "hidden",
    padding: RIM,
    backgroundColor: A.rimRest, // статичный обод в покое
  },
  ringDisabled: { backgroundColor: colors.line },
  sweep: { position: "absolute" },
  face: {
    flex: 1,
    borderRadius: HEIGHT / 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingLeft: 22,
    paddingRight: 6,
    gap: 12,
  },
  faceLit: { boxShadow: `inset 0 1px 0 ${A.highlight}` },
  label: { ...type.label, fontSize: 16, color: A.ink, flexShrink: 1 },
  labelDisabled: { color: colors.muted },
  well: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: A.well,
    alignItems: "center",
    justifyContent: "center",
  },
  wellDisabled: { backgroundColor: colors.bg },
  focusRing: {
    position: "absolute",
    top: -4,
    left: -4,
    right: -4,
    bottom: -4,
    borderRadius: HEIGHT / 2 + 4,
    borderWidth: 2,
    borderColor: material.focus,
  },
});
