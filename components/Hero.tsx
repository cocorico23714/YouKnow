import { t, type UILang } from "@/lib/i18n";

export default function Hero({ lang }: { lang: UILang }) {
  return (
    <div
      className="rounded-2xl shadow-sm border border-line/60 p-6 md:p-9 mb-8"
      style={{ background: "linear-gradient(135deg, #FFFFFF 0%, #F0F8FA 100%)" }}
    >
      <div className="flex items-start gap-4 mb-5">
        <div className="w-12 h-12 rounded-full bg-accent-soft flex items-center justify-center shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/errol-icon.svg" alt="Errol" className="w-7 h-7" />
        </div>
        <div className="pt-1">
          <p className="text-xs uppercase tracking-wider text-accent font-medium">
            {t(lang, "heroKicker")}
          </p>
        </div>
      </div>

      <h2 className="font-display text-2xl md:text-[32px] text-ink leading-[1.25] mb-3 max-w-2xl tracking-tight">
        {t(lang, "heroTitle")}
      </h2>
      <p className="text-[15px] text-ink-secondary leading-relaxed max-w-2xl mb-7">
        {t(lang, "heroBody")}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-6 border-t border-line/60">
        <div className="flex gap-3">
          <span className="w-1.5 h-1.5 rounded-full bg-accent mt-1.5 shrink-0" />
          <div>
            <p className="text-sm font-medium text-ink mb-1">{t(lang, "pillarAccessTitle")}</p>
            <p className="text-xs text-ink-muted leading-relaxed">{t(lang, "pillarAccessBody")}</p>
          </div>
        </div>
        <div className="flex gap-3">
          <span className="w-1.5 h-1.5 rounded-full bg-accent mt-1.5 shrink-0" />
          <div>
            <p className="text-sm font-medium text-ink mb-1">{t(lang, "pillarAnglesTitle")}</p>
            <p className="text-xs text-ink-muted leading-relaxed">{t(lang, "pillarAnglesBody")}</p>
          </div>
        </div>
        <div className="flex gap-3">
          <span className="w-1.5 h-1.5 rounded-full bg-accent mt-1.5 shrink-0" />
          <div>
            <p className="text-sm font-medium text-ink mb-1">{t(lang, "pillarScenariosTitle")}</p>
            <p className="text-xs text-ink-muted leading-relaxed">{t(lang, "pillarScenariosBody")}</p>
          </div>
        </div>
      </div>
    </div>
  );
}