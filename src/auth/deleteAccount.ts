import { Platform } from "react-native";
import { supabase } from "./supabase";

const API_URL = process.env.EXPO_PUBLIC_API_URL || (Platform.OS === "web" ? "/api/openai" : "");

export async function deleteCurrentAccount() {
  if (!API_URL) throw new Error("api_not_configured");
  const { data: { session }, error: sessionError } = await supabase.auth.getSession();
  if (sessionError || !session) throw new Error("session_expired");

  const accountUrl = API_URL.replace(/\/openai\/?$/, "/account");
  if (accountUrl === API_URL) throw new Error("invalid_api_url");

  let response: Response;
  try {
    response = await fetch(accountUrl, {
      method: "DELETE",
      headers: { Accept: "application/json", Authorization: `Bearer ${session.access_token}` },
    });
  } catch {
    throw new Error("network_error");
  }
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const code = typeof data.error === "string" ? data.error : "account_deletion_failed";
    throw new Error(code);
  }

  await supabase.auth.signOut({ scope: "local" });
}
