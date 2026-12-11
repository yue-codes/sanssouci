-- La flauta puede llegar antes de tu día 1 (ya la tienes cuando empiezas) y, con
-- «Retomar donde lo dejé», el día 1 se corre hacia delante y puede quedar después
-- de la llegada. La regla `fecha_llegada_flauta >= fecha_inicio` ya no tiene sentido.
alter table public.perfiles drop constraint perfiles_check;
