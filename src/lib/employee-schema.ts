import { z } from "zod";

export const EMPLOYEE_POSITIONS = [
  "Кассир Товарный",
  "Старший Товарный Кассир",
  "Приемосдатчик",
  "Оператор Тех. Конторы",
] as const;
export const RESERVED_POSITION = "НТК НГР НАП ПАВЛОДАР";

export function selectablePositions(isSuper: boolean) {
  return isSuper ? [...EMPLOYEE_POSITIONS, RESERVED_POSITION] : [...EMPLOYEE_POSITIONS];
}

export const employeeSchema = z.object({
  first_name: z.string().trim().min(1, "Укажите имя").max(100, "Имя: не более 100 символов"),
  last_name: z.string().trim().min(1, "Укажите фамилию").max(100, "Фамилия: не более 100 символов"),
  job_title: z.enum([...EMPLOYEE_POSITIONS, RESERVED_POSITION], { error: "Выберите должность" }),
});

export function isEmployeeComplete(profile: { first_name: string | null; last_name: string | null; job_title: string | null } | null | undefined) {
  return employeeSchema.safeParse(profile).success;
}