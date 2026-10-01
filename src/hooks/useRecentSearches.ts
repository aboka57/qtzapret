import { useCallback, useEffect, useState } from "react";

const LIMIT = 5;

export function useRecentSearches(key: string) {
  const storageKey = `qtz-recent-${key}`;
  const [items, setItems] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) setItems(JSON.parse(raw) as string[]);
    } catch {
      /* ignore */
    }
  }, [storageKey]);

  const save = (next: string[]) => {
    setItems(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const add = useCallback(
    (value: string) => {
      const v = value.trim();
      if (!v) return;
      setItems((prev) => {
        const next = [v, ...prev.filter((p) => p.toLowerCase() !== v.toLowerCase())].slice(0, LIMIT);
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          /* ignore */
        }
        return next;
      });
    },
    [storageKey],
  );

  return { items, add, clear: () => save([]) };
}
