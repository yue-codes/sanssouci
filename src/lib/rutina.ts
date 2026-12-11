/**
 * @file La rutina después del día 90: semanas tipo por zona (`semanas.json`).
 *
 * Del día 91 en adelante no hay plan día a día. Cada semana repite la semana tipo de
 * tu zona actual con el mismo ritmo que el plan (días 1, 2, 3, 5 y 6 de cada semana;
 * el 4 y el 7, descanso: ver `@/lib/plan`), y cada 4 semanas la quinta sesión se
 * cambia por la revisión del mes. Se sigue contando desde tu día 1. Funciones puras.
 */
import type { Nivel, SemanaTipo } from "@/lib/contenido";
import { fechaDelDia } from "@/lib/fechas";
import { DIAS_DEL_PLAN, posicionEnSemana, semanaDelDia } from "@/lib/plan";

/** Cada cuántas semanas la quinta sesión es de revisión. */
export const SEMANAS_POR_REVISION = 4;

/** Posición de cada día de práctica en la semana del plan (1 a 7) → índice de su sesión en la semana tipo. */
const SESION_DE_LA_POSICION = new Map([[1, 0], [2, 1], [3, 2], [5, 3], [6, 4]]);

/**
 * La semana tipo de una zona. Si esa zona no tiene (la 0, la de los primeros pasos),
 * la de la siguiente zona que sí tenga; si ninguna, la última.
 *
 * @param semanas Todas las semanas tipo.
 * @param niveles Las zonas (para saber el orden de cada una).
 * @param orden Orden de la zona actual (ver `ordenZonaActual`).
 */
export function semanaDeZona(semanas: readonly SemanaTipo[], niveles: readonly Nivel[], orden: number): SemanaTipo {
  const ordenDe = (s: SemanaTipo) => niveles.find((n) => n.id === s.data.nivel.id)?.data.orden ?? Infinity;
  const enOrden = [...semanas].sort((a, b) => ordenDe(a) - ordenDe(b));
  return enOrden.find((s) => ordenDe(s) >= orden) ?? enOrden[enOrden.length - 1];
}

/** Una sesión de la rutina, con su día y su fecha. */
export interface SesionDeRutina {
  titulo: string;
  objetivo: string;
  bloques: SemanaTipo["data"]["revision"]["bloques"];
  /** Número de día contado desde tu día 1 (91 en adelante). */
  dia: number;
  /** Fecha (ISO) en que toca. */
  fecha: string;
  /** ¿Es la revisión del mes (en lugar de la quinta sesión)? */
  revision: boolean;
  /** `hoy` si toca hoy; `proxima` si hoy es descanso y es la siguiente. */
  motivo: "hoy" | "proxima";
  /** Número de semana desde que acabó el plan (la 1 es la primera semana completa después del día 90). */
  semana: number;
}

/**
 * La sesión de la rutina que toca hoy (o la siguiente, si hoy se descansa).
 *
 * @param semana La semana tipo de tu zona (ver `semanaDeZona`).
 * @param hoy Número de día de hoy contado desde tu día 1 (más de 90).
 * @param inicio Tu día 1, «AAAA-MM-DD» (para la fecha de la sesión).
 * @example sesionDeRutina(semana, 118, "2026-12-11") // día 6 de la semana 17 = 4.ª semana de rutina → la revisión
 */
export function sesionDeRutina(semana: SemanaTipo, hoy: number, inicio: string): SesionDeRutina {
  for (let dia = hoy; dia < hoy + 7; dia++) {
    const i = SESION_DE_LA_POSICION.get(posicionEnSemana(dia));
    if (i === undefined) continue;
    const numSemana = Math.max(1, semanaDelDia(dia) - semanaDelDia(DIAS_DEL_PLAN));
    const revision = i === 4 && numSemana % SEMANAS_POR_REVISION === 0;
    const s = revision ? semana.data.revision : semana.data.sesiones[i];
    return {
      titulo: s.titulo,
      objetivo: s.objetivo,
      bloques: s.bloques,
      dia,
      fecha: fechaDelDia(inicio, dia),
      revision,
      motivo: dia === hoy ? "hoy" : "proxima",
      semana: numSemana,
    };
  }
  throw new Error("Una semana siempre tiene algún día de práctica.");
}
