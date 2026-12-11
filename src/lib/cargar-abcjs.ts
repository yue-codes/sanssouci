/**
 * @file Cargar abcjs (la librería que dibuja y toca las partituras ABC) una sola vez y solo
 * cuando hace falta (solo navegador). La usan `Partitura` y las herramientas de lectura.
 *
 * abcjs pesa: con `import()` se descarga al abrir algo que la necesita, no con cada página,
 * y la promesa se guarda para que dos componentes de la misma página no la pidan dos veces.
 */

/** El módulo de abcjs. */
export type Abcjs = typeof import("abcjs");

let promesa: Promise<Abcjs> | undefined;

/**
 * abcjs, ya descargada.
 *
 * @returns El módulo (con `renderAbc`, `synth`…).
 */
export function cargarAbcjs(): Promise<Abcjs> {
  // abcjs es CommonJS: según el empaquetador, las funciones llegan en `default` o sueltas.
  promesa ??= import("abcjs").then((m) => ((m as { default?: Abcjs }).default ?? m) as Abcjs);
  return promesa;
}
