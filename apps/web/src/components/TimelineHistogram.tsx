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
      label: endHoursAgo === 0 ? (isAr ? "الآن" : "NOW") : `-${startHoursAgo}h`,
      total: bucketEvents.length,
      maxHoursAgo: startHoursAgo,
    };
  });

  const maxBucketTotal = Math.max(1, ...buckets.map((b) => b.total));

  return (
    <div className="rounded-md border border-[#E2E5E9] bg-white p-4">
      <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-gray-100">
        <h3 className="text-xs font-bold text-[#181B20] uppercase tracking-wider">
          {t.timelineTitle}
        </h3>
        <div className="flex items-center gap-1 font-mono text-[11px]">
          {[
            { hours: null, label: isAr ? "الكل" : "ALL" },
            { hours: 6, label: "6H" },
            { hours: 24, label: "24H" },
            { hours: 48, label: "48H" },
          ].map((btn) => (
            <button
              key={String(btn.hours)}
              onClick={() => onSelectWindowHours(btn.hours)}
              className={`px-2 py-0.5 rounded-sm border transition-colors ${
                selectedWindowHours === btn.hours
                  ? "bg-[#8A1538] border-[#8A1538] text-white font-semibold"
                  : "bg-[#F4F5F7] border-[#E2E5E9] text-[#2C3036] hover:border-gray-400"
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-6 gap-2 items-end h-28 pt-4 pb-2 px-3 bg-[#F8F9FA] rounded-sm border border-[#E2E5E9]">
        {buckets.map((bucket, i) => {
          const heightPct = Math.max(
            14,
            Math.round((bucket.total / maxBucketTotal) * 100)
          );
          return (
            <button
              key={i}
              onClick={() => onSelectWindowHours(bucket.maxHoursAgo)}
              className="flex flex-col items-center justify-end h-full focus:outline-none group"
            >
              <span className="font-mono text-[10px] font-bold text-[#181B20] mb-1">
                {bucket.total}
              </span>
              <div
                style={{ height: `${heightPct}%` }}
                className="w-full rounded-t-[2px] bg-[#8A1538] group-hover:bg-[#6E102C] transition-colors"
              />
              <span className="font-mono text-[10px] text-[#5E646E] mt-1.5">
                {bucket.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
