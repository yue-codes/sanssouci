/**
 * @file Los talentos de constancia que se consiguen solos, calculados con los días completados:
 * «Primera semana», «Constancia» y «Los 90 días» (decidido el 14 dic 2026). No dependen de tu
 * palabra: la web ya sabe qué sesiones guardaste. Los demás talentos se siguen marcando a mano.
 *
 * Puro y sin imports: lo usan las Actions (servidor), la ficha del árbol (isla) y `pnpm probar`.
 * La semana de cada día se recibe como función (`semanaDelDia` de `@/lib/plan`), para que el
 * ritmo del plan siga viviendo en un solo sitio.
 */

/** Ids de los talentos automáticos, en el orden en que se encadenan (cada uno requiere el anterior). */
export const LOGROS_AUTOMATICOS = ["logro-primera-semana", "logro-racha-4-semanas", "logro-noventa-dias"] as const;

/** Sesiones que pide «Los 90 días» (de 65, ≈ 90 %). */
export const SESIONES_NOVENTA_DIAS = 58;

/** Semanas seguidas que pide «Constancia». */
export const SEMANAS_CONSTANCIA = 4;

/** Sesiones que se pueden saltar en una semana y que siga contando para «Constancia» (4 de 5). */
const FALLOS_POR_SEMANA = 1;

/**
 * ¿Es un talento que se consigue solo?
 *
 * @param id - Id del logro.
 * @example esLogroAutomatico("logro-primera-semana") // → true
 */
export function esLogroAutomatico(id: string): boolean {
  return (LOGROS_AUTOMATICOS as readonly string[]).includes(id);
}

/**
 * Qué talentos automáticos cumples con los días que has completado. Respeta la cadena del
 * árbol: «Constancia» solo cuenta si ya tienes «Primera semana», y «Los 90 días» si ya tienes
 * «Constancia» (aunque cumplas su número, como en un juego: primero el requisito).
 *
 * @param diasPractica - Números de los días de práctica del plan (sin descansos).
 * @param completados - Números de los días que has completado.
 * @param semanaDe - Semana del plan de cada día (`semanaDelDia`).
 * @returns Los ids que te corresponden, en orden de la cadena.
 * @example
 * // Semana 1 completa (días 1, 2, 3, 5 y 6):
 * logrosAutomaticosCumplidos([1, 2, 3, 5, 6], new Set([1, 2, 3, 5, 6]), (n) => Math.ceil(n / 7))
 * // → ["logro-primera-semana"]
 */
export function logrosAutomaticosCumplidos(
  diasPractica: readonly number[],
  completados: ReadonlySet<number>,
  semanaDe: (numero: number) => number,
): string[] {
  // Por semana: cuántas sesiones tiene y cuántas hiciste.
  const semanas = new Map<number, { total: number; hechas: number }>();
  for (const n of diasPractica) {
    const s = semanas.get(semanaDe(n)) ?? { total: 0, hechas: 0 };
    s.total++;
    if (completados.has(n)) s.hechas++;
    semanas.set(semanaDe(n), s);
  }
  const ordenadas = [...semanas.entries()].sort(([a], [b]) => a - b);

  const primeraSemana = ordenadas.some(([, s]) => s.hechas === s.total);

  // La racha más larga de semanas seguidas con, como mucho, una sesión sin hacer.
  let seguidas = 0;
  let mejor = 0;
  let anterior: number | undefined;
  for (const [semana, s] of ordenadas) {
    if (s.hechas < s.total - FALLOS_POR_SEMANA) {
      seguidas = 0;
      anterior = undefined;
      continue;
    }
    seguidas = anterior !== undefined && semana === anterior + 1 ? seguidas + 1 : 1;
    anterior = semana;
    mejor = Math.max(mejor, seguidas);
  }
  const constancia = mejor >= SEMANAS_CONSTANCIA;

  const sesiones = diasPractica.filter((n) => completados.has(n)).length;
  const noventa = sesiones >= SESIONES_NOVENTA_DIAS;

  const resultado: string[] = [];
  if (primeraSemana) {
    resultado.push(LOGROS_AUTOMATICOS[0]);
    if (constancia) {
      resultado.push(LOGROS_AUTOMATICOS[1]);
      if (noventa) resultado.push(LOGROS_AUTOMATICOS[2]);
    }
  }
  return resultado;
}

/**
 * Qué cambiar en tus talentos para que los automáticos coincidan con tus días: los que ganas y
 * los que pierdes (si deshiciste un día que los sostenía).
 *
 * @param cumplidos - Lo que devuelve `logrosAutomaticosCumplidos`.
 * @param obtenidos - Ids de todos los talentos que tienes ahora.
 * @returns `ganar` y `perder` (solo ids automáticos).
 * @example cambiosDeLogrosAutomaticos(["logro-primera-semana"], new Set()) // → { ganar: ["logro-primera-semana"], perder: [] }
 */
export function cambiosDeLogrosAutomaticos(cumplidos: readonly string[], obtenidos: ReadonlySet<string>): { ganar: string[]; perder: string[] } {
  return {
    ganar: cumplidos.filter((id) => !obtenidos.has(id)),
    perder: LOGROS_AUTOMATICOS.filter((id) => obtenidos.has(id) && !cumplidos.includes(id)),
  };
}
