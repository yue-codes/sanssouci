# Fase 7: un plan por días, no por fechas

> Propuesta y construcción del 10 dic 2026. El usuario aprobó el enfoque («sí me parece bien la opción que recomiendas»), pidió reiniciar su progreso y empezar el 11 dic. También aprobó las sesiones de flauta (días 5–34). Lo pendiente está en `docs/hoja-de-ruta.md` §0a.

## Decisiones del usuario (10 dic 2026)

| Tema | Decisión |
|---|---|
| Fechas | **El plan ya no está atado a fechas:** «día 1, día 2…», y cada persona empieza cuando quiere. |
| Enfoque (elegido) | **Día 1 por persona + «Retomar»** (recomendado). Descartado: que «hoy» sea la siguiente sesión pendiente, sin calendario (se pierden el ritmo de descansos, la racha y el sentido de «90 días»). |
| Su plan | **Reiniciar todo** (no había empezado): progreso borrado, **día 1 = viernes 11 dic 2026**. |
| Flauta | Llega el **martes 15 dic = día 5**. |
| Descansos | Días **4 y 7 de cada semana del plan** (con día 1 en viernes: lunes y jueves). |
| Festivos (días 47 y 54) | Pasan a **sesiones normales** de 45–60 min. |

---

## Cómo funciona

- **El contenido no tiene fechas.** `dias.json` solo sabe «día 12». Se quitaron `fecha`, `diaSemana` y `semana` (de `dias`), `fecha` y `diaSemana` (de `arranque`) y `diaSemana` (de las sesiones de `semanas`). Lo que se puede calcular no se guarda.
- **El ritmo vive en `src/lib/plan.ts`** (`semanaDelDia`, `posicionEnSemana`, `esDiaDeDescanso`). No importa nada, así que `scripts/verificar-datos.mjs` y `scripts/generar-docs.mjs` lo importan directamente con Node: la regla de los descansos está en un solo sitio.
- **Tu día 1 vive en tu perfil** (`perfiles.fecha_inicio`). Vacío = aún no empiezas. Las fechas salen de `fechaDelDia(inicio, n)`.
- **«Hoy» se calcula igual en todas partes.** Las páginas de servidor usan `progresoDeVisita`, que trae `inicio` y `hoy` (`hoyDelPlan`). `hoy === null` significa «sin sesión o sin día 1»: el plan se ve desde el día 1, sin fechas ni cuentas atrás.
- **Las páginas estáticas no saben quién visita.** `/dias/[n]` enseña «Día N de 90». En `/jefes/[id]`, la fecha y la cuenta atrás llegan por la Server Island de la arena (`estadoJefe.inicio` → `FaltanDias`).
- **Panel (`ControlPlan`):**
  - **Empezar hoy / mañana** si no hay día 1 (acción `empezarPlan`).
  - **Retomar desde el día N** si una sesión anterior a hoy quedó sin marcar (`sesionAtrasada`). La acción `retomarPlan` corre el día 1 para que hoy sea esa sesión. Los descansos se corren con él, porque van por posición. No se borra nada.
  - Son formularios normales (`accept: "form"`): la página redirige con 303 si sale bien y enseña el error si falla.
- **La semana 0** es opcional y sin fecha: se ofrece mientras no hay día 1 o aún no llega.
- **La rutina después del día 90** sigue el mismo ritmo: sesiones en los días 1, 2, 3, 5 y 6 de cada semana, y la revisión del mes en lugar de la quinta sesión cada 4 semanas.

## Base de datos

| Migración | Qué y por qué |
|---|---|
| `20261210120000_inicio_opcional` | `fecha_inicio` admite vacío y deja de tener valor por defecto: antes, registrarse fijaba el día 1 en la fecha del registro. |
| `20261210121000_flauta_sin_limite` | Quita `fecha_llegada_flauta >= fecha_inicio`: la flauta puede llegar antes del día 1, y «Retomar» mueve el día 1 hacia delante (la regla haría fallar el cambio). |

Los ids (`dia-01`…) no cambiaron: el progreso guardado sigue sirviendo.

## La flauta desde el día 5 (días 5–34 reescritos)

El plan anterior tenía 4 semanas sin flauta porque iba a llegar en un mes. Con la flauta el día 5:

- **Días 1–4:** sin cambios (no dependen de la flauta).
- **Del día 5 al 28:** cada sesión gana un **bloque de flauta corto que crece** (10–12 min la primera semana; 15–20 en la cuarta). Se mantienen la lectura, la teoría, el oído, la guitarra y el jefe 0 (día 27).
- **Progresión de la embocadura, lenta a propósito:** cabeza sola (días 5–8) → Si (9) → Si y La (10) → Si-La-Sol (12) → consolidación. Do, Fa y Mi siguen en el día 36. La embocadura es lo más difícil de corregir después; mejor una base sólida que muchas notas.
- **Revisión y autoevaluación:**
  - técnico en la semana 2 (logro «Flauta revisada», día 12; el día 5 recuerda pedir cita, porque con las fiestas cuesta);
  - videos de postura los días 13 y 33;
  - audio de referencia el día 20, comparado el día 34;
  - clase de chequeo opcional sugerida el día 13.
- **Días 29–34:** consolidación (antes, «Llega la flauta» y «Embocadura frente al espejo»).
- **Los jefes no se mueven** (días 27, 62 y 90). Resultado: 57 días de flauta antes de Wellerman (antes, 33).
- **Corregido de paso:** «Aire largo» (que exige «Respirar desde abajo») se ofrecía el día 12 y su requisito el 13; ahora van en orden (días 12 y 13).

## Riesgos y cómo se evitaron

| Riesgo | Cómo se evita |
|---|---|
| El día 1 vivía en dos sitios (JSON y perfil) y cada página decía un día distinto. | Ya no hay fecha en el JSON: todo sale del perfil (`progresoDeVisita`). |
| Lo estático no conoce a quien visita. | Sin fecha en `/dias/[n]`; en `/jefes/[id]`, por la Server Island. |
| «Retomar» con la regla de la flauta haría fallar el guardado. | Migración `flauta_sin_limite`. |
| El calendario tenía dos actos («sin flauta» y «con flauta»); con la flauta en la semana 1, el primero quedaba vacío. | Un acto sin semanas no se pinta, y los actos se numeran después de filtrar. |

**Comprobación al cerrar:** `pnpm verificar`, `pnpm astro check`, `pnpm auditar` y las páginas de servidor sin sesión (200). Con sesión, lo prueba el usuario.
