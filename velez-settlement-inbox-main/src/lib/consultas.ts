import { z } from "zod";

export const TIPOS_CONSULTA = [
  "Cirugías",
  "Prestaciones",
  "Coseguros",
  "Particulares",
  "Pronto Pago",
  "Débitos",
  "Descuentos",
  "Bonificaciones",
  "Otros",
] as const;

export const MOTIVOS = [
  "Importe liquidado incorrecto",
  "Prestación no liquidada",
  "Débito no reconocido",
  "Diferencia en valores o aranceles",
  "Demora en el pago",
  "Solicitud de detalle o comprobante",
  "Otro motivo",
] as const;

export const MESES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
] as const;

export type Estado = "pendiente" | "en_analisis" | "resuelto";
export const ESTADOS: { value: Estado; label: string }[] = [
  { value: "pendiente", label: "Pendiente" },
  { value: "en_analisis", label: "En análisis" },
  { value: "resuelto", label: "Resuelto" },
];
export const estadoLabel = (e: string) => ESTADOS.find((x) => x.value === e)?.label ?? e;

export const periodoLabel = (mes: number, anio: number) => `${MESES[mes - 1] ?? mes} ${anio}`;

export const MAX_FILES = 5;
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_TOTAL_BYTES = 25 * 1024 * 1024;
export const ALLOWED_EXT = [".pdf", ".jpg", ".jpeg", ".png", ".webp", ".xlsx", ".csv", ".docx"];

export const consultaSchema = z.object({
  clientKey: z.string().uuid(),
  nombre: z.string().trim().min(3, "Ingrese su nombre y apellido.").max(120),
  email: z.string().trim().toLowerCase().email("Ingrese un correo electrónico válido.").max(200),
  matricula: z.string().trim().max(30).optional(),
  sedeId: z.string().uuid("Seleccione la sede correspondiente."),
  periodoMes: z.coerce.number().int().min(1, "Seleccione el mes.").max(12),
  periodoAnio: z.coerce.number().int().min(2015, "Seleccione el año.").max(2100),
  tipo: z.enum(TIPOS_CONSULTA, { message: "Seleccione el tipo de consulta." }),
  motivo: z.enum(MOTIVOS, { message: "Seleccione el motivo." }),
  descripcion: z
    .string()
    .trim()
    .min(15, "Describa su consulta con al menos 15 caracteres.")
    .max(4000, "La descripción no puede superar los 4000 caracteres."),
});
export type ConsultaInput = z.infer<typeof consultaSchema>;

export const seguimientoSchema = z.object({
  codigo: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^LIQ-\d{4,}$/, "El número debe tener el formato LIQ-0001."),
  email: z.string().trim().toLowerCase().email("Ingrese el correo con el que registró la consulta.").max(200),
  clave: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z2-9]{10}$/, "La clave de acceso tiene 10 caracteres."),
});

const ERRORES: Record<string, string> = {
  RATE_LIMIT: "Realizó demasiados intentos. Por favor, espere unos minutos e intente nuevamente.",
  ARCHIVO_INVALIDO: "Uno de los archivos adjuntos no es válido. Use PDF, imágenes, Excel (.xlsx), CSV o Word (.docx), hasta 10 MB cada uno y 25 MB en total.",
  SIN_ACCESO: "Su cuenta no tiene permisos para realizar esta acción.",
  NO_ENCONTRADA: "La consulta no existe o no tiene acceso a ella.",
  SIN_PERMISO_DB: "Su cuenta no tiene permiso para modificar esta consulta. Verifique que sea administradora o responsable asignada.",
  ESTADO_INVALIDO: "El estado elegido no es válido. Actualice la página e intente nuevamente.",
  CAMPO_PROTEGIDO: "La actualización intentó modificar datos protegidos de la consulta y fue rechazada.",
  EVENTO_NO_REGISTRADO: "No se pudo registrar el cambio en el historial, por lo que el estado no se modificó. Intente nuevamente.",
  SEDE_INVALIDA: "La sede seleccionada no es válida. Actualice la página y vuelva a elegirla.",
};
/** Maps known server error codes to user-facing text; anything else gets the generic message. */
export function mensajeError(err: unknown, generico: string) {
  const m = err instanceof Error ? err.message : "";
  return ERRORES[m] ?? generico;
}

export function isAllowedFile(name: string, size: number) {
  const lower = name.toLowerCase();
  return size > 0 && size <= MAX_FILE_BYTES && ALLOWED_EXT.some((e) => lower.endsWith(e));
}
