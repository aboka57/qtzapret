import { describe, expect, it } from "vitest";
import { employeeSchema, isEmployeeComplete, isReservedPosition, selectablePositions } from "../lib/employee-schema";

describe("employee registration", () => {
  it("offers exactly the four self-selectable positions", () => {
    expect(selectablePositions(false)).toEqual([
      "Кассир Товарный", "Старший Товарный Кассир", "Приемосдатчик", "Оператор Тех. Конторы",
    ]);
  });
  it.each(["НТК", "НГР", "НАП ПАВЛОДАР"])("offers %s only to a super administrator", (position) => {
    expect(selectablePositions(false)).not.toContain(position);
    expect(selectablePositions(true)).toContain(position);
    expect(isReservedPosition(position)).toBe(true);
  });
  it("keeps НАП ПАВЛОДАР as one choice and excludes combined and split legacy titles", () => {
    expect(selectablePositions(true).slice(4)).toEqual(["НТК", "НГР", "НАП ПАВЛОДАР"]);
    expect(selectablePositions(true)).not.toContain("НАП");
    expect(selectablePositions(true)).not.toContain("ПАВЛОДАР");
    expect(selectablePositions(true)).not.toContain("НТК НГР НАП ПАВЛОДАР");
    expect(isReservedPosition("Приемосдатчик")).toBe(false);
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