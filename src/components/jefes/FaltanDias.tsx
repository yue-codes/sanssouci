import { useComputed } from "@preact/signals";
import { SITIO } from "@/config/sitio";
import { diaDelPlanHoy, fechaDelDia, fechaLarga } from "@/lib/fechas";
import { estadoJefe } from "./combate";

interface Props {
  /** Día del plan en que toca el jefe. */
  dia: number;
}

/**
 * @component FaltanDias (isla: `client:load`)
 * «· viernes, 5 de febrero · faltan N días» para el combate, en la ficha del jefe.
 * La portada del jefe es estática (se compila una vez) y no sabe quién la visita:
 * tu día 1 le llega por `estadoJefe`, que publica la arena (Server Island) con tu
 * perfil, y «hoy» se calcula aquí, en el navegador, en la zona horaria del plan.
 *
 * No pinta nada hasta que llega la arena, ni sin día 1. La cuenta atrás no se ve si
 * el jefe ya pasó o si ya lo venciste.
 */
export default function FaltanDias({ dia }: Props) {
  const texto = useComputed(() => {
    const estado = estadoJefe.value;
    if (!estado?.inicio) return "";
    const fecha = ` · ${fechaLarga(fechaDelDia(estado.inicio, dia))}`;
    const hoy = diaDelPlanHoy(estado.inicio, SITIO.zonaHoraria);
    if (hoy > dia || estado.vencido) return fecha;
    const faltan = dia - Math.max(hoy, 0);
    return `${fecha}${faltan === 0 ? " · es hoy" : ` · faltan ${faltan} ${faltan === 1 ? "día" : "días"}`}`;
  });
  return texto.value ? <span>{texto.value}</span> : null;
}
