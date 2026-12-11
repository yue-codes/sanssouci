/**
 * @file Grabar audio o video con MediaRecorder (solo navegador). Lo usa la isla `Grabadora`.
 *
 * Dos pasos separados a propósito:
 * 1. `abrirEntrada` pide el micrófono (y la cámara) y deja ver la imagen y el nivel **antes**
 *    de grabar: así se encuadra y se comprueba que el sonido no sature.
 * 2. `empezarGrabacion` graba lo que ya está abierto y, al parar, devuelve el archivo.
 *
 * El micrófono se pide **sin** cancelación de eco, supresión de ruido ni ganancia automática:
 * la supresión de ruido toma una nota larga por un zumbido y la va apagando, y la ganancia
 * automática esconde los cambios de volumen, que es justo lo que se quiere oír.
 */
import { formatoDeGrabacion, type ModoToma } from "@/lib/tomas";

/** Por qué no se pudo grabar, en palabras para la persona. */
export class ErrorGrabadora extends Error {}

/** Micrófono (y cámara) abiertos, listos para grabar. */
export interface Entrada {
  /** El flujo, para enseñar la imagen en un `<video>`. */
  flujo: MediaStream;
  /** Nivel de pico del audio más reciente (0 a 1). Llamar en cada cuadro. */
  nivel(): number;
  /** Suelta el micrófono y la cámara (se apagan sus indicadores). */
  cerrar(): void;
}

/** ¿Puede grabar este navegador? */
export function puedeGrabar(): boolean {
  return typeof window !== "undefined" && "MediaRecorder" in window && !!navigator.mediaDevices?.getUserMedia;
}

/**
 * Pide permiso y abre el micrófono (y la cámara frontal en modo video). Llámalo desde un clic.
 *
 * @param modo Audio o video.
 * @param contexto El `AudioContext` compartido, ya activo (para medir el nivel).
 * @throws {ErrorGrabadora} Si no hay permiso, no hay dispositivo o el navegador no deja.
 */
export async function abrirEntrada(modo: ModoToma, contexto: AudioContext): Promise<Entrada> {
  if (!puedeGrabar()) {
    throw new ErrorGrabadora("Este navegador no puede grabar. Prueba con Chrome, Firefox o Safari actualizados.");
  }
  let flujo: MediaStream;
  try {
    flujo = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      video: modo === "video" ? { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } } : false,
    });
  } catch (e) {
    const nombre = e instanceof DOMException ? e.name : "";
    const que = modo === "video" ? "la cámara y el micrófono" : "el micrófono";
    if (nombre === "NotAllowedError" || nombre === "SecurityError") {
      throw new ErrorGrabadora(`No hay permiso para usar ${que}. Actívalo en el candado de la barra de direcciones y vuelve a intentarlo.`);
    }
    if (nombre === "NotFoundError") throw new ErrorGrabadora(modo === "video" ? "No se encontró cámara o micrófono." : "No se encontró ningún micrófono.");
    throw new ErrorGrabadora(`No se pudo abrir ${que}. ¿Lo está usando otra aplicación?`);
  }

  // El nivel se mide aparte (no altera lo que se graba) y no va a los altavoces.
  const fuente = contexto.createMediaStreamSource(flujo);
  const analizador = contexto.createAnalyser();
  analizador.fftSize = 1024;
  fuente.connect(analizador);
  const muestras = new Float32Array(analizador.fftSize);

  return {
    flujo,
    nivel() {
      analizador.getFloatTimeDomainData(muestras);
      let pico = 0;
      for (const m of muestras) pico = Math.max(pico, Math.abs(m));
      return pico;
    },
    cerrar() {
      fuente.disconnect();
      for (const pista of flujo.getTracks()) pista.stop();
    },
  };
}

/** Una grabación en curso. */
export interface Grabacion {
  /** Formato real del archivo. */
  tipo: string;
  /** Bytes grabados hasta ahora (crece cada segundo). */
  bytes(): number;
  /** Para y devuelve el archivo. */
  parar(): Promise<Blob>;
}

/**
 * Empieza a grabar lo que llega por la entrada.
 *
 * @param entrada Lo que devolvió `abrirEntrada`.
 * @param modo Audio o video (decide el formato).
 */
export function empezarGrabacion(entrada: Entrada, modo: ModoToma): Grabacion {
  const formato = formatoDeGrabacion(modo, (t) => MediaRecorder.isTypeSupported(t));
  // En audio solo se graba la pista de audio, aunque el flujo traiga otra cosa.
  const flujo = modo === "audio" ? new MediaStream(entrada.flujo.getAudioTracks()) : entrada.flujo;
  const grabador = new MediaRecorder(flujo, {
    ...(formato ? { mimeType: formato } : {}),
    audioBitsPerSecond: 128_000,
    ...(modo === "video" ? { videoBitsPerSecond: 2_500_000 } : {}),
  });
  const trozos: Blob[] = [];
  let bytes = 0;
  grabador.ondataavailable = (e) => {
    if (e.data.size) {
      trozos.push(e.data);
      bytes += e.data.size;
    }
  };
  // Trozos de 1 s: el tamaño se ve crecer y, si algo falla, no se pierde todo de golpe.
  grabador.start(1000);

  return {
    tipo: grabador.mimeType || formato || (modo === "video" ? "video/webm" : "audio/webm"),
    bytes: () => bytes,
    parar: () =>
      new Promise((resolver) => {
        grabador.onstop = () => resolver(new Blob(trozos, { type: grabador.mimeType || formato || undefined }));
        if (grabador.state === "inactive") grabador.onstop(new Event("stop"));
        else grabador.stop();
      }),
  };
}
