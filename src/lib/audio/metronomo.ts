/**
 * @file El motor del metrónomo (solo navegador).
 *
 * Usa el patrón de «programar con antelación» («A Tale of Two Clocks», Chris Wilson): un
 * temporizador de JavaScript se despierta cada 25 ms y programa en el reloj de AUDIO los
 * golpes de los próximos 100 ms. El reloj de audio es exacto; el de JavaScript no (se
 * retrasa si la página está ocupada), así que solo se usa para «mirar adelante». Por eso el
 * pulso no se tuerce aunque la página esté dibujando o el teléfono vaya lento.
 *
 * El sonido se sintetiza (un tono corto con caída rápida): no hay archivos que descargar.
 */

/** Cada cuánto se despierta el programador (ms). */
const CADA_MS = 25;
/** Cuánto programa por delante (s). */
const ANTELACION_S = 0.1;

/** Un golpe que acaba de sonar, para dibujarlo. */
export interface Pulso {
  /** Tiempo dentro del compás (0 = el primero). */
  tiempo: number;
  /** Subdivisión dentro del tiempo (0 = el golpe del tiempo). */
  sub: number;
}

/** Ajustes del metrónomo; se pueden cambiar mientras suena. */
export interface AjustesMetronomo {
  /** Negras por minuto. */
  bpm: number;
  /** Tiempos por compás (2, 3 o 4). */
  tiempos: number;
  /** Golpes por tiempo (1, 2 o 4). */
  subdivision: number;
  /** ¿Marcar el primer tiempo del compás con un sonido más agudo? */
  acento: boolean;
}

/**
 * Metrónomo sobre un `AudioContext`. `alPulso` se llama cuando cada golpe SUENA (no
 * cuando se programa), para que lo que se ve vaya a la par de lo que se oye.
 *
 * @example
 * const m = new Metronomo(await activarAudio(), { bpm: 60, tiempos: 4, subdivision: 1, acento: true }, dibujar);
 * m.empezar();
 */
export class Metronomo {
  private temporizador: ReturnType<typeof setInterval> | undefined;
  private siguiente = 0;
  private tiempo = 0;
  private sub = 0;
  private avisos: ReturnType<typeof setTimeout>[] = [];

  constructor(
    private readonly ctx: AudioContext,
    public ajustes: AjustesMetronomo,
    private readonly alPulso: (p: Pulso) => void = () => {},
  ) {}

  /** ¿Está sonando? */
  get enMarcha(): boolean {
    return this.temporizador !== undefined;
  }

  /** Empieza desde el primer tiempo del compás. */
  empezar(): void {
    if (this.enMarcha) return;
    this.tiempo = 0;
    this.sub = 0;
    this.siguiente = this.ctx.currentTime + 0.06;
    this.programar();
    this.temporizador = setInterval(() => this.programar(), CADA_MS);
  }

  /** Para y olvida los golpes ya programados que no se han dibujado. */
  parar(): void {
    clearInterval(this.temporizador);
    this.temporizador = undefined;
    this.avisos.forEach(clearTimeout);
    this.avisos = [];
  }

  private programar(): void {
    while (this.siguiente < this.ctx.currentTime + ANTELACION_S) {
      const { tiempo, sub } = this;
      this.sonar(this.siguiente, tiempo, sub);
      const retraso = Math.max(0, (this.siguiente - this.ctx.currentTime) * 1000);
      const aviso = setTimeout(() => {
        this.avisos = this.avisos.filter((a) => a !== aviso);
        this.alPulso({ tiempo, sub });
      }, retraso);
      this.avisos.push(aviso);
      this.avanzar();
    }
  }

  private avanzar(): void {
    const { bpm, subdivision, tiempos } = this.ajustes;
    this.siguiente += 60 / bpm / subdivision;
    this.sub += 1;
    if (this.sub >= subdivision) {
      this.sub = 0;
      this.tiempo = (this.tiempo + 1) % tiempos;
    }
  }

  /** Un golpe: más agudo y fuerte en el primer tiempo; suave en las subdivisiones. */
  private sonar(cuando: number, tiempo: number, sub: number): void {
    const primero = tiempo === 0 && sub === 0 && this.ajustes.acento;
    const frecuencia = primero ? 1760 : sub === 0 ? 1100 : 760;
    const volumen = primero ? 0.9 : sub === 0 ? 0.6 : 0.3;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.value = frecuencia;
    env.gain.setValueAtTime(volumen, cuando);
    env.gain.exponentialRampToValueAtTime(0.001, cuando + 0.05);
    osc.connect(env).connect(this.ctx.destination);
    osc.start(cuando);
    osc.stop(cuando + 0.06);
  }
}

/**
 * Tempo a partir de golpes con el dedo («tap tempo»): media de los últimos intervalos.
 *
 * @param marcas Momentos de cada golpe, en ms (`performance.now()`), del más viejo al más nuevo.
 * @returns El tempo redondeado, o `undefined` si hay menos de 2 golpes.
 * @example tempoDeToques([0, 1000, 2000]) // → 60
 */
export function tempoDeToques(marcas: number[]): number | undefined {
  if (marcas.length < 2) return undefined;
  const ultimas = marcas.slice(-5);
  const media = (ultimas.at(-1)! - ultimas[0]) / (ultimas.length - 1);
  return Math.round(60000 / media);
}
