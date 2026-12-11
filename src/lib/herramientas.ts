/**
 * @file Las herramientas de práctica (fase 9): qué abre cada bloque del plan y cómo.
 *
 * Un bloque de `dias.json`, `arranque.json` o `semanas.json` puede llevar `herramienta`
 * (p. ej. `{ "tipo": "metronomo", "bpm": 60 }`): la misión enseña un botón que la abre ya
 * preparada. El esquema vive aquí (no en `content.config.ts`) para que las islas puedan
 * importar su TIPO sin arrastrar `astro:content`, que solo existe en el servidor.
 *
 * `logro` es un id de texto (no `reference()`, por la misma razón); `pnpm verificar`
 * comprueba que exista.
 */
import { z } from "astro/zod";

/** Nota escrita en español con octava («Do4», «Fa#5», «Sib4»). */
const nota = z.string().regex(/^(Do|Re|Mi|Fa|Sol|La|Si)(#|b)?\d$/, "Nota con octava, p. ej. «Do4» o «Fa#5»");

/** Compases que entiende el metrónomo. */
export const COMPASES = ["2/4", "3/4", "4/4"] as const;

/** Subdivisiones del pulso: 1 = negras, 2 = corcheas, 4 = semicorcheas. */
export const SUBDIVISIONES = [1, 2, 4] as const;

/** Intervalos del ejercicio de oído (m menor, M mayor, J justa, A aumentada). */
export const INTERVALOS = ["2m", "2M", "3m", "3M", "4J", "4A", "5J", "6m", "6M", "7m", "7M", "8J"] as const;

/** Límites de tempo de todas las herramientas (negras por minuto). */
export const TEMPO_MINIMO = 30;
export const TEMPO_MAXIMO = 240;

const tempo = z.number().int().min(TEMPO_MINIMO).max(TEMPO_MAXIMO);

/**
 * Qué herramienta abre un bloque y con qué ajustes. Unión discriminada: `tipo` decide qué
 * opciones valen. Las de pasos aún no construidos se pueden escribir ya en los datos; la
 * misión solo enseña el botón de las que existen (`HERRAMIENTAS_LISTAS`).
 */
export const esquemaHerramienta = z.discriminatedUnion("tipo", [
  z.object({
    tipo: z.literal("metronomo"),
    bpm: tempo,
    compas: z.enum(COMPASES).optional(),
    subdivision: z.union([z.literal(1), z.literal(2), z.literal(4)]).optional(),
  }),
  z.object({
    tipo: z.literal("afinador"),
    modo: z.enum(["libre", "ciego", "notas-largas"]).optional(),
    segundos: z.number().int().min(2).max(30).optional(),
    tolerancia: z.number().int().min(5).max(50).optional(),
    logro: z.string().optional(),
  }),
  z.object({
    tipo: z.literal("grabadora"),
    modo: z.enum(["audio", "video"]).optional(),
    etiqueta: z.string().optional(),
    compararCon: z.number().int().min(1).max(90).optional(),
  }),
  z.object({
    tipo: z.literal("lectura"),
    desde: nota,
    hasta: nota,
    cantidad: z.number().int().min(5).max(60),
    segundos: z.number().int().min(10).max(300).optional(),
    logro: z.string().optional(),
  }),
  z.object({
    tipo: z.literal("primera-vista"),
    compases: z.number().int().min(2).max(8),
    tempo: tempo.optional(),
    compas: z.enum(["3/4", "4/4"]).optional(),
  }),
  z.object({
    tipo: z.literal("intervalos"),
    intervalos: z.array(z.enum(INTERVALOS)).min(2),
    direccion: z.enum(["sube", "baja", "junto"]).optional(),
    logro: z.string().optional(),
  }),
  z.object({
    tipo: z.literal("dictado"),
    compases: z.number().int().min(1).max(4),
  }),
  z.object({
    tipo: z.literal("editor"),
  }),
]);

/** Una herramienta con sus ajustes, tal como viene en un bloque. */
export type Herramienta = z.infer<typeof esquemaHerramienta>;

/** Tipo de herramienta (`"metronomo"`, `"afinador"`…). */
export type TipoHerramienta = Herramienta["tipo"];

/**
 * Herramientas ya construidas: solo de estas enseña botón la misión. Crece con cada paso
 * de la fase 9 (9a: metrónomo; 9c: afinador; 9d: grabadora; 9e: lectura y primera vista; 9f: intervalos y dictado; 9h: editor de transcripción).
 */
export const HERRAMIENTAS_LISTAS: readonly TipoHerramienta[] = ["metronomo", "afinador", "grabadora", "lectura", "primera-vista", "intervalos", "dictado", "editor"];

/** Nombre de cada herramienta, para botones y títulos. */
export const NOMBRE_HERRAMIENTA: Record<TipoHerramienta, string> = {
  metronomo: "Metrónomo",
  afinador: "Afinador",
  grabadora: "Grabadora",
  lectura: "Lectura de notas",
  "primera-vista": "Primera vista",
  intervalos: "Intervalos",
  dictado: "Dictado",
  editor: "Editor de transcripción",
};

/** Nombre de cada subdivisión. */
export const NOMBRE_SUBDIVISION: Record<(typeof SUBDIVISIONES)[number], string> = {
  1: "Negras",
  2: "Corcheas",
  4: "Semicorcheas",
};

/**
 * Texto corto con los ajustes de una herramienta, para el botón que la abre.
 *
 * @param h Herramienta con sus ajustes.
 * @example detalleHerramienta({ tipo: "metronomo", bpm: 60, compas: "3/4" }) // → "♩ = 60 · 3/4"
 */
export function detalleHerramienta(h: Herramienta): string {
  switch (h.tipo) {
    case "metronomo":
      return [`♩ = ${h.bpm}`, h.compas, h.subdivision && h.subdivision > 1 ? NOMBRE_SUBDIVISION[h.subdivision].toLowerCase() : undefined]
        .filter(Boolean)
        .join(" · ");
    case "lectura":
      return [`${h.cantidad} notas, ${h.desde}–${h.hasta}`, h.segundos ? `< ${h.segundos} s` : undefined].filter(Boolean).join(" · ");
    case "intervalos":
      return [h.intervalos.join(" "), { sube: "subiendo", baja: "bajando", junto: "a la vez" }[h.direccion ?? "sube"]].join(" · ");
    case "dictado":
      return `${h.compases} ${h.compases === 1 ? "compás" : "compases"}`;
    case "primera-vista":
      return [`${h.compases} compases`, h.compas, h.tempo ? `♩ = ${h.tempo}` : undefined].filter(Boolean).join(" · ");
    case "afinador":
      return h.modo === "notas-largas" ? `notas largas · ${h.segundos ?? 8} s` : h.modo === "ciego" ? "a ciegas" : "";
    case "grabadora":
      return [h.modo === "video" ? "video" : "audio", h.compararCon ? `compara con el día ${h.compararCon}` : undefined].filter(Boolean).join(" · ");
    default:
      return "";
  }
}
