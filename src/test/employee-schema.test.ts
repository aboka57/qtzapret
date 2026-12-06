import { describe, expect, it } from "vitest";
import { employeeSchema, isEmployeeComplete, selectablePositions } from "../lib/employee-schema";

describe("employee registration", () => {
  it("offers exactly the four self-selectable positions", () => {
    expect(selectablePositions(false)).toEqual([
      "Кассир Товарный", "Старший Товарный Кассир", "Приемосдатчик", "Оператор Тех. Конторы",
    ]);
  });
  it("offers the reserved position only to a super administrator", () => {
    expect(selectablePositions(false)).not.toContain("НТК НГР НАП ПАВЛОДАР");
    expect(selectablePositions(true)).toContain("НТК НГР НАП ПАВЛОДАР");
  });
  it("requires first name, last name and job title", () => {
    const valid = { first_name: "Алия", last_name: "Омарова", job_title: "Кассир Товарный" };
    expect(isEmployeeComplete(valid)).toBe(true);
    for (const field of ["first_name", "last_name", "job_title"]) {
      expect(isEmployeeComplete({ ...valid, [field]: " " })).toBe(false);
    }
    expect(isEmployeeComplete(null)).toBe(false);
  });
  it("rejects unlisted positions and trims names", () => {
    expect(employeeSchema.safeParse({ first_name: "Алия", last_name: "Омарова", job_title: "Начальник" }).success).toBe(false);
    expect(employeeSchema.parse({ first_name: " Алия ", last_name: " Омарова ", job_title: "Приемосдатчик" }).first_name).toBe("Алия");
  });
});