"use client";

import React, { useState } from "react";
import { LICENSED_DATA_SOURCES } from "@osint/shared";
import { SupportedLocale } from "@/i18n/translations";

interface CollectorsModalProps {
  isOpen: boolean;
  locale: SupportedLocale;
  onClose: () => void;
}

export function CollectorsModal({
  isOpen,
  locale,
  onClose,
}: CollectorsModalProps) {
  const [enabledMap, setEnabledMap] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(LICENSED_DATA_SOURCES.map((s) => [s.slug, true]))
  );
  const [syncingSlug, setSyncingSlug] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSync = (slug: string) => {
    setSyncingSlug(slug);
    setTimeout(() => {
      setSyncingSlug(null);
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-3xl rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <h3 className="text-base font-bold text-slate-100">
              {locale === "ar"
                ? "إدارة جامعي البيانات والمصادر المفتوحة المرخصة (Collectors)"
                : "Licensed Open-Source Intelligence Collectors"}
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              {locale === "ar"
                ? "تلتزم المنصة بالسحب من المصادر العامة المرخصة فقط مع احترام حدود الطلبات (Rate Limits)"
                : "All collectors strictly enforce open license verification and rate-limiting policies"}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg border border-slate-700 px-3 py-1 text-sm text-slate-300 hover:bg-slate-800"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {LICENSED_DATA_SOURCES.map((src) => {
            const isEnabled = enabledMap[src.slug] ?? true;
            const isSyncing = syncingSlug === src.slug;

            return (
              <div
                key={src.slug}
                className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isEnabled ? "bg-emerald-400" : "bg-slate-500"
                      }`}
                    />
                    <span className="font-semibold text-sm text-slate-100">
                      {locale === "ar" ? src.nameAr : src.nameEn}
                    </span>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 text-cyan-300">
                      {locale === "ar" ? "الموثوقية:" : "Base Reliability:"}{" "}
                      {Math.round(src.baseReliability * 100)}%
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    {locale === "ar" ? src.descriptionAr : src.descriptionEn}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 pt-1">
                    <span>
                      {locale === "ar" ? "الرخصة:" : "License:"}{" "}
                      <a
                        href={src.licenseUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-cyan-400 underline"
                      >
                        {src.licenseName}
                      </a>
                    </span>
                    <span>•</span>
                    <span>
                      {locale === "ar" ? "حد الطلبات:" : "Rate Limit:"}{" "}
                      {src.rateLimitPerMin}/min
                    </span>
                    <span>•</span>
                    <span>
                      {locale === "ar" ? "الدورية:" : "Interval:"}{" "}
                      {src.defaultIntervalMinutes}m
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleSync(src.slug)}
                    disabled={!isEnabled || isSyncing}
                    className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs text-cyan-300 hover:bg-cyan-500/20 disabled:opacity-40"
                  >
                    {isSyncing
                      ? locale === "ar"
                        ? "جارٍ السحب..."
                        : "Syncing..."
                      : locale === "ar"
                      ? "سحب الآن ↻"
                      : "Sync Now ↻"}
                  </button>
                  <button
                    onClick={() =>
                      setEnabledMap((prev) => ({
                        ...prev,
                        [src.slug]: !isEnabled,
                      }))
                    }
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium border ${
                      isEnabled
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                        : "border-slate-700 bg-slate-800 text-slate-400"
                    }`}
                  >
                    {isEnabled
                      ? locale === "ar"
                        ? "مُفعّل"
                        : "Enabled"
                      : locale === "ar"
                      ? "مُعطّل"
                      : "Disabled"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
