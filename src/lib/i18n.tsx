import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import type { Lang } from "./domain";

const DICT = {
  appName: { ru: "QTZapret.kz", kz: "QTZapret.kz" },
  tagline: {
    ru: "Внутренняя база приказов и ограничений КТЖ",
    kz: "ҚТЖ бұйрықтары мен шектеулерінің ішкі базасы",
  },
  signIn: { ru: "Войти через Google", kz: "Google арқылы кіру" },
  signOut: { ru: "Выйти", kz: "Шығу" },
  openSystem: { ru: "Открыть систему", kz: "Жүйені ашу" },
  nav_dashboard: { ru: "Обзор", kz: "Шолу" },
  nav_check: { ru: "Полная проверка ограничений", kz: "Шектеулерді толық тексеру" },
  nav_orders: { ru: "Реестр приказов", kz: "Бұйрықтар тізілімі" },
  nav_archive: { ru: "Архив", kz: "Мұрағат" },
  nav_admin: { ru: "Администрирование", kz: "Әкімшілік" },
  admin_orders: { ru: "Приказы", kz: "Бұйрықтар" },
  admin_refs: { ru: "Справочники", kz: "Анықтамалықтар" },
  admin_users: { ru: "Пользователи", kz: "Пайдаланушылар" },
  admin_log: { ru: "История изменений", kz: "Өзгерістер тарихы" },
  smartSearch: {
    ru: "Например: Костанай крытый вагон, 684001 порожний вагон, уголь переадресовка",
    kz: "Мысалы: Қостанай жабық вагон, 684001 бос вагон, көмір қайта мекендеу",
  },
  search: { ru: "Искать", kz: "Іздеу" },
  activeBans: { ru: "Действующие запреты", kz: "Қолданыстағы тыйымдар" },
  activePermits: { ru: "Действующие разрешения", kz: "Қолданыстағы рұқсаттар" },
  activeApprovals: { ru: "Требуют согласования", kz: "Келісуді талап етеді" },
  latestOrders: { ru: "Последние добавленные приказы", kz: "Соңғы қосылған бұйрықтар" },
  quickFilters: { ru: "Быстрые фильтры", kz: "Жылдам сүзгілер" },
  stationFrom: { ru: "Станция отправления", kz: "Жіберу станциясы" },
  stationTo: { ru: "Станция назначения", kz: "Баратын станция" },
  stationCode: { ru: "Код станции", kz: "Станция коды" },
  wagonKind: { ru: "Род вагона", kz: "Вагон түрі" },
  wagonType: { ru: "Тип вагона", kz: "Вагон типі" },
  cargo: { ru: "Наименование груза", kz: "Жүк атауы" },
  cargoCode: { ru: "Код груза", kz: "Жүк коды" },
  consignee: { ru: "Грузополучатель", kz: "Жүк алушы" },
  consignor: { ru: "Грузоотправитель", kz: "Жүк жіберуші" },
  forwarder: { ru: "Экспедитор", kz: "Экспедитор" },
  operator: { ru: "Оператор", kz: "Оператор" },
  operation: { ru: "Вид операции", kz: "Операция түрі" },
  messageKind: { ru: "Вид сообщения", kz: "Қатынас түрі" },
  date: { ru: "Дата", kz: "Күні" },
  check: { ru: "Проверить", kz: "Тексеру" },
  reset: { ru: "Сбросить", kz: "Тазарту" },
  resultNoneTitle: { ru: "ЗАПРЕТА НЕТ", kz: "ТЫЙЫМ ЖОҚ" },
  resultNoneText: {
    ru: "В действующей базе данных запретов по указанным параметрам не найдено.",
    kz: "Қолданыстағы деректер базасында көрсетілген параметрлер бойынша тыйым табылмады.",
  },
  resultNoneWarn: {
    ru: "Отсутствие приказа в базе не является гарантией отсутствия ограничений за пределами данной базы.",
    kz: "Базада бұйрықтың болмауы осы базадан тыс шектеулердің жоқтығына кепілдік бермейді.",
  },
  resultBanTitle: { ru: "ЕСТЬ ЗАПРЕТ", kz: "ТЫЙЫМ БАР" },
  resultApprovalTitle: { ru: "НУЖНО СОГЛАСОВАНИЕ", kz: "КЕЛІСУ КЕРЕК" },
  resultMultiTitle: { ru: "ОБНАРУЖЕНЫ НЕСКОЛЬКО ПРИКАЗОВ", kz: "БІРНЕШЕ БҰЙРЫҚ АНЫҚТАЛДЫ" },
  resultMultiText: {
    ru: "Обнаружены несколько приказов с пересекающимися условиями. Необходимо ознакомиться со всеми указанными приказами.",
    kz: "Шарттары қайшы келетін бірнеше бұйрық анықталды. Барлық көрсетілген бұйрықтармен танысу қажет.",
  },
  matchedParams: { ru: "Совпавшие параметры", kz: "Сәйкес келген параметрлер" },
  orderNumber: { ru: "Номер приказа", kz: "Бұйрық нөмірі" },
  orderDate: { ru: "Дата приказа", kz: "Бұйрық күні" },
  title: { ru: "Название приказа", kz: "Бұйрық атауы" },
  fullText: { ru: "Полный текст приказа", kz: "Бұйрықтың толық мәтіні" },
  issuedBy: { ru: "Кем издан", kz: "Кім шығарды" },
  status: { ru: "Статус", kz: "Мәртебе" },
  kinds: { ru: "Тип приказа", kz: "Бұйрық түрі" },
  validity: { ru: "Срок действия", kz: "Қолданылу мерзімі" },
  validityKind: { ru: "Вариант срока действия", kz: "Мерзім нұсқасы" },
  validFrom: { ru: "Дата начала", kz: "Басталу күні" },
  validTo: { ru: "Дата окончания", kz: "Аяқталу күні" },
  attachments: { ru: "Прикреплённые документы", kz: "Тіркелген құжаттар" },
  history: { ru: "История изменений", kz: "Өзгерістер тарихы" },
  open: { ru: "Открыть", kz: "Ашу" },
  download: { ru: "Скачать", kz: "Жүктеу" },
  save: { ru: "Сохранить", kz: "Сақтау" },
  cancel: { ru: "Отмена", kz: "Болдырмау" },
  edit: { ru: "Редактировать", kz: "Өңдеу" },
  archive: { ru: "В архив", kz: "Мұрағатқа" },
  cancelOrder: { ru: "Отменить приказ", kz: "Бұйрықтың күшін жою" },
  delete: { ru: "Удалить", kz: "Жою" },
  newOrder: { ru: "Добавить приказ", kz: "Бұйрық қосу" },
  editOrder: { ru: "Редактирование приказа", kz: "Бұйрықты өңдеу" },
  ordersFound: { ru: "Найдено приказов", kz: "Табылған бұйрықтар" },
  nothingFound: { ru: "Ничего не найдено", kz: "Ештеңе табылмады" },
  filters: { ru: "Фильтры", kz: "Сүзгілер" },
  stations: { ru: "Станции", kz: "Станциялар" },
  wagons: { ru: "Вагоны", kz: "Вагондар" },
  cargos: { ru: "Грузы", kz: "Жүктер" },
  counterparties: { ru: "Контрагенты", kz: "Контрагенттер" },
  exclusions: { ru: "Исключения", kz: "Ерекшеліктер" },
  ownership: { ru: "Принадлежность вагонов", kz: "Вагондардың тиесілігі" },
  approvalWith: { ru: "С кем требуется согласование", kz: "Кіммен келісу қажет" },
  notes: { ru: "Примечания", kz: "Ескертпелер" },
  author: { ru: "Автор записи", kz: "Жазба авторы" },
  addedAt: { ru: "Дата добавления", kz: "Қосылған күні" },
  onlyStaff: { ru: "Раздел доступен администраторам", kz: "Бөлім әкімшілерге қолжетімді" },
  role: { ru: "Роль", kz: "Рөл" },
  makeAdmin: { ru: "Назначить администратором", kz: "Әкімші етіп тағайындау" },
  makeUser: { ru: "Снять права администратора", kz: "Әкімші құқығын алу" },
  archiveNote: {
    ru: "Истёкшие и отменённые приказы автоматически попадают в архив и не участвуют в проверке ограничений.",
    kz: "Мерзімі өткен және күші жойылған бұйрықтар мұрағатқа автоматты түрде түседі және шектеу тексеруіне қатыспайды.",
  },
  hintMultiCondition: {
    ru: "Пустое поле означает «любое значение». Несколько значений вводите через запятую.",
    kz: "Бос өріс «кез келген мән» дегенді білдіреді. Бірнеше мәнді үтірмен енгізіңіз.",
  },
  addValue: { ru: "Добавить", kz: "Қосу" },
  loading: { ru: "Загрузка…", kz: "Жүктелуде…" },
  noAccess: { ru: "Доступ запрещён", kz: "Қол жетімсіз" },
  deleted: { ru: "Приказ удалён", kz: "Бұйрық жойылды" },

} as const;

export type DictKey = keyof typeof DICT;

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (k: DictKey) => string };

const I18nContext = createContext<Ctx>({ lang: "ru", setLang: () => {}, t: (k) => DICT[k].ru });

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("ru");

  useEffect(() => {
    const stored = window.localStorage.getItem("ktztrue-lang");
    if (stored === "kz" || stored === "ru") setLangState(stored);
  }, []);

  const setLang = (l: Lang) => {
    setLangState(l);
    window.localStorage.setItem("ktztrue-lang", l);
  };

  return (
    <I18nContext.Provider value={{ lang, setLang, t: (k) => DICT[k][lang] }}>{children}</I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
