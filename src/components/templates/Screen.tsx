import { ReactNode } from "react";
import { StyleSheet, View, ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useResponsive } from "../../lib/responsive";
import { colors, space } from "../../theme";

/**
 * safeTop — для экранов без системного header (вкладки): отступ под статус-бар.
 * Экраны со стековым header (рецепт, приватность) его не передают.
 */
export function Screen({ children, style, safeTop }: { children: ReactNode; style?: ViewStyle; safeTop?: boolean }) {
  const { maxContent, pad } = useResponsive();
  const insets = useSafeAreaInsets();
  const top = safeTop ? insets.top + space.lg : space.md;
  return (
    <View style={[styles.screen, style]}>
      <View style={[styles.content, { maxWidth: maxContent, paddingHorizontal: pad, paddingTop: top }]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, alignItems: "center" },
  content: { flex: 1, width: "100%" },
});
