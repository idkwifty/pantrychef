import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL
  || process.env.IDKWIFTY_SUPABASE_URL
  || process.env.NEXT_PUBLIC_IDKWIFTY_SUPABASE_URL
  || process.env.EXPO_PUBLIC_SUPABASE_URL
  || "";
const publicKey = process.env.SUPABASE_PUBLISHABLE_KEY
  || process.env.IDKWIFTY_SUPABASE_PUBLISHABLE_KEY
  || process.env.NEXT_PUBLIC_IDKWIFTY_SUPABASE_PUBLISHABLE_KEY
  || process.env.SUPABASE_ANON_KEY
  || process.env.IDKWIFTY_SUPABASE_ANON_KEY
  || process.env.NEXT_PUBLIC_IDKWIFTY_SUPABASE_ANON_KEY
  || process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
  || "";

export type AuthResult =
  | { userId: string }
  | { error: "not_configured" | "unauthorized" | "unavailable" };

export async function verifyBearerToken(req: any): Promise<AuthResult> {
  const authorization = req.headers.authorization;
  const token = typeof authorization === "string"
    ? authorization.match(/^Bearer\s+(.+)$/i)?.[1]
    : undefined;
  if (!supabaseUrl || !publicKey) return { error: "not_configured" };
  if (!token) return { error: "unauthorized" };

  const client = createClient(supabaseUrl, publicKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  try {
    const { data, error } = await client.auth.getUser(token);
    if (error || !data.user) return { error: "unauthorized" };
    return { userId: data.user.id };
  } catch {
    return { error: "unavailable" };
  }
}

export function createSupabaseAdminClient() {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    || process.env.IDKWIFTY_SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) return null;
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
