import { getLocales } from "expo-localization";
import { Platform } from "react-native";
import { supabase } from "../auth/supabase";
import type { NormalizedRecipe } from "../types";

const OPENAI_API_URL = process.env.EXPO_PUBLIC_API_URL || (Platform.OS === "web" ? "/api/openai" : "");
const API_URL = OPENAI_API_URL.replace(/\/openai\/?$/, "/regional-recipes");

export type RegionalRecipe = NormalizedRecipe & { votes: number };

export function getDeviceRegion() {
  return getLocales()[0]?.regionCode?.toUpperCase() ?? "";
}

async function request(body: unknown, method: "GET" | "POST") {
  if (!API_URL || API_URL === OPENAI_API_URL) throw new Error("regional_recommendations_not_configured");
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error || !session) throw new Error("unauthorized");

  const response = await fetch(method === "GET" ? `${API_URL}?region=${encodeURIComponent(getDeviceRegion())}` : API_URL, {
    method,
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${session.access_token}`,
      ...(method === "POST" ? { "Content-Type": "application/json" } : {}),
    },
    ...(method === "POST" ? { body: JSON.stringify(body) } : {}),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : "regional_recommendations_unavailable");
  return data;
}

export async function getRegionalRecipes(): Promise<RegionalRecipe[]> {
  const region = getDeviceRegion();
  if (!/^[A-Z]{2}$/.test(region)) return [];
  const data = await request(undefined, "GET");
  if (!Array.isArray(data.recipes)) return [];
  return data.recipes.flatMap((row: any, index: number) => {
    const value = row?.recipe;
    if (!value || typeof value.title !== "string" || !Array.isArray(value.ingredients)) return [];
    return [{
      id: `regional:${index}:${value.title}`,
      provider: "ai" as const,
      title: value.title,
      cuisine: typeof value.cuisine === "string" ? value.cuisine : undefined,
      image: typeof value.image === "string" ? value.image : undefined,
      instructions: typeof value.instructions === "string" ? value.instructions : undefined,
      ingredients: value.ingredients.filter((item: any) => item && typeof item.name === "string")
        .map((item: any) => ({ name: item.name, canonical: typeof item.canonical === "string" ? item.canonical : item.name })),
      votes: Number.isFinite(row.votes) ? row.votes : 2,
    }];
  });
}

export async function recommendRecipe(recipe: NormalizedRecipe) {
  const region = getDeviceRegion();
  if (!/^[A-Z]{2}$/.test(region)) throw new Error("region_unavailable");
  return request({ region, recipe }, "POST");
}
