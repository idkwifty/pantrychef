import { createSupabaseAdminClient, verifyBearerToken } from "../src/server/supabase";

const ALLOWED_ORIGINS = ["http://localhost:8081", "http://localhost:19006"];

export default async function handler(req: any, res: any) {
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
  res.setHeader("Access-Control-Allow-Methods", "DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "DELETE") return res.status(405).json({ error: "Method not allowed" });

  const auth = await verifyBearerToken(req);
  if ("error" in auth) {
    const status = auth.error === "unauthorized" ? 401 : 503;
    return res.status(status).json({ error: auth.error });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) return res.status(503).json({ error: "account_deletion_not_configured" });

  const { error } = await admin.auth.admin.deleteUser(auth.userId);
  if (error) {
    console.error("Account deletion failed", error.message);
    return res.status(500).json({ error: "account_deletion_failed" });
  }
  return res.status(200).json({ deleted: true });
}
