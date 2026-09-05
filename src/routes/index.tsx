import { createFileRoute, Link } from "@tanstack/react-router";
import { Archive, ClipboardList, Lock, LogIn, ScanSearch, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ktzapret.kz — база приказов и ограничений КТЖ" },
      {
        name: "description",
        content:
          "Внутренняя база приказов КТЖ: за секунды проверьте, есть ли запрет, разрешение или нужно согласование по станции, вагону и грузу.",
      },
      { property: "og:title", content: "ktzapret.kz — база приказов и ограничений КТЖ" },
      {
        property: "og:description",
        content: "Проверка запретов, разрешений и согласований по приказам КТЖ.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LandingPage,
});

const SECTIONS = [
  {
    icon: ScanSearch,
    title: "Проверка ограничений",
    text: "Укажите станцию назначения, род вагона, груз или получателя — система покажет, есть ли запрет, разрешение или требуется согласование.",
  },
  {
    icon: ClipboardList,
    title: "Реестр приказов",
    text: "Все действующие приказы с фильтрами по типу и сортировкой: по номеру, дате, станции или дате добавления.",
  },
  {
    icon: Archive,
    title: "Архив",
    text: "Приказы с истёкшим сроком автоматически уходят в архив и больше не участвуют в проверке.",
  },
  {
    icon: ShieldCheck,
    title: "Контроль доступа",
    text: "Приказы добавляют и удаляют администраторы. Назначать администраторов может только супер-администратор.",
  },
];

function LandingPage() {
  const { user, loading } = useAuth();

  return (
    <div className="min-h-screen">
      <header className="glass sticky top-0 z-40 flex h-16 items-center gap-3 px-4">
        <span className="chrome flex h-9 w-9 items-center justify-center overflow-hidden rounded-full">
          <img src="/ktz-logo.png" alt="ktzapret.kz" className="h-full w-full object-contain p-0.5" />
        </span>
        <span className="chrome-text text-base font-bold tracking-wide">ktzapret.kz</span>
        <div className="ml-auto">
          {user ? (
            <Button asChild size="sm" className="press">
              <Link to="/check">Открыть систему</Link>
            </Button>
          ) : (
            <Button asChild size="sm" className="press">
              <Link to="/auth">
                <LogIn className="mr-2 h-4 w-4" />
                Войти
              </Link>
            </Button>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12">
        <section className="panel relative overflow-hidden rounded-2xl p-8 sm:p-12">
          <div className="sheen pointer-events-none absolute inset-0 rounded-2xl" />
          <p className="font-mono text-xs tracking-[0.3em] text-baby-blue/80">КТЖ · ВНУТРЕННЯЯ БАЗА</p>
          <h1 className="chrome-text mt-3 text-3xl font-extrabold sm:text-5xl">
            Есть ли запрет прямо сейчас?
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-foreground/90 sm:text-base">
            База приказов и ограничений КТЖ. Проверьте за секунды, можно ли оформить вагон, принять
            груз к перевозке или сделать переадресовку — и прочитайте сам приказ целиком.
          </p>

          <div className="mt-8 max-w-xl space-y-3">
            {user ? (
              <Button asChild size="lg" className="press w-full glow-ring">
                <Link to="/check">
                  <ScanSearch className="mr-2 h-5 w-5" />
                  Проверить ограничение
                </Link>
              </Button>
            ) : (
              <>
                <Button size="lg" disabled className="w-full opacity-70">
                  <Lock className="mr-2 h-5 w-5" />
                  Проверить ограничение
                </Button>
                <p className="text-center text-xs text-muted-foreground">
                  {loading ? "Проверяем доступ…" : "Сначала авторизуйтесь — проверка доступна работникам КТЖ."}
                </p>
                <Button asChild variant="outline" size="lg" className="press w-full border-primary/50">
                  <Link to="/auth" search={{ redirect: "/check" }}>
                    <LogIn className="mr-2 h-5 w-5" />
                    Войти
                  </Link>
                </Button>
              </>
            )}
          </div>
        </section>

        <section className="mt-10 grid gap-4 sm:grid-cols-2">
          {SECTIONS.map((s) => (
            <article key={s.title} className="glass rounded-xl p-5">
              <span className="chrome mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg text-primary">
                <s.icon className="h-5 w-5" />
              </span>
              <h2 className="text-base font-semibold text-foreground">{s.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
            </article>
          ))}
        </section>

        <section className="glass mt-10 rounded-xl p-5 text-xs text-muted-foreground">
          Отсутствие приказа в базе не является гарантией отсутствия ограничений за её пределами.
          Всегда сверяйтесь с полным текстом приказа.
        </section>
      </main>

      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        ktzapret.kz — внутренняя база приказов и ограничений КТЖ
      </footer>
    </div>
  );
}
