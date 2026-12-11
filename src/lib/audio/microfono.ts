/**
 * @file Escuchar el micrófono para analizarlo en vivo (solo navegador).
 *
 * El audio nunca sale del dispositivo ni se guarda: se lee a trozos con un `AnalyserNode`
 * y se descarta. No se conecta a los altavoces (si no, se oiría a sí mismo).
 *
 * Se pide **sin** cancelación de eco, supresión de ruido ni ganancia automática: esos
 * filtros, pensados para videollamadas, recortan y deforman el sonido de un instrumento y
 * la altura que se mide.
 */

/** Un micrófono abierto. */
export interface Microfono {
  /** Muestras por segundo del audio que se lee. */
  frecuenciaMuestreo: number;
  /**
   * Copia en `destino` el audio más reciente (entre -1 y 1).
   *
   * @param destino Arreglo de `TAMANO_LECTURA` muestras, reutilizable entre lecturas.
   */
  leer(destino: Float32Array<ArrayBuffer>): void;
  /** Suelta el micrófono (se apaga el indicador del navegador). */
  cerrar(): void;
}

/** Muestras por lectura: unos 43 ms a 48 kHz, suficiente para notas de 60 Hz hacia arriba. */
export const TAMANO_LECTURA = 2048;

/** Por qué no se pudo abrir el micrófono, en palabras para la persona. */
export class ErrorMicrofono extends Error {}

/**
 * Pide permiso y abre el micrófono. Llámalo desde un clic (los navegadores lo exigen).
 *
 * @param contexto El `AudioContext` compartido, ya activo.
 * @returns El micrófono listo para leer.
 * @throws {ErrorMicrofono} Si no hay permiso, no hay micrófono o el navegador no lo deja.
 */
export async function abrirMicrofono(contexto: AudioContext): Promise<Microfono> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new ErrorMicrofono("Este navegador no deja usar el micrófono aquí. Prueba con Chrome, Firefox o Safari actualizados.");
  }
  let flujo: MediaStream;
  try {
    flujo = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
  } catch (e) {
    const nombre = e instanceof DOMException ? e.name : "";
    if (nombre === "NotAllowedError" || nombre === "SecurityError") {
      throw new ErrorMicrofono("No hay permiso para usar el micrófono. Actívalo en el candado de la barra de direcciones y vuelve a pulsar «Empezar».");
    }
    if (nombre === "NotFoundError") throw new ErrorMicrofono("No se encontró ningún micrófono.");
    throw new ErrorMicrofono("No se pudo abrir el micrófono. ¿Lo está usando otra aplicación?");
  }

  const fuente = contexto.createMediaStreamSource(flujo);
  const analizador = contexto.createAnalyser();
  analizador.fftSize = TAMANO_LECTURA;
  fuente.connect(analizador);

  return {
    frecuenciaMuestreo: contexto.sampleRate,
    leer: (destino) => analizador.getFloatTimeDomainData(destino),
    cerrar() {
      fuente.disconnect();
      for (const pista of flujo.getTracks()) pista.stop();
    },
  };
}
