/**
 * @file Glosario de los métodos de práctica que nombran los bloques del plan («Trozos»,
 * «Regla de 3»…). Un bloque los nombra entre comillas latinas y la web explica cada uno
 * debajo del bloque, así que el texto del plan no tiene que repetir la explicación cada día.
 *
 * Sin imports a propósito: lo usan la isla `MisionDelDia` y `scripts/verificar-datos.mjs`
 * (Node lee este archivo TypeScript tal cual).
 */

/** Un método de práctica con su explicación corta. */
export interface Metodo {
  /** Nombre tal como aparece en los bloques, entre «». */
  nombre: string;
  /** Qué hacer, en dos o tres frases para alguien que lo lee por primera vez. */
  explicacion: string;
}

/** Todos los métodos que pueden nombrar los bloques. */
export const METODOS: readonly Metodo[] = [
  {
    nombre: "Cantar antes de tocar",
    explicacion: "Canta la frase en voz alta diciendo el nombre de cada nota (Sol, La, Si…), con el ritmo de la partitura. Si no la puedes cantar, todavía no la tienes en la cabeza: repítela cantada antes de tocarla.",
  },
  {
    nombre: "Dedos sin aire",
    explicacion: "Pon la flauta en posición y mueve los dedos como si tocaras, sin soplar, mientras cantas las notas. Los dedos aprenden el camino sin cansar el labio.",
  },
  {
    nombre: "Trozos",
    explicacion: "No toques la pieza entera: toma solo 2 compases y repítelos hasta que salgan bien 3 veces. Luego los 2 siguientes. Cuando dos trozos salen, únelos y tócalos seguidos.",
  },
  {
    nombre: "Regla de 3",
    explicacion: "Pon el metrónomo al tempo que dice el bloque. Si tocas el trozo 3 veces seguidas sin errores, sube el metrónomo 4 bpm. Si fallas, bájalo 4. Al terminar, apunta en el cuaderno a qué tempo llegaste.",
  },
  {
    nombre: "Desde el final",
    explicacion: "Aprende primero la última frase. Después la penúltima y únela con la última, y así hacia atrás. El final queda más ensayado y llegas a él con seguridad.",
  },
  {
    nombre: "Toma del día",
    explicacion: "Graba 1 minuto con la grabadora del bloque, sin repetir hasta que salga perfecto. No la escuches hoy: escúchala mañana, con oído fresco, y apunta una cosa que mejorar.",
  },
  {
    nombre: "Melodía lenta de sonido",
    explicacion: "Toca una pieza que ya sabes, muy despacio, sin pensar en los dedos. Solo escucha el sonido: que cada nota empiece limpia, suene redonda y no se apague antes de tiempo.",
  },
  {
    nombre: "Notas largas descendentes",
    explicacion: "Toca una nota 4 segundos, respira y toca la de abajo. Escucha la primera y trata de que la siguiente tenga el mismo color de sonido (igual de clara, igual de llena). Es el ejercicio de sonido de Trevor Wye.",
  },
  {
    nombre: "Crescendo y diminuendo",
    explicacion: "En una sola nota, empieza suave (piano), crece poco a poco hasta medio fuerte (mezzoforte) y vuelve a suave, unos 6 segundos en total. Con el afinador a la vista: la aguja no debe subir al crecer ni bajar al apagarse.",
  },
  {
    nombre: "Afinador ciego",
    explicacion: "Tapa el afinador (o voltea el teléfono). Toca la nota 4 segundos y di en voz alta si crees que estás alto, bajo o bien. Después mira el afinador y comprueba. Entrena tu oído, no tus ojos.",
  },
  {
    nombre: "Afinar con el aire",
    explicacion: "Sin mover los dedos ni apretar los labios, gira un poco la flauta (o baja la barbilla) para mandar el aire más hacia dentro del agujero: la nota baja. Más hacia fuera: la nota sube. Míralo en el afinador.",
  },
  {
    nombre: "Saltos de octava",
    explicacion: "Toca la nota grave, y sin cambiar los dedos sube a la misma nota una octava más arriba: aire más rápido y labios un poco más adelante y más cerrados. Nunca soples más fuerte: si sale la grave otra vez, achica la abertura de los labios.",
  },
  {
    nombre: "Lectura tocando",
    explicacion: "Toca en la flauta una melodía que nunca has visto, a un tempo lento y sin pararte aunque falles. La meta no es que salga perfecta: es mantener el pulso y seguir leyendo.",
  },
  {
    nombre: "Repertorio vivo",
    explicacion: "Toca completas piezas que ya sabes, sin pararte aunque falles una nota. Sirve para no olvidarlas y para aprender a seguir adelante cuando algo sale mal.",
  },
  {
    nombre: "Transcripción en curso",
    explicacion: "Una melodía que sacas de oído poco a poco, 4 compases por semana. Escucha un trozo varias veces, cántalo, busca las notas en la guitarra y escríbelas (en el cuaderno o en el editor de la web).",
  },
];

/** Quita acentos y pasa a minúsculas, para comparar nombres sin fallar por una tilde. */
const normalizar = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/**
 * Los métodos que nombra un texto, entre comillas latinas («Trozos»), en el orden del glosario.
 * @param textos - Textos del bloque (actividad y pasos).
 * @returns Los métodos citados, sin repetir.
 * @example metodosCitados(["Usa «Trozos» y la «Regla de 3»."]) // [Trozos, Regla de 3]
 */
export function metodosCitados(textos: readonly string[]): Metodo[] {
  const citas = new Set(textos.flatMap((t) => [...t.matchAll(/«([^»]+)»/g)].map((m) => normalizar(m[1]))));
  return METODOS.filter((m) => citas.has(normalizar(m.nombre)));
}
