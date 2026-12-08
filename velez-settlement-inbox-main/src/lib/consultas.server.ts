import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { getRequestHeader, getRequestIP } from "@tanstack/react-start/server";

const ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // sin 0, O, 1, I, L

export function generarClave(largo = 10) {
  let out = "";
  const limite = 256 - (256 % ALFABETO.length); // rejection sampling: no bias
  while (out.length < largo) {
    for (const b of randomBytes(32)) {
      if (b < limite) out += ALFABETO[b % ALFABETO.length];
      if (out.length === largo) break;
    }
  }
  return out;
}

function pepper() {
  const p = process.env["CLAVE_PEPPER"];
  if (p) return p;
  if (process.env["NODE_ENV"] === "production") throw new Error("CLAVE_PEPPER no configurada");
  return "dev-only-pepper-no-usar-en-produccion";
}

export const hashClave = (clave: string) => createHash("sha256").update(`${pepper()}:${clave}`).digest("hex");

export function claveCoincide(clave: string, hash: string | null | undefined) {
  const a = Buffer.from(hashClave(clave), "hex");
  const b = Buffer.from(hash && /^[0-9a-f]{64}$/.test(hash) ? hash : "0".repeat(64), "hex");
  return timingSafeEqual(a, b) && !!hash;
}

export function ipCliente() {
  const xff = getRequestHeader("x-forwarded-for")?.split(",")[0]?.trim();
  return xff || getRequestIP() || "desconocida";
}

type Admin = (typeof import("@/integrations/supabase/client.server"))["supabaseAdmin"];

/** Returns true when the attempt is allowed (and records it). */
export async function permitir(admin: Admin, clave: string, max: number, ventanaSeg: number) {
  const { data, error } = await admin.rpc("rate_limit_hit", { _clave: clave, _max: max, _ventana_segundos: ventanaSeg });
  if (error) {
    console.error("rate_limit_hit", error);
    return true; // fail open on infra error rather than blocking all doctors
  }
  return data === true;
}

const TIPOS: Record<string, string> = {
  ".pdf": "application/pdf",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".csv": "text/csv",
};

const empieza = (b: Uint8Array, sig: number[], off = 0) => sig.every((v, i) => b[off + i] === v);

/** Checks real file signature; returns server-chosen content type or null. */
export function validarFirma(nombre: string, bytes: Uint8Array): string | null {
  const ext = Object.keys(TIPOS).find((e) => nombre.toLowerCase().endsWith(e));
  if (!ext) return null;
  let ok = false;
  switch (ext) {
    case ".pdf": ok = empieza(bytes, [0x25, 0x50, 0x44, 0x46]); break;
    case ".png": ok = empieza(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]); break;
    case ".jpg": case ".jpeg": ok = empieza(bytes, [0xff, 0xd8, 0xff]); break;
    case ".webp": ok = empieza(bytes, [0x52, 0x49, 0x46, 0x46]) && empieza(bytes, [0x57, 0x45, 0x42, 0x50], 8); break;
    case ".xlsx": case ".docx": ok = empieza(bytes, [0x50, 0x4b, 0x03, 0x04]); break;
    case ".csv": ok = bytes.length > 0 && !bytes.includes(0); break;
  }
  return ok ? TIPOS[ext]! : null;
}
