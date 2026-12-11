/**
 * @file Mantener la pantalla encendida mientras una herramienta trabaja (solo navegador).
 *
 * Con el teléfono en el atril, la pantalla se apagaría a mitad del metrónomo. La Screen Wake
 * Lock API lo evita mientras la página está visible. Si el navegador no la tiene, no pasa
 * nada: la herramienta funciona igual.
 */

/**
 * Pide que la pantalla no se apague.
 *
 * @returns Función para soltarla (llámala al parar). Si no se pudo, una función vacía.
 */
export async function mantenerPantallaEncendida(): Promise<() => void> {
  if (!("wakeLock" in navigator)) return () => {};
  try {
    const bloqueo = await navigator.wakeLock.request("screen");
    return () => void bloqueo.release().catch(() => {});
  } catch {
    // Puede fallar si la página no está visible o por ahorro de batería: no es grave.
    return () => {};
  }
}
