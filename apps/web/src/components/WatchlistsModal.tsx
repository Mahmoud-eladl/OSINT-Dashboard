"use client";

import React, { useState } from "react";
import { X, Plus, ArrowUpRight } from "lucide-react";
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
  const [watchlists, setWatchlists] =
    useState<WatchlistRule[]>(SEED_WATCHLISTS);
  const [newRuleName, setNewRuleName] = useState("");
  const [newRuleKeyword, setNewRuleKeyword] = useState("");
  const [newRuleCountry, setNewRuleCountry] = useState("SA");

  if (!isOpen) return null;

  const isAr = locale === "ar";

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-3xl rounded-md border border-[#E2E5E9] border-t-[3px] border-t-[#8A1538] bg-white shadow-xl max-h-[85vh] flex flex-col overflow-hidden text-[#181B20]">
        <div className="flex items-center justify-between border-b border-[#E2E5E9] px-6 py-4 bg-[#F8F9FA]">
          <div>
            <h3 className="text-sm font-bold text-[#181B20]">
              {isAr
                ? "قوائم المراقبة والتنبيهات الفورية (Watchlists)"
                : "Watchlists & Automated Threat Alerts"}
            </h3>
            <p className="text-xs text-[#5E646E] mt-0.5">
              {isAr
                ? "إعداد قواعد مطابقة مخصصة حسب الدولة، الكلمات المفتاحية، ودرجة الثقة"
                : "Configure custom monitoring rules by country, keywords, and confidence threshold"}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-sm border border-[#E2E5E9] bg-white text-[#5E646E] hover:text-[#181B20] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          {/* Create New Rule Form */}
          <form
            onSubmit={handleAddRule}
            className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 rounded-sm border border-[#E2E5E9] bg-[#F8F9FA] p-3"
          >
            <input
              type="text"
              value={newRuleName}
              onChange={(e) => setNewRuleName(e.target.value)}
              placeholder={
                isAr ? "اسم قائمة المراقبة..." : "Watchlist rule name..."
              }
              className="rounded-sm border border-[#E2E5E9] bg-white px-3 py-1.5 text-xs text-[#181B20] focus:border-[#8A1538] focus:outline-none"
            />
            <input
              type="text"
              value={newRuleKeyword}
              onChange={(e) => setNewRuleKeyword(e.target.value)}
              placeholder={
                isAr ? "كلمات مفتاحية (RCE, SCADA)..." : "Keywords (RCE, SCADA)"
              }
              className="rounded-sm border border-[#E2E5E9] bg-white px-3 py-1.5 text-xs text-[#181B20] font-mono focus:border-[#8A1538] focus:outline-none"
            />
            <select
              value={newRuleCountry}
              onChange={(e) => setNewRuleCountry(e.target.value)}
              className="rounded-sm border border-[#E2E5E9] bg-white px-3 py-1.5 text-xs text-[#181B20] font-mono focus:border-[#8A1538] focus:outline-none"
            >
              <option value="SA">SA - السعودية</option>
              <option value="AE">AE - الإمارات</option>
              <option value="EG">EG - مصر</option>
              <option value="DE">DE - ألمانيا</option>
              <option value="US">US - الولايات المتحدة</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-sm bg-[#8A1538] hover:bg-[#6E102C] px-3 py-1.5 text-xs font-semibold text-white transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isAr ? "إضافة قاعدة" : "Add Rule"}</span>
            </button>
          </form>

          {/* Active Watchlists */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#5E646E]">
              {isAr ? "قواعد المراقبة المفعلة" : "Configured Watchlist Rules"}
            </h4>
            {watchlists.map((wl) => (
              <div
                key={wl.id}
                className="flex items-center justify-between rounded-sm border border-[#E2E5E9] bg-white px-4 py-2.5 text-xs"
              >
                <div>
                  <div className="font-bold text-[#181B20]">
                    {isAr ? wl.nameAr : wl.nameEn}
                  </div>
                  <div className="font-mono text-[11px] text-[#5E646E] mt-0.5">
                    MIN_CONFIDENCE: {wl.minConfidence}% · ISO:{" "}
                    {wl.countries?.join(", ") || "ALL"} · TAGS:{" "}
                    {wl.keywords?.join(", ") || "ANY"}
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
                  className={`px-2.5 py-1 rounded-sm border font-mono text-[11px] font-semibold transition-colors ${
                    wl.isActive
                      ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                      : "border-gray-300 bg-gray-100 text-gray-600"
                  }`}
                >
                  {wl.isActive
                    ? isAr
                      ? "نشط"
                      : "ACTIVE"
                    : isAr
                    ? "متوقف"
                    : "PAUSED"}
                </button>
              </div>
            ))}
          </div>

          {/* Triggered Alerts Feed */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#8A1538]">
              {isAr
                ? `التنبيهات المطابقة حالياً (${triggeredAlerts.length})`
                : `Matched Active Alerts (${triggeredAlerts.length})`}
            </h4>
            {triggeredAlerts.map(({ wl, ev }, idx) => (
              <div
                key={`${wl.id}_${ev.id}_${idx}`}
                className="flex items-center justify-between rounded-sm border border-[#E2E5E9] border-s-[3px] border-s-[#8A1538] bg-[#F8F9FA] px-4 py-2.5 text-xs"
              >
                <div>
                  <span className="font-mono font-bold text-[#8A1538] me-2">
                    [{ev.externalId}]
                  </span>
                  <span className="text-[#181B20] font-semibold">
                    {ev.title}
                  </span>
                  <div className="text-[#5E646E] text-[11px] mt-0.5">
                    {isAr ? "القاعدة المطابقة:" : "Matched Rule:"}{" "}
                    {isAr ? wl.nameAr : wl.nameEn}
                  </div>
                </div>
                <button
                  onClick={() => {
                    onClose();
                    onSelectEvent(ev);
                  }}
                  className="inline-flex items-center gap-1 rounded-sm bg-white border border-[#E2E5E9] hover:border-[#8A1538] px-2.5 py-1 text-[11px] font-medium text-[#181B20] shrink-0 transition-colors"
                >
                  <span>{isAr ? "فحص" : "Inspect"}</span>
                  <ArrowUpRight className="w-3 h-3 text-[#8A1538]" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
