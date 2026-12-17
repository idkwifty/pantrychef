import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { GhostButton, Screen, Title } from "../../src/components";
import { useAppStore } from "../../src/store/useAppStore";
import { colors, radius, space } from "../../src/theme";
import { clearSavedLanguage, LANGUAGES, setLanguage } from "../../i18n";
import { supabase } from "../../src/auth/supabase";
import { deleteCurrentAccount } from "../../src/auth/deleteAccount";

export default function SettingsScreen() {
  const { t, i18n } = useTranslation();
  const resetOnboarding = useAppStore((s) => s.resetOnboarding);
  const clearLocalData = useAppStore((s) => s.clearLocalData);
  const preferences = useAppStore((s) => s.preferences);

  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      Alert.alert(t("auth.signOutError"), error.message);
      return;
    }
    router.replace("/auth");
  }

  function confirmDeleteData() {
    Alert.alert(t("settings.deleteTitle"), t("settings.deleteMessage"), [
      { text: t("settings.deleteCancel"), style: "cancel" },
      {
        text: t("settings.deleteConfirm"),
        style: "destructive",
        onPress: async () => {
          try {
            clearLocalData();
            await useAppStore.persist.clearStorage();
            await clearSavedLanguage();
            router.replace("/onboarding");
          } catch {
            Alert.alert(t("settings.deleteError"));
          }
        },
      },
    ]);
  }

  function confirmDeleteAccount() {
    Alert.alert(t("auth.deleteAccountTitle"), t("auth.deleteAccountMessage"), [
      { text: t("settings.deleteCancel"), style: "cancel" },
      {
        text: t("auth.deleteAccount"),
        style: "destructive",
        onPress: async () => {
          try {
            await deleteCurrentAccount();
            clearLocalData();
            await useAppStore.persist.clearStorage();
            await clearSavedLanguage();
            router.replace("/auth");
          } catch (error) {
            const code = error instanceof Error ? error.message : "account_deletion_failed";
            Alert.alert(t("auth.deleteAccountErrorTitle"), t(`auth.deleteAccountErrors.${code}`, { defaultValue: t("auth.deleteAccountErrors.account_deletion_failed") }));
          }
        },
      },
    ]);
  }

  return (
    <Screen safeTop>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 48 }}>
        <Title>{t("settings.language")}</Title>
        <Text style={styles.section}>{t("auth.account")}</Text>
        <GhostButton label={t("auth.signOut")} onPress={signOut} />
        <View style={{ height: space.sm }} />
        <GhostButton label={t("auth.deleteAccount")} onPress={confirmDeleteAccount} />
        <View style={{ height: space.md }} />
        {LANGUAGES.map((lang) => {
          const active = i18n.language === lang.code;
          return (
            <Pressable
              key={lang.code}
              onPress={() => setLanguage(lang.code)}
              style={[styles.langRow, active && styles.langRowActive]}
            >
              <Text style={[styles.rowTitle, active && { color: colors.olive }]}>{lang.label}</Text>
              {active && <Text style={{ color: colors.olive, fontWeight: "800" }}>✓</Text>}
            </Pressable>
          );
        })}

        <Text style={styles.section}>{t("settings.profile")}</Text>
        <Text style={styles.body}>
          {t("settings.profileSummary", {
            diet: t(`onboarding.diets.${preferences.diet}`),
            allergies: preferences.allergies.length || t("settings.none"),
            spice: t(`onboarding.spice.${preferences.spice}`),
          })}
        </Text>
        <GhostButton
          label={t("settings.retake")}
          onPress={() => {
            resetOnboarding();
            router.replace("/onboarding");
          }}
        />
        <Text style={styles.section}>{t("settings.privacy")}</Text>
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push("../support")}
          style={styles.actionRow}
        >
          <Text style={styles.actionText}>{t("support.title")}</Text>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push("../privacy")}
          style={styles.actionRow}
        >
          <Text style={styles.actionText}>{t("privacy.title")}</Text>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
        <GhostButton label={t("settings.deleteData")} onPress={confirmDeleteData} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.cream,
    borderRadius: radius.md,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.line,
  },
  langRow: {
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
  langRowActive: { borderColor: colors.olive, borderWidth: 2 },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.cream,
    borderRadius: radius.md,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.line,
  },
  actionText: { color: colors.olive, fontWeight: "700" },
  chevron: { color: colors.muted, fontSize: 22 },
  rowTitle: { fontWeight: "800", color: colors.ink },
  rowHint: { color: colors.muted, marginTop: 2 },
  section: { marginTop: 22, marginBottom: 8, fontSize: 18, fontWeight: "800", color: colors.ink },
  link: { color: colors.olive, fontWeight: "700", marginBottom: 8 },
  body: { color: colors.muted, lineHeight: 20, marginBottom: 8 },
  fieldLabel: { color: colors.muted, marginBottom: 6, fontWeight: "600" },
  input: {
    backgroundColor: colors.cream,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.ink,
  },
});
