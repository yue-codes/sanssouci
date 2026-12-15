# Sanssouci: plan principal

Este es el documento de entrada. Lo que cambia con frecuencia está en `src/data/` y se convierte en documentos legibles con `pnpm generar-docs`:

| Documento | Qué contiene |
|---|---|
| [mapa.md](mapa.md) | Las 9 zonas, sus jefes con las condiciones de victoria, el temario por zona y todos los logros |
| [plan-90-dias.md](plan-90-dias.md) | Los 90 días, día por día (sin fechas: tu día 1 es el día que empiezas) |
| [catalogo.md](catalogo.md) | Todas las obras de tu lista, por ruta y dificultad, con sus versiones |
| [piezas-cortas.md](piezas-cortas.md) | Las piezas cortas de cada semana, con su partitura en ABC (generado) |
| [clasificar-cancion.md](clasificar-cancion.md) | Cómo clasificar una canción nueva |

---

## 1. Reglas del juego

1. **Las zonas se pasan por criterios, no por fechas.** Solo los primeros 90 días tienen calendario. Del día 91 en adelante, las estimaciones («≈ 4–9 meses») son orientativas.
2. **Cada zona termina en un jefe:** una canción de tu lista con condiciones de victoria claras (tempo, limpieza y 2 tomas seguidas). **Grabar el video es parte de la victoria.**
3. **Los logros miden habilidades concretas** con un criterio que puedes comprobar tú mismo («Sol4–Sol5 en negras a 60 bpm con sonido limpio»), no sensaciones.
4. **Debajo del juego hay un temario serio**: lectura, teoría, respiración, sonido, escalas, estudios y repertorio. El juego lo organiza; no lo sustituye.
5. **Tú te evalúas con pruebas objetivas** (metrónomo, afinador y grabación), siguiendo el protocolo de abajo. El plan no depende de un maestro. Si algún día tomas una clase, lo que te diga esa persona manda sobre el plan.
6. **Los jefes finales** (La Campanella y el Capricho 24) son un horizonte de **4 a 5+ años**. Llegar ahí es realista con constancia, pero no es una promesa de fecha (y aprendiendo solo puede tardar más; está bien).

### Cómo te evalúas tú (protocolo de autoevaluación)

Sustituye al «el maestro lo aprueba». Úsalo para cada logro de sonido, técnica o repertorio y para cada jefe:

1. **Graba la prueba.** Video de frente; de lado si es de postura. El audio del teléfono basta.
2. **Escúchala al día siguiente**, no en caliente: en caliente oyes lo que querías tocar, no lo que tocaste.
3. **Compárala con la versión de referencia** (la del jefe o la de la canción).
4. **Repasa la lista** que toque:
   - **Sonido:** ¿se oye aire alrededor de la nota? ¿se corta o se rompe?
   - **Afinación:** ¿cuántos cents se desvía en el afinador? (el criterio del logro dice cuántos se permiten).
   - **Pulso:** con el metrónomo puesto en la grabación, ¿te adelantas o te atrasas?
   - **Postura:** hombros abajo, muñecas rectas, cabeza recta (no la inclines hacia la flauta), flauta paralela a los labios, codos sueltos.
   - **Embocadura:** labios relajados (sin sonrisa ni tensión), apertura pequeña, la flauta apoyada en el mentón sin apretar.
5. **Si dudas, no lo marques.** Repítelo otro día. Un logro marcado a medias te quita el aviso de lo que aún falta.

**Lo que sí conviene hacer con alguien** (con honestidad: hay cosas que no se ven solo):
- **Revisión de la flauta por un técnico** de instrumentos de viento, o por la tienda, **dentro del plazo de devolución** (logro «Flauta revisada»). Una fuga en una zapatilla no la detecta un principiante.
- **Opcional, muy recomendable:** una **clase suelta de chequeo** (presencial o en línea), tal vez una al mes (logro «Clase de chequeo»). Los vicios de embocadura y postura son los más difíciles de quitar después. El plan las sugiere sin depender de ellas: la más valiosa, entre los **días 15 y 20** (embocadura y postura recién empezadas); luego hacia los **días 48 y 76**. Lleva a cada una tu video más reciente, el cuaderno y 3 preguntas concretas (abajo, «Si tomas una clase suelta de chequeo»). Lo que diga esa persona manda sobre el plan.

### Estudios por defecto

Sin maestro, el plan elige los estudios. Gariboldi, Köhler y Andersen son de dominio público (están en IMSLP). Trevor Wye, Moyse y Taffanel & Gaubert se compran.

| Zona | Estudios | Logro |
|---|---|---|
| 1–2 | Trevor Wye, *Practice Book* vol. 1: Tono | (en las sesiones) |
| 3 | Gariboldi, *20 Estudios pequeños* op. 131 (nº 1–10) · Moyse, *De la sonorité* (cap. 1) | Gariboldi · De la sonorité |
| 4 | Köhler, op. 33 libro 1 · Gariboldi op. 131 (nº 11–20) | Köhler I |
| 5 | Taffanel & Gaubert, *17 Ejercicios diarios* · Köhler, op. 33 libro 2 | T&G EJ 1 y 4 · Köhler II |
| 6 | Andersen, op. 41 | Andersen |
| 7–8 | Andersen, op. 15 y op. 60 | (criterios de la zona) |

### Estructura de cada sesión (45–60 min)

| Bloque | Antes de la flauta (días 1–4) y bloque corto (semanas 1–4) | Con flauta (semanas 5–13) |
|---|---|---|
| Calentamiento | Respiración, soplido sostenido y, desde el día 5, cabeza sola y, desde el 8, notas largas con las notas que ya tienes (calendario en `src/lib/notas.ts`) y una pieza corta por semana ([piezas-cortas.md](piezas-cortas.md)) | Notas largas (Trevor Wye, Tono) |
| Técnica | Lectura, ritmo y teoría | Escalas y articulación |
| Estudios | Digitación en la flauta, sin soplar | Ejercicios y lectura |
| Repertorio | Transcribir de oído con la guitarra | Piezas de tu lista |

### Cómo practicar una pieza

Cada bloque de repertorio del plan nombra **una técnica** y **una meta medible** («compases 1–4 a ♩ = 60, 3 veces limpias»). Las técnicas:

| Técnica | Qué es | En la web |
|---|---|---|
| **Trozos** | 2 compases, no la pieza entera. Unes un trozo con el siguiente cuando los dos salen. | Toca una nota de la partitura y suena su compás en bucle |
| **Regla de 3** | 3 tomas limpias seguidas → subes 4 bpm. Un error → bajas 4. | Botones «Limpia» y «Fallé» del trozo; recuerda tu tempo |
| **Desde el final** | Aprendes el último trozo primero y vas hacia atrás: el final se ensaya más y llegas seguro. | Elige los últimos compases como trozo |
| **Cantar antes de tocar** | Cantas la frase con el nombre de las notas. Si no la cantas, no la tienes en la cabeza. | «Escuchar» en la partitura |
| **Dedos sin aire** | Digitas mientras cantas. No gasta labio: sirve cuando el labio ya está cansado. | — |
| **Toma del día** | Una toma de 1 min, grabada y escuchada **al día siguiente** (el protocolo de autoevaluación). | Grabadora; el panel te recuerda las tomas sin escuchar |

Las **piezas cortas** (una por semana desde el día 10, lista en [piezas-cortas.md](piezas-cortas.md) y en `/repertorio`) son melodías de dominio público escritas para las notas que tienes esa semana. Seis completas te dan «Cancionero I» y doce, «Cancionero II». No cuentan para «Repertorio de cinco»: la zona 3 sigue pidiendo piezas de su nivel.

**Calentamiento que rota** (en vez de repetir siempre lo mismo):

| Ejercicio | Desde |
|---|---|
| Notas largas descendentes con el mismo color de sonido (Trevor Wye y Moyse) | semana 2 |
| Melodía lenta cuidando solo el sonido (la pieza de la semana, muy despacio) | semana 3 |
| Crescendo y diminuendo sin que se mueva la afinación | semana 6 |
| «Afinador a ciegas»: tocas, dices si estás alto o bajo y luego miras | semana 7 |
| Bajar y subir la afinación solo con el ángulo del aire, sin mover los dedos | semana 8 |

### Cómo se escribe un bloque

Decidido el 14 dic 2026, después de que el bloque de teoría del día 1 («Pentagrama, clave de sol, líneas y espacios») no se entendiera. Cada bloque de `dias.json`, `arranque.json` y `semanas.json` lleva:

| Campo | Qué es | Ejemplo |
|---|---|---|
| `actividad` | Qué se hace **y para qué**, en una o dos frases. Es lo que sale en el resumen del día. | «El puntillo: un punto a la derecha de una nota le suma la mitad de lo que dura.» |
| `pasos` | De 2 a 5 acciones concretas, en orden. Cada paso empieza con un verbo y dice **con qué** se hace (cuaderno, guitarra, flauta, el botón de abajo…). | «Metrónomo a 60: palmea una blanca con puntillo + una negra, contando "1, 2, 3, 4".» |
| `meta` | Cuándo está hecho, comprobable por ti solo. Sin «Listo cuando» al principio: la web lo añade. | «palmeas los dos ritmos con puntillo sin perder el clic.» |

Reglas:

- **Nada de temas sueltos.** «Ligaduras de prolongación» es un tema, no una instrucción. Si el bloque enseña algo nuevo, el primer paso lo explica (qué es, cuánto dura, cómo se ve).
- **Los términos se explican la primera vez** que salen (anacrusa, armadura, transportar…), como para alguien que empieza la teoría desde cero.
- **Los métodos se nombran entre comillas latinas** («Trozos», «Regla de 3», «Afinador ciego»…) y no se explican en el bloque: la web los explica debajo con «¿Cómo se hace?». La lista está en `src/lib/metodos.ts`; un método nuevo se añade ahí primero.
- **Sin MAYÚSCULAS como etiqueta** («REGLA DE 3», «TOMA DEL DÍA»): se usa el nombre del método entre «».
- **«El botón de abajo»** solo si el bloque tiene `herramienta`.
- Recursos externos (`recurso`) solo como alternativa: los pasos se tienen que poder hacer con la web, el cuaderno y los instrumentos.

`pnpm verificar` comprueba lo que se puede comprobar solo: que haya pasos y meta, que no haya mayúsculas de etiqueta y que los métodos citados existan. Que se entienda lo tiene que revisar una persona.

### Cuidar el cuerpo

- **Las primeras semanas con flauta, sopla en bloques de 3 a 5 min con descansos.** Marearse al principio es normal (hiperventilación): para, respira normal y sigue cuando se te pase.
- **No fuerces los labios.** Si te duelen o tiemblan, se acabó la parte de soplar de ese día y pasas a lectura, teoría u oído. La embocadura se construye con constancia, no con fuerza.
- **Los hombros, abajo y relajados.** Graba un video de vez en cuando para revisar tu postura.
- **Respeta los descansos (días 4 y 7 de cada semana del plan)**: la memoria motora se consolida mientras descansas.
- **Señales para parar** (ese día no se sopla más):
  - dolor en muñecas, cuello, espalda o mandíbula;
  - mareo que no se pasa al respirar normal;
  - labios que tiemblan o duelen.
- **Si el dolor no se va en un día o vuelve cada sesión,** no sigas forzando. Descansa y, si no mejora, consulta a un médico o fisioterapeuta antes de volver a soplar.

---

## 2. Grabación

Grabar es parte de cada jefe: el video es la prueba de la victoria. El equipo (cámara, micrófono, ajustes) **queda fuera de este plan**: lo investigas por tu cuenta.

La web trae una **grabadora** (`/herramientas/grabadora`, y dentro de cada bloque que pide grabar): audio o video, con un medidor que avisa si el sonido satura. Las tomas se guardan **solo en tu navegador**; descarga las que quieras conservar o subir a YouTube.

---

## 3. Guía de la flauta (Jean Paul FL-430)

**Datos:** plateada, **agujeros abiertos** (se toca con los tapones puestos), **Sol desfasado** y **mecanismo de Mi partido**. Las reseñas hablan de una buena relación calidad-precio, pero con variación entre unidades (algún caso de zapatillas que no sellan bien y mecanismo algo lento). Por eso es tan importante revisarla dentro del plazo de devolución.

### Al recibirla (día 5, o el día que llegue)

1. **Graba el unboxing.** Si hay un problema, ese video es tu evidencia para la garantía.
2. **Revisa el contenido:** estuche, varilla de limpieza, paño, **tapones de los agujeros abiertos**, garantía y factura. Guarda la caja hasta que pase el plazo de devolución.
3. **Revisión visual:** abolladuras, rayones en el plateado, llaves dobladas o desalineadas, zapatillas rotas o arrugadas.
4. **Armado correcto:** sujeta los tubos por las zonas sin llaves y gíralos suavemente. **Nunca fuerces una unión** ni aprietes las varillas del mecanismo. Si una unión está muy dura o muy floja, anótalo.
5. **Mecanismo:** pulsa cada llave suavemente. Debe **volver sola con su resorte**, sin quedarse pegada, sin ruido metálico y sin juego lateral.
6. **La corona de la cabeza:** no la desenrosques ni la ajustes; fija la posición del corcho. Comprobación: mete la varilla de limpieza por la cabeza; **la línea marcada debe verse centrada en el agujero de la embocadura**. Si no, coméntalo con el técnico que la revise.
7. **Prueba de sonido básica**, cuando ya saques sonido: si las notas medias salen pero **las graves (Re4, Do4) no salen o salen con mucho esfuerzo**, puede haber una fuga en alguna zapatilla. No es seguro que sea defecto (al principio cuesta), pero **anótalo para el técnico**.
8. **Antes de que acabe el plazo de devolución**, pide a un técnico de instrumentos de viento (o a la tienda) que revise sellado, ajuste y afinación. Es el logro **«Flauta revisada»**.

### Cuidados diarios

- **Límpiala después de cada sesión** con la varilla y un paño de algodón o microfibra, por dentro de los tres tubos.
- Pasa un paño seco por el exterior para quitar las huellas (el sudor mancha el plateado). **No uses productos abrasivos ni pulidores.**
- **No la dejes armada ni fuera del estuche**, al sol, cerca de una fuente de calor ni en el coche.
- Si una zapatilla queda pegajosa, **no la toques con productos**: llévala a un técnico.
- **No intentes ajustar tornillos del mecanismo** tú mismo.
- Mantenimiento con técnico: aproximadamente una vez al año.

### Cambio de flauta (en unos años)

La señal típica es que **la flauta limite tu progreso**: la tercera octava no responde como debería, la afinación no se corrige o el mecanismo no acompaña tu velocidad. Suele ocurrir entre el **año 2 y el 3**. Lo decides tú con esas señales, no el calendario; si puedes, pide una opinión en una clase suelta antes de gastar. Entonces vuelve a evaluar opciones como la Yamaha YFL-222HD o la Jupiter JFL700R, o un modelo superior.

### Si tomas una clase suelta de chequeo

Lleva la flauta, tu cuaderno y un video reciente tuyo tocando. Elige las preguntas que te sirvan:

**Sobre la clase:**
1. ¿Puedo grabar la clase (audio o video) para repasarla?
2. ¿Qué cambiaría de mis estudios? (El plan usa Trevor Wye, Gariboldi, Moyse, Köhler, Andersen y, más adelante, Taffanel & Gaubert.)
3. Si me ve algo importante, ¿cada cuánto me conviene volver a una clase de chequeo?

**Sobre la flauta:**
4. Acabo de recibir una Jean Paul FL-430. ¿Puede revisarla (sellado, ajuste y afinación) ahora, dentro del plazo de devolución?
5. ¿Cómo va mi embocadura con la cabeza sola? ¿Cuántos minutos al día debo soplar al principio?
6. Tiene agujeros abiertos: ¿la toco con los tapones puestos al principio?

**Sobre la práctica:**
7. Llevo X semanas con el plan (enséñale tu test de lectura del día 1 y el actual, y tu video). ¿Qué ajustaría?
8. ¿Qué ejercicios de respiración me recomienda para estas primeras semanas con la flauta?
9. ¿Cómo debería organizar mis sesiones de 45–60 min, cinco días a la semana?
10. Quiero transcribir de oído con la guitarra. ¿Le parece útil? ¿Cómo lo integraría?
11. Quiero grabar y publicar videos. ¿Algún consejo de postura para grabarme?

**Sobre el largo plazo:**
12. Mi meta a largo plazo es tocar repertorio como La Campanella o el Capricho 24. ¿Qué camino ve realista?

---

## 4. Libros y recursos

| Recurso | Para qué | Cuándo |
|---|---|---|
| **Trevor Wye, *A Beginner's Book for the Flute*, Part One** (Novello; en inglés; mejor la edición con audio) | Tu método: sonido, registro grave y las primeras piezas. Búscalo por ISBN (**9780853609339** o **9780853602293**, según la edición) en imusic.mx, Amazon México o Mercado Libre; no lo confundas con *Very First Flute Book* (para niños) ni con el *Practice Book*. El plan no depende de él página a página: cuando lo tengas, se ajustan las referencias a su orden de notas | En cuanto llegue (hay *Part Two* para después) |
| Trevor Wye, *Practice Book for the Flute* vol. 1: **Tono** | Sonido y notas largas | Desde la llegada de la flauta |
| Gariboldi, Moyse, Köhler y Andersen | Estudios (ver «Estudios por defecto») | Zona 3 en adelante |
| Taffanel & Gaubert, *17 Ejercicios diarios* | Escalas y técnica de por vida | Zona 5 en adelante |
| Herramientas de la web (`/herramientas`) | Metrónomo, afinador, grabadora, lectura de notas, primera vista, intervalos y dictado. Cada bloque del plan abre la suya ya preparada | Todas las sesiones |
| musictheory.net · teoria.com | Teoría y más ejercicios de lectura e intervalos, si quieres | Opcional |
| MuseScore | Escribir tus transcripciones (transportar también se puede en cada partitura de la web) | Desde la semana 3 |
| Escucha: James Galway, Emmanuel Pahud y Jean-Pierre Rampal | Formar el oído y la idea de sonido | Siempre |

---

## 5. Pendiente

- [ ] Confirmar que la flauta llegó (el plan la espera el **día 5**, martes 15 dic 2026) y anotarla en `/perfil`.
- [ ] Buscar un **técnico** (o confirmar con la tienda) para revisar la flauta dentro del plazo de devolución.
- [ ] **Canciones nuevas:** clasificarlas con [clasificar-cancion.md](clasificar-cancion.md).
