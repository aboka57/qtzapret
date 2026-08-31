import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Ktztrue.kz — база приказов и ограничений КТЖ" },
      {
        name: "description",
        content:
          "Внутренняя база приказов КТЖ: быстрая проверка запретов, разрешений и согласований по станциям, вагонам и грузам.",
      },
      { property: "og:title", content: "Ktztrue.kz — база приказов и ограничений КТЖ" },
      {
        property: "og:description",
        content: "Проверьте за секунды: есть ли запрет, разрешение или требуется согласование.",
      },
    ],
  }),
  beforeLoad: () => {
    throw redirect({ to: "/check" });
  },
  component: () => null,
});
