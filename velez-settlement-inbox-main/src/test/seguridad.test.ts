import { describe, expect, it, vi } from "vitest";
vi.mock("@tanstack/react-start/server", () => ({ getRequestHeader: () => undefined, getRequestIP: () => undefined }));
import { claveCoincide, generarClave, hashClave, validarFirma } from "@/lib/consultas.server";

describe("clave de acceso", () => {
  it("tiene 10 caracteres sin ambiguos", () => {
    for (let i = 0; i < 200; i++) expect(generarClave()).toMatch(/^[A-HJKMNP-Z2-9]{10}$/);
  });
  it("compara contra el hash", () => {
    const c = generarClave();
    expect(claveCoincide(c, hashClave(c))).toBe(true);
    expect(claveCoincide("ABCDEFGHJK", hashClave(c))).toBe(false);
    expect(claveCoincide(c, null)).toBe(false);
  });
});

describe("firma de archivos", () => {
  const b = (...n: number[]) => new Uint8Array(n);
  it("acepta firmas reales", () => {
    expect(validarFirma("a.pdf", b(0x25, 0x50, 0x44, 0x46))).toBe("application/pdf");
    expect(validarFirma("a.docx", b(0x50, 0x4b, 3, 4))).toContain("wordprocessingml");
    expect(validarFirma("a.csv", new TextEncoder().encode("a,b\n1,2"))).toBe("text/csv");
  });
  it("rechaza extensión falsa, csv binario y .doc", () => {
    expect(validarFirma("a.pdf", b(0x89, 0x50, 0x4e, 0x47))).toBeNull();
    expect(validarFirma("a.csv", b(0x61, 0, 0x62))).toBeNull();
    expect(validarFirma("a.doc", b(0xd0, 0xcf))).toBeNull();
  });
});

import { codigoErrorDb } from "@/lib/admin.server";
describe("errores de base de datos", () => {
  it("traduce códigos sin exponer el mensaje", () => {
    expect(codigoErrorDb({ code: "42501", message: "new row violates row-level security" })).toBe("SIN_PERMISO_DB");
    expect(codigoErrorDb({ code: "22P02" })).toBe("ESTADO_INVALIDO");
    expect(codigoErrorDb({ code: "P0001", message: "Campo no modificable" })).toBe("CAMPO_PROTEGIDO");
    expect(codigoErrorDb({ code: "XX000" })).toBe("ERROR_INTERNO");
  });
});
