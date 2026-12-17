import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { verifyBearerToken } from "../src/server/supabase";

const GATEWAY_KEY = process.env.AI_GATEWAY_API_KEY;
const OPENAI_KEY = process.env.OPENAI_API_KEY;
const MODEL = GATEWAY_KEY ? "openai/gpt-4o-mini" : "gpt-4o-mini";
const API_URL = GATEWAY_KEY
  ? "https://ai-gateway.vercel.sh/v1/chat/completions"
  : "https://api.openai.com/v1/chat/completions";
const API_KEY = GATEWAY_KEY || OPENAI_KEY;

const ALLOWED_ORIGINS = [
  "http://localhost:8081",
  "http://localhost:19006",
];

const MAX_BODY_BYTES = 4_000_000;
const MAX_IMAGE_BASE64_CHARS = 3_500_000;

const redisUrl = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || process.env.STORAGE_URL;
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || process.env.STORAGE_TOKEN;
const rateLimit = redisUrl && redisToken
  ? new Ratelimit({
      redis: new Redis({ url: redisUrl, token: redisToken }),
      limiter: Ratelimit.slidingWindow(30, "1 h"),
      prefix: "pantrychef:api",
    })
  : null;

const LANGS: Record<string, string> = {
  en: "English",
  uk: "Ukrainian",
  ru: "Russian",
  pl: "Polish",
  de: "German",
};


function clientIp(req: any): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string") return forwarded.split(",")[0].trim().slice(0, 100) || "unknown";
  return "unknown";
}

async function overLimit(ip: string): Promise<boolean> {
  if (!rateLimit) throw new Error("rate_limit_unconfigured");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip));
  const identifier = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  const { success } = await rateLimit.limit(identifier);
  return !success;
}

function isRecord(value: unknown): value is Record<string, any> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validStringArray(value: unknown, maxItems: number, maxLen: number): boolean {
  return Array.isArray(value) && value.length <= maxItems && value.every(
    (item) => typeof item === "string" && item.length <= maxLen
  );
}

function validPrefs(value: unknown): boolean {
  if (value === undefined) return true;
  if (!isRecord(value)) return false;
  return (value.allergies === undefined || validStringArray(value.allergies, 20, 40))
    && (value.disliked === undefined || validStringArray(value.disliked, 30, 60))
    && (value.cuisines === undefined || validStringArray(value.cuisines, 10, 40))
    && (value.diet === undefined || (typeof value.diet === "string" && value.diet.length <= 20))
    && (value.spice === undefined || (typeof value.spice === "string" && value.spice.length <= 10));
}

function strs(value: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((x) => typeof x === "string")
    .slice(0, maxItems)
    .map((x: string) => x.slice(0, maxLen));
}

async function findMealImage(searchTerm: string): Promise<string | undefined> {
  const query = searchTerm.trim().slice(0, 100);
  if (!query) return undefined;

  try {
    const response = await fetch(
      `https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(query)}`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (!response.ok) return undefined;
    const data = (await response.json()) as { meals?: Array<{ strMealThumb?: string }> | null };
    const image = data.meals?.find(
      (meal: any) => typeof meal.strMealThumb === "string" && meal.strMealThumb.startsWith("https://")
    )?.strMealThumb;
    return typeof image === "string" ? image : undefined;
  } catch {
    // Keep recipe generation available if TheMealDB is temporarily unavailable.
    return undefined;
  }
}

async function callOpenAI(messages: unknown[], maxTokens: number) {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages,
      response_format: { type: "json_object" },
      temperature: 0.4,
      max_tokens: maxTokens,
    }),
  });
  if (!res.ok) {
    // Do not write provider response bodies to logs; they may echo user content.
    console.error("AI provider error", res.status);
    throw new Error("upstream");
  }
  const json = await res.json();
  return JSON.parse(json.choices?.[0]?.message?.content ?? "{}");
}

export default async function handler(req: any, res: any) {
  if (req.method === "GET") {
    return res.status(200).json({ ok: true, service: "pantrychef-api" });
  }

  const origin = req.headers.origin as string | undefined;
  const requestHost = String(req.headers["x-forwarded-host"] ?? req.headers.host ?? "").split(",")[0].trim();
  let isSameHost = false;
  if (origin && requestHost) {
    try {
      isSameHost = new URL(origin).host === requestHost;
    } catch {
      isSameHost = false;
    }
  }
  if (origin && !isSameHost && !ALLOWED_ORIGINS.includes(origin)) {
    return res.status(403).json({ error: "Forbidden" });
  }
  if (origin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const auth = await verifyBearerToken(req);
  if ("error" in auth) {
    return res.status(auth.error === "unauthorized" ? 401 : 503).json({ error: auth.error });
  }
  if (!API_KEY) return res.status(500).json({ error: "Add AI_GATEWAY_API_KEY or OPENAI_API_KEY in Vercel Environment Variables" });

  const contentLength = Number(req.headers["content-length"]);
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return res.status(413).json({ error: "Request too large" });
  }

  try {
    if (await overLimit(clientIp(req))) return res.status(429).json({ error: "Too many requests" });
  } catch (error) {
    console.error("Rate limit unavailable", error instanceof Error ? error.message : "unknown");
    return res.status(503).json({ error: "Service temporarily unavailable" });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body ?? {};
    if (!isRecord(body) || new TextEncoder().encode(JSON.stringify(body)).length > MAX_BODY_BYTES) {
      return res.status(413).json({ error: "Request too large" });
    }

    if (body.kind === "detect") {
      const image = typeof body.image === "string" ? body.image : "";
      if (!image || image.length > MAX_IMAGE_BASE64_CHARS || image.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(image)) {
        return res.status(400).json({ error: "Invalid image" });
      }
      const data = await callOpenAI(
        [
          {
            role: "system",
            content:
              "You identify food ingredients in photos of a fridge or pantry. " +
              'Reply only with JSON: {"items":[{"name":string,"confidence":number,"notes":string}]}. ' +
              "name is a short singular product name in Russian. confidence is 0..1. " +
              "Include only items you can actually see.",
          },
          {
            role: "user",
            content: [
              { type: "text", text: "What food products are in this photo?" },
              { type: "image_url", image_url: { url: `data:image/jpeg;base64,${image}` } },
            ],
          },
        ],
        800
      );
      return res.status(200).json({ items: Array.isArray(data.items) ? data.items : [] });
    }

    if (body.kind === "plan") {
      const days = body.days === undefined ? 1 : body.days;
      if (!Number.isInteger(days) || days < 1 || days > 7 || !validStringArray(body.pantry, 60, 60) || !validPrefs(body.prefs)) {
        return res.status(400).json({ error: "Invalid request" });
      }
      const language = LANGS[body.lang] ?? "English";
      const prefs = body.prefs ?? {};
      const data = await callOpenAI(
        [
          {
            role: "system",
            content:
              `You are a careful meal planner. Write all text in ${language}. ` +
              `Create a plan for ${days} day(s) with breakfast, lunch and dinner each day. ` +
              "Use the ingredients the user already has as much as possible. " +
              "NEVER include any ingredient from the user's allergies or dislikes, and respect the diet. " +
              "Keep each description to one or two short sentences. " +
              'Reply only with JSON: {"days":[{"day":string,"meals":[{"type":"breakfast|lunch|dinner",' +
              '"title":string,"description":string,"ingredients":string[],"missing":string[],"minutes":number}]}],' +
              '"shoppingList":string[]}. "missing" lists ingredients the user does not have. ' +
              "shoppingList is the combined list of everything missing across the plan.",
          },
          {
            role: "user",
            content: JSON.stringify({
              ingredientsAtHome: strs(body.pantry, 60, 60),
              allergies: strs(prefs.allergies, 20, 40),
              diet: String(prefs.diet ?? "none").slice(0, 20),
              dislikes: strs(prefs.disliked, 30, 60),
              spiceLevel: String(prefs.spice ?? "mild").slice(0, 10),
              favoriteCuisines: strs(prefs.cuisines, 10, 40),
            }),
          },
        ],
        4000
      );
      return res.status(200).json({
        days: Array.isArray(data.days) ? data.days : [],
        shoppingList: Array.isArray(data.shoppingList) ? data.shoppingList : [],
      });
    }

    if (body.kind === "recipes") {
      if (!validStringArray(body.pantry, 60, 60) || !validPrefs(body.prefs)) {
        return res.status(400).json({ error: "Invalid request" });
      }
      const language = LANGS[body.lang] ?? "English";
      const prefs = body.prefs ?? {};
      const data = await callOpenAI(
        [
          {
            role: "system",
            content:
              `You are a practical, creative home cook. Write all recipe text in ${language}. ` +
              "Create 8 distinct recipes tailored to the ingredients the user has. Prefer recipes that use several available ingredients, and use common pantry staples only when needed. " +
              "Never include allergens or disliked ingredients. Strictly respect the diet, cuisine preferences, and spice level. Do not claim a recipe is safe if unsure. " +
              "List every ingredient with a realistic quantity and write clear, numbered cooking steps. " +
              "For every recipe, include imageSearchTerm: a short, accurate English dish name that can be used to find a photo of that dish. " +
              'Reply only with JSON: {"recipes":[{"title":string,"imageSearchTerm":string,"cuisine":string,"minutes":number,"ingredients":string[],"instructions":string}]}.',
          },
          {
            role: "user",
            content: JSON.stringify({
              ingredientsAtHome: strs(body.pantry, 60, 60),
              allergies: strs(prefs.allergies, 20, 40),
              diet: String(prefs.diet ?? "none").slice(0, 20),
              dislikes: strs(prefs.disliked, 30, 60),
              spiceLevel: String(prefs.spice ?? "mild").slice(0, 10),
              favoriteCuisines: strs(prefs.cuisines, 10, 40),
            }),
          },
        ],
        5000
      );
      const recipes = Array.isArray(data.recipes) ? data.recipes.slice(0, 8) : [];
      const recipesWithImages = await Promise.all(
        recipes.map(async (recipe: any) => {
          if (!isRecord(recipe)) return recipe;
          const searchTerm = typeof recipe.imageSearchTerm === "string"
            ? recipe.imageSearchTerm
            : typeof recipe.title === "string" ? recipe.title : "";
          const image = await findMealImage(searchTerm);
          return image ? { ...recipe, image } : recipe;
        })
      );
      return res.status(200).json({ recipes: recipesWithImages });
    }

    return res.status(400).json({ error: "Unknown request" });
  } catch {
    return res.status(502).json({ error: "Upstream error" });
  }
}
