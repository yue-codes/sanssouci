/**
 * @file Manipular partituras ABC como texto (fase 9): partirlas en compases, sacar un trozo
 * para tocarlo en bucle y nombrar la tonalidad después de transportar.
 *
 * Sin imports, como `notas.ts`: lo usan las islas en el navegador y `pnpm probar` con Node.
 * Leer las notas (alturas, rango, en qué día cabe) está en `notas.ts`; aquí solo se corta y
 * se pega texto.
 */

/** Un compás de la partitura, con su posición en el texto. */
export interface Compas {
  /** Número de compás tal como lo cuenta un músico (la anacrusa es el 0). */
  numero: number;
  /** Posición del primer carácter del compás en el texto ABC. */
  inicio: number;
  /** Posición siguiente al último carácter (sin la barra). */
  fin: number;
}

/** Un trozo de partitura listo para tocarse, y cómo volver de su texto al original. */
export interface Trozo {
  /** ABC del trozo: la cabecera original más los compases elegidos. */
  abc: string;
  /**
   * Posición en el ABC original de un carácter del trozo. Sirve para iluminar en la
   * partitura completa la nota que suena en el trozo. `undefined` si cae en la cabecera.
   */
  original: (posicion: number) => number | undefined;
}

// Barras de compás de ABC, de la más larga a la más corta para que `|]` no se lea como `|`.
const BARRA = /\|\]|\|\||\[\||\|:|:\||::|\|/g;

/**
 * Dónde termina la cabecera (la línea `K:` incluida). Lo que sigue es la música.
 *
 * @param abc Partitura en ABC.
 * @returns Posición del primer carácter de la música.
 */
export function finDeCabecera(abc: string): number {
  const k = /^K:.*$/m.exec(abc);
  if (!k) return 0;
  const fin = k.index + k[0].length;
  return abc[fin] === "\n" ? fin + 1 : fin;
}

/**
 * Los compases de una partitura, con su posición en el texto.
 *
 * Se ignoran las líneas de campo dentro de la música (`w:` de letra, `%` comentarios) y
 * los trozos vacíos entre barras (p. ej. al empezar una línea con `|`).
 *
 * @param abc Partitura en ABC (una sola voz).
 * @param anacrusa ¿Empieza con un compás incompleto? Entonces ese es el compás 0. abcjs
 *   lo sabe con `tune.getPickupLength() > 0`.
 * @example compasesDeAbc("X:1\nK:G\nG2 A2 | B4 |]").length // → 2
 */
export function compasesDeAbc(abc: string, anacrusa = false): Compas[] {
  const compases: Compas[] = [];
  const cuerpo = finDeCabecera(abc);
  let desde = cuerpo;
  const cerrar = (hasta: number) => {
    const texto = abc.slice(desde, hasta);
    // Las líneas de campo (w:, %%…) no son música.
    const musica = texto.replace(/^(%.*|[A-Za-z]:.*)$/gm, "");
    if (/[A-Ga-gz]/.test(musica)) {
      // Se recortan los espacios y saltos de línea de los bordes.
      const ini = desde + (texto.length - texto.trimStart().length);
      const fin = hasta - (texto.length - texto.trimEnd().length);
      compases.push({ numero: compases.length + (anacrusa ? 0 : 1), inicio: ini, fin });
    }
  };
  BARRA.lastIndex = cuerpo;
  for (let m = BARRA.exec(abc); m; m = BARRA.exec(abc)) {
    cerrar(m.index);
    desde = m.index + m[0].length;
  }
  cerrar(abc.length);
  return compases;
}

/**
 * Saca un trozo de compases para tocarlo solo (y en bucle). Las repeticiones (`|:` `:|`)
 * se quitan: el bucle ya repite.
 *
 * @param abc Partitura en ABC.
 * @param desde Primer compás (número de músico; ver `compasesDeAbc`).
 * @param hasta Último compás, incluido.
 * @param anacrusa ¿El primer compás es una anacrusa (compás 0)?
 * @returns El trozo, o `null` si los números no existen.
 * @example extraerCompases("X:1\nK:G\nG2 A2 | B4 | c4 |]", 2, 3)?.abc // → "X:1\nK:G\nB4 | c4 |]"
 */
export function extraerCompases(abc: string, desde: number, hasta: number, anacrusa = false): Trozo | null {
  const elegidos = compasesDeAbc(abc, anacrusa).filter((c) => c.numero >= desde && c.numero <= hasta);
  if (elegidos.length === 0 || desde > hasta) return null;
  const cabecera = abc.slice(0, finDeCabecera(abc));
  // Cada tramo: dónde empieza en el trozo y dónde estaba en el original.
  const tramos: { trozo: number; original: number; largo: number }[] = [];
  let texto = cabecera.endsWith("\n") || cabecera === "" ? cabecera : cabecera + "\n";
  elegidos.forEach((c, i) => {
    tramos.push({ trozo: texto.length, original: c.inicio, largo: c.fin - c.inicio });
    texto += abc.slice(c.inicio, c.fin) + (i === elegidos.length - 1 ? " |]" : " | ");
  });
  return {
    abc: texto,
    original: (p) => {
      const t = tramos.find((x) => p >= x.trozo && p < x.trozo + x.largo);
      return t && t.original + (p - t.trozo);
    },
  };
}

// --- Tonalidades ----------------------------------------------------------------

const LETRA: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
// Cómo se escribe cada tónica: las mayores prefieren bemoles (Mi♭, La♭, Si♭); las menores
// y los modos, los nombres más usados (Do#, Fa#, Sol#).
const NOMBRE_MAYOR = ["Do", "Re♭", "Re", "Mi♭", "Mi", "Fa", "Fa#", "Sol", "La♭", "La", "Si♭", "Si"];
const NOMBRE_MENOR = ["Do", "Do#", "Re", "Mi♭", "Mi", "Fa", "Fa#", "Sol", "Sol#", "La", "Si♭", "Si"];
const MODO: Record<string, string> = { "": "mayor", maj: "mayor", m: "menor", min: "menor", dor: "dórico", mix: "mixolidio", phr: "frigio", lyd: "lidio", loc: "locrio", aeo: "menor", ion: "mayor" };

/**
 * Nombre de la tonalidad de una partitura transportada.
 *
 * @param abc Partitura en ABC (lee su campo `K:`).
 * @param semitonos Cuánto se transporta (negativo = hacia abajo).
 * @returns El nombre en español («La mayor», «Mi menor»), o `undefined` si `K:` no se entiende.
 * @example tonalidadTranspuesta("X:1\nK:G\nG", 2) // → "La mayor"
 * @example tonalidadTranspuesta("X:1\nK:Cm\nC", -8) // → "Mi menor"
 */
export function tonalidadTranspuesta(abc: string, semitonos: number): string | undefined {
  const k = /^K:[ \t]*([A-G])([#b]?)[ \t]*([A-Za-z]*)/m.exec(abc);
  if (!k) return undefined;
  const modo = MODO[k[3].toLowerCase().slice(0, 3)] ?? MODO[k[3].toLowerCase()];
  if (!modo) return undefined;
  const pc = (((LETRA[k[1]] + (k[2] === "#" ? 1 : k[2] === "b" ? -1 : 0) + semitonos) % 12) + 12) % 12;
  return `${(modo === "mayor" ? NOMBRE_MAYOR : NOMBRE_MENOR)[pc]} ${modo}`;
}
