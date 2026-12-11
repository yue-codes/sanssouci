/**
 * @file Hacer sonar una partitura ABC con sonido de flauta, sin dibujarla (solo navegador).
 * Lo usan los ejercicios de oído (intervalos y dictado): ahí la respuesta no se puede ver
 * antes de oírla.
 *
 * Usa el sintetizador de abcjs con el `AudioContext` compartido. El sonido de flauta se
 * descarga la primera vez (unos cientos de KB) y luego queda en la caché del navegador.
 */
import { cargarAbcjs } from "@/lib/cargar-abcjs";
import { activarAudio } from "./contexto";

/** Instrumento General MIDI de la flauta (numerado desde 0). */
const PROGRAMA_FLAUTA = 73;

/** Un sonido en marcha. */
export interface Sonando {
  /** Se cumple cuando termina de sonar (o cuando se para). */
  terminado: Promise<void>;
  /** Lo corta. */
  parar(): void;
}

/**
 * Hace sonar una partitura ABC. Llámalo desde un clic (los navegadores lo exigen).
 *
 * @param abc La partitura.
 * @param tempo Negras por minuto.
 * @returns Lo que suena, para esperarlo o pararlo.
 * @throws Si el navegador no puede reproducir audio o no se pudo descargar el sonido.
 */
export async function tocarAbc(abc: string, tempo = 80): Promise<Sonando> {
  const abcjs = await cargarAbcjs();
  if (!abcjs.synth.supportsAudio()) throw new Error("Este navegador no puede reproducir audio.");
  const contexto = await activarAudio();
  // "*": abcjs lee la partitura sin dibujarla en ningún sitio.
  const [tune] = abcjs.renderAbc("*", abc);
  const synth = new abcjs.synth.CreateSynth();
  await synth.init({ audioContext: contexto, visualObj: tune, options: { program: PROGRAMA_FLAUTA, qpm: tempo } });
  const { duration } = (await synth.prime()) as { duration?: number };
  synth.start();

  let cortar = () => {};
  const terminado = new Promise<void>((resolver) => {
    const espera = window.setTimeout(resolver, ((duration ?? 2) + 0.1) * 1000);
    cortar = () => {
      clearTimeout(espera);
      resolver();
    };
  });
  return {
    terminado,
    parar() {
      synth.stop();
      cortar();
    },
  };
}
