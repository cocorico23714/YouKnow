"use client";

import { useEffect, useState } from "react";
import { themesByGroup } from "@/lib/themes";
import type { ThemeId } from "@/lib/types";
import type { UILang } from "@/lib/i18n";

export default function Sidebar({
  active,
  onSelect,
  lang
}: {
  active: ThemeId;
  onSelect: (id: ThemeId) => void;
  lang: UILang;
}) {
  const groups = themesByGroup();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Les libellés de thème/groupe (lib/themes.ts) sont écrits en français.
  // Traduits une seule fois par changement de langue, uniquement si besoin.
  const [labels, setLabels] = useState<Record<string, string>>({});

  useEffect(() => {
    if (lang === "fr") {
      setLabels({});
      return;
    }
    let cancelled = false;
    const groupNames = groups.map((g) => g.group);
    const themeLabels = groups.flatMap((g) => g.themes.map((t) => t.label));
    const items = [...groupNames, ...themeLabels];

    fetch("/api/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items, targetLang: lang })
    })
      .then((r) => r.json())
      .then((json) => {
        if (cancelled) return;
        const translations: string[] = json.translations ?? items;
        const map: Record<string, string> = {};
        groupNames.forEach((name, i) => (map[`group:${name}`] = translations[i] ?? name));
        themeLabels.forEach((name, i) => (map[`theme:${name}`] = translations[groupNames.length + i] ?? name));
        setLabels(map);
      })
      .catch(() => {
        if (!cancelled) setLabels({});
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  return (
    <aside className="w-full md:w-64 shrink-0 md:sticky md:top-6 md:self-start md:max-h-[calc(100vh-3rem)] md:overflow-y-auto bg-paper rounded-2xl shadow-sm border border-line/60">
      <button
        onClick={() => setMobileOpen((v) => !v)}
        className="md:hidden w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-ink"
      >
        Thèmes
        <span className="text-ink-muted">{mobileOpen ? "▲" : "▼"}</span>
      </button>

      <div className={`p-4 pt-0 md:pt-4 ${mobileOpen ? "block" : "hidden"} md:block`}>
        {groups.map(({ group, themes }) => (
          <div key={group} className="mb-6 last:mb-0">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted mb-2 px-1">
              {labels[`group:${group}`] ?? group}
            </p>
            <ul className="space-y-0.5">
              {themes.map((th) => (
                <li key={th.id}>
                  <button
                    onClick={() => {
                      onSelect(th.id);
                      setMobileOpen(false);
                    }}
                    className={`w-full text-left text-sm px-3 py-1.5 rounded-md transition-colors border-l-2 ${
                      th.id === active
                        ? "bg-accent-soft text-accent font-medium border-accent"
                        : "border-transparent text-ink-secondary hover:bg-paper-soft hover:text-ink"
                    }`}
                  >
                    {labels[`theme:${th.label}`] ?? th.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </aside>
  );
}