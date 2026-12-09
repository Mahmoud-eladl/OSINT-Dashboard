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
    <div className="rounded-md border border-[#E2E5E9] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2.5 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#8A1538]" />
          <h2 className="text-xs font-bold text-[#181B20] uppercase tracking-wider">
            {t.mapTitle}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1 font-mono text-[11px]">
          {["DE", "EG", "NL", "SG", "SA", "AE", "US"].map((code) => (
            <button
              key={code}
              onClick={() =>
                onSelectCountry(selectedCountry === code ? "" : code)
              }
              className={`px-2 py-0.5 rounded-sm border transition-colors ${
                selectedCountry === code
                  ? "bg-[#8A1538] border-[#8A1538] text-white font-semibold"
                  : "bg-[#F4F5F7] border-[#E2E5E9] text-[#2C3036] hover:border-gray-400"
              }`}
            >
              {code}
            </button>
          ))}
        </div>
      </div>

      <div className="w-full h-[285px] rounded-sm bg-[#F8F9FA] border border-[#E2E5E9] overflow-hidden relative">
        <svg viewBox="0 0 1000 420" className="w-full h-full select-none">
          {/* Technical Coordinate Grid Lines */}
          {[84, 168, 252, 336].map((y) => (
            <line
              key={`lat-${y}`}
              x1="0"
              y1={y}
              x2="1000"
              y2={y}
              stroke="#E5E7EB"
              strokeWidth="0.8"
              strokeDasharray="3 3"
            />
          ))}
          {[200, 400, 600, 800].map((x) => (
            <line
              key={`lng-${x}`}
              x1={x}
              y1="0"
              x2={x}
              y2="420"
              stroke="#E5E7EB"
              strokeWidth="0.8"
              strokeDasharray="3 3"
            />
          ))}

          {/* Simplified Continental Polygons */}
          <g fill="#E2E5E9" stroke="#CBD5E1" strokeWidth="1">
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
            const col = ev.severity === "CRITICAL" ? "#8A1538" : "#B45309";

            return (
              <g
                key={ev.id}
                transform={`translate(${x}, ${y})`}
                className="cursor-pointer"
                onClick={() => onInspectEvent(ev)}
              >
                <circle r="13" fill={col} fillOpacity="0.14" />
                <circle r="5.5" fill={col} stroke="#FFFFFF" strokeWidth="1.5" />
                <rect
                  x="-34"
                  y="-24"
                  width="68"
                  height="14"
                  rx="2"
                  fill="#181B20"
                  fillOpacity="0.88"
                />
                <text
                  y="-14"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="9.5"
                  fontFamily="monospace"
                  fontWeight="bold"
                >
                  {ev.countryCode} · {ev.confidenceScore}%
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-2.5 text-[11px] text-[#5E646E] flex items-center justify-between font-mono">
        <span>
          {isAr
            ? "انقر على أي إحداثية لفحص المصدر وبصمة النزاهة"
            : "SELECT NODE TO INSPECT PROVENANCE & SHA-256"}
        </span>
        <span className="text-[#181B20] font-semibold">
          CRS: EPSG:4326 (WGS-84)
        </span>
      </div>
    </div>
  );
}
