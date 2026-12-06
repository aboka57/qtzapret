ALTER TABLE public.profiles ADD COLUMN first_name text, ADD COLUMN last_name text, ADD COLUMN job_title text;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_job_title_allowed CHECK (job_title IS NULL OR job_title IN ('Кассир Товарный', 'Старший Товарный Кассир', 'Приемосдатчик', 'Оператор Тех. Конторы', 'НТК НГР НАП ПАВЛОДАР'));

CREATE OR REPLACE FUNCTION public.guard_employee_position()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF (TG_OP = 'INSERT' AND NEW.job_title = 'НТК НГР НАП ПАВЛОДАР') OR
     (TG_OP = 'UPDATE' AND NEW.job_title IS DISTINCT FROM OLD.job_title AND (NEW.job_title = 'НТК НГР НАП ПАВЛОДАР' OR OLD.job_title = 'НТК НГР НАП ПАВЛОДАР')) THEN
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
CREATE TRIGGER guard_employee_position BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.guard_employee_position();

CREATE OR REPLACE FUNCTION public.save_employee_profile(p_first_name text, p_last_name text, p_job_title text)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Требуется вход' USING ERRCODE = '42501'; END IF;
  IF p_first_name IS NULL OR length(btrim(p_first_name)) NOT BETWEEN 1 AND 100 OR p_last_name IS NULL OR length(btrim(p_last_name)) NOT BETWEEN 1 AND 100 OR p_job_title IS NULL THEN
    RAISE EXCEPTION 'Укажите имя, фамилию и должность' USING ERRCODE = '22023';
  END IF;
  UPDATE public.profiles SET first_name = btrim(p_first_name), last_name = btrim(p_last_name), job_title = p_job_title WHERE id = auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'Профиль не найден'; END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.save_employee_profile(text,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_employee_profile(text,text,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.set_employee_job_title(p_user_id uuid, p_job_title text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_super(auth.uid()) THEN
    RAISE EXCEPTION 'Только супер-администратор может назначать должности' USING ERRCODE = '42501';
  END IF;
  IF p_job_title IS NULL THEN RAISE EXCEPTION 'Выберите должность' USING ERRCODE = '22023'; END IF;
  UPDATE public.profiles SET job_title = p_job_title WHERE id = p_user_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Профиль не найден'; END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.set_employee_job_title(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_employee_job_title(uuid,text) TO authenticated;
