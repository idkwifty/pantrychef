import { useEffect, useMemo, useState } from "react";
import { router } from "expo-router";
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useTranslation } from "react-i18next";
import { ActionButton, Screen, Subtitle, Title } from "../../src/components";
import { CookingLoader } from "../../src/components/organisms/CookingLoader";
import { scoreRecipes } from "../../src/providers";
import { generateRecipes, importRecipeFromUrl } from "../../src/lib/openai";
import { getRegionalRecipes, recommendRecipe, type RegionalRecipe } from "../../src/lib/regionalRecipes";
import { getRegionName } from "../../src/lib/region";
import { useAppStore } from "../../src/store/useAppStore";
import { colors, radius, space } from "../../src/theme";

export default function RecipesScreen() {
  const { t, i18n } = useTranslation();
  const pantry = useAppStore((s) => s.pantry);
  const preferences = useAppStore((s) => s.preferences);
  const regionCode = useAppStore((s) => s.regionCode);
  const lastResults = useAppStore((s) => s.lastResults);
  const lastErrors = useAppStore((s) => s.lastErrors);
  const setResults = useAppStore((s) => s.setResults);
  const [loading, setLoading] = useState(false);
  // Анимация «нарезки» показывается вместо списка, пока AI подбирает рецепты, и доигрывает финал после ответа.
  // Результаты сохраняются в стор сразу (не теряются при уходе с экрана), список открывается после финала.
  const [cooking, setCooking] = useState(false);
  const [answered, setAnswered] = useState(false);
  const [regionalRecipes, setRegionalRecipes] = useState<RegionalRecipe[]>([]);
  const [regionalMessage, setRegionalMessage] = useState("");
  const [votingId, setVotingId] = useState("");
  const [importUrl, setImportUrl] = useState("");
  const [importCaption, setImportCaption] = useState("");
  const [importing, setImporting] = useState(false);
  const [importMessage, setImportMessage] = useState("");

  useEffect(() => {
    let active = true;
    getRegionalRecipes(regionCode).then((items) => { if (active) setRegionalRecipes(items); })
      .catch(() => { if (active) setRegionalMessage(t("recipes.regionalUnavailable")); });
    return () => { active = false; };
  }, [regionCode, t]);

  const safeRegionalRecipes = useMemo(
    () => scoreRecipes(regionalRecipes, pantry.map((item) => item.name), preferences),
    [regionalRecipes, pantry, preferences]
  );

  async function runSearch() {
    if (!pantry.length) return;
    setLoading(true);
    setAnswered(false);
    setCooking(true);
    try {
      const names = pantry.map((item) => item.name);
      const recipes = await generateRecipes({ pantry: names, prefs: preferences, lang: i18n.language });
      setResults(scoreRecipes(recipes, names, preferences), []);
      setAnswered(true); // финал анимации, затем список
    } catch (error) {
      setResults([], [error instanceof Error ? error.message : t("errors.generic")]);
      setCooking(false); // при ошибке без «Ready!» — сразу текст ошибки
    } finally { setLoading(false); }
  }

  async function runImport() {
    if (!importUrl.trim()) { setImportMessage(t("recipes.importUrlRequired")); return; }
    setImporting(true);
    setImportMessage("");
    try {
      const recipe = await importRecipeFromUrl({ url: importUrl.trim(), caption: importCaption.trim(), lang: i18n.language });
      setResults([{ ...recipe, score: 0, matched: [], missing: [] }, ...lastResults], []);
      setImportMessage(t("recipes.importSuccess"));
      setImportUrl("");
      setImportCaption("");
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      const code = message.slice(message.lastIndexOf(":") + 1).trim();
      if (code === "recipe_content_unavailable") {
        const isYouTube = /(^|\.)youtube\.com$|(^|\.)youtu\.be$/i.test(new URL(importUrl.trim()).hostname);
        setImportMessage(t(isYouTube ? "recipes.importVideoNeedText" : "recipes.importNeedText"));
      }
      else if (code === "invalid_import_url") setImportMessage(t("recipes.importInvalidUrl"));
      else setImportMessage(t("recipes.importError"));
    } finally { setImporting(false); }
  }

  async function recommend(recipe: (typeof lastResults)[number]) {
    setVotingId(recipe.id);
    setRegionalMessage("");
    try {
      const result = await recommendRecipe(recipe, regionCode);
      setRegionalMessage(result.recorded ? t("recipes.recommendSuccess") : t("recipes.recommendDuplicate"));
      setRegionalRecipes(await getRegionalRecipes(regionCode));
    } catch (error) {
      const key = error instanceof Error ? error.message : "regional_recommendations_unavailable";
      setRegionalMessage(key === "region_unavailable" ? t("recipes.regionUnavailable") : t("recipes.regionalUnavailable"));
    } finally { setVotingId(""); }
  }

  function recipeCard(recipe: (typeof lastResults)[number], showVote = false) {
    return (
      <View key={recipe.id} style={styles.cardWrap}>
        <Pressable style={styles.card} onPress={() => router.push(`/recipe/${encodeURIComponent(recipe.id)}`)}>
          {recipe.image ? <Image source={{ uri: recipe.image }} style={styles.image} /> : <View style={styles.ph} />}
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>{recipe.title}</Text>
            <Text style={styles.meta}>{t(`providers.${recipe.provider}`, { defaultValue: recipe.provider })} · {t("recipes.matched", { n: recipe.matched.length })}{recipe.missing.length ? ` · ${t("recipes.missingCount", { n: recipe.missing.length })}` : ` · ${t("recipes.canCook")}`}</Text>
            {recipe.missing.length > 0 && recipe.missing.length <= 4 && <Text style={styles.missing}>{t("recipes.missingList", { list: recipe.missing.join(", ") })}</Text>}
          </View>
        </Pressable>
        {showVote && <ActionButton label={t("recipes.recommend")} loadingLabel={t("recipes.recommending")} loading={votingId === recipe.id} disabled={!!votingId} onPress={() => recommend(recipe)} />}
      </View>
    );
  }

  return (
    <Screen safeTop>
      <Title>{t("recipes.title")}</Title>
      <Subtitle>{t("recipes.subtitle")}</Subtitle>
      <View style={{ height: space.md }} />
      <ActionButton label={t("recipes.refresh")} loadingLabel={t("recipes.searching")} loading={loading || cooking} onPress={runSearch} disabled={pantry.length === 0} />
      {pantry.length === 0 && <Text style={styles.warn}>{t("recipes.addFirst")}</Text>}
      {lastErrors.map((err) => <Text key={err} style={styles.warn}>{err}</Text>)}
      {cooking ? (
        <View style={styles.loader}>
          <CookingLoader done={answered} onFinished={() => setCooking(false)} />
        </View>
      ) : (
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingVertical: 16, paddingBottom: 48 }}>
        <View style={styles.importPanel}>
          <Text style={styles.sectionTitle}>{t("recipes.importTitle")}</Text>
          <Text style={styles.hint}>{t("recipes.importHint")}</Text>
          <TextInput value={importUrl} onChangeText={setImportUrl} placeholder={t("recipes.importUrlPlaceholder")} placeholderTextColor={colors.muted} keyboardType="url" autoCapitalize="none" autoCorrect={false} accessibilityLabel={t("recipes.importUrlPlaceholder")} style={styles.input} />
          <TextInput value={importCaption} onChangeText={setImportCaption} placeholder={t("recipes.importCaptionPlaceholder")} placeholderTextColor={colors.muted} multiline textAlignVertical="top" accessibilityLabel={t("recipes.importCaptionPlaceholder")} style={[styles.input, styles.caption]} />
          <ActionButton label={t("recipes.importButton")} loadingLabel={t("recipes.importing")} loading={importing} onPress={runImport} disabled={importing} />
          {importMessage ? <Text style={styles.message}>{importMessage}</Text> : null}
        </View>
        <View style={styles.regionalIntro}>
          <Text style={styles.sectionTitle}>{t("recipes.regionalTitle")}{regionCode ? ` · ${getRegionName(regionCode, i18n.language)}` : ""}</Text>
          <Text style={styles.hint}>{t("recipes.regionalHint")}</Text>
        </View>
        {regionalMessage ? <Text style={styles.message}>{regionalMessage}</Text> : null}
        {safeRegionalRecipes.map((recipe) => recipeCard(recipe))}
        {lastResults.map((recipe) => recipeCard(recipe, true))}
        {!loading && lastResults.length === 0 && pantry.length > 0 && <Text style={styles.empty}>{t("recipes.empty")}</Text>}
      </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  warn: { color: colors.terracotta, marginTop: 10 },
  loader: { flex: 1, alignItems: "center", justifyContent: "center", paddingBottom: 48 },
  empty: { color: colors.muted, marginTop: 20, textAlign: "center" },
  importPanel: { padding: 14, marginBottom: 16, backgroundColor: colors.bgAlt, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line },
  regionalIntro: { marginTop: space.lg, marginBottom: 8 },
  sectionTitle: { color: colors.ink, fontSize: 18, fontWeight: "800" },
  hint: { color: colors.muted, marginTop: 4, lineHeight: 19 },
  input: { backgroundColor: colors.cream, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 11, marginTop: 10, fontSize: 15, color: colors.ink },
  caption: { minHeight: 76 },
  message: { color: colors.olive, marginVertical: 8, lineHeight: 20 },
  cardWrap: { marginBottom: 12 },
  card: { flexDirection: "row", backgroundColor: colors.cream, borderRadius: radius.md, overflow: "hidden", borderWidth: 1, borderColor: colors.line },
  image: { width: 92, height: 92 },
  ph: { width: 92, height: 92, backgroundColor: colors.bgAlt },
  cardTitle: { fontWeight: "800", color: colors.ink, fontSize: 16, padding: 10, paddingBottom: 4 },
  meta: { color: colors.muted, paddingHorizontal: 10, fontSize: 12 },
  missing: { color: colors.terracotta, paddingHorizontal: 10, paddingTop: 4, paddingBottom: 10, fontSize: 12 },
});
