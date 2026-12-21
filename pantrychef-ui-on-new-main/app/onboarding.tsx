import { useMemo, useState } from "react";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { Chip, Field, PrimaryButton, Title, Logo } from "../src/components";
import {
  ALLERGY_OPTIONS,
  CUISINE_OPTIONS,
  DIET_OPTIONS,
  SPICE_OPTIONS,
  defaultPreferences,
} from "../src/types";
import type { Preferences } from "../src/types";
import { useAppStore } from "../src/store/useAppStore";
import { colors, radius, space } from "../src/theme";
import { useResponsive } from "../src/lib/responsive";
import { Redirect } from "expo-router";
import { useAuth } from "../src/auth/AuthProvider";

const STEPS = ["hello", "allergies", "diet", "cuisines", "spice", "dislikes"] as const;

export default function Onboarding() {
  const { session, ready } = useAuth();
  const { t } = useTranslation();
  const { maxContent } = useResponsive();
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  const [step, setStep] = useState(0);
  const [prefs, setPrefs] = useState<Preferences>(defaultPreferences());
  const [dislikeDraft, setDislikeDraft] = useState("");

  if (!ready) return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.bg }}><ActivityIndicator color={colors.olive} /></View>;
  if (!session) return <Redirect href="/auth" />;

  const progress = useMemo(() => (step + 1) / STEPS.length, [step]);

  function toggle(list: string[], id: string) {
    return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
  }

  function next() {
    if (step < STEPS.length - 1) setStep(step + 1);
    else {
      completeOnboarding(prefs);
      router.replace("/(tabs)");
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={[styles.content, { maxWidth: maxContent }]}>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
      </View>
      <Text style={styles.stepLabel}>
        {step + 1} / {STEPS.length} · {t(`onboarding.steps.${STEPS[step]}`)}
      </Text>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        {step === 0 && (
          <>
            <View style={styles.logo}><Logo size={80} label="" /></View>
            <Title>{t("onboarding.welcomeTitle")}</Title>
            <Text style={styles.lead}>{t("onboarding.welcomeLead")}</Text>
          </>
        )}
        {step === 1 && (
          <>
            <Title>{t("onboarding.allergiesTitle")}</Title>
            <Text style={styles.lead}>{t("onboarding.allergiesLead")}</Text>
            <View style={styles.wrap}>
              {ALLERGY_OPTIONS.map((item) => (
                <Chip
                  key={item.id}
                  label={t(`onboarding.allergies.${item.id}`, { defaultValue: item.label })}
                  selected={prefs.allergies.includes(item.id)}
                  tone="warn"
                  onPress={() => setPrefs({ ...prefs, allergies: toggle(prefs.allergies, item.id) })}
                />
              ))}
            </View>
          </>
        )}
        {step === 2 && (
          <>
            <Title>{t("onboarding.dietTitle")}</Title>
            {DIET_OPTIONS.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => setPrefs({ ...prefs, diet: item.id })}
                style={[styles.choice, prefs.diet === item.id && styles.choiceOn]}
              >
                <Text style={styles.choiceTitle}>
                  {t(`onboarding.diets.${item.id}`, { defaultValue: item.label })}
                </Text>
                <Text style={styles.choiceHint}>
                  {t(`onboarding.dietHints.${item.id}`, { defaultValue: item.hint })}
                </Text>
              </Pressable>
            ))}
          </>
        )}
        {step === 3 && (
          <>
            <Title>{t("onboarding.cuisinesTitle")}</Title>
            <View style={styles.wrap}>
              {CUISINE_OPTIONS.map((item) => (
                <Chip
                  key={item}
                  label={t(`onboarding.cuisines.${item}`, { defaultValue: item })}
                  selected={prefs.cuisines.includes(item)}
                  onPress={() => setPrefs({ ...prefs, cuisines: toggle(prefs.cuisines, item) })}
                />
              ))}
            </View>
          </>
        )}
        {step === 4 && (
          <>
            <Title>{t("onboarding.spiceTitle")}</Title>
            {SPICE_OPTIONS.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => setPrefs({ ...prefs, spice: item.id })}
                style={[styles.choice, prefs.spice === item.id && styles.choiceOn]}
              >
                <Text style={styles.choiceTitle}>
                  {t(`onboarding.spice.${item.id}`, { defaultValue: item.label })}
                </Text>
              </Pressable>
            ))}
          </>
        )}
        {step === 5 && (
          <>
            <Title>{t("onboarding.dislikesTitle")}</Title>
            <Text style={styles.lead}>{t("onboarding.dislikesLead")}</Text>
            <Field
              value={dislikeDraft}
              onChangeText={setDislikeDraft}
              placeholder={t("onboarding.dislikesPlaceholder")}
              onSubmit={() => {
                if (!dislikeDraft.trim()) return;
                setPrefs({ ...prefs, disliked: [...prefs.disliked, dislikeDraft.trim()] });
                setDislikeDraft("");
              }}
            />
            <View style={[styles.wrap, { marginTop: 12 }]}>
              {prefs.disliked.map((item) => (
                <Chip
                  key={item}
                  label={`✕ ${item}`}
                  selected
                  tone="warn"
                  onPress={() =>
                    setPrefs({ ...prefs, disliked: prefs.disliked.filter((x) => x !== item) })
                  }
                />
              ))}
            </View>
          </>
        )}
      </ScrollView>
      <View style={styles.footer}>
        {step > 0 ? (
          <Pressable onPress={() => setStep(step - 1)}>
            <Text style={styles.back}>{t("onboarding.back")}</Text>
          </Pressable>
        ) : (
          <View />
        )}
        <View style={{ flex: 1, marginLeft: 16 }}>
          <PrimaryButton
            label={step === STEPS.length - 1 ? t("onboarding.toProducts") : t("onboarding.next")}
            onPress={next}
          />
        </View>
      </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg, alignItems: "center" },
  content: { flex: 1, width: "100%" },
  progressTrack: {
    height: 6,
    backgroundColor: colors.bgAlt,
    marginHorizontal: space.lg,
    borderRadius: radius.pill,
    overflow: "hidden",
  },
  progressFill: { height: "100%", backgroundColor: colors.olive },
  stepLabel: {
    marginTop: 10,
    marginHorizontal: space.lg,
    color: colors.muted,
    fontWeight: "600",
  },
  body: { padding: space.lg, paddingBottom: 40 },
  logo: { marginBottom: 12 },
  lead: { marginTop: 10, marginBottom: 18, fontSize: 16, lineHeight: 22, color: colors.muted },
  wrap: { flexDirection: "row", flexWrap: "wrap", marginTop: 8 },
  choice: {
    backgroundColor: colors.cream,
    borderRadius: radius.md,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.line,
  },
  choiceOn: { borderColor: colors.olive, backgroundColor: colors.sageLight },
  choiceTitle: { fontWeight: "700", color: colors.ink, fontSize: 16 },
  choiceHint: { color: colors.muted, marginTop: 4 },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    padding: space.lg,
    paddingTop: 8,
  },
  back: { color: colors.olive, fontWeight: "700", fontSize: 16 },
});
