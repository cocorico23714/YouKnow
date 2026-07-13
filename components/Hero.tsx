import { t, type UILang } from "@/lib/i18n";

export default function Hero({ lang }: { lang: UILang }) {
  return (
    <div
      className="rounded-2xl shadow-sm border border-line/60 p-6 md:p-8 mb-8"
      style={{ background: "linear-gradient(135deg, #FFFFFF 0%, #F0F8FA 100%)" }}
    >
      <p className="text-xs uppercase tracking-wider text-accent font-medium mb-2">
        {t(lang, "heroKicker")}
      </p>
      <h2 className="font-display text-2xl md:text-3xl text-ink leading-snug mb-3 max-w-2xl">
        {t(lang, "heroTitle")}
      </h2>
      <p className="text-[15px] text-ink-secondary leading-relaxed max-w-2xl mb-6">
        {t(lang, "heroBody")}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <p className="text-sm font-medium text-ink mb-1">{t(lang, "pillarAccessTitle")}</p>
          <p className="text-xs text-ink-muted leading-relaxed">{t(lang, "pillarAccessBody")}</p>
        </div>
        <div>
          <p className="text-sm font-medium text-ink mb-1">{t(lang, "pillarAnglesTitle")}</p>
          <p className="text-xs text-ink-muted leading-relaxed">{t(lang, "pillarAnglesBody")}</p>
        </div>
        <div>
          <p className="text-sm font-medium text-ink mb-1">{t(lang, "pillarScenariosTitle")}</p>
          <p className="text-xs text-ink-muted leading-relaxed">{t(lang, "pillarScenariosBody")}</p>
        </div>
      </div>
    </div>
  );
}