ALTER TABLE public.profiles DROP CONSTRAINT profiles_job_title_allowed;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_job_title_allowed CHECK (job_title IS NULL OR job_title IN ('Кассир Товарный', 'Старший Товарный Кассир', 'Приемосдатчик', 'Оператор Тех. Конторы', 'НТК', 'НГР', 'НАП', 'ПАВЛОДАР', 'НТК НГР НАП ПАВЛОДАР'));
CREATE OR REPLACE FUNCTION public.is_reserved_employee_position(p_title text)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT coalesce(p_title = ANY(ARRAY['НТК', 'НГР', 'НАП', 'ПАВЛОДАР', 'НТК НГР НАП ПАВЛОДАР']), false);
$$;
REVOKE ALL ON FUNCTION public.is_reserved_employee_position(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_reserved_employee_position(text) TO authenticated, service_role;
CREATE OR REPLACE FUNCTION public.guard_employee_position()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF (TG_OP = 'INSERT' AND public.is_reserved_employee_position(NEW.job_title)) OR
     (TG_OP = 'UPDATE' AND NEW.job_title IS DISTINCT FROM OLD.job_title AND (public.is_reserved_employee_position(NEW.job_title) OR public.is_reserved_employee_position(OLD.job_title))) THEN
    IF auth.uid() IS NULL OR NOT public.is_super(auth.uid()) THEN
      RAISE EXCEPTION 'Только супер-администратор может назначать или менять особую должность' USING ERRCODE = '42501';
    END IF;
  END IF;
  IF NEW.first_name IS NOT NULL AND (length(btrim(NEW.first_name)) < 1 OR length(NEW.first_name) > 100) THEN
    RAISE EXCEPTION 'Укажите имя (до 100 символов)' USING ERRCODE = '22023';
  END IF;
  IF NEW.last_name IS NOT NULL AND (length(btrim(NEW.last_name)) < 1 OR length(NEW.last_name) > 100) THEN
    RAISE EXCEPTION 'Укажите фамилию (до 100 символов)' USING ERRCODE = '22023';
  END IF;
  IF NEW.first_name IS NOT NULL AND NEW.last_name IS NOT NULL THEN
    NEW.full_name := btrim(NEW.last_name) || ' ' || btrim(NEW.first_name);
  END IF;
  RETURN NEW;
END;
$$;