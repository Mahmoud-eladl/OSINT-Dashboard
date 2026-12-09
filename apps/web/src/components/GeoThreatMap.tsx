"use client";

import React from "react";
import { IntelEventRecord } from "@osint/shared";
import { SupportedLocale, TRANSLATIONS } from "@/i18n/translations";

interface GeoThreatMapProps {
  events: IntelEventRecord[];
  locale: SupportedLocale;
  selectedCountry: string;
  onSelectCountry: (countryCode: string) => void;
  onInspectEvent: (event: IntelEventRecord) => void;
}

export function GeoThreatMap({
  events,
  locale,
  selectedCountry,
  onSelectCountry,
  onInspectEvent,
}: GeoThreatMapProps) {
  const t = TRANSLATIONS[locale];
  const isAr = locale === "ar";

  const projectPoint = (lat = 0, lng = 0) => {
    const x = ((lng + 180) / 360) * 1000;
    const y = ((90 - lat) / 180) * 420;
    return { x, y };
  };

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2.5">
          <span className="w-3 h-3 rounded-full bg-[#8A1538]" />
          <h2 className="text-sm font-bold text-gray-800">{t.mapTitle}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {["DE", "EG", "NL", "SG", "SA", "AE", "US"].map((code) => (
            <button
              key={code}
              onClick={() =>
                onSelectCountry(selectedCountry === code ? "" : code)
              }
              className={`px-2.5 py-1 rounded-md font-semibold transition ${
                selectedCountry === code
                  ? "bg-[#8A1538] text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {code}
            </button>
          ))}
        </div>
      </div>

      <div className="w-full h-[270px] rounded-xl bg-[#f8f9fa] border border-gray-200 overflow-hidden">
        <svg viewBox="0 0 1000 420" className="w-full h-full select-none">
          <line
            x1="0"
            y1="210"
            x2="1000"
            y2="210"
            stroke="#e5e7eb"
            strokeDasharray="4 4"
          />
          <line
            x1="500"
            y1="0"
            x2="500"
            y2="420"
            stroke="#e5e7eb"
            strokeDasharray="4 4"
          />

          <g fill="#e5e7eb" stroke="#cbd5e1" strokeWidth="1.2">
            <path d="M 110,60 L 260,55 L 310,130 L 250,195 L 180,190 L 120,135 Z" />
            <path d="M 255,215 L 335,235 L 320,365 L 275,395 L 245,295 Z" />
            <path d="M 455,65 L 575,55 L 590,135 L 470,145 Z" />
            <path d="M 450,155 L 635,155 L 650,215 L 595,355 L 515,360 L 455,230 Z" />
            <path d="M 595,55 L 875,65 L 895,205 L 755,235 L 640,165 Z" />
            <path d="M 775,285 L 895,285 L 905,365 L 785,370 Z" />
          </g>

          {events.map((ev) => {
            if (ev.latitude === undefined || ev.longitude === undefined)
              return null;
            const { x, y } = projectPoint(ev.latitude, ev.longitude);
            const col = ev.severity === "CRITICAL" ? "#8A1538" : "#b45309";

            return (
              <g
                key={ev.id}
                transform={`translate(${x}, ${y})`}
                className="cursor-pointer"
                onClick={() => onInspectEvent(ev)}
              >
                <circle r="16" fill="#8A1538" fillOpacity="0.18" />
                <circle r="7" fill={col} stroke="#ffffff" strokeWidth="2" />
                <text
                  y="-11"
                  textAnchor="middle"
                  fill="#8A1538"
                  fontSize="11"
                  fontWeight="bold"
                >
                  {ev.countryCode} ({ev.confidenceScore}%)
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="mt-2 text-[11px] text-gray-500 flex items-center justify-between">
        <span>
          {isAr
            ? "انقر على أي نقطة على الخريطة لعرض مصدر المعلومة ودرجة الثقة"
            : "Click any pin on the map to inspect provenance and confidence score"}
        </span>
        <span className="font-semibold text-[#8A1538]">PostGIS / WGS-84</span>
      </div>
    </div>
  );
}
