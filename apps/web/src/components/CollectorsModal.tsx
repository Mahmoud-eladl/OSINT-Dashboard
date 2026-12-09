"use client";

import React, { useState } from "react";
import { X, RefreshCw, ArrowUpRight } from "lucide-react";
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

  const isAr = locale === "ar";

  const handleSync = (slug: string) => {
    setSyncingSlug(slug);
    setTimeout(() => {
      setSyncingSlug(null);
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-3xl rounded-md border border-[#E2E5E9] border-t-[3px] border-t-[#8A1538] bg-white shadow-xl max-h-[85vh] flex flex-col overflow-hidden text-[#181B20]">
        <div className="flex items-center justify-between border-b border-[#E2E5E9] px-6 py-4 bg-[#F8F9FA]">
          <div>
            <h3 className="text-sm font-bold text-[#181B20]">
              {isAr
                ? "إدارة جامعي البيانات والمصادر المرخصة (Collectors)"
                : "Licensed Open-Source Intelligence Collectors"}
            </h3>
            <p className="text-xs text-[#5E646E] mt-0.5">
              {isAr
                ? "تلتزم المنصة بالسحب من المصادر العامة المرخصة فقط مع تطبيق حدود الطلبات (Rate Limits)"
                : "Enforces open license verification and strict rate-limiting policies per collector"}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-sm border border-[#E2E5E9] bg-white text-[#5E646E] hover:text-[#181B20] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-3 overflow-y-auto">
          {LICENSED_DATA_SOURCES.map((src) => {
            const isEnabled = enabledMap[src.slug] ?? true;
            const isSyncing = syncingSlug === src.slug;

            return (
              <div
                key={src.slug}
                className="rounded-sm border border-[#E2E5E9] bg-[#F8F9FA] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isEnabled ? "bg-emerald-600" : "bg-gray-400"
                      }`}
                    />
                    <span className="font-bold text-xs text-[#181B20]">
                      {isAr ? src.nameAr : src.nameEn}
                    </span>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded-sm bg-white border border-[#E2E5E9] text-[#8A1538] font-semibold">
                      {isAr ? "الموثوقية:" : "RELIABILITY:"}{" "}
                      {Math.round(src.baseReliability * 100)}%
                    </span>
                  </div>
                  <p className="text-xs text-[#5E646E]">
                    {isAr ? src.descriptionAr : src.descriptionEn}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-[#5E646E] pt-1">
                    <a
                      href={src.licenseUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#8A1538] hover:underline inline-flex items-center gap-1"
                    >
                      <span>{src.licenseName}</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </a>
                    <span>·</span>
                    <span>RATE: {src.rateLimitPerMin}/min</span>
                    <span>·</span>
                    <span>INTERVAL: {src.defaultIntervalMinutes}m</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleSync(src.slug)}
                    disabled={!isEnabled || isSyncing}
                    className="inline-flex items-center gap-1.5 rounded-sm border border-[#E2E5E9] bg-white px-3 py-1.5 text-xs font-medium text-[#181B20] hover:border-[#8A1538] disabled:opacity-40 transition-colors"
                  >
                    <RefreshCw
                      className={`w-3 h-3 text-[#8A1538] ${
                        isSyncing ? "animate-spin" : ""
                      }`}
                    />
                    <span>
                      {isSyncing
                        ? isAr
                          ? "جارٍ السحب..."
                          : "Syncing..."
                        : isAr
                        ? "مزامنة"
                        : "Sync"}
                    </span>
                  </button>
                  <button
                    onClick={() =>
                      setEnabledMap((prev) => ({
                        ...prev,
                        [src.slug]: !isEnabled,
                      }))
                    }
                    className={`rounded-sm px-3 py-1.5 text-xs font-mono font-semibold border transition-colors ${
                      isEnabled
                        ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                        : "border-gray-300 bg-gray-100 text-gray-600"
                    }`}
                  >
                    {isEnabled
                      ? isAr
                        ? "نشط"
                        : "ACTIVE"
                      : isAr
                      ? "متوقف"
                      : "PAUSED"}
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
