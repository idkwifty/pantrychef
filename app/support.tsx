import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Screen, Title } from "../src/components";
import { colors, space } from "../src/theme";

const SUPPORT_EMAIL = "karpiukmaksym.work@gmail.com";

export default function SupportScreen() {
  const { t } = useTranslation();
  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <Title>{t("support.title")}</Title>
        <Text style={styles.body}>{t("support.intro")}</Text>

        <Text style={styles.heading}>{t("support.accountTitle")}</Text>
        <Text style={styles.body}>{t("support.accountBody")}</Text>
        <Text style={styles.heading}>{t("support.recipesTitle")}</Text>
        <Text style={styles.body}>{t("support.recipesBody")}</Text>
        <Text style={styles.heading}>{t("support.privacyTitle")}</Text>
        <Text style={styles.body}>{t("support.privacyBody")}</Text>
        <Pressable accessibilityRole="link" onPress={() => router.push("/privacy")} style={styles.link}>
          <Text style={styles.linkText}>{t("support.privacyLink")}</Text>
        </Pressable>

        <View style={styles.contact}>
          <Text style={styles.heading}>{t("support.contactTitle")}</Text>
          <Pressable accessibilityRole="link" onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)} style={styles.link}>
            <Text style={styles.linkText}>{SUPPORT_EMAIL}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 40 },
  heading: { color: colors.ink, fontSize: 17, fontWeight: "800", marginTop: space.lg, marginBottom: 6 },
  body: { color: colors.muted, lineHeight: 21, marginBottom: 6 },
  link: { alignSelf: "flex-start", paddingVertical: 6 },
  linkText: { color: colors.forest, fontWeight: "700" },
  contact: { marginTop: space.md },
});
