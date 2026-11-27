import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type AiOrder = {
  number: string;
  order_date: string;
  title: string;
  full_text: string;
  valid_to: string;
  stations_to: string[];
  cargo_names: string[];
};

const str = { type: "string" } as const;
const arr = { type: "array", items: { type: "string" } } as const;
const schema = {
  type: "object",
  additionalProperties: false,
  required: ["orders"],
  properties: {
    orders: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["number", "order_date", "title", "full_text", "valid_to", "stations_to", "cargo_names"],
        properties: {
          number: str, order_date: str, title: str, full_text: str, valid_to: str,
          stations_to: arr, cargo_names: arr,
        },
      },
    },
  },
};

const INSTRUCTIONS = `Ты разбираешь фрагмент документа со списком приказов/телеграмм АО «КТЖ» о запретах, ограничениях, разрешениях и согласованиях перевозок.
Найди КАЖДЫЙ отдельный приказ, независимо от формата (таблица с любыми колонками в любом порядке, сплошной текст, нумерованный список, телеграммы).
Для каждого верни:
- number: номер приказа/телеграммы без «№» (если нет — пустая строка);
- order_date: дата приказа в формате ГГГГ-ММ-ДД (пусто, если нет);
- title: короткое название сути (до 120 символов), например «Запрет погрузки зерна на ст. Алматы-1»;
- full_text: полный исходный текст этого приказа дословно, без сокращений;
- valid_to: дата окончания действия ГГГГ-ММ-ДД (пусто, если не указана или «до особого распоряжения»);
- stations_to: станции назначения, только названия, без «ст.» (пустой массив, если нет);
- cargo_names: названия грузов (пустой массив, если нет).
Ничего не выдумывай: только то, что есть в тексте. Двузначный год 26 → 2026.`;

export const extractOrdersAI = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ text: z.string().min(1).max(40000) }).parse(d))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { data: roles } = await context.supabase
      .from("user_roles").select("role").eq("user_id", context.userId);
    const staff = (roles ?? []).some((r) => r.role === "admin" || r.role === "super_admin");
    if (!staff) return { orders: [] as AiOrder[], error: "Нет доступа" };

    const { generateResponse, GatewayError } = await import("@lovable.dev/ai-gateway");
    try {
      const res = await generateResponse({
        model: "openai/gpt-6-astra",
        instructions: INSTRUCTIONS,
        input: [{ role: "user", content: data.text }],
        text: { format: { type: "json_schema", name: "orders", schema, strict: true } },
      });
      const r = res as unknown as { output_text?: string; output?: { content?: { type: string; text?: string }[] }[] };
      const out =
        r.output_text ??
        (r.output ?? []).flatMap((o) => o.content ?? []).filter((c) => c.type === "output_text").map((c) => c.text ?? "").join("");
      const parsed = JSON.parse(out || "{}") as { orders?: AiOrder[] };
      return { orders: parsed.orders ?? [], error: null as string | null };
    } catch (e) {
      console.error("extractOrdersAI failed", e);
      if (e instanceof GatewayError && e.httpStatus === 402) return { orders: [], error: "Закончились кредиты ИИ" };
      if (e instanceof GatewayError && e.httpStatus === 429) return { orders: [], error: "Слишком много запросов, попробуйте через минуту" };
      return { orders: [], error: "ИИ не смог разобрать фрагмент" };
    }
  });
