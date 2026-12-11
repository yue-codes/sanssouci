/**
 * @file Afinación: qué nota suena y cuántos cents se desvía (fase 9, paso 9c).
 *
 * Lógica pura, sin imports: la usa la isla `Afinador` en el navegador y `pnpm probar` con
 * Node (allí se le pasa una onda generada y se comprueba la nota que devuelve).
 *
 * Para detectar la altura se usa **YIN** (de Cheveigné y Kawahara, 2002). Por qué YIN y no
 * buscar el pico de la FFT: en la flauta, sobre todo en el registro grave, el segundo
 * armónico puede sonar más fuerte que la fundamental, y el pico de la FFT diría la octava
 * de arriba. YIN compara la onda consigo misma desplazada y busca el primer desplazamiento
 * en que se repite, que es el periodo de la fundamental.
 */

/** Una lectura del micrófono: frecuencia y qué tan clara es la nota (0 a 1). */
export interface Altura {
  /** Frecuencia fundamental en Hz. */
  hz: number;
  /** 1 = periodo perfecto; cerca de 0 = ruido. */
  claridad: number;
}

/** Ajustes de `detectarAltura`. */
export interface OpcionesAltura {
  /** Frecuencia más grave que se busca (Hz). Por defecto, 60 (cabe la guitarra). */
  minima?: number;
  /** Frecuencia más aguda que se busca (Hz). Por defecto, 2600 (por encima del Do7 de la flauta). */
  maxima?: number;
  /** Umbral de YIN: más bajo = más exigente. Por defecto, 0.12. */
  umbral?: number;
  /** Volumen mínimo (RMS) para considerar que hay sonido. Por defecto, 0.01. */
  silencio?: number;
}

/**
 * Volumen de un trozo de audio (raíz de la media de los cuadrados).
 *
 * @param muestras Audio entre -1 y 1.
 * @example volumen(new Float32Array([0.5, -0.5])) // → 0.5
 */
export function volumen(muestras: ArrayLike<number>): number {
  let suma = 0;
  for (let i = 0; i < muestras.length; i++) suma += muestras[i] * muestras[i];
  return Math.sqrt(suma / Math.max(1, muestras.length));
}

/**
 * Frecuencia fundamental de un trozo de audio, con el algoritmo YIN.
 *
 * @param muestras Audio entre -1 y 1. 2048 muestras (unos 43 ms a 48 kHz) bastan para la flauta.
 * @param frecuenciaMuestreo Muestras por segundo (`AudioContext.sampleRate`).
 * @param opciones Rango de búsqueda, umbral y volumen mínimo.
 * @returns La altura, o `null` si hay silencio o no hay una nota clara (ruido, soplido sin nota).
 * @example detectarAltura(ondaDe440Hz, 48000) // → { hz: ≈440, claridad: ≈1 }
 */
export function detectarAltura(muestras: ArrayLike<number>, frecuenciaMuestreo: number, opciones: OpcionesAltura = {}): Altura | null {
  const { minima = 60, maxima = 2600, umbral = 0.12, silencio = 0.01 } = opciones;
  if (volumen(muestras) < silencio) return null;

  const tauMin = Math.max(2, Math.floor(frecuenciaMuestreo / maxima));
  const tauMax = Math.min(Math.floor(muestras.length / 2), Math.ceil(frecuenciaMuestreo / minima));
  const ventana = muestras.length - tauMax;
  if (tauMax <= tauMin || ventana <= 0) return null;

  // 1 y 2. Diferencia de la onda consigo misma desplazada `tau` muestras.
  const d = new Float64Array(tauMax + 1);
  for (let tau = 1; tau <= tauMax; tau++) {
    let suma = 0;
    for (let j = 0; j < ventana; j++) {
      const dif = muestras[j] - muestras[j + tau];
      suma += dif * dif;
    }
    d[tau] = suma;
  }

  // 3. Diferencia normalizada por la media acumulada: evita que tau pequeños ganen siempre.
  const dn = new Float64Array(tauMax + 1);
  dn[0] = 1;
  let acumulada = 0;
  for (let tau = 1; tau <= tauMax; tau++) {
    acumulada += d[tau];
    dn[tau] = acumulada === 0 ? 1 : (d[tau] * tau) / acumulada;
  }

  // 4. El primer tau bajo el umbral, bajando hasta su mínimo local: es el periodo.
  let tau = -1;
  for (let t = tauMin; t <= tauMax; t++) {
    if (dn[t] < umbral) {
      while (t + 1 <= tauMax && dn[t + 1] < dn[t]) t++;
      tau = t;
      break;
    }
  }
  if (tau === -1) return null;

  // 5. Interpolación parabólica: afina el periodo entre dos muestras (si no, a 2 kHz el error
  // pasaría de 10 cents).
  let periodo = tau;
  if (tau > 1 && tau < tauMax) {
    const [a, b, c] = [dn[tau - 1], dn[tau], dn[tau + 1]];
    const denominador = a + c - 2 * b;
    if (denominador !== 0) periodo = tau + (a - c) / (2 * denominador);
  }

  return { hz: frecuenciaMuestreo / periodo, claridad: Math.max(0, Math.min(1, 1 - dn[tau])) };
}

/**
 * Nota temperada más cercana a una frecuencia y su desvío en cents (100 cents = un semitono).
 *
 * @param hz Frecuencia.
 * @param la4 Frecuencia del La4 de referencia. Por defecto, 440.
 * @returns Número MIDI (Do4 = 60, La4 = 69) y cents (positivos = alto, negativos = bajo).
 * @example notaDeFrecuencia(440) // → { midi: 69, cents: 0 }
 * @example notaDeFrecuencia(445) // → { midi: 69, cents: ≈20 }
 */
export function notaDeFrecuencia(hz: number, la4 = 440): { midi: number; cents: number } {
  const exacta = 69 + 12 * Math.log2(hz / la4);
  const midi = Math.round(exacta);
  return { midi, cents: (exacta - midi) * 100 };
}

/**
 * Frecuencia de una nota temperada.
 *
 * @param midi Número MIDI.
 * @param la4 Frecuencia del La4 de referencia. Por defecto, 440.
 * @example frecuenciaDeNota(60) // → ≈261.63 (Do4)
 */
export function frecuenciaDeNota(midi: number, la4 = 440): number {
  return la4 * 2 ** ((midi - 69) / 12);
}

/** Límites del La4 de referencia (Hz). Las orquestas usan de 440 a 443; el barroco, 415. */
export const LA4_MINIMO = 415;
export const LA4_MAXIMO = 466;

/** Veredicto de una nota: alta, baja o bien. */
export type Juicio = "alto" | "bajo" | "bien";

/**
 * Si una nota está alta, baja o bien, según la tolerancia.
 *
 * @param cents Desvío de la nota.
 * @param tolerancia Cents de margen a cada lado.
 * @example juicioDeCents(12, 10) // → "alto"
 * @example juicioDeCents(-4, 10) // → "bien"
 */
export function juicioDeCents(cents: number, tolerancia: number): Juicio {
  return cents > tolerancia ? "alto" : cents < -tolerancia ? "bajo" : "bien";
}

/**
 * La mediana: el valor del medio. Mejor que la media para suavizar lecturas, porque un
 * salto suelto (un armónico, un golpe de lengua) no la arrastra.
 *
 * @param valores Números (no se modifican).
 * @returns La mediana, o `NaN` si no hay valores.
 * @example mediana([1, 9, 2]) // → 2
 */
export function mediana(valores: readonly number[]): number {
  if (valores.length === 0) return Number.NaN;
  const orden = [...valores].sort((a, b) => a - b);
  const medio = orden.length >> 1;
  return orden.length % 2 ? orden[medio] : (orden[medio - 1] + orden[medio]) / 2;
}

/** Seguimiento de una nota larga (modo «notas largas»). */
export interface NotaLarga {
  /** Nota que se está sosteniendo, o `null` si no hay ninguna dentro de la tolerancia. */
  midi: number | null;
  /** Desde cuándo se sostiene (segundos). */
  desde: number;
  /** Última vez que la lectura estuvo dentro de la tolerancia (segundos). */
  ultima: number;
}

/** Ninguna nota en curso. */
export const SIN_NOTA_LARGA: NotaLarga = { midi: null, desde: 0, ultima: 0 };

/**
 * Avanza el seguimiento de una nota larga con una lectura nueva.
 *
 * La nota cuenta mientras sea la misma y no se salga de ±`tolerancia` cents. Un fallo de
 * menos de `gracia` segundos (una lectura perdida, un ruido) no la corta; uno más largo, sí,
 * y el tiempo vuelve a cero.
 *
 * @param estado Seguimiento anterior.
 * @param lectura Nota y cents de ahora, o `null` si no hay nota.
 * @param ahora Tiempo actual (segundos).
 * @param tolerancia Cents de margen a cada lado.
 * @param gracia Segundos fuera que se perdonan. Por defecto, 0.25.
 * @returns El seguimiento nuevo. Los segundos sostenidos son `ultima - desde`.
 */
export function seguirNotaLarga(estado: NotaLarga, lectura: { midi: number; cents: number } | null, ahora: number, tolerancia: number, gracia = 0.25): NotaLarga {
  const dentro = lectura !== null && Math.abs(lectura.cents) <= tolerancia;
  if (dentro && lectura.midi === estado.midi) return { ...estado, ultima: ahora };
  if (estado.midi !== null && ahora - estado.ultima <= gracia) return estado;
  return dentro ? { midi: lectura.midi, desde: ahora, ultima: ahora } : SIN_NOTA_LARGA;
}

/**
 * Segundos que lleva sostenida la nota larga.
 *
 * @param estado Seguimiento actual.
 */
export function segundosSostenidos(estado: NotaLarga): number {
  return estado.midi === null ? 0 : estado.ultima - estado.desde;
}
