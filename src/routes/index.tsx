import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Archive, ClipboardList, Database, LogIn, ScanSearch, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";

import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { TrainLoader } from "@/components/TrainLoader";
import { fetchSiteStats } from "@/lib/orders";
import { PageTransition, StaggerItem, StaggerList } from "@/components/PageTransition";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "QTZapret.kz — база приказов и ограничений КТЖ" },
      {
        name: "description",
        content:
          "Внутренняя база приказов КТЖ: за секунды проверьте, есть ли запрет, разрешение или нужно согласование по станции, вагону и грузу.",
      },
      { property: "og:title", content: "QTZapret.kz — база приказов и ограничений КТЖ" },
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
  const navigate = useNavigate();
  const [number, setNumber] = useState("");

  // Вошедший пользователь сразу попадает в систему — без повторного «Открыть систему».
  useEffect(() => {
    if (!loading && user) {
      void navigate({ to: "/check", replace: true });
    }
  }, [loading, user, navigate]);

  const [station, setStation] = useState("");
  const { data: stats } = useQuery({ queryKey: ["site-stats"], queryFn: fetchSiteStats, staleTime: 60 * 1000 });

  if (user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <TrainLoader label="состав уже на путях — заходим в систему…" />
      </div>
    );
  }

  const openQuickSearch = () => {
    const search = { number: number.trim(), station: station.trim() };
    if (!user) {
      window.sessionStorage.setItem("qtz-quick-search", JSON.stringify(search));
      void navigate({ to: "/auth", search: { redirect: "/check" } });
      return;
    }
    void navigate({ to: "/check", search });
  };

  return (
    <div className="min-h-screen">
      <header className="glass sticky top-0 z-40 flex h-16 items-center gap-3 px-4">
        <Logo className="h-9 sm:h-10" />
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

      <PageTransition routeKey="home">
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

          <form
            className="mt-8 max-w-2xl space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              openQuickSearch();
            }}
          >
            <p className="font-mono text-xs font-semibold text-baby-blue">БЫСТРЫЙ ПОИСК</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input value={number} onChange={(e) => setNumber(e.target.value)} placeholder="Номер приказа" />
              <Input value={station} onChange={(e) => setStation(e.target.value)} placeholder="Станция назначения" />
            </div>
            <Button type="submit" size="lg" className="press w-full glow-ring">
              <ScanSearch className="mr-2 h-5 w-5" />
              Найти ограничение
            </Button>
            {!user && (
              <p className="text-center text-xs text-muted-foreground">
                После нажатия потребуется вход сотрудника КТЖ.
              </p>
            )}
            <Button asChild variant="outline" size="sm" className="press w-full border-primary/50">
              <Link to="/check">Открыть полную проверку ограничений</Link>
            </Button>
            {stats && (
              <p className="flex items-center justify-center gap-2 pt-1 font-mono text-[11px] text-muted-foreground">
                <Database className="h-3.5 w-3.5 text-primary" />
                База: {stats.active_count} действующих приказов
                {stats.last_added &&
                  ` · обновлена ${new Date(stats.last_added).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}`}
              </p>
            )}
          </form>
        </section>

        <StaggerList>
        <section className="mt-10 grid gap-4 sm:grid-cols-2">
          {SECTIONS.map((s) => (
            <StaggerItem key={s.title}>
            <article className="glass rail-card h-full rounded-xl p-5 transition-transform duration-200 hover:-translate-y-1">
              <span className="chrome mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg text-primary">
                <s.icon className="h-5 w-5" />
              </span>
              <h2 className="text-base font-semibold text-foreground">{s.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
            </article>
            </StaggerItem>
          ))}
        </section>
        </StaggerList>

        <section className="glass mt-10 rounded-xl p-5 text-xs text-muted-foreground">
          Отсутствие приказа в базе не является гарантией отсутствия ограничений за её пределами.
          Всегда сверяйтесь с полным текстом приказа.
        </section>
      </main>
      </PageTransition>

      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        QTZapret.kz — внутренняя база приказов и ограничений КТЖ
      </footer>
    </div>
  );
}
