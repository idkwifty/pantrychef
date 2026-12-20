import { useMemo } from "react";
import { Redirect, useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { Screen } from "../../src/components";
import { useAppStore } from "../../src/store/useAppStore";
import { colors, radius, space } from "../../src/theme";
import { useAuth } from "../../src/auth/AuthProvider";

export default function RecipeScreen() {
  const { t } = useTranslation();
  const { session, ready } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const lastResults = useAppStore((s) => s.lastResults);
  const recipe = useMemo(
    () => lastResults.find((item) => item.id === decodeURIComponent(id ?? "")),
    [id, lastResults]
  );

  if (!ready) return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.bg }}><ActivityIndicator color={colors.olive} /></View>;
  if (!session) return <Redirect href="/auth" />;

  if (!recipe) {
    return (
      <Screen>
        <Text style={styles.missing}>{t("recipe.notFound")}</Text>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 48 }}>
        {recipe.image ? <Image source={{ uri: recipe.image }} style={styles.hero} /> : null}
        <Text style={styles.title}>{recipe.title}</Text>
        <Text style={styles.meta}>
          {t(`providers.${recipe.provider}`, { defaultValue: recipe.provider })}
          {recipe.cuisine ? ` · ${recipe.cuisine}` : ""}
          {recipe.minutes ? ` · ${t("recipe.minutes", { n: recipe.minutes })}` : ""}
          {recipe.servings ? ` · ${recipe.servings}` : ""}
        </Text>
        {recipe.ingredientsEstimated || recipe.instructionsEstimated ? (
          <Text style={styles.estimate}>{t("recipes.importApproximate")}</Text>
        ) : null}
        {recipe.provider === "custom" ? (
          <Text style={styles.estimate}>{t("recipes.importAllergyNote")}</Text>
        ) : null}
        <View style={styles.pills}>
          <Text style={styles.good}>{t("recipe.have", { list: recipe.matched.join(", ") || "—" })}</Text>
          {recipe.missing.length > 0 && (
            <Text style={styles.bad}>{t("recipe.missing", { list: recipe.missing.join(", ") })}</Text>
          )}
        </View>
        <Text style={styles.h}>{t("recipe.ingredients")}</Text>
        {recipe.ingredients.map((item, index) => (
          <Text key={`${item.canonical}-${index}`} style={styles.line}>
            • {item.name}
          </Text>
        ))}
        {recipe.instructions ? (
          <>
            <Text style={styles.h}>{t("recipe.howTo")}</Text>
            <Text style={styles.body}>{recipe.instructions}</Text>
          </>
        ) : null}
        {recipe.sourceUrl ? <Text style={styles.source}>{t("recipe.source", { url: recipe.sourceUrl })}</Text> : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  missing: { color: colors.muted, marginTop: space.lg },
  hero: { width: "100%", height: 220, borderRadius: radius.lg, marginBottom: 16, backgroundColor: colors.bgAlt },
  title: { fontSize: 26, fontWeight: "800", color: colors.ink },
  meta: { marginTop: 6, color: colors.muted, fontWeight: "600" },
  estimate: { marginTop: 10, color: colors.terracotta, lineHeight: 20, fontWeight: "600" },
  pills: { marginTop: 14 },
  good: { color: colors.olive, fontWeight: "700", marginBottom: 6 },
  bad: { color: colors.terracotta, fontWeight: "700" },
  h: { marginTop: 22, marginBottom: 8, fontSize: 18, fontWeight: "800", color: colors.ink },
  line: { color: colors.ink, marginBottom: 4, lineHeight: 22 },
  body: { color: colors.ink, lineHeight: 24, fontSize: 16 },
  source: { marginTop: 20, color: colors.muted, fontSize: 12 },
});
