/**
 * @file Datos del calendario de 90 días: semanas, minutos e hitos de cada día.
 * Funciones puras sobre las entradas de `dias.json`.
 */
import type { Contenido, Dia, Nivel } from "@/lib/contenido";
import type { DiaPartitura } from "@/lib/partitura";
import { diaDelJefe, jefesEnOrden } from "@/lib/jefes";
import { DIAS_POR_SEMANA, posicionEnSemana, semanaDelDia } from "@/lib/plan";

/** Algo destacable de un día, que se marca en el calendario. */
export type Hito = "jefe" | "clase" | "flauta";

/** Una semana del plan: 7 días seguidos desde el día 1 (no de lunes a domingo). */
export interface Semana {
  /** Número de semana (1 a 13). */
  numero: number;
  /** 7 posiciones (días 1 a 7 de la semana); `null` donde el plan no tiene día (la última semana). */
  dias: (Dia | null)[];
  /** Fase de la semana; `mixta` si cambia a mitad de semana. */
  fase: Dia["data"]["fase"] | "mixta";
  /** Números del primer y el último día del plan en esa semana. */
  desde: number;
  hasta: number;
}

/**
 * Id de un día en `dias.json` (y en la tabla `dias_completados`) a partir de su número.
 *
 * @param numero Número del día (1 a 90).
 * @returns El id, con dos cifras como mínimo.
 *
 * @example
 * idDeDia(7)  // "dia-07"
 * idDeDia(90) // "dia-90"
 */
export const idDeDia = (numero: number) => `dia-${String(numero).padStart(2, "0")}`;

/**
 * Agrupa los días por semana del plan, cada uno en su posición (1 a 7).
 *
 * @param dias Los días del plan, en cualquier orden.
 * @returns Semanas ordenadas por número.
 */
export function semanasDelPlan(dias: readonly Dia[]): Semana[] {
  const porSemana = new Map<number, Dia[]>();
  for (const d of [...dias].sort((a, b) => a.data.numero - b.data.numero)) {
    const semana = semanaDelDia(d.data.numero);
    porSemana.set(semana, [...(porSemana.get(semana) ?? []), d]);
  }
  return [...porSemana.entries()]
    .sort(([a], [b]) => a - b)
    .map(([numero, ds]) => {
      const huecos: (Dia | null)[] = Array(DIAS_POR_SEMANA).fill(null);
      for (const d of ds) huecos[posicionEnSemana(d.data.numero) - 1] = d;
      const fases = new Set(ds.map((d) => d.data.fase));
      return {
        numero,
        dias: huecos,
        fase: fases.size > 1 ? "mixta" : ds[0].data.fase,
        desde: ds[0].data.numero,
        hasta: ds[ds.length - 1].data.numero,
      };
    });
}

/** Minutos totales de un día (0 en los de descanso). */
export function minutosDelDia(dia: Dia): number {
  return dia.data.bloques.reduce((s, b) => s + b.minutos, 0);
}

/**
 * Hitos de un día: jefe, clase de chequeo (bloque de tipo «clase»), llegada de la
 * flauta (el primer día de la fase con flauta).
 *
 * @param dia Día a evaluar.
 * @param primerDiaConFlauta Número del primer día con flauta (ver `primerDiaConFlauta`).
 */
export function hitosDelDia(dia: Dia, primerDiaConFlauta: number): Hito[] {
  const d = dia.data;
  const hitos: Hito[] = [];
  if (d.numero === primerDiaConFlauta) hitos.push("flauta");
  if (d.bloques.some((b) => b.tipo === "clase")) hitos.push("clase");
  if (d.jefe) hitos.push("jefe");
  return hitos;
}

/** Número del primer día de la fase con flauta (la llegada estimada). */
export function primerDiaConFlauta(dias: readonly Dia[]): number {
  return Math.min(...dias.filter((d) => d.data.fase === "con-flauta").map((d) => d.data.numero));
}

/** Qué sesión enseñar como «la de hoy» y por qué. */
export interface SesionDeReferencia {
  /** El día de práctica a mostrar. */
  dia: Dia;
  /**
   * - `hoy`: hoy toca esta sesión.
   * - `proxima`: hoy es descanso (o aún no empieza el plan, o no tiene día 1); es la siguiente.
   * - `terminado`: ya pasaron los 90 días; es la última.
   */
  motivo: "hoy" | "proxima" | "terminado";
}

/**
 * Elige la sesión que se enseña en la portada a partir del número de día de hoy.
 *
 * @param dias Los días del plan (en cualquier orden).
 * @param hoy Número de día de hoy (ver `diaDelPlan`); puede ser ≤ 0 o > 90. `null` si aún
 *   no hay día 1 (sin sesión, o sin pulsar «Empezar»): entonces, la primera sesión.
 * @example sesionDeReferencia(dias, 4) // día 4 es de descanso → { dia: día 5, motivo: "proxima" }
 */
export function sesionDeReferencia(dias: readonly Dia[], hoy: number | null): SesionDeReferencia {
  const practica = dias.filter((d) => d.data.tipo !== "descanso").sort((a, b) => a.data.numero - b.data.numero);
  const siguiente = practica.find((d) => d.data.numero >= (hoy ?? 1));
  if (!siguiente) return { dia: practica[practica.length - 1], motivo: "terminado" };
  return { dia: siguiente, motivo: siguiente.data.numero === hoy ? "hoy" : "proxima" };
}

/** Título grande según el momento del plan, en tres trozos (el del medio va resaltado). */
export interface TitularDelDia {
  antes: string;
  enfasis: string;
  despues: string;
}

/**
 * Qué dice el título grande de la portada y del panel según el día del plan.
 *
 * @param hoy Número de día de hoy (ver `diaDelPlan`); puede ser ≤ 0 o > 90; `null` sin día 1.
 * @example titularDelDia(5)    // → { antes: "Día", enfasis: "5", despues: " de 90." }
 * @example titularDelDia(0)    // → { antes: "Empiezas", enfasis: "mañana", despues: "." }
 * @example titularDelDia(null) // → { antes: "Tu día 1,", enfasis: "cuando digas", despues: "." }
 */
export function titularDelDia(hoy: number | null): TitularDelDia {
  if (hoy === null) return { antes: "Tu día 1,", enfasis: "cuando digas", despues: "." };
  if (hoy < 1) return { antes: "Empiezas", enfasis: hoy === 0 ? "mañana" : `en ${1 - hoy} días`, despues: "." };
  if (hoy > 90) return { antes: "Los 90 días", enfasis: "terminaron", despues: "; el camino sigue." };
  return { antes: "Día", enfasis: String(hoy), despues: " de 90." };
}

/**
 * Los días del plan como datos planos para la partitura (`PartituraNoventaDias`),
 * con el nombre del jefe ya resuelto. Una isla no puede recibir entradas de
 * `astro:content`, así que la página la llama y pasa el resultado por props.
 *
 * @param c Contenido cargado con `cargarContenido()`.
 */
export function diasParaPartitura(c: Contenido): DiaPartitura[] {
  return [...c.dias]
    .sort((a, b) => a.data.numero - b.data.numero)
    .map(({ data: d }) => ({
      numero: d.numero,
      titulo: d.titulo,
      semana: semanaDelDia(d.numero),
      descanso: d.tipo === "descanso",
      conFlauta: d.fase === "con-flauta",
      jefe: d.jefe ? c.jefePorId.get(d.jefe.id)?.data.nombre : undefined,
    }));
}

/**
 * Zona en la que cae un día del plan: la del primer jefe cuyo día aún no ha
 * pasado (el día del jefe todavía es de su zona). Los 90 días cubren las zonas 0 a 2.
 *
 * @param c Contenido cargado con `cargarContenido()`.
 * @param numero Número del día (1 a 90).
 * @example zonaDelDia(c, 27) // → nivel-0 (el día 27 es el del jefe 0)
 * @example zonaDelDia(c, 28) // → nivel-1
 */
export function zonaDelDia(c: Contenido, numero: number): Nivel {
  const jefe = jefesEnOrden(c).find((j) => (diaDelJefe(c, j.id)?.data.numero ?? Infinity) >= numero);
  return c.nivelPorId.get((jefe ?? c.jefes[c.jefes.length - 1]).data.nivel.id)!;
}
