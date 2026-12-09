import { useEffect } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import type { BottomTabBarProps } from "expo-router/tabs";
import { useResponsive } from "../../lib/responsive";
import { colors, material, motion, type } from "../../theme";

/**
 * Навигационный док — порт скилла segmented-field-menu.
 * Корпус из светлого шалфея (фасады), сегменты одной высоты; выбранный сегмент — фарфоровая плашка
 * с инвертированными чернилами. На телефоне подпись видна только у выбранного сегмента.
 */
const D = material.dock;

export function FieldDock({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const { isWide, width } = useResponsive();
  // Скилл: на узком экране сокращаем подписи. Ниже 340px подписи нет даже у выбранного сегмента.
  const roomForLabel = width >= 340;

  return (
    <View style={[styles.outer, { paddingBottom: Math.max(insets.bottom, 0) + 8 }]}>
      <View style={[styles.housingShadow, isWide && styles.housingWide]}>
        <LinearGradient
          colors={[D.top, D.bottom]}
          // 155° из скилла: свет сверху-слева
          start={{ x: 0.3, y: 0 }}
          end={{ x: 0.7, y: 1 }}
          style={styles.housing}
        >
          <View style={styles.row} role="tablist">
            {state.routes.map((route, index) => {
              const focused = index === state.index;
              const { options } = descriptors[route.key];
              const label = typeof options.title === "string" ? options.title : route.name;

              const onPress = () => {
                const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigateToTab(route.key);
              };
              const onLongPress = () => emitter.emit({ type: "tabLongPress", target: route.key });

              return (
                <Segment
                  key={route.key}
                  label={label}
                  focused={focused}
                  showLabel={isWide || (focused && roomForLabel)}
                  wide={isWide}
                  labelRoom={roomForLabel}
                  renderIcon={(color) => options.tabBarIcon?.({ focused, color, size: 22 })}
                  onPress={onPress}
                  onLongPress={onLongPress}
                />
              );
            })}
          </View>
        </LinearGradient>
      </View>
    </View>
  );
}

type SegmentProps = {
  label: string;
  focused: boolean;
  showLabel: boolean;
  wide: boolean;
  labelRoom: boolean;
  renderIcon: (color: string) => React.ReactNode;
  onPress: () => void;
  onLongPress: () => void;
};

function Segment({ label, focused, showLabel, wide, labelRoom, renderIcon, onPress, onLongPress }: SegmentProps) {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    const target = focused ? 1 : 0;
    progress.value = reduceMotion ? target : withTiming(target, { duration: motion.select });
  }, [focused, reduceMotion, progress]);

  // Выбранный сегмент шире: в нём помещаются иконка и подпись.
  // Плашка «переезжает»: соседние сегменты одновременно сужаются и расширяются.
  const plateStyle = useAnimatedStyle(() => ({
    flexGrow: wide ? 1 : 1 + (labelRoom ? 2.4 : 0.6) * progress.value,
    backgroundColor: interpolateColor(progress.value, [0, 1], [D.segment, D.plate]),
  }));

  const ink = focused ? D.inkActive : D.ink;

  return (
    <Animated.View style={[styles.segmentSlot, plateStyle]}>
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        role="tab"
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        aria-selected={focused}
        accessibilityLabel={label}
        style={(state) => {
          const { pressed, focused: kbFocus } = state as { pressed: boolean; focused?: boolean };
          return [
            styles.segment,
            pressed && !focused && styles.segmentPressed,
            kbFocus && styles.segmentFocus,
          ];
        }}
      >
        {renderIcon(ink)}
        {showLabel && (
          <Text numberOfLines={1} style={[styles.label, { color: ink }]}>
            {label}
          </Text>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  outer: {
    backgroundColor: colors.bg,
    paddingHorizontal: 12,
    paddingTop: 8,
    alignItems: "center",
  },
  housingShadow: {
    width: "100%",
    borderRadius: 22,
    boxShadow: `0 6px 18px ${D.shadow}`,
  },
  housingWide: { maxWidth: 640 },
  housing: {
    borderRadius: 22,
    padding: 4,
    borderWidth: 1,
    borderColor: D.rim,
    // верхний тёплый блик из скилла (inset)
    boxShadow: `inset 0 1px 0 ${D.highlight}`,
  },
  row: { flexDirection: "row", gap: 3 },
  segmentSlot: {
    flexBasis: 0,
    minWidth: 44,
    borderRadius: 18,
    overflow: "hidden",
  },
  segment: {
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 6,
    borderRadius: 18,
    ...Platform.select({ web: { cursor: "pointer", outlineStyle: "none" } as object, default: {} }),
  },
  segmentPressed: { backgroundColor: D.segmentPressed },
  segmentFocus: { borderWidth: 2, borderColor: material.focus },
  label: { ...type.caption, fontWeight: "600", flexShrink: 1 },
});
