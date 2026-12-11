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
import { diaEnQueCabe, notasDeAbc, rangoDeAbc } from "../src/lib/notas.ts";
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
