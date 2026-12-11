/**
 * @file Digitaciones de la flauta (fase 9g): qué llaves se pulsan en cada nota y cómo se
 * dibujan. Los datos están en `src/data/digitaciones.json` (sistema Boehm, pata de Do, de
 * Do4 a Do#6); `pnpm probar` comprueba que cada nota exista, que no se repita y que use
 * llaves conocidas.
 *
 * **Por contrastar con el libro de Trevor Wye:** son las digitaciones estándar, escritas sin
 * él. La tercera octava (Re6 en adelante) se añade cuando esté el libro.
 *
 * Puro y sin imports: la isla recibe los datos ya importados y `pnpm probar` lo usa con Node.
 */

/** Una llave (o agujero) que se pulsa. */
export type Llave =
  | "pulgar"
  | "pulgar-sib"
  | "i1"
  | "i2"
  | "i3"
  | "sol-sostenido"
  | "d1"
  | "d2"
  | "d3"
  | "re-sostenido"
  | "do-sostenido-grave"
  | "do-grave";

/** La digitación de una nota, como viene en `digitaciones.json`. */
export interface Digitacion {
  id: string;
  /** Nota con octava, escrita como la da `nombreDeNota` («Fa#4», «Sib4»). */
  nota: string;
  /** Llaves pulsadas. */
  llaves: Llave[];
  /** Consejo corto para esa nota. */
  consejo?: string;
}

/** Cómo se llama cada llave y dónde va en el dibujo (`viewBox` 0 0 360 110). */
export const LLAVES: Record<Llave, { nombre: string; x: number; y: number; r: number }> = {
  pulgar: { nombre: "pulgar izquierdo (llave de Si)", x: 96, y: 82, r: 7 },
  "pulgar-sib": { nombre: "pulgar izquierdo en la palanca de Sib", x: 80, y: 82, r: 5 },
  i1: { nombre: "índice izquierdo", x: 100, y: 36, r: 10 },
  i2: { nombre: "medio izquierdo", x: 128, y: 36, r: 10 },
  // La llave de Sol desfasada (como en la FL-430): un poco más baja que las demás.
  i3: { nombre: "anular izquierdo", x: 157, y: 40, r: 10 },
  "sol-sostenido": { nombre: "meñique izquierdo (llave de Sol#)", x: 180, y: 30, r: 5 },
  d1: { nombre: "índice derecho", x: 214, y: 36, r: 10 },
  d2: { nombre: "medio derecho", x: 242, y: 36, r: 10 },
  d3: { nombre: "anular derecho", x: 270, y: 36, r: 10 },
  "re-sostenido": { nombre: "meñique derecho (llave de Re#)", x: 294, y: 30, r: 5 },
  "do-sostenido-grave": { nombre: "meñique derecho en el rodillo de Do#", x: 320, y: 36, r: 5 },
  "do-grave": { nombre: "meñique derecho en el rodillo de Do", x: 336, y: 36, r: 5 },
};

/** Orden en que se nombran las llaves (de la boca de la flauta hacia el pie). */
const ORDEN = Object.keys(LLAVES) as Llave[];

/**
 * La digitación en palabras, para el lector de pantalla y como texto bajo el dibujo.
 *
 * @example describirDigitacion(["pulgar", "i1", "re-sostenido"])
 * // → "pulgar izquierdo (llave de Si), índice izquierdo y meñique derecho (llave de Re#)"
 */
export function describirDigitacion(llaves: readonly Llave[]): string {
  const nombres = ORDEN.filter((l) => llaves.includes(l)).map((l) => LLAVES[l].nombre);
  if (nombres.length === 0) return "todo abierto";
  return nombres.length === 1 ? nombres[0] : `${nombres.slice(0, -1).join(", ")} y ${nombres.at(-1)}`;
}

/**
 * Busca la digitación de una nota por su nombre.
 *
 * @param datos Todas las digitaciones.
 * @param nota Nombre como lo da `nombreDeNota` («Sol4»).
 * @returns La digitación, o `undefined` si aún no está (p. ej. la tercera octava).
 */
export function digitacionDe(datos: readonly Digitacion[], nota: string): Digitacion | undefined {
  return datos.find((d) => d.nota === nota);
}
