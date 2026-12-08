import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

/** Verifies on the server that the signed-in user is admin or staff. Throws SIN_ACCESO otherwise. */
export async function exigirPersonal(supabase: SupabaseClient<Database>, userId: string) {
  const [staff, admin] = await Promise.all([
    supabase.rpc("is_staff", { _user_id: userId }),
    supabase.rpc("has_role", { _user_id: userId, _role: "admin" }),
  ]);
  if (staff.error || admin.error) {
    console.error("exigirPersonal", staff.error ?? admin.error);
    throw new Error("ERROR_INTERNO");
  }
  if (staff.data !== true && admin.data !== true) throw new Error("SIN_ACCESO");
  return { admin: admin.data === true };
}

/** Escapes LIKE wildcards in user search text. */
export const escaparLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

type PgError = { code?: string; message?: string; details?: string; hint?: string } | null | undefined;

/** Maps a Postgres/PostgREST error to a safe public code. Raw DB text never leaves the server. */
export function codigoErrorDb(err: PgError, fallback = "ERROR_INTERNO") {
  switch (err?.code) {
    case "42501": return "SIN_PERMISO_DB"; // RLS or grant denied
    case "22P02": return "ESTADO_INVALIDO"; // invalid enum value
    case "P0001": return "CAMPO_PROTEGIDO"; // trigger raised
    case "PGRST116": return "NO_ENCONTRADA";
    default: return fallback;
  }
}

/** Logs the full DB error server-side with an operation tag and a short reference id. */
export function logErrorDb(operacion: string, err: PgError, extra: Record<string, unknown> = {}) {
  const ref = crypto.randomUUID().slice(0, 8).toUpperCase();
  console.error(`[${operacion}] ref=${ref}`, JSON.stringify({ code: err?.code, message: err?.message, details: err?.details, hint: err?.hint, ...extra }));
  return ref;
}
