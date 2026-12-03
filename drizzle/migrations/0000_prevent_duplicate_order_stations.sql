CREATE OR REPLACE FUNCTION public.find_order_duplicates(p_orders jsonb)
RETURNS TABLE(input_id uuid, order_id uuid, order_number text, stations text[])
LANGUAGE sql
STABLE
SET search_path = public
AS $function$
  WITH input AS (
    SELECT *
    FROM jsonb_to_recordset(p_orders) AS x(
      id uuid,
      number text,
      stations_to text[],
      stations_from text[],
      stations_any text[],
      station_codes text[]
    )
  )
  SELECT
    i.id AS input_id,
    o.id AS order_id,
    o.number AS order_number,
    o.stations_to || o.stations_from || o.stations_any || o.station_codes AS stations
  FROM input i
  JOIN public.orders o
    ON o.id <> i.id
   AND regexp_replace(upper(coalesce(o.number, '')), '[^A-ZА-ЯЁӘІҢҒҮҰҚӨҺ0-9]', '', 'g') =
       regexp_replace(upper(coalesce(i.number, '')), '[^A-ZА-ЯЁӘІҢҒҮҰҚӨҺ0-9]', '', 'g')
  WHERE regexp_replace(upper(coalesce(i.number, '')), '[^A-ZА-ЯЁӘІҢҒҮҰҚӨҺ0-9]', '', 'g') <> ''
    AND (
      (
        cardinality(coalesce(i.stations_to, '{}') || coalesce(i.stations_from, '{}') || coalesce(i.stations_any, '{}') || coalesce(i.station_codes, '{}')) = 0
        AND cardinality(o.stations_to || o.stations_from || o.stations_any || o.station_codes) = 0
      )
      OR EXISTS (
        SELECT 1
        FROM unnest(coalesce(i.stations_to, '{}') || coalesce(i.stations_from, '{}') || coalesce(i.stations_any, '{}') || coalesce(i.station_codes, '{}')) AS new_station(value)
        JOIN unnest(o.stations_to || o.stations_from || o.stations_any || o.station_codes) AS old_station(value)
          ON regexp_replace(upper(coalesce(new_station.value, '')), '[^A-ZА-ЯЁӘІҢҒҮҰҚӨҺ0-9]', '', 'g') =
             regexp_replace(upper(coalesce(old_station.value, '')), '[^A-ZА-ЯЁӘІҢҒҮҰҚӨҺ0-9]', '', 'g')
        WHERE regexp_replace(upper(coalesce(new_station.value, '')), '[^A-ZА-ЯЁӘІҢҒҮҰҚӨҺ0-9]', '', 'g') <> ''
      )
    );
$function$;

REVOKE ALL ON FUNCTION public.find_order_duplicates(jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.find_order_duplicates(jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.prevent_duplicate_order_station()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $function$
DECLARE
  normalized_number text;
  existing_number text;
BEGIN
  normalized_number := regexp_replace(upper(coalesce(NEW.number, '')), '[^A-ZА-ЯЁӘІҢҒҮҰҚӨҺ0-9]', '', 'g');
  IF normalized_number = '' THEN
    RETURN NEW;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(normalized_number, 0));

  SELECT o.number
  INTO existing_number
  FROM public.orders o
  WHERE o.id <> NEW.id
    AND regexp_replace(upper(coalesce(o.number, '')), '[^A-ZА-ЯЁӘІҢҒҮҰҚӨҺ0-9]', '', 'g') = normalized_number
    AND (
      (
        cardinality(NEW.stations_to || NEW.stations_from || NEW.stations_any || NEW.station_codes) = 0
        AND cardinality(o.stations_to || o.stations_from || o.stations_any || o.station_codes) = 0
      )
      OR EXISTS (
        SELECT 1
        FROM unnest(NEW.stations_to || NEW.stations_from || NEW.stations_any || NEW.station_codes) AS new_station(value)
        JOIN unnest(o.stations_to || o.stations_from || o.stations_any || o.station_codes) AS old_station(value)
          ON regexp_replace(upper(coalesce(new_station.value, '')), '[^A-ZА-ЯЁӘІҢҒҮҰҚӨҺ0-9]', '', 'g') =
             regexp_replace(upper(coalesce(old_station.value, '')), '[^A-ZА-ЯЁӘІҢҒҮҰҚӨҺ0-9]', '', 'g')
        WHERE regexp_replace(upper(coalesce(new_station.value, '')), '[^A-ZА-ЯЁӘІҢҒҮҰҚӨҺ0-9]', '', 'g') <> ''
      )
    )
  LIMIT 1;

  IF existing_number IS NOT NULL THEN
    RAISE EXCEPTION USING
      ERRCODE = '23505',
      MESSAGE = format('Приказ №%s с такой станцией уже есть в базе', NEW.number),
      DETAIL = format('Совпадает с приказом №%s. Измените номер или станции.', existing_number);
  END IF;

  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.prevent_duplicate_order_station() FROM public, anon, authenticated;

CREATE TRIGGER orders_prevent_duplicate_station
BEFORE INSERT OR UPDATE OF number, stations_to, stations_from, stations_any, station_codes ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.prevent_duplicate_order_station();