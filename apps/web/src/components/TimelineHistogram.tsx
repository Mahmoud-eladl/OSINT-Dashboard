"use client";

import React from "react";
import { IntelEventRecord } from "@osint/shared";
import { SupportedLocale, TRANSLATIONS } from "@/i18n/translations";

interface TimelineHistogramProps {
  events: IntelEventRecord[];
  locale: SupportedLocale;
  selectedWindowHours: number | null;
  onSelectWindowHours: (hours: number | null) => void;
}

export function TimelineHistogram({
  events,
  locale,
  selectedWindowHours,
  onSelectWindowHours,
}: TimelineHistogramProps) {
  const t = TRANSLATIONS[locale];
  const isAr = locale === "ar";
  const now = Date.now();

  const buckets = Array.from({ length: 6 }, (_, idx) => {
    const startHoursAgo = (6 - idx) * 8;
    const endHoursAgo = (5 - idx) * 8;
    const startTs = now - startHoursAgo * 3600 * 1000;
    const endTs = now - endHoursAgo * 3600 * 1000;

    const bucketEvents = events.filter((e) => {
      const ts = new Date(e.occurredAt).getTime();
      return ts >= startTs && ts <= endTs;
    });

    return {
      label: endHoursAgo === 0 ? (isAr ? "الآن" : "Now") : `-${startHoursAgo}h`,
      total: bucketEvents.length,
      maxHoursAgo: startHoursAgo,
    };
  });

  const maxBucketTotal = Math.max(1, ...buckets.map((b) => b.total));

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h3 className="text-sm font-bold text-gray-800">{t.timelineTitle}</h3>
        <div className="flex items-center gap-1 text-xs">
          {[
            { hours: null, label: isAr ? "الكل" : "All" },
            { hours: 6, label: "6h" },
            { hours: 24, label: "24h" },
            { hours: 48, label: "48h" },
          ].map((btn) => (
            <button
              key={String(btn.hours)}
              onClick={() => onSelectWindowHours(btn.hours)}
              className={`px-2 py-0.5 rounded font-semibold transition ${
                selectedWindowHours === btn.hours
                  ? "bg-[#8A1538] text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-6 gap-2 items-end h-28 pt-4 px-3 bg-[#f8f9fa] rounded-xl border border-gray-200">
        {buckets.map((bucket, i) => {
          const heightPct = Math.max(
            20,
            Math.round((bucket.total / maxBucketTotal) * 100)
          );
          return (
            <button
              key={i}
              onClick={() => onSelectWindowHours(bucket.maxHoursAgo)}
              className="flex flex-col items-center justify-end h-full focus:outline-none"
            >
              <span className="text-[10px] font-bold text-[#8A1538] mb-1">
                {bucket.total}
              </span>
              <div
                style={{ height: `${heightPct}%` }}
                className="w-full rounded-t bg-[#8A1538] hover:opacity-85 transition"
              />
              <span className="text-[10px] font-semibold text-gray-600 mt-1">
                {bucket.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
