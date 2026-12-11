/**
 * @file Las notas de la flauta en el plan: cuándo se aprende cada una y qué notas usa una partitura.
 *
 * Una sola fuente de verdad para «¿esta pieza cabe en lo que ya sé el día N?»: la usan
 * `scripts/verificar-datos.mjs` (que ninguna pieza pida una nota antes de tiempo) y la web.
 *
 * Las alturas se comparan como números MIDI (Do4 = 60), así Fa#4 y Solb4 son la misma
 * nota aunque se escriban distinto. Las partituras de las piezas cortas están en notación
 * ABC (texto: https://abcnotation.com), y aquí se leen sus notas sin dependencias.
 *
 * Sin imports a propósito, como `plan.ts`: Node lo importa directamente desde los scripts.
 */

/** Una nota nueva del plan y el día en que se toca por primera vez. */
export interface NotaDelPlan {
  /** Nombre en español con su octava (`"Fa#4"`, `"Sib4"`, `"Do5"`). */
  nota: string;
  /** Día del plan (1 a 90) en que se aprende. */
  dia: number;
}

/**
 * Calendario de notas (fase 8): primero la mano izquierda (Si, La, Sol, Do, Re5), luego el
 * registro grave (Fa, Mi, Re4, Fa#) y, desde la semana 6, la segunda octava. Lo que cansa el
 * labio son los minutos de soplido, no cuántas notas caben en ellos (ver `docs/diseno-fase-8.md`).
 */
export const CALENDARIO_NOTAS: readonly NotaDelPlan[] = [
  { nota: "Si4", dia: 8 },
  { nota: "La4", dia: 9 },
  { nota: "Sol4", dia: 10 },
  { nota: "Do5", dia: 12 },
  { nota: "Re5", dia: 15 },
  { nota: "Fa4", dia: 16 },
  { nota: "Mi4", dia: 17 },
  { nota: "Re4", dia: 22 },
  { nota: "Fa#4", dia: 23 },
  { nota: "Do#5", dia: 29 },
  { nota: "Sib4", dia: 30 },
  { nota: "Mi5", dia: 38 },
  { nota: "Fa#5", dia: 43 },
  { nota: "Sol5", dia: 44 },
  { nota: "La5", dia: 51 },
  { nota: "Fa5", dia: 64 },
];

/** Semitonos desde Do de cada nombre de nota. */
const BASE_ESPANOL: Record<string, number> = { Do: 0, Re: 2, Mi: 4, Fa: 5, Sol: 7, La: 9, Si: 11 };

/** Nombre preferido de cada semitono (los bemoles solo donde la flauta los lee así). */
const NOMBRES = ["Do", "Do#", "Re", "Mib", "Mi", "Fa", "Fa#", "Sol", "Sol#", "La", "Sib", "Si"];

/** Nombres con bemoles, para las piezas en tonalidades con bemoles (Lab4, no Sol#4). */
const NOMBRES_BEMOL = ["Do", "Reb", "Re", "Mib", "Mi", "Fa", "Solb", "Sol", "Lab", "La", "Sib", "Si"];

/**
 * Número MIDI de una nota escrita en español.
 *
 * @param nombre Nota con alteración opcional (`#` o `b`) y octava.
 * @returns El número MIDI (Do4 = 60).
 * @example midiDeNota("Fa#4") // → 66
 * @example midiDeNota("Sib4") // → 70
 */
export function midiDeNota(nombre: string): number {
  const m = /^(Do|Re|Mi|Fa|Sol|La|Si)(#|b)?(\d)$/.exec(nombre);
  if (!m) throw new Error(`Nota no reconocida: «${nombre}»`);
  const alteracion = m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0;
  return 12 * (Number(m[3]) + 1) + BASE_ESPANOL[m[1]] + alteracion;
}

/**
 * Nombre en español de un número MIDI.
 *
 * @param midi Número MIDI.
 * @param bemoles Nombrar las teclas negras con bemoles (para tonalidades con bemoles).
 * @example nombreDeNota(70) // → "Sib4"
 * @example nombreDeNota(68, true) // → "Lab4"
 */
export function nombreDeNota(midi: number, bemoles = false): string {
  return `${(bemoles ? NOMBRES_BEMOL : NOMBRES)[midi % 12]}${Math.floor(midi / 12) - 1}`;
}

/**
 * Notas (MIDI) que ya se tocan el día indicado, incluido ese día.
 *
 * @param dia Día del plan.
 * @example notasHastaDia(10).size // → 3 (Si, La y Sol)
 */
export function notasHastaDia(dia: number): Set<number> {
  return new Set(CALENDARIO_NOTAS.filter((n) => n.dia <= dia).map((n) => midiDeNota(n.nota)));
}

// --- Lectura de ABC ---------------------------------------------------------------

/** Alteraciones de la armadura de cada tonalidad que usan las piezas (letra ABC → semitonos). */
const ARMADURAS: Record<string, Record<string, number>> = {
  C: {}, Am: {}, Ddor: {},
  G: { F: 1 }, Em: { F: 1 }, Ador: { F: 1 },
  D: { F: 1, C: 1 }, Bm: { F: 1, C: 1 }, Edor: { F: 1, C: 1 },
  A: { F: 1, C: 1, G: 1 }, "F#m": { F: 1, C: 1, G: 1 },
  F: { B: -1 }, Dm: { B: -1 }, Gdor: { B: -1 },
  Bb: { B: -1, E: -1 }, Gm: { B: -1, E: -1 },
  Eb: { B: -1, E: -1, A: -1 }, Cm: { B: -1, E: -1, A: -1 },
  E: { F: 1, C: 1, G: 1, D: 1 }, "C#m": { F: 1, C: 1, G: 1, D: 1 },
  Ab: { B: -1, E: -1, A: -1, D: -1 }, Fm: { B: -1, E: -1, A: -1, D: -1 },
  Db: { B: -1, E: -1, A: -1, D: -1, G: -1 }, Bbm: { B: -1, E: -1, A: -1, D: -1, G: -1 },
};

/** Semitonos desde Do de cada letra ABC. */
const BASE_ABC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Valor de un signo de alteración ABC. */
const ALTERACION_ABC: Record<string, number> = { "^^": 2, "^": 1, "=": 0, _: -1, __: -2 };

/**
 * Valor de un campo de la cabecera ABC (`K`, `M`, `T`…).
 *
 * @param abc Partitura en ABC.
 * @param campo Letra del campo.
 * @returns El valor sin espacios a los lados, o `undefined` si no está.
 * @example campoAbc("X:1\nM:3/4\nK:G\nG", "M") // → "3/4"
 */
export function campoAbc(abc: string, campo: string): string | undefined {
  const linea = abc.split("\n").find((l) => l.startsWith(`${campo}:`));
  return linea?.slice(campo.length + 1).trim();
}

/**
 * Todas las notas (MIDI) de una partitura ABC, en orden de aparición y con repeticiones.
 * Entiende armadura, alteraciones accidentales (que duran hasta la barra), octavas
 * (`c`, `c'`, `C,`) y salta acordes de texto, adornos, comentarios y letras.
 *
 * @param abc Partitura en ABC con cabecera (`K:` obligatorio).
 * @throws Si falta la tonalidad o no está en `ARMADURAS`.
 * @example notasDeAbc("X:1\nK:G\nG F")  // → [67, 66]
 */
export function notasDeAbc(abc: string): number[] {
  const tonalidad = campoAbc(abc, "K");
  const armadura = tonalidad === undefined ? undefined : ARMADURAS[tonalidad];
  if (!armadura) throw new Error(`Tonalidad ABC no reconocida: «${tonalidad ?? "(sin K:)"}»`);

  const cuerpo = abc
    .split("\n")
    .filter((l) => !/^[A-Za-z]:/.test(l)) // cabecera y letras (w:)
    .map((l) => l.replace(/%.*/, "").replace(/"[^"]*"/g, "").replace(/![^!]*!/g, ""))
    .join(" ");

  const notas: number[] = [];
  let enCompas: Record<string, number> = {};
  for (const m of cuerpo.matchAll(/(\^\^|\^|__|_|=)?([A-Ga-g])([,']*)|(\|)/g)) {
    if (m[4]) { enCompas = {}; continue; }
    const letra = m[2].toUpperCase();
    const octava = (m[2] === letra ? 4 : 5) + (m[3].match(/'/g)?.length ?? 0) - (m[3].match(/,/g)?.length ?? 0);
    const clave = `${letra}${octava}`;
    if (m[1] !== undefined) enCompas[clave] = ALTERACION_ABC[m[1]];
    const alteracion = enCompas[clave] ?? armadura[letra] ?? 0;
    notas.push(12 * (octava + 1) + BASE_ABC[letra] + alteracion);
  }
  return notas;
}

/** Nombre en español de cada tonalidad de `ARMADURAS`. */
const NOMBRE_TONALIDAD: Record<string, string> = {
  C: "Do mayor", Am: "La menor", Ddor: "Re dórico",
  G: "Sol mayor", Em: "Mi menor", Ador: "La dórico",
  D: "Re mayor", Bm: "Si menor", Edor: "Mi dórico",
  A: "La mayor", "F#m": "Fa# menor",
  F: "Fa mayor", Dm: "Re menor", Gdor: "Sol dórico",
  Bb: "Sib mayor", Gm: "Sol menor",
  Eb: "Mib mayor", Cm: "Do menor",
  E: "Mi mayor", "C#m": "Do# menor",
  Ab: "Lab mayor", Fm: "Fa menor",
  Db: "Reb mayor", Bbm: "Sib menor",
};

/**
 * Tonalidad de una partitura ABC, en español.
 *
 * @param abc Partitura en ABC.
 * @returns El nombre (`"Sol mayor"`), o el valor de `K:` tal cual si no está en la tabla.
 * @example tonalidadDeAbc("X:1\nK:Em\nE") // → "Mi menor"
 */
export function tonalidadDeAbc(abc: string): string {
  const k = campoAbc(abc, "K") ?? "";
  return NOMBRE_TONALIDAD[k] ?? k;
}

/**
 * ¿La armadura de la partitura lleva bemoles? Sirve para nombrar sus notas como se leen.
 *
 * @param abc Partitura en ABC.
 */
function conBemoles(abc: string): boolean {
  return Object.values(ARMADURAS[campoAbc(abc, "K") ?? ""] ?? {}).some((v) => v < 0);
}

/**
 * Nota más grave y más aguda de una partitura ABC.
 *
 * @param abc Partitura en ABC.
 * @param transporte Semitonos que se transporta (negativo = abajo). Por defecto, 0.
 * @param bemoles ¿Nombrar las notas con bemoles? Por defecto, según la armadura (sin transportar).
 * @returns Los nombres en español, o `null` si no tiene notas.
 * @example rangoDeAbc("X:1\nK:G\nD G d") // → { grave: "Re4", aguda: "Re5" }
 */
export function rangoDeAbc(abc: string, transporte = 0, bemoles = transporte === 0 && conBemoles(abc)): { grave: string; aguda: string } | null {
  const notas = notasDeAbc(abc).map((n) => n + transporte);
  if (notas.length === 0) return null;
  const b = bemoles;
  return { grave: nombreDeNota(Math.min(...notas), b), aguda: nombreDeNota(Math.max(...notas), b) };
}

/**
 * Notas de una partitura que aún no se han aprendido el día indicado.
 *
 * @param abc Partitura en ABC.
 * @param dia Día del plan.
 * @returns Nombres en español, sin repetir y de grave a agudo (vacío = la pieza cabe).
 * @example notasQueFaltan("X:1\nK:G\nG A B c", 10) // → ["Do5"]
 */
export function notasQueFaltan(abc: string, dia: number): string[] {
  const sabidas = notasHastaDia(dia);
  const faltan = new Set(notasDeAbc(abc).filter((n) => !sabidas.has(n)));
  return [...faltan].sort((a, b) => a - b).map((n) => nombreDeNota(n, conBemoles(abc)));
}

/**
 * Desde qué día del plan se conocen todas las notas de una partitura.
 *
 * @param abc Partitura en ABC.
 * @param transporte Semitonos que se transporta (negativo = abajo). Por defecto, 0.
 * @param bemoles ¿Nombrar las notas con bemoles? Por defecto, según la armadura (sin transportar).
 * @returns `dia`: el primer día en que cabe (o `null` si pide notas que el plan no enseña);
 *   `fuera`: esas notas, de grave a agudo.
 * @example diaEnQueCabe("X:1\nK:G\nG A B c") // → { dia: 12, fuera: [] }
 */
export function diaEnQueCabe(abc: string, transporte = 0, bemoles = transporte === 0 && conBemoles(abc)): { dia: number | null; fuera: string[] } {
  const diaDe = new Map(CALENDARIO_NOTAS.map((n) => [midiDeNota(n.nota), n.dia]));
  const notas = [...new Set(notasDeAbc(abc).map((n) => n + transporte))].sort((a, b) => a - b);
  const fuera = notas.filter((n) => !diaDe.has(n)).map((n) => nombreDeNota(n, bemoles));
  const dia = fuera.length ? null : Math.max(0, ...notas.map((n) => diaDe.get(n)!));
  return { dia, fuera };
}

/**
 * Resumen de una partitura para enseñar bajo su título: tonalidad, compás y rango.
 *
 * @param abc Partitura en ABC.
 * @example detallesDeAbc("X:1\nM:3/4\nK:G\nD G d") // → "Sol mayor · 3/4 · Re4–Re5"
 */
export function detallesDeAbc(abc: string): string {
  const r = rangoDeAbc(abc);
  return [tonalidadDeAbc(abc), campoAbc(abc, "M"), r && `${r.grave}–${r.aguda}`].filter(Boolean).join(" · ");
}
