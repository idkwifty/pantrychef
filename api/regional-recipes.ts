import { createSupabaseAdminClient, verifyBearerToken } from "../src/server/supabase";

const ALLOWED_ORIGINS = ["http://localhost:8081", "http://localhost:19006"];

function validRegion(value: unknown): value is string {
  return typeof value === "string" && /^[A-Z]{2}$/.test(value);
}

function cleanRecipe(value: any) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const title = typeof value.title === "string" ? value.title.trim().slice(0, 120) : "";
  const ingredients = Array.isArray(value.ingredients)
    ? value.ingredients.filter((item: any) => item && typeof item.name === "string")
        .slice(0, 30).map((item: any) => ({
          name: item.name.trim().slice(0, 100),
          canonical: typeof item.canonical === "string" ? item.canonical.slice(0, 100) : item.name.trim().slice(0, 100),
        }))
    : [];
  if (!title || !ingredients.length) return null;

  const image = typeof value.image === "string" && value.image.startsWith("https://")
    ? value.image.slice(0, 1000)
    : undefined;
  return {
    title,
    canonicalTitle: typeof value.canonicalTitle === "string" ? value.canonicalTitle.trim().slice(0, 120) : undefined,
    cuisine: typeof value.cuisine === "string" ? value.cuisine.slice(0, 80) : undefined,
    image,
    instructions: typeof value.instructions === "string" ? value.instructions.slice(0, 4000) : undefined,
    ingredients,
  };
}

async function recipeKey(title: string) {
  const normalized = title.normalize("NFKC").trim().toLocaleLowerCase().replace(/\s+/g, " ");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(normalized));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export default async function handler(req: any, res: any) {
  const origin = req.headers.origin as string | undefined;
  const requestHost = String(req.headers["x-forwarded-host"] ?? req.headers.host ?? "").split(",")[0].trim();
  let isSameHost = false;
  if (origin && requestHost) {
    try { isSameHost = new URL(origin).host === requestHost; } catch { isSameHost = false; }
  }
  if (origin && !isSameHost && !ALLOWED_ORIGINS.includes(origin)) return res.status(403).json({ error: "Forbidden" });
  if (origin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET" && req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const auth = await verifyBearerToken(req);
  if ("error" in auth) return res.status(auth.error === "unauthorized" ? 401 : 503).json({ error: auth.error });
  const admin = createSupabaseAdminClient();
  if (!admin) return res.status(503).json({ error: "regional_recommendations_not_configured" });

  try {
    if (req.method === "GET") {
      const region = req.query?.region;
      if (!validRegion(region)) return res.status(400).json({ error: "Invalid region" });
      const { data, error } = await admin.rpc("get_regional_recipe_recommendations", {
        p_region_code: region,
        p_limit: 5,
      });
      if (error) throw error;
      return res.status(200).json({ recipes: Array.isArray(data) ? data : [] });
    }

    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body ?? {};
    if (!validRegion(body.region)) return res.status(400).json({ error: "Invalid region" });
    const recipe = cleanRecipe(body.recipe);
    if (!recipe) return res.status(400).json({ error: "Invalid recipe" });

    const key = await recipeKey(recipe.canonicalTitle || recipe.title);
    const { data, error } = await admin.rpc("record_regional_recipe_vote", {
      p_user_id: auth.userId,
      p_region_code: body.region,
      p_recipe_key: key,
      p_recipe: recipe,
    });
    if (error) throw error;
    return res.status(200).json({ recorded: data === true });
  } catch (error) {
    console.error("Regional recipe request failed", error instanceof Error ? error.message : "unknown");
    return res.status(503).json({ error: "regional_recommendations_unavailable" });
  }
}
