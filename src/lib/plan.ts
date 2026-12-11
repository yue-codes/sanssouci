/**
 * @file El ritmo del plan de 90 días, sin fechas.
 *
 * El contenido (`dias.json`) solo sabe «día 12»: cada persona elige su día 1 y de
 * ahí salen sus fechas (ver `fechaDelDia` en `@/lib/fechas`). La semana del plan
 * y si un día es de descanso se calculan con el número, así que no se guardan.
 *
 * Cada semana del plan: práctica, práctica, práctica, DESCANSO, práctica,
 * práctica, DESCANSO. Si el día 1 es lunes, se descansa jueves y domingo.
 *
 * Sin imports a propósito: `scripts/verificar-datos.mjs` lo importa directamente
 * con Node (que entiende TypeScript sencillo), y así la regla vive en un solo sitio.
 */

/** Días que dura el plan. */
export const DIAS_DEL_PLAN = 90;

/** Días de una semana del plan. */
export const DIAS_POR_SEMANA = 7;

/** Posiciones (1 a 7) de los días de descanso dentro de cada semana del plan. */
export const POSICIONES_DE_DESCANSO: readonly number[] = [4, 7];

/**
 * Semana del plan a la que pertenece un día.
 *
 * @param numero Número del día (1 a 90).
 * @returns La semana, desde 1.
 * @example semanaDelDia(7) // → 1
 * @example semanaDelDia(8) // → 2
 */
export function semanaDelDia(numero: number): number {
  return Math.ceil(numero / DIAS_POR_SEMANA);
}

/**
 * Posición de un día dentro de su semana del plan.
 *
 * @param numero Número del día (desde 1; también sirve después del día 90).
 * @returns De 1 (primer día de la semana) a 7.
 * @example posicionEnSemana(11) // → 4
 */
export function posicionEnSemana(numero: number): number {
  return ((numero - 1) % DIAS_POR_SEMANA) + 1;
}

/**
 * ¿Ese día del plan es de descanso? (posición 4 o 7 de su semana).
 *
 * @param numero Número del día (desde 1; también sirve después del día 90).
 * @example esDiaDeDescanso(4) // → true
 * @example esDiaDeDescanso(5) // → false
 */
export function esDiaDeDescanso(numero: number): boolean {
  return POSICIONES_DE_DESCANSO.includes(posicionEnSemana(numero));
}
