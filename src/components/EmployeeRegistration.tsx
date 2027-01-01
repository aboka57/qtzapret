import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { LogOut, Save } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { employeeSchema, isEmployeeComplete, isReservedPosition, selectablePositions } from "@/lib/employee-schema";
import { fetchEmployeeProfile, saveEmployeeProfile } from "@/lib/employees";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TrainLoaderMini } from "@/components/TrainLoader";

export function EmployeeRegistration() {
  const qc = useQueryClient();
  const { user, isSuper } = useAuth();
  const { lang } = useI18n();
  const ru = lang === "ru";
  const query = useQuery({
    queryKey: ["employee-profile", user?.id],
    queryFn: () => {
      if (!user) throw new Error("Требуется вход");
      return fetchEmployeeProfile(user.id);
    },
    enabled: !!user,
    retry: 1,
  });
  if (!user || query.isPending || isEmployeeComplete(query.data)) return null;

  return (
    <Dialog open>
      <DialogContent className="panel w-[calc(100%_-_2rem)] max-w-md max-h-[90dvh] overflow-y-auto rounded-lg [&>button]:hidden"
        onEscapeKeyDown={(e) => e.preventDefault()} onPointerDownOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{ru ? "Регистрация сотрудника" : "Қызметкерді тіркеу"}</DialogTitle>
          <DialogDescription>{ru ? "Данные сотрудника КТЖ" : "ҚТЖ қызметкерінің деректері"}</DialogDescription>
        </DialogHeader>
        {query.isError ? (
          <div className="space-y-3">
            <p role="alert" className="text-sm text-ban">{ru ? "Не удалось загрузить данные сотрудника." : "Қызметкер деректері жүктелмеді."}</p>
            <Button onClick={() => void query.refetch()}>{ru ? "Повторить" : "Қайталау"}</Button>
          </div>
        ) : (
          <RegistrationForm key={user.id} id={user.id} isSuper={isSuper} initial={query.data ?? null} />
        )}
        <div className="flex justify-center">
          <Button variant="ghost" size="sm" onClick={async () => {
            await qc.cancelQueries();
            qc.clear();
            await supabase.auth.signOut();
            window.location.replace("/auth");
          }}>
            <LogOut className="mr-2 h-4 w-4" />{ru ? "Выйти" : "Шығу"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function RegistrationForm({ id, isSuper, initial }: {
  id: string;
  isSuper: boolean;
  initial: Awaited<ReturnType<typeof fetchEmployeeProfile>> | null;
}) {
  const { lang } = useI18n();
  const ru = lang === "ru";
  const qc = useQueryClient();
  const [firstName, setFirstName] = useState(initial?.first_name ?? "");
  const [lastName, setLastName] = useState(initial?.last_name ?? "");
  const [title, setTitle] = useState(initial?.job_title ?? "");
  const [error, setError] = useState("");
  const reserved = !isSuper && isReservedPosition(initial?.job_title);
  const mutation = useMutation({
    mutationFn: saveEmployeeProfile,
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["employee-profile", id] }),
        qc.invalidateQueries({ queryKey: ["app-users"] }),
      ]);
    },
    onError: () => setError(ru ? "Не удалось сохранить данные. Проверьте соединение и повторите." : "Деректер сақталмады. Байланысты тексеріп, қайталаңыз."),
  });
  return (
    <form className="space-y-4" onSubmit={(e) => {
      e.preventDefault();
      setError("");
      const result = employeeSchema.safeParse({ first_name: firstName, last_name: lastName, job_title: title });
      if (!result.success) {
        setError(ru ? result.error.issues[0]?.message ?? "Проверьте поля" : "Аты-жөніңізді және лауазымды көрсетіңіз");
        return;
      }
      mutation.mutate(result.data);
    }}>
      <div className="space-y-2">
        <Label htmlFor="employee-first-name">{ru ? "Имя" : "Аты"}</Label>
        <Input id="employee-first-name" autoComplete="given-name" value={firstName} onChange={(e) => setFirstName(e.target.value)} maxLength={100} required disabled={mutation.isPending} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="employee-last-name">{ru ? "Фамилия" : "Тегі"}</Label>
        <Input id="employee-last-name" autoComplete="family-name" value={lastName} onChange={(e) => setLastName(e.target.value)} maxLength={100} required disabled={mutation.isPending} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="employee-position">{ru ? "Должность" : "Лауазымы"}</Label>
        {reserved ? <p className="text-sm text-primary">{title}</p> : (
          <Select value={title} onValueChange={setTitle} disabled={mutation.isPending}>
            <SelectTrigger id="employee-position"><SelectValue placeholder={ru ? "Выберите должность" : "Лауазымды таңдаңыз"} /></SelectTrigger>
            <SelectContent>{selectablePositions(isSuper).map((position) => <SelectItem key={position} value={position}>{position}</SelectItem>)}</SelectContent>
          </Select>
        )}
      </div>
      {error && <p role="alert" className="error-semaphore text-sm text-ban">{error}</p>}
      <Button type="submit" className="press w-full" disabled={mutation.isPending}>
        {mutation.isPending ? <TrainLoaderMini label={ru ? "сохраняем…" : "сақталуда…"} /> : <><Save className="mr-2 h-4 w-4" />{ru ? "Завершить регистрацию" : "Тіркеуді аяқтау"}</>}
      </Button>
    </form>
  );
}