/**
 * @file Un solo `AudioContext` para toda la página (solo navegador).
 *
 * El metrónomo, el afinador, la grabadora y las partituras (abcjs) comparten este reloj de
 * audio: así no compiten entre ellos y el sonido sale sincronizado. Los navegadores solo
 * dejan sonar audio después de un gesto de la persona (un clic), por eso se crea y se
 * activa al pulsar un botón, nunca al cargar la página.
 */

let contexto: AudioContext | undefined;

/**
 * El `AudioContext` compartido (lo crea la primera vez).
 *
 * @returns El contexto, que puede estar suspendido si aún no hubo un clic.
 */
export function contextoDeAudio(): AudioContext {
  contexto ??= new AudioContext({ latencyHint: "interactive" });
  return contexto;
}

/**
 * El `AudioContext` compartido, listo para sonar. Llámalo desde un clic.
 *
 * @returns El contexto ya activo.
 */
export async function activarAudio(): Promise<AudioContext> {
  const c = contextoDeAudio();
  if (c.state === "suspended") await c.resume();
  return c;
}
