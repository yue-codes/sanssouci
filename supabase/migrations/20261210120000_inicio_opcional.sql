-- Plan sin fechas (fase 7): el contenido ya no tiene fechas y cada persona elige su
-- día 1. Hasta que pulsa «Empezar», `fecha_inicio` queda vacía (null = aún no empieza).
-- Antes se rellenaba con la fecha del registro, como si todo el mundo empezara ese día.
alter table public.perfiles alter column fecha_inicio drop not null;
alter table public.perfiles alter column fecha_inicio drop default;
-- La regla de la flauta (`fecha_llegada_flauta >= fecha_inicio`) sigue igual: con
-- `fecha_inicio` vacía la comparación es null, y un check con null no falla.
