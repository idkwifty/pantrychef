import { Tabs } from "expo-router";
import { ActivityIndicator, ColorValue, View } from "react-native";
import { Redirect } from "expo-router";
import { useTranslation } from "react-i18next";
import { Icon, type IconName } from "../../src/components/atoms/Icon";
import { FieldDock } from "../../src/components/organisms/FieldDock";
import { colors } from "../../src/theme";
import { useAuth } from "../../src/auth/AuthProvider";

// Второй слой иконки: у выбранной вкладки — цвет столешницы (тёплая точка на шалфейном доке),
// у остальных — светлый фарфор.
const tabIcon =
  (name: IconName) =>
  ({ color, focused }: { color: ColorValue; focused: boolean }) => (
    <Icon
      name={name}
      color={String(color)}
      size={22}
      secondaryColor={focused ? colors.countertop : colors.cream}
      secondaryOpacity={focused ? 1 : 0.6}
    />
  );

export default function TabsLayout() {
  const { t } = useTranslation();
  const { session, ready } = useAuth();

  if (!ready) return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.bg }}><ActivityIndicator color={colors.olive} /></View>;
  if (!session) return <Redirect href="/auth" />;

  return (
    <Tabs
      tabBar={(props) => <FieldDock {...props} />}
      screenOptions={{
        // Заголовок экрана рисует сам экран (Title) — системный header дублировал его.
        headerShown: false,
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t("tabs.products"), tabBarIcon: tabIcon("fridge") }} />
      <Tabs.Screen name="recipes" options={{ title: t("tabs.recipes"), tabBarIcon: tabIcon("chef-hat") }} />
      <Tabs.Screen name="plan" options={{ title: t("tabs.plan"), tabBarIcon: tabIcon("calendar") }} />
      <Tabs.Screen name="scan" options={{ title: t("tabs.scan"), tabBarIcon: tabIcon("camera") }} />
      <Tabs.Screen name="settings" options={{ title: t("tabs.settings"), tabBarIcon: tabIcon("settings") }} />
    </Tabs>
  );
}
