import { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { router, Redirect } from "expo-router";
import { useTranslation } from "react-i18next";
import { Screen, Title } from "../src/components";
import { useAuth } from "../src/auth/AuthProvider";
import { isSupabaseConfigured, supabase } from "../src/auth/supabase";
import { colors, radius, space } from "../src/theme";

export default function AuthScreen() {
  const { t } = useTranslation();
  const { ready, session } = useAuth();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  if (!ready) return <View style={styles.center}><ActivityIndicator color={colors.forest} /></View>;
  if (session) return <Redirect href="/" />;

  async function submit() {
    setMessage("");
    setSuccess(false);
    const normalizedEmail = email.trim().toLowerCase();
    if (!isSupabaseConfigured) {
      setMessage(t("auth.notConfigured"));
      return;
    }
    if (!normalizedEmail || !password) {
      setMessage(t("auth.required"));
      return;
    }
    if (mode === "signup" && password.length < 8) {
      setMessage(t("auth.passwordLength"));
      return;
    }

    setBusy(true);
    try {
      const result = mode === "login"
        ? await supabase.auth.signInWithPassword({ email: normalizedEmail, password })
        : await supabase.auth.signUp({ email: normalizedEmail, password });

      if (result.error) {
        setMessage(result.error.message);
      } else if (result.data.session) {
        router.replace("/");
      } else if (mode === "signup") {
        setSuccess(true);
        setMessage(t("auth.checkEmail"));
      } else {
        setMessage(t("auth.noSession"));
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t("auth.genericError"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.container}>
        <View style={styles.brand}>
          <Text style={styles.emoji}>🥗</Text>
          <Title>PantryChef</Title>
          <Text style={styles.subtitle}>{t("auth.subtitle")}</Text>
        </View>

        {!isSupabaseConfigured && <Text style={styles.error}>{t("auth.setupHint")}</Text>}

        <Text style={styles.label}>{t("auth.email")}</Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="name@example.com"
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          editable={!busy}
          style={styles.input}
        />
        <Text style={styles.label}>{t("auth.password")}</Text>
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="••••••••"
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          textContentType={mode === "login" ? "password" : "newPassword"}
          secureTextEntry
          editable={!busy}
          onSubmitEditing={submit}
          style={styles.input}
        />

        {!!message && <Text accessibilityRole="alert" style={success ? styles.success : styles.error}>{message}</Text>}

        <Pressable onPress={submit} disabled={busy || !isSupabaseConfigured} style={[styles.button, (busy || !isSupabaseConfigured) && styles.disabled]}>
          {busy ? <ActivityIndicator color={colors.white} /> : <Text style={styles.buttonText}>{t(mode === "login" ? "auth.login" : "auth.signup")}</Text>}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={() => { setMode(mode === "login" ? "signup" : "login"); setMessage(""); }}
          style={styles.switch}
        >
          <Text style={styles.switchText}>{t(mode === "login" ? "auth.needAccount" : "auth.haveAccount")}</Text>
        </Pressable>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.bg },
  container: { flex: 1, justifyContent: "center", paddingBottom: space.xl },
  brand: { alignItems: "center", marginBottom: space.xl },
  emoji: { fontSize: 44, marginBottom: space.sm },
  subtitle: { color: colors.muted, marginTop: space.sm, textAlign: "center" },
  label: { color: colors.ink, fontWeight: "700", marginBottom: 6, marginTop: space.md },
  input: { backgroundColor: colors.cream, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 13, fontSize: 16, color: colors.ink },
  button: { backgroundColor: colors.forest, borderRadius: radius.md, paddingVertical: 15, alignItems: "center", marginTop: space.lg },
  buttonText: { color: colors.white, fontWeight: "700", fontSize: 16 },
  disabled: { opacity: 0.55 },
  switch: { paddingVertical: space.md, alignItems: "center" },
  switchText: { color: colors.forestSoft, fontWeight: "700" },
  error: { color: colors.danger, marginTop: space.md, lineHeight: 20 },
  success: { color: colors.forestSoft, marginTop: space.md, lineHeight: 20 },
});
