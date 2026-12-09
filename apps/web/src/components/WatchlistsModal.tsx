"use client";

import React, { useState } from "react";
import { SEED_WATCHLISTS } from "@osint/database";
import { IntelEventRecord, WatchlistRule } from "@osint/shared";
import { SupportedLocale } from "@/i18n/translations";

interface WatchlistsModalProps {
  isOpen: boolean;
  locale: SupportedLocale;
  events: IntelEventRecord[];
  onClose: () => void;
  onSelectEvent: (event: IntelEventRecord) => void;
}

export function WatchlistsModal({
  isOpen,
  locale,
  events,
  onClose,
  onSelectEvent,
}: WatchlistsModalProps) {
  const [watchlists, setWatchlists] = useState<WatchlistRule[]>(SEED_WATCHLISTS);
  const [newRuleName, setNewRuleName] = useState("");
  const [newRuleKeyword, setNewRuleKeyword] = useState("");
  const [newRuleCountry, setNewRuleCountry] = useState("SA");

  if (!isOpen) return null;

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRuleName.trim()) return;
    const rule: WatchlistRule = {
      id: `wl_${Date.now()}`,
      nameAr: newRuleName,
      nameEn: newRuleName,
      isActive: true,
      minSeverity: "HIGH",
      minConfidence: 70,
      countries: newRuleCountry ? [newRuleCountry] : undefined,
      keywords: newRuleKeyword
        ? newRuleKeyword.split(",").map((k) => k.trim())
        : undefined,
      notifyInApp: true,
    };
    setWatchlists([rule, ...watchlists]);
    setNewRuleName("");
    setNewRuleKeyword("");
  };

  // Match active watchlists against current events
  const triggeredAlerts = events.flatMap((ev) =>
    watchlists
      .filter((wl) => {
        if (!wl.isActive) return false;
        if (ev.confidenceScore < wl.minConfidence) return false;
        const countryMatch =
          !wl.countries ||
          wl.countries.length === 0 ||
          (ev.countryCode && wl.countries.includes(ev.countryCode));
        const kwMatch =
          !wl.keywords ||
          wl.keywords.length === 0 ||
          wl.keywords.some((k) =>
            `${ev.title} ${ev.tags.join(" ")}`
              .toLowerCase()
              .includes(k.toLowerCase())
          );
        return countryMatch || kwMatch;
      })
      .map((wl) => ({ wl, ev }))
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-3xl rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <h3 className="text-base font-bold text-slate-100">
              {locale === "ar"
                ? "قوائم المراقبة والتنبيهات الفورية (Watchlists & Alerts)"
                : "Watchlists & Real-Time Threat Alerts"}
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              {locale === "ar"
                ? "إعداد قواعد تنبيه مخصصة حسب الدولة، الكلمات المفتاحية، ودرجة الثقة"
                : "Configure custom monitoring rules by country, keywords, severity, and confidence score"}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg border border-slate-700 px-3 py-1 text-sm text-slate-300 hover:bg-slate-800"
          >
            ✕
          </button>
        </div>

        {/* Create New Rule Form */}
        <form
          onSubmit={handleAddRule}
          className="mt-4 grid grid-cols-1 sm:grid-cols-4 gap-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3"
        >
          <input
            type="text"
            value={newRuleName}
            onChange={(e) => setNewRuleName(e.target.value)}
            placeholder={
              locale === "ar" ? "اسم قائمة المراقبة..." : "Watchlist name..."
            }
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100"
          />
          <input
            type="text"
            value={newRuleKeyword}
            onChange={(e) => setNewRuleKeyword(e.target.value)}
            placeholder={
              locale === "ar"
                ? "كلمات مفتاحية (RCE, SCADA)..."
                : "Keywords (RCE, SCADA)..."
            }
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100"
          />
          <select
            value={newRuleCountry}
            onChange={(e) => setNewRuleCountry(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100"
          >
            <option value="SA">SA - السعودية</option>
            <option value="AE">AE - الإمارات</option>
            <option value="EG">EG - مصر</option>
            <option value="DE">DE - ألمانيا</option>
            <option value="US">US - الولايات المتحدة</option>
          </select>
          <button
            type="submit"
            className="rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
          >
            {locale === "ar" ? "+ إضافة قاعدة مراقبة" : "+ Add Watchlist"}
          </button>
        </form>

        {/* Active Watchlists */}
        <div className="mt-4 space-y-2">
          <h4 className="text-xs font-semibold text-slate-300">
            {locale === "ar" ? "قواعد المراقبة المفعلة" : "Active Watchlist Rules"}
          </h4>
          {watchlists.map((wl) => (
            <div
              key={wl.id}
              className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/80 px-4 py-2.5 text-xs"
            >
              <div>
                <div className="font-semibold text-slate-100">
                  {locale === "ar" ? wl.nameAr : wl.nameEn}
                </div>
                <div className="text-slate-400 mt-0.5">
                  Min Confidence: {wl.minConfidence}% · Countries:{" "}
                  {wl.countries?.join(", ") || "All"} · Keywords:{" "}
                  {wl.keywords?.join(", ") || "Any"}
                </div>
              </div>
              <button
                onClick={() =>
                  setWatchlists((prev) =>
                    prev.map((item) =>
                      item.id === wl.id
                        ? { ...item, isActive: !item.isActive }
                        : item
                    )
                  )
                }
                className={`px-2.5 py-1 rounded border ${
                  wl.isActive
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                    : "border-slate-700 bg-slate-800 text-slate-400"
                }`}
              >
                {wl.isActive
                  ? locale === "ar"
                    ? "نشط"
                    : "Active"
                  : locale === "ar"
                  ? "متوقف"
                  : "Paused"}
              </button>
            </div>
          ))}
        </div>

        {/* Triggered Alerts Feed */}
        <div className="mt-5 space-y-2">
          <h4 className="text-xs font-semibold text-amber-300">
            {locale === "ar"
              ? `التنبيهات المطابقة حالياً (${triggeredAlerts.length})`
              : `Triggered Real-Time Alerts (${triggeredAlerts.length})`}
          </h4>
          {triggeredAlerts.map(({ wl, ev }, idx) => (
            <div
              key={`${wl.id}_${ev.id}_${idx}`}
              className="flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-950/15 px-4 py-2.5 text-xs"
            >
              <div>
                <span className="font-mono text-amber-300 me-2">
                  [{ev.externalId}]
                </span>
                <span className="text-slate-100 font-medium">{ev.title}</span>
                <div className="text-slate-400 mt-0.5">
                  {locale === "ar" ? "قاعدة التنبيه:" : "Matched Rule:"}{" "}
                  {locale === "ar" ? wl.nameAr : wl.nameEn}
                </div>
              </div>
              <button
                onClick={() => {
                  onClose();
                  onSelectEvent(ev);
                }}
                className="rounded bg-amber-500/20 border border-amber-500/40 px-2.5 py-1 text-amber-200 hover:bg-amber-500/30 shrink-0"
              >
                {locale === "ar" ? "فحص الحدث" : "Inspect"}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
