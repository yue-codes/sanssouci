/**
 * @file Generadores de ejercicios (fase 9e): notas sueltas para leer y melodías nuevas para
 * leer a primera vista. Puro y sin imports, como `notas.ts`: `pnpm probar` lo importa con Node.
 *
 * Todo usa un **azar con semilla** (`azar(semilla)`): la misma semilla da siempre el mismo
 * ejercicio. Así una prueba automática puede repetir un caso y comprobarlo, y en el futuro
 * se podría compartir «la melodía 1234» con otra persona.
 *
 * Las alturas son números MIDI (Do4 = 60), igual que en `notas.ts`.
 */

/** Un generador de números al azar entre 0 (incluido) y 1 (excluido). */
export type Azar = () => number;

/**
 * Azar con semilla (algoritmo mulberry32: corto, rápido y de sobra para ejercicios).
 *
 * @param semilla Cualquier entero.
 * @example const r = azar(42); r(); // siempre el mismo número para la semilla 42
 */
export function azar(semilla: number): Azar {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Un elemento al azar de una lista. */
function elegir<T>(r: Azar, lista: readonly T[]): T {
  return lista[Math.floor(r() * lista.length)];
}

/** Un elemento al azar según su peso (los pesos no tienen que sumar 1). */
function elegirConPeso<T>(r: Azar, opciones: readonly (readonly [T, number])[]): T {
  const total = opciones.reduce((s, [, p]) => s + p, 0);
  let x = r() * total;
  for (const [valor, peso] of opciones) {
    x -= peso;
    if (x < 0) return valor;
  }
  return opciones[opciones.length - 1][0];
}

// ─── Lectura de notas ────────────────────────────────────────────────────────────────

/** Nombres de las notas naturales, de Do a Si. */
export const NOMBRES_NATURALES = ["Do", "Re", "Mi", "Fa", "Sol", "La", "Si"] as const;

/** Semitono (desde Do) de cada nota natural, en el mismo orden. */
const SEMITONO_NATURAL = [0, 2, 4, 5, 7, 9, 11];

/**
 * Notas naturales (teclas blancas) entre dos alturas, ambas incluidas: las que se leen en
 * el test de lectura (sin alteraciones: se trata de reconocer la línea o el espacio).
 *
 * @param desde Nota más grave (MIDI).
 * @param hasta Nota más aguda (MIDI).
 * @example notasNaturales(60, 72) // → [60, 62, 64, 65, 67, 69, 71, 72]
 */
export function notasNaturales(desde: number, hasta: number): number[] {
  const notas: number[] = [];
  for (let m = desde; m <= hasta; m++) if (SEMITONO_NATURAL.includes(m % 12)) notas.push(m);
  return notas;
}

/**
 * Índice (0 = Do … 6 = Si) del nombre de una nota natural.
 *
 * @param midi Nota natural.
 * @example indiceDeNombre(67) // → 4 (Sol)
 */
export function indiceDeNombre(midi: number): number {
  return SEMITONO_NATURAL.indexOf(midi % 12);
}

/**
 * Serie de notas al azar para el test de lectura, sin repetir la misma nota dos veces
 * seguidas (si no, parecería que la pantalla no cambió).
 *
 * @param r Azar.
 * @param notas Notas posibles (al menos 2).
 * @param cantidad Cuántas.
 */
export function serieDeNotas(r: Azar, notas: readonly number[], cantidad: number): number[] {
  const serie: number[] = [];
  for (let i = 0; i < cantidad; i++) {
    const posibles = notas.length > 1 ? notas.filter((n) => n !== serie[i - 1]) : notas;
    serie.push(elegir(r, posibles));
  }
  return serie;
}

// ─── Notación ABC ────────────────────────────────────────────────────────────────────

/** Letra ABC de cada semitono (las alteraciones las pone la armadura o la nota). */
const LETRA_ABC = ["C", "C", "D", "D", "E", "F", "F", "G", "G", "A", "B", "B"];

/**
 * Una nota en ABC, sin alteración (la da la armadura): Do4 = `C`, Do5 = `c`, Do6 = `c'`,
 * Si3 = `B,`.
 *
 * @param midi Altura.
 * @example letraAbc(60) // → "C"
 * @example letraAbc(84) // → "c'"
 * @example letraAbc(66) // → "F" (Fa#4 en una tonalidad con Fa#)
 */
export function letraAbc(midi: number): string {
  const octava = Math.floor(midi / 12) - 1;
  const letra = LETRA_ABC[midi % 12];
  if (octava <= 4) return letra + ",".repeat(4 - octava);
  return letra.toLowerCase() + "'".repeat(octava - 5);
}

/**
 * Una nota natural sola, en ABC, para dibujarla en el test de lectura.
 *
 * @param midi Nota natural.
 */
export function abcDeNotaSuelta(midi: number): string {
  return `X:1\nL:1/1\nK:C\n${letraAbc(midi)}|]`;
}

// ─── Primera vista ───────────────────────────────────────────────────────────────────

/** Tonalidades de las melodías: nombre ABC, tónica y escala (semitonos desde Do). */
const TONALIDADES = [
  { abc: "C", nombre: "Do mayor", escala: [0, 2, 4, 5, 7, 9, 11] },
  { abc: "G", nombre: "Sol mayor", escala: [7, 9, 11, 0, 2, 4, 6] },
  { abc: "F", nombre: "Fa mayor", escala: [5, 7, 9, 10, 0, 2, 4] },
  { abc: "D", nombre: "Re mayor", escala: [2, 4, 6, 7, 9, 11, 1] },
] as const;

/** Notas de Do4 a Do5 en Do mayor: las de la melodía cuando aún se tocan pocas notas. */
export const NOTAS_DO_MAYOR = [60, 62, 64, 65, 67, 69, 71, 72];

/** Mínimo de notas para que una melodía no sea monótona. */
const MINIMO_NOTAS = 5;

/** Opciones de una melodía de primera vista. */
export interface OpcionesMelodia {
  /** Notas que se pueden usar (MIDI), p. ej. las que ya se tocan ese día. */
  notas: readonly number[];
  /** Compases (2 a 8). */
  compases: number;
  compas: "3/4" | "4/4";
  /** Tempo (negras por minuto) que se escribe en la partitura. */
  tempo: number;
  /** ¿Puede llevar corcheas? Al principio, solo negras y blancas. */
  corcheas: boolean;
}

/** Una melodía generada. */
export interface Melodia {
  /** La partitura en ABC, lista para `Partitura`. */
  abc: string;
  /** Nombre de la tonalidad («Sol mayor»). */
  tonalidad: string;
  /** Las notas, compás a compás: altura y duración en corcheas. */
  compases: { midi: number; corcheas: number }[][];
}

/**
 * La tonalidad que más notas aprovecha (con al menos 5 y con su tónica). Si hay empate,
 * una al azar, para que no salga siempre la misma.
 *
 * @returns La tonalidad y las notas que usa, o `null` si ninguna llega a 5.
 */
function tonalidadPara(r: Azar, notas: readonly number[]) {
  const candidatas = TONALIDADES.map((t) => ({ t, usa: notas.filter((n) => (t.escala as readonly number[]).includes(n % 12)).sort((a, b) => a - b) })).filter(
    ({ t, usa }) => usa.length >= MINIMO_NOTAS && usa.some((n) => n % 12 === t.escala[0]),
  );
  if (!candidatas.length) return null;
  const mejor = Math.max(...candidatas.map((c) => c.usa.length));
  return elegir(
    r,
    candidatas.filter((c) => c.usa.length === mejor),
  );
}

/** Figuras de un compás (en corcheas): negras y blancas y, si se puede, pares de corcheas. */
function ritmoDeCompas(r: Azar, total: number, corcheas: boolean, final: boolean): number[][] {
  const figuras: number[][] = [];
  let resta = total;
  // El último compás termina en una nota larga: al menos una blanca.
  const reservar = final ? 4 : 0;
  while (resta > reservar) {
    const opciones: (readonly [number[], number])[] = [[[2], 5]];
    if (resta - reservar >= 4) opciones.push([[4], 2.5]);
    if (corcheas) opciones.push([[1, 1], 2.5]);
    const f = elegirConPeso(r, opciones);
    figuras.push(f);
    resta -= f.reduce((s, x) => s + x, 0);
  }
  if (final) figuras.push([resta]);
  return figuras;
}

/** Duración en ABC con L:1/8 (1 = corchea, 2 = negra…). */
const duracionAbc = (corcheas: number) => (corcheas === 1 ? "" : String(corcheas));

/**
 * Melodía nueva para leer a primera vista: se mueve sobre todo por grados conjuntos (la
 * nota de al lado), con algún salto pequeño, empieza en la tónica o la quinta y termina en
 * la tónica con una nota larga. Usa la tonalidad que más notas aprovecha; si las notas no
 * alcanzan (los primeros días de flauta), usa Do mayor de Do4 a Do5, que sirve para cantar.
 *
 * @param r Azar (con semilla, para poder repetirla).
 * @param o Opciones.
 * @example melodiaPrimeraVista(azar(7), { notas: [60, 62, 64, 65, 67], compases: 4, compas: "4/4", tempo: 60, corcheas: false })
 */
export function melodiaPrimeraVista(r: Azar, o: OpcionesMelodia): Melodia {
  const elegida = tonalidadPara(r, o.notas) ?? tonalidadPara(r, NOTAS_DO_MAYOR)!;
  const { t, usa } = elegida;
  const tonicas = usa.filter((n) => n % 12 === t.escala[0]);
  const quintas = usa.filter((n) => n % 12 === t.escala[4]);
  const total = o.compas === "3/4" ? 6 : 8;

  let i = usa.indexOf(elegir(r, [...tonicas, ...quintas]));
  const compases: Melodia["compases"] = [];
  let primera = true;
  for (let c = 0; c < o.compases; c++) {
    const final = c === o.compases - 1;
    const figuras = ritmoDeCompas(r, total, o.corcheas, final);
    const notas: Melodia["compases"][number] = [];
    figuras.forEach((figura, k) => {
      for (const corcheas of figura) {
        if (final && k === figuras.length - 1) {
          // La última, a la tónica más cercana.
          const destino = tonicas.reduce((a, b) => (Math.abs(b - usa[i]) < Math.abs(a - usa[i]) ? b : a));
          i = usa.indexOf(destino);
        } else if (!primera) {
          const paso = elegirConPeso(r, [
            [1, 3],
            [-1, 3],
            [2, 1.2],
            [-2, 1.2],
            [0, 0.6],
            [3, 0.2],
            [-3, 0.2],
          ] as const);
          // Si se sale de las notas, rebota hacia dentro.
          let j = i + paso;
          if (j < 0 || j >= usa.length) j = i - paso;
          i = Math.min(usa.length - 1, Math.max(0, j));
        }
        primera = false;
        notas.push({ midi: usa[i], corcheas });
      }
    });
    compases.push(notas);
  }

  // Cada figura va separada por un espacio; las corcheas de un par, juntas (así se unen con barra).
  const cuerpo = compases
    .map((notas) => {
      let texto = "";
      for (let k = 0; k < notas.length; k++) {
        const n = notas[k];
        texto += letraAbc(n.midi) + duracionAbc(n.corcheas);
        const unida = n.corcheas === 1 && notas[k + 1]?.corcheas === 1 && notas.slice(0, k + 1).filter((x) => x.corcheas === 1).length % 2 === 1;
        if (!unida) texto += " ";
      }
      return texto.trim();
    })
    .reduce((acc, compas, k) => acc + compas + (k === compases.length - 1 ? " |]" : (k + 1) % 4 === 0 ? " |\n" : " | "), "");

  return {
    abc: `X:1\nM:${o.compas}\nL:1/8\nQ:1/4=${o.tempo}\nK:${t.abc}\n${cuerpo}`,
    tonalidad: t.nombre,
    compases,
  };
}
