import { ActivityIndicator, View, Text, Pressable, StyleSheet } from "react-native";
import { Redirect, router } from "expo-router";
import { useTranslation } from "react-i18next";
import { PrimaryButton, Screen, Subtitle, Title } from "../src/components";
import { colors, radius, space } from "../src/theme";
import { LANGUAGES, setLanguage } from "../i18n";
import { useAuth } from "../src/auth/AuthProvider";

export default function LanguageScreen() {
  const { session, ready } = useAuth();
  const { t, i18n } = useTranslation();

  if (!ready) return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.bg }}><ActivityIndicator color={colors.olive} /></View>;
  if (!session) return <Redirect href="/auth" />;

  async function next() {
    // зберігаємо вибір, навіть якщо користувач залишив мову, визначену автоматично
    await setLanguage(i18n.language);
    router.replace("/onboarding");
  }

  return (
    <Screen safeTop>
      <Title>{t("chooseLanguage.title")}</Title>
      <Subtitle>{t("chooseLanguage.subtitle")}</Subtitle>
      <View style={{ height: space.md }} />
      {LANGUAGES.map((lang) => {
        const active = i18n.language === lang.code;
        return (
          <Pressable
            key={lang.code}
            onPress={() => setLanguage(lang.code)}
            style={[styles.row, active && styles.rowActive]}
          >
            <Text style={[styles.label, active && { color: colors.olive }]}>{lang.label}</Text>
            {active && <Text style={{ color: colors.olive, fontWeight: "800" }}>✓</Text>}
          </Pressable>
        );
      })}
      <View style={{ height: space.md }} />
      <PrimaryButton label={t("chooseLanguage.continue")} onPress={next} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.cream,
    borderRadius: radius.md,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.line,
  },
  rowActive: { borderColor: colors.olive, borderWidth: 2 },
  label: { fontWeight: "800", color: colors.ink },
});
