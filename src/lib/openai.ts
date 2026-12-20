import type { DetectedIngredient, NormalizedRecipe, Preferences } from "../types";
import { canonicalName } from "./normalize";
import { Platform } from "react-native";
import { supabase } from "../auth/supabase";

// On web, call the API on the same deployment so preview and production domains work.
const API_URL = process.env.EXPO_PUBLIC_API_URL || (Platform.OS === "web" ? "/api/openai" : "");

async function callProxy(body: unknown) {
  if (!API_URL) {
    throw new Error("Set EXPO_PUBLIC_API_URL to your deployed /api/openai URL for native builds.");
  }
  const { data: { session }, error: sessionError } = await supabase.auth.getSession();
  if (sessionError || !session) throw new Error("Sign in to use PantryChef services.");
  let res: Response;
  try {
    res = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Could not reach the recipe API. Check that the app and /api/openai are deployed on the same host.");
  }

  const contentType = res.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    throw new Error(
      `Recipe API returned HTML instead of JSON (HTTP ${res.status}). Deploy the Vercel API function in /api/openai.ts, or set EXPO_PUBLIC_API_URL to its full URL.`
    );
  }

  const data = await res.json().catch(() => {
    throw new Error(`Recipe API returned invalid JSON (HTTP ${res.status}).`);
  });
  if (!res.ok) {
    throw new Error(`${res.status}: ${typeof data.error === "string" ? data.error : "Recipe API request failed."}`);
  }
  return data;
}

export async function detectIngredients(base64: string): Promise<DetectedIngredient[]> {
  const data = await callProxy({ kind: "detect", image: base64 });
  return Array.isArray(data.items) ? data.items : [];
}

export type PlanMeal = {
  type: "breakfast" | "lunch" | "dinner" | "snack";
  title: string;
  description: string;
  ingredients: string[];
  missing: string[];
  minutes?: number;
};
export type PlanDay = { day: string; meals: PlanMeal[] };
export type MealPlan = { days: PlanDay[]; shoppingList: string[] };

export async function generateMealPlan(opts: {
  pantry: string[];
  prefs: Preferences;
  days: number;
  lang: string;
}): Promise<MealPlan> {
  const data = await callProxy({ kind: "plan", ...opts });
  return {
    days: Array.isArray(data.days) ? data.days : [],
    shoppingList: Array.isArray(data.shoppingList) ? data.shoppingList : [],
  };
}

export async function generateRecipes(opts: {
  pantry: string[];
  prefs: Preferences;
  lang: string;
}): Promise<NormalizedRecipe[]> {
  const data = await callProxy({ kind: "recipes", ...opts });
  if (!Array.isArray(data.recipes)) return [];
  return data.recipes
    .filter((row: any) => row && typeof row.title === "string" && Array.isArray(row.ingredients))
    .map((row: any, index: number) => ({
      id: `ai:${Date.now()}-${index}`,
      provider: "ai" as const,
      title: String(row.title).slice(0, 120),
      canonicalTitle: typeof row.imageSearchTerm === "string" ? row.imageSearchTerm.slice(0, 120) : undefined,
      image: typeof row.image === "string" && row.image.startsWith("https://") ? row.image : undefined,
      cuisine: typeof row.cuisine === "string" ? row.cuisine.slice(0, 60) : undefined,
      instructions: typeof row.instructions === "string" ? row.instructions.slice(0, 4000) : undefined,
      minutes: Number.isFinite(row.minutes) ? Math.max(1, Math.round(row.minutes)) : undefined,
      ingredients: row.ingredients
        .filter((name: unknown) => typeof name === "string")
        .slice(0, 30)
        .map((name: string) => ({ name: name.slice(0, 100), canonical: canonicalName(name) })),
    }));
}

export async function importRecipeFromUrl(opts: { url: string; caption?: string; lang: string }): Promise<NormalizedRecipe> {
  const data = await callProxy({ kind: "import", ...opts });
  const row = data.recipe;
  if (!row || typeof row.title !== "string" || !Array.isArray(row.ingredients)) {
    throw new Error("recipe_content_unavailable");
  }
  return {
    id: `import:${Date.now()}`,
    provider: "custom",
    title: row.title.slice(0, 120),
    canonicalTitle: typeof row.canonicalTitle === "string" ? row.canonicalTitle.slice(0, 120) : undefined,
    image: typeof row.image === "string" && row.image.startsWith("https://") ? row.image : undefined,
    sourceUrl: typeof row.sourceUrl === "string" ? row.sourceUrl : opts.url,
    cuisine: typeof row.cuisine === "string" ? row.cuisine.slice(0, 80) : undefined,
    minutes: Number.isFinite(row.minutes) ? row.minutes : undefined,
    servings: typeof row.servings === "string" ? row.servings.slice(0, 80) : undefined,
    instructions: typeof row.instructions === "string" ? row.instructions.slice(0, 6000) : undefined,
    ingredientsEstimated: row.ingredientsEstimated === true,
    instructionsEstimated: row.instructionsEstimated === true,
    ingredients: row.ingredients
      .filter((item: unknown) => typeof item === "string")
      .slice(0, 40)
      .map((name: string) => ({ name: name.slice(0, 160), canonical: canonicalName(name) })),
  };
}
