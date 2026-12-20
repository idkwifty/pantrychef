import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Screen, Title } from "../src/components";
import { colors, space } from "../src/theme";

const PRIVACY_EMAIL = "karpiukmaksym.work@gmail.com";

function PolicySection({ title, children }: { title: string; children: string }) {
  return (
    <View style={styles.section}>
      <Text style={styles.heading}>{title}</Text>
      <Text style={styles.body}>{children}</Text>
    </View>
  );
}

export default function PrivacyScreen() {
  const { t } = useTranslation();

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <Title>{t("privacy.title")}</Title>
        <Text style={styles.updated}>{t("privacy.updated")}</Text>
        <PolicySection title={t("privacy.overviewTitle")} children={t("privacy.overview")} />
        <PolicySection title={t("privacy.accountDataTitle")} children={t("privacy.accountData")} />
        <PolicySection title={t("privacy.localTitle")} children={t("privacy.local")} />
        <PolicySection title={t("privacy.aiTitle")} children={t("privacy.ai")} />
        <PolicySection title={t("privacy.importTitle")} children={t("privacy.import")} />
        <PolicySection title={t("privacy.importPlatformsTitle")} children={t("privacy.importPlatforms")} />
        <PolicySection title={t("privacy.regionalTitle")} children={t("privacy.regional")} />
        <PolicySection title={t("privacy.sharingTitle")} children={t("privacy.sharing")} />
        <PolicySection title={t("privacy.retentionTitle")} children={t("privacy.retention")} />
        <PolicySection title={t("privacy.securityTitle")} children={t("privacy.security")} />
        <PolicySection title={t("privacy.rightsTitle")} children={t("privacy.rights")} />
        <Pressable
          accessibilityRole="link"
          onPress={() => Linking.openURL(`mailto:${PRIVACY_EMAIL}`)}
          style={styles.emailLink}
        >
          <Text style={styles.email}>{PRIVACY_EMAIL}</Text>
        </Pressable>
        <View style={styles.section}>
          <Text style={styles.heading}>{t("privacy.providersTitle")}</Text>
        </View>
        <Pressable accessibilityRole="link" onPress={() => Linking.openURL("https://developers.openai.com/api/docs/guides/your-data")} style={styles.emailLink}>
          <Text style={styles.email}>{t("privacy.openaiLink")}</Text>
        </Pressable>
        <Pressable accessibilityRole="link" onPress={() => Linking.openURL("https://supabase.com/privacy")} style={styles.emailLink}>
          <Text style={styles.email}>{t("privacy.supabaseLink")}</Text>
        </Pressable>
        <Pressable accessibilityRole="link" onPress={() => Linking.openURL("https://vercel.com/legal/privacy-notice")} style={styles.emailLink}>
          <Text style={styles.email}>{t("privacy.vercelLink")}</Text>
        </Pressable>
        <Pressable accessibilityRole="link" onPress={() => Linking.openURL("https://upstash.com/trust/privacy")} style={styles.emailLink}>
          <Text style={styles.email}>{t("privacy.upstashLink")}</Text>
        </Pressable>
        <View style={{ height: space.xl }} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 32 },
  updated: { color: colors.muted, fontSize: 13, marginTop: 6 },
  section: { marginTop: space.lg },
  heading: { color: colors.ink, fontSize: 17, fontWeight: "800", marginBottom: 6 },
  body: { color: colors.muted, lineHeight: 21 },
  emailLink: { alignSelf: "flex-start", marginTop: 8, paddingVertical: 6 },
  email: { color: colors.olive, fontWeight: "700" },
});
