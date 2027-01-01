ALTER TABLE public.profiles DROP CONSTRAINT profiles_job_title_allowed;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_job_title_allowed CHECK (job_title IS NULL OR job_title IN ('Кассир Товарный', 'Старший Товарный Кассир', 'Приемосдатчик', 'Оператор Тех. Конторы', 'НТК', 'НГР', 'НАП ПАВЛОДАР', 'НАП', 'ПАВЛОДАР', 'НТК НГР НАП ПАВЛОДАР'));
CREATE OR REPLACE FUNCTION public.is_reserved_employee_position(p_title text)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT coalesce(p_title = ANY(ARRAY['НТК', 'НГР', 'НАП ПАВЛОДАР', 'НАП', 'ПАВЛОДАР', 'НТК НГР НАП ПАВЛОДАР']), false);
$$;
CREATE OR REPLACE FUNCTION public.set_employee_job_title(p_user_id uuid, p_job_title text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_super(auth.uid()) THEN
    RAISE EXCEPTION 'Только супер-администратор может назначать должности' USING ERRCODE = '42501';
  END IF;
  IF p_job_title IS NULL OR p_job_title NOT IN ('Кассир Товарный', 'Старший Товарный Кассир', 'Приемосдатчик', 'Оператор Тех. Конторы', 'НТК', 'НГР', 'НАП ПАВЛОДАР') THEN
    RAISE EXCEPTION 'Выберите должность из списка' USING ERRCODE = '22023';
  END IF;
  UPDATE public.profiles SET job_title = p_job_title WHERE id = p_user_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Профиль не найден'; END IF;
END;
$$;