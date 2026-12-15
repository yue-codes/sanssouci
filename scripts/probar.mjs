/**
 * @file Pruebas automáticas de la lógica pura (fase 9). Uso: pnpm probar
 *
 * Sin librería de tests: `node:test` y `node:assert` vienen con Node. Cada prueba dice qué
 * comprueba; si una falla, Node enseña cuál y por qué. Se prueban las funciones con casos
 * traicioneros (anacrusa, repeticiones, saltos de línea) y con todas las piezas reales.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { compasesDeAbc, extraerCompases, tonalidadTranspuesta } from "../src/lib/abc.ts";
import { CALENDARIO_NOTAS, diaEnQueCabe, midiDeNota, nombreDeNota, notasDeAbc, notasHastaDia, rangoDeAbc } from "../src/lib/notas.ts";
import { SEMITONOS_INTERVALO, abcDeNegras, azar, intervaloAleatorio, letraAbc, melodiaPrimeraVista, notaAbcExplicita, notasNaturales, serieDeNotas } from "../src/lib/ejercicios.ts";
import { LLAVES, describirDigitacion, digitacionDe } from "../src/lib/digitaciones.ts";
import { PLANTILLA_ABC, TECLAS_FIGURAS, TECLAS_NOTAS, archivoDeBorrador, insertarEn, tituloDeBorrador } from "../src/lib/borradores.ts";
import { LOGROS_AUTOMATICOS, SESIONES_NOVENTA_DIAS, cambiosDeLogrosAutomaticos, logrosAutomaticosCumplidos } from "../src/lib/logros-automaticos.ts";
import { DIAS_DEL_PLAN, esDiaDeDescanso, semanaDelDia } from "../src/lib/plan.ts";
import { cuandoSeGrabo, extensionDeTipo, formatoDeGrabacion, nombreDeArchivo, tamanoLegible, tomaDelDia, tomasSinEscuchar } from "../src/lib/tomas.ts";
import { SIN_NOTA_LARGA, detectarAltura, frecuenciaDeNota, juicioDeCents, notaDeFrecuencia, segundosSostenidos, seguirNotaLarga } from "../src/lib/afinacion.ts";

const abcjs = createRequire(import.meta.url)("abcjs");
const leer = (n) => JSON.parse(readFileSync(new URL(`../src/data/${n}.json`, import.meta.url), "utf8"));
const piezas = [...leer("melodias"), ...leer("partituras")];

test("compasesDeAbc cuenta los compases y salta las líneas que no son música", () => {
  const abc = "X:1\nM:4/4\nK:G\nG2 A2 | B4 |\nw: la la la\n| c4 | d4 |]";
  assert.deepEqual(compasesDeAbc(abc).map((c) => abc.slice(c.inicio, c.fin)), ["G2 A2", "B4", "c4", "d4"]);
});

test("con anacrusa, el primer compás es el 0", () => {
  const abc = "X:1\nK:G\nBB | d4 BB | G4 |]";
  assert.deepEqual(compasesDeAbc(abc, true).map((c) => c.numero), [0, 1, 2]);
});

test("extraerCompases saca un trozo y quita las repeticiones", () => {
  const abc = "X:1\nK:G\n|: G G G A | B2 A2 | G B A A | G4 :|";
  assert.equal(extraerCompases(abc, 2, 3)?.abc, "X:1\nK:G\nB2 A2 | G B A A |]");
  assert.equal(extraerCompases(abc, 5, 6), null);
  assert.equal(extraerCompases(abc, 3, 2), null);
});

test("cada carácter del trozo apunta al mismo carácter de la partitura original", () => {
  for (const p of piezas) {
    const n = compasesDeAbc(p.abc).length;
    const t = extraerCompases(p.abc, 2, Math.min(n, 4));
    assert.ok(t, p.id);
    for (let i = 0; i < t.abc.length; i++) {
      const o = t.original(i);
      if (o !== undefined) assert.equal(p.abc[o], t.abc[i], `${p.id}, carácter ${i}`);
    }
  }
});

test("el trozo con todos los compases tiene las mismas notas que la pieza, y abcjs lo lee sin avisos", () => {
  for (const p of piezas) {
    const n = compasesDeAbc(p.abc).length;
    const t = extraerCompases(p.abc, 1, n);
    assert.ok(t, p.id);
    assert.deepEqual(notasDeAbc(t.abc), notasDeAbc(p.abc), p.id);
    const [tune] = abcjs.parseOnly(t.abc);
    assert.equal(tune.warnings?.length ?? 0, 0, `${p.id}: ${tune.warnings?.join(" ")}`);
  }
});

test("tonalidadTranspuesta nombra la tonalidad nueva", () => {
  assert.equal(tonalidadTranspuesta("X:1\nK:G\nG", 2), "La mayor");
  assert.equal(tonalidadTranspuesta("X:1\nK:Cm\nC", -8), "Mi menor");
  assert.equal(tonalidadTranspuesta("X:1\nK:F\nF", 7), "Do mayor");
  assert.equal(tonalidadTranspuesta("X:1\nK:Edor\nE", -2), "Re dórico");
  assert.equal(tonalidadTranspuesta("X:1\nK:G\nG", -4), "Mi♭ mayor");
});

test("el transporte mueve el rango y el día en que cabe la pieza", () => {
  const abc = "X:1\nK:G\nG A B c d";
  assert.deepEqual(rangoDeAbc(abc, 2), { grave: "La4", aguda: "Mi5" });
  assert.equal(diaEnQueCabe(abc).dia, 15);
  assert.equal(diaEnQueCabe(abc, 2).dia, 38);
  assert.deepEqual(diaEnQueCabe(abc, -12).fuera, ["Sol3", "La3", "Si3", "Do4"]);
});

// ── Afinador (paso 9c) ──────────────────────────────────────────────────────────────────

/** Onda de prueba: armónicos `[amplitud, ...]` de `hz`, 2048 muestras, con fase aleatoria fija. */
function onda(hz, armonicos = [1], muestreo = 48000, n = 2048) {
  const m = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    armonicos.forEach((a, k) => (m[i] += 0.3 * a * Math.sin((2 * Math.PI * hz * (k + 1) * i) / muestreo + k)));
  }
  return m;
}

test("detectarAltura: una onda de 440 Hz es La4 (±2 cents), a 48 y a 44,1 kHz", () => {
  for (const muestreo of [48000, 44100]) {
    const a = detectarAltura(onda(440, [1], muestreo), muestreo);
    assert.ok(a, `sin lectura a ${muestreo}`);
    const { midi, cents } = notaDeFrecuencia(a.hz);
    assert.equal(midi, 69);
    assert.ok(Math.abs(cents) <= 2, `${cents.toFixed(2)} cents a ${muestreo}`);
  }
});

test("detectarAltura no salta de octava aunque el segundo armónico suene más fuerte (flauta grave)", () => {
  // Re4 de flauta: el armónico 2 más fuerte que la fundamental.
  const a = detectarAltura(onda(frecuenciaDeNota(62), [0.6, 1, 0.4, 0.2]), 48000);
  assert.ok(a);
  assert.equal(notaDeFrecuencia(a.hz).midi, 62);
});

test("detectarAltura acierta en todo el rango de la flauta (Do4 a Do7) y con La4 = 442", () => {
  for (let midi = 60; midi <= 96; midi++) {
    const a = detectarAltura(onda(frecuenciaDeNota(midi, 442), [1, 0.5, 0.25]), 48000);
    assert.ok(a, `sin lectura en ${midi}`);
    const n = notaDeFrecuencia(a.hz, 442);
    assert.equal(n.midi, midi);
    assert.ok(Math.abs(n.cents) <= 3, `${midi}: ${n.cents.toFixed(2)} cents`);
  }
});

test("detectarAltura no inventa nota con silencio ni con ruido", () => {
  assert.equal(detectarAltura(new Float32Array(2048), 48000), null);
  let semilla = 7;
  const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647) * 2 - 1;
  assert.equal(detectarAltura(Float32Array.from({ length: 2048 }, () => 0.3 * azar()), 48000), null);
});

test("notaDeFrecuencia da la nota más cercana y los cents con signo", () => {
  assert.deepEqual(notaDeFrecuencia(440), { midi: 69, cents: 0 });
  const alta = notaDeFrecuencia(445);
  assert.equal(alta.midi, 69);
  assert.ok(Math.abs(alta.cents - 19.56) < 0.1);
  assert.equal(notaDeFrecuencia(frecuenciaDeNota(60) * 0.995).midi, 60);
  assert.equal(juicioDeCents(12, 10), "alto");
  assert.equal(juicioDeCents(-12, 10), "bajo");
  assert.equal(juicioDeCents(10, 10), "bien");
});

test("seguirNotaLarga perdona fallos cortos y corta los largos o el cambio de nota", () => {
  const bien = { midi: 62, cents: 5 };
  let e = SIN_NOTA_LARGA;
  for (let t = 0; t <= 3; t += 0.05) e = seguirNotaLarga(e, bien, t, 15);
  assert.ok(Math.abs(segundosSostenidos(e) - 3) < 0.06);
  e = seguirNotaLarga(e, null, 3.1, 15); // una lectura perdida: se perdona
  e = seguirNotaLarga(e, bien, 3.2, 15);
  assert.ok(segundosSostenidos(e) > 3.1);
  e = seguirNotaLarga(e, { midi: 62, cents: 30 }, 3.6, 15); // fuera de tolerancia más de 0,25 s
  assert.equal(seguirNotaLarga(e, { midi: 62, cents: 30 }, 3.7, 15).midi, null);
  e = seguirNotaLarga(SIN_NOTA_LARGA, bien, 0, 15);
  e = seguirNotaLarga(e, { midi: 64, cents: 0 }, 1, 15); // otra nota: empieza de nuevo
  assert.equal(e.midi, 64);
  assert.equal(segundosSostenidos(e), 0);
});

// ─── Tomas de la grabadora (9d) ─────────────────────────────────────────────────────

const enFecha = (a, m, d, h = 21) => new Date(a, m - 1, d, h).getTime();

test("formatoDeGrabacion elige el primero que admite el navegador", () => {
  assert.equal(formatoDeGrabacion("audio", () => true), "audio/webm;codecs=opus");
  // Safari: solo MP4.
  assert.equal(formatoDeGrabacion("audio", (t) => t.startsWith("audio/mp4")), "audio/mp4");
  assert.equal(formatoDeGrabacion("video", (t) => t === "video/webm;codecs=vp8,opus"), "video/webm;codecs=vp8,opus");
  assert.equal(formatoDeGrabacion("video", () => false), null);
});

test("cada formato descarga con su extensión", () => {
  assert.equal(extensionDeTipo("audio/webm;codecs=opus"), "webm");
  assert.equal(extensionDeTipo("audio/mp4"), "m4a");
  assert.equal(extensionDeTipo("video/mp4;codecs=avc1"), "mp4");
  assert.equal(extensionDeTipo("audio/ogg;codecs=opus"), "ogg");
});

test("nombreDeArchivo lleva fecha, día y etiqueta sin caracteres prohibidos", () => {
  const creada = enFecha(2027, 1, 20);
  assert.equal(nombreDeArchivo({ etiqueta: "Toma: Wellerman / completa", creada, dia: 41, tipo: "audio/webm" }), "2027-01-20 dia 41 Toma Wellerman completa.webm");
  assert.equal(nombreDeArchivo({ etiqueta: "  ", creada, tipo: "video/mp4" }), "2027-01-20 Toma.mp4");
});

test("tamanoLegible", () => {
  assert.equal(tamanoLegible(500), "1 KB");
  assert.equal(tamanoLegible(850 * 1024), "850 KB");
  assert.equal(tamanoLegible(13_000_000), "12.4 MB");
});

test("tomasSinEscuchar: solo las de antes de hoy, de la más reciente a la más vieja", () => {
  const ahora = enFecha(2026, 12, 24, 20);
  const tomas = [
    { id: "hoy", escuchada: false, creada: enFecha(2026, 12, 24, 8) },
    { id: "ayer", escuchada: false, creada: enFecha(2026, 12, 23, 21) },
    { id: "antier-oida", escuchada: true, creada: enFecha(2026, 12, 22) },
    { id: "vieja", escuchada: false, creada: enFecha(2026, 12, 10) },
  ];
  assert.deepEqual(tomasSinEscuchar(tomas, ahora).map((t) => t.id), ["ayer", "vieja"]);
  // Grabada a las 23:59 y mirada a las 0:01: ya es «ayer».
  assert.equal(tomasSinEscuchar([{ escuchada: false, creada: enFecha(2026, 12, 23, 23) }], enFecha(2026, 12, 24, 0)).length, 1);
});

test("cuandoSeGrabo", () => {
  const ahora = enFecha(2026, 12, 24, 20);
  assert.equal(cuandoSeGrabo(enFecha(2026, 12, 24, 8), ahora), "hoy");
  assert.equal(cuandoSeGrabo(enFecha(2026, 12, 23, 23), ahora), "ayer");
  assert.equal(cuandoSeGrabo(enFecha(2026, 12, 21), ahora), "hace 3 días");
});

test("tomaDelDia da la más reciente de ese día del plan", () => {
  const tomas = [
    { id: "a", dia: 20, creada: 1 },
    { id: "b", dia: 20, creada: 3 },
    { id: "c", dia: 34, creada: 5 },
    { id: "d", creada: 9 },
  ];
  assert.equal(tomaDelDia(tomas, 20)?.id, "b");
  assert.equal(tomaDelDia(tomas, 41), undefined);
});

test("compararCon apunta a un día anterior que graba", () => {
  const dias = leer("dias");
  const graban = new Set(dias.filter((d) => d.bloques.some((b) => b.herramienta?.tipo === "grabadora")).map((d) => d.numero));
  for (const d of dias) for (const b of d.bloques) {
    const c = b.herramienta?.tipo === "grabadora" ? b.herramienta.compararCon : undefined;
    if (c) assert.ok(c < d.numero && graban.has(c), `${d.id} compara con el día ${c}`);
  }
});

// ─── Ejercicios: lectura y primera vista (9e) ───────────────────────────────────────

test("azar con la misma semilla da lo mismo", () => {
  const a = azar(1234), b = azar(1234);
  const xs = Array.from({ length: 5 }, () => a());
  assert.deepEqual(Array.from({ length: 5 }, () => b()), xs);
  assert.ok(xs.every((x) => x >= 0 && x < 1));
});

test("notasNaturales y letraAbc", () => {
  assert.deepEqual(notasNaturales(60, 72), [60, 62, 64, 65, 67, 69, 71, 72]);
  assert.equal(notasNaturales(60, 96).length, 22); // Do4–Do7
  assert.deepEqual([59, 60, 71, 72, 84, 96].map(letraAbc), ["B,", "C", "B", "c", "c'", "c''"]);
});

test("serieDeNotas no repite la misma nota seguida", () => {
  const serie = serieDeNotas(azar(5), notasNaturales(60, 96), 200);
  assert.equal(serie.length, 200);
  for (let i = 1; i < serie.length; i++) assert.notEqual(serie[i], serie[i - 1]);
});

test("cada melodía de primera vista usa solo notas de ese día, llena sus compases y acaba en la tónica", () => {
  for (const dia of [12, 23, 37, 44, 72, 90]) {
    const delDia = [...notasHastaDia(dia)];
    for (let semilla = 0; semilla < 40; semilla++) {
      for (const compas of ["4/4", "3/4"]) {
        const m = melodiaPrimeraVista(azar(semilla), { notas: delDia, compases: 8, compas, tempo: 60, corcheas: dia >= 40 });
        const permitidas = delDia.length >= 5 ? delDia : [60, 62, 64, 65, 67, 69, 71, 72];
        // Lo que dibuja abcjs (con la armadura aplicada) son las mismas notas.
        assert.deepEqual(notasDeAbc(m.abc), m.compases.flat().map((n) => n.midi), `día ${dia}, semilla ${semilla}`);
        for (const n of m.compases.flat()) assert.ok(permitidas.includes(n.midi), `día ${dia}: ${n.midi} no se sabe aún`);
        assert.equal(m.compases.length, 8);
        for (const c of m.compases) assert.equal(c.reduce((s, n) => s + n.corcheas, 0), compas === "3/4" ? 6 : 8);
        const ultima = m.compases.at(-1).at(-1);
        assert.ok(ultima.corcheas >= 4, "termina en una nota larga");
        if (!dia || dia < 40) assert.ok(m.compases.flat().every((n) => n.corcheas !== 1), "sin corcheas antes del día 40");
        const tonica = { "Do mayor": 0, "Sol mayor": 7, "Fa mayor": 5, "Re mayor": 2 }[m.tonalidad];
        assert.equal(ultima.midi % 12, tonica);
        assert.equal(compasesDeAbc(m.abc).length, 8);
      }
    }
  }
});

test("las melodías se dibujan con abcjs sin avisos", () => {
  const m = melodiaPrimeraVista(azar(3), { notas: [...notasHastaDia(44)], compases: 8, compas: "4/4", tempo: 60, corcheas: true });
  const [t] = abcjs.parseOnly(m.abc);
  assert.equal(t.warnings?.length ?? 0, 0, t.warnings?.join("\n"));
});

// ─── Intervalos y dictado (9f) ──────────────────────────────────────────────────────

test("notaAbcExplicita escribe la alteración", () => {
  assert.deepEqual([60, 61, 63, 66, 70, 82].map(notaAbcExplicita), ["C", "^C", "^D", "^F", "_B", "_b"]);
});

test("cada intervalo suena con la distancia pedida y en un registro cómodo", () => {
  const r = azar(9);
  for (const direccion of ["sube", "baja", "junto"]) {
    for (let i = 0; i < 300; i++) {
      const it = intervaloAleatorio(r, Object.keys(SEMITONOS_INTERVALO), direccion);
      assert.equal(it.aguda - it.grave, SEMITONOS_INTERVALO[it.intervalo]);
      assert.ok(it.grave >= 57 && it.aguda <= 81, `${it.grave}–${it.aguda}`);
      // Lo que va a sonar (las alturas que abcjs manda al sintetizador) son esas dos notas, en
      // ese orden: así se pilla una alteración que se arrastra por el compás («^c c»).
      const notas = abcjs.parseOnly(it.abc)[0].setUpAudio({}).tracks.flat().filter((e) => e.cmd === "note").map((e) => e.pitch);
      assert.deepEqual(direccion === "junto" ? [...notas].sort((a, b) => a - b) : notas, direccion === "baja" ? [it.aguda, it.grave] : [it.grave, it.aguda]);
      assert.equal(abcjs.parseOnly(it.abc)[0].warnings?.length ?? 0, 0);
    }
  }
});

test("el dictado va todo en negras y lo escrito se lee con la misma armadura", () => {
  for (let semilla = 0; semilla < 30; semilla++) {
    const m = melodiaPrimeraVista(azar(semilla), { notas: [...notasHastaDia(51)], compases: 3, compas: "4/4", tempo: 70, corcheas: false, soloNegras: true });
    const notas = m.compases.flat();
    assert.equal(notas.length, 12);
    assert.ok(notas.every((n) => n.corcheas === 2));
    assert.ok(notas.every((n) => m.escala.includes(n.midi)), "cada nota tiene su botón");
    assert.deepEqual(notasDeAbc(abcDeNegras(notas.map((n) => n.midi), m.armadura)), notas.map((n) => n.midi));
  }
});

// ─── Editor de transcripción (9h) ───────────────────────────────────────────────────

test("la plantilla del editor se lee sin avisos y la paleta escribe ABC válido", () => {
  assert.equal(abcjs.parseOnly(PLANTILLA_ABC)[0].warnings?.length ?? 0, 0);
  assert.equal(tituloDeBorrador(PLANTILLA_ABC), "Mi transcripción");
  // Cada nota de la paleta es la altura que dice su botón.
  for (const t of TECLAS_NOTAS) assert.deepEqual(notasDeAbc(`X:1\nK:C\n${t.abc}`), [midiDeNota(t.texto)], t.texto);
  // Una frase escrita solo con la paleta.
  const n = (texto) => TECLAS_NOTAS.find((t) => t.texto === texto).abc;
  const f = (etiqueta) => TECLAS_FIGURAS.find((t) => t.etiqueta.startsWith(etiqueta)).abc;
  let abc = "X:1\nM:4/4\nL:1/8\nK:G\n";
  for (const trozo of [n("Sol4"), f("Negra"), n("La4"), f("Negra"), f("Sostenido"), n("Fa4"), f("Blanca"), f("Barra"), n("Sol4"), f("Redonda"), f("Doble barra")]) {
    abc = insertarEn(abc, abc.length, abc.length, trozo).texto;
  }
  assert.ok(abc.endsWith("G2 A2 ^F4 | G8 |]"), abc);
  assert.equal(abcjs.parseOnly(abc)[0].warnings?.length ?? 0, 0);
});

test("insertarEn sustituye lo seleccionado y deja el cursor detrás", () => {
  assert.deepEqual(insertarEn("C2 D2 E2", 3, 5, "F4"), { texto: "C2 F4 E2", cursor: 5 });
  assert.equal(archivoDeBorrador("X:1\nT:Isabella: frase 1\nK:C"), "Isabella frase 1.abc");
  assert.equal(archivoDeBorrador("X:1\nK:C"), "Sin título.abc");
});

// ─── Digitaciones (9g) ──────────────────────────────────────────────────────────────

test("digitaciones: notas válidas, sin repetir, todas las del medio tono de Do4 a Do#6 y llaves conocidas", () => {
  const datos = leer("digitaciones");
  const midis = datos.map((d) => midiDeNota(d.nota));
  assert.deepEqual(midis, Array.from({ length: 26 }, (_, i) => 60 + i), "de Do4 a Do#6, en orden y sin huecos");
  for (const d of datos) {
    // Se buscan por el nombre que da nombreDeNota (al tocar una nota de la partitura).
    assert.equal(nombreDeNota(midiDeNota(d.nota)), d.nota);
    assert.equal(digitacionDe(datos, d.nota), d);
    for (const l of d.llaves) assert.ok(l in LLAVES, `${d.nota}: llave desconocida «${l}»`);
    assert.equal(new Set(d.llaves).size, d.llaves.length, `${d.nota}: llave repetida`);
    // Un pulgar a la vez, y el meñique derecho en una sola llave.
    assert.ok(!(d.llaves.includes("pulgar") && d.llaves.includes("pulgar-sib")), d.nota);
    assert.ok(d.llaves.filter((l) => ["re-sostenido", "do-sostenido-grave", "do-grave"].includes(l)).length <= 1, d.nota);
  }
  // Cada nota del calendario del plan tiene su digitación.
  for (const n of CALENDARIO_NOTAS) assert.ok(digitacionDe(datos, nombreDeNota(midiDeNota(n.nota))), n.nota);
});

test("la segunda octava repite los dedos de la primera, salvo Re5 y Mib5", () => {
  const datos = leer("digitaciones");
  const de = (midi) => datos.find((d) => midiDeNota(d.nota) === midi).llaves.join();
  for (let m = midiDeNota("Mi5"); m <= midiDeNota("Do#6"); m++) assert.equal(de(m), de(m - 12), nombreDeNota(m));
  assert.notEqual(de(midiDeNota("Re5")), de(midiDeNota("Re4")));
  assert.equal(describirDigitacion([]), "todo abierto");
});


// Talentos automáticos (14 dic 2026): se calculan con los días completados.
const PRACTICA = Array.from({ length: DIAS_DEL_PLAN }, (_, i) => i + 1).filter((n) => !esDiaDeDescanso(n));
const cumplidos = (dias) => logrosAutomaticosCumplidos(PRACTICA, new Set(dias), semanaDelDia);
/** Los días de práctica de una semana del plan. */
const semana = (s) => PRACTICA.filter((n) => semanaDelDia(n) === s);
const [PRIMERA, CONSTANCIA, NOVENTA] = LOGROS_AUTOMATICOS;

test("«Primera semana» pide las 5 sesiones de una misma semana", () => {
  assert.equal(PRACTICA.length, 65);
  assert.deepEqual(cumplidos([]), []);
  assert.deepEqual(cumplidos(semana(1).slice(0, 4)), [], "4 de 5 no basta");
  assert.deepEqual(cumplidos(semana(3)), [PRIMERA], "cualquier semana completa sirve");
  // Cinco sesiones repartidas entre dos semanas no son una semana completa.
  assert.deepEqual(cumplidos([...semana(1).slice(0, 3), ...semana(2).slice(0, 2)]), []);
});

test("«Constancia» pide 4 semanas seguidas con 4 de 5, y «Primera semana» antes", () => {
  const cuatroDeCinco = (s) => semana(s).slice(1);
  assert.deepEqual(cumplidos([1, 2, 3, 4].flatMap(cuatroDeCinco)), [], "sin una semana completa no hay Constancia");
  assert.deepEqual(cumplidos([...semana(1), ...[2, 3, 4].flatMap(cuatroDeCinco)]), [PRIMERA, CONSTANCIA]);
  // Un hueco (semana 3 con 3 de 5) corta la racha.
  const conHueco = [...semana(1), ...cuatroDeCinco(2), ...semana(3).slice(2), ...cuatroDeCinco(4), ...cuatroDeCinco(5)];
  assert.deepEqual(cumplidos(conHueco), [PRIMERA]);
});

test("«Los 90 días» pide 58 sesiones y Constancia", () => {
  assert.deepEqual(cumplidos(PRACTICA), [PRIMERA, CONSTANCIA, NOVENTA]);
  assert.deepEqual(cumplidos(PRACTICA.slice(0, SESIONES_NOVENTA_DIAS)), [PRIMERA, CONSTANCIA, NOVENTA]);
  assert.deepEqual(cumplidos(PRACTICA.slice(0, SESIONES_NOVENTA_DIAS - 1)), [PRIMERA, CONSTANCIA]);
});

test("al deshacer un día, los talentos automáticos que ya no se cumplen se pierden", () => {
  assert.deepEqual(cambiosDeLogrosAutomaticos([PRIMERA], new Set(["logro-manual-de-ejemplo"])), { ganar: [PRIMERA], perder: [] });
  assert.deepEqual(cambiosDeLogrosAutomaticos([], new Set([PRIMERA, "logro-manual-de-ejemplo"])), { ganar: [], perder: [PRIMERA] }, "los manuales no se tocan");
});
