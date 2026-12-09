"use client";

import React from "react";
import { IntelEventRecord } from "@osint/shared";
import { SupportedLocale } from "@/i18n/translations";

interface ProvenanceModalProps {
  event: IntelEventRecord | null;
  locale: SupportedLocale;
  onClose: () => void;
}

export function ProvenanceModal({
  event,
  locale,
  onClose,
}: ProvenanceModalProps) {
  if (!event) return null;

  const isAr = locale === "ar";
  const bd = event.confidenceBreakdown;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl border-t-8 border-[#8A1538] text-gray-800">
        <div className="flex items-start justify-between gap-4 border-b border-gray-200 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#8A1538] flex items-center justify-center shrink-0 text-white">
              <svg
                viewBox="0 0 24 24"
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <rect x="3" y="4" width="18" height="12" rx="2" />
                <path d="M8 20h8M12 16v4" />
                <path
                  d="M9.5 10l2 2 3.5-3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div>
              <span className="inline-block text-xs font-mono font-bold px-2.5 py-0.5 rounded bg-[#8A1538]/10 text-[#8A1538] mb-1">
                {event.externalId}
              </span>
              <h3 className="text-base font-bold text-gray-900">
                {event.title}
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg border border-gray-300 px-3 py-1 text-sm text-gray-700 hover:bg-gray-100"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm">
          <div className="rounded-xl bg-gray-50 border border-gray-200 p-3.5 text-gray-700 leading-relaxed">
            {isAr
              ? event.summaryAr || event.summaryEn
              : event.summaryEn || event.summaryAr}
          </div>

          <div className="rounded-xl border border-[#8A1538]/25 bg-[#8A1538]/5 p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-[#8A1538]">
                {isAr
                  ? "تفصيل معادلة درجة الثقة والمصداقية"
                  : "Confidence Score Mathematical Breakdown"}
              </span>
              <span className="text-lg font-bold font-mono text-[#8A1538]">
                {event.confidenceScore}%
              </span>
            </div>
            <p className="text-xs text-gray-600 mb-3">
              {isAr ? bd.formulaExplanationAr : bd.formulaExplanationEn}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="rounded-lg bg-white p-2.5 border border-gray-200">
                <div className="text-gray-500">
                  {isAr ? "موثوقية المصدر (45%)" : "Source Base (45%)"}
                </div>
                <div className="text-sm font-bold text-[#8A1538] mt-1">
                  {Math.round(bd.sourceReliability * 100)}%
                </div>
              </div>
              <div className="rounded-lg bg-white p-2.5 border border-gray-200">
                <div className="text-gray-500">
                  {isAr ? "التعضيد المستقل (25%)" : "Corroboration (25%)"}
                </div>
                <div className="text-sm font-bold text-[#8A1538] mt-1">
                  {Math.round(bd.corroborationScore * 100)}% (
                  {bd.corroboratingSources.length}x)
                </div>
              </div>
              <div className="rounded-lg bg-white p-2.5 border border-gray-200">
                <div className="text-gray-500">
                  {isAr ? "اكتمال الأدلة (15%)" : "Completeness (15%)"}
                </div>
                <div className="text-sm font-bold text-[#8A1538] mt-1">
                  {Math.round(bd.completenessScore * 100)}%
                </div>
              </div>
              <div className="rounded-lg bg-white p-2.5 border border-gray-200">
                <div className="text-gray-500">
                  {isAr ? "الحداثة الزمنية (15%)" : "Freshness (15%)"}
                </div>
                <div className="text-sm font-bold text-[#8A1538] mt-1">
                  {Math.round(bd.freshnessScore * 100)}%
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
              <div className="text-gray-500 mb-1">
                {isAr ? "المصدر العام المرخص" : "Licensed Data Source"}
              </div>
              <div className="font-bold text-gray-900">
                {isAr ? event.sourceNameAr : event.sourceNameEn}
              </div>
              <div className="mt-1">
                <a
                  href={event.licenseUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#8A1538] font-semibold underline"
                >
                  {event.licenseName}
                </a>
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
              <div className="text-gray-500 mb-1">
                {isAr
                  ? "بصمة النزاهة للبيانات الخام (SHA-256)"
                  : "Raw Payload Integrity Hash (SHA-256)"}
              </div>
              <div className="font-mono text-[11px] text-gray-700 break-all">
                {event.rawPayloadHash}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2 border-t border-gray-200 pt-4">
          <a
            href={event.originalUrl}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg bg-[#8A1538] hover:bg-[#70102d] px-4 py-2 text-xs font-bold text-white transition"
          >
            {isAr
              ? "فتح الرابط الأصلي في المصدر ↗"
              : "Open Original Source URL ↗"}
          </a>
          <button
            onClick={onClose}
            className="rounded-lg border border-gray-300 px-4 py-2 text-xs text-gray-700 hover:bg-gray-100"
          >
            {isAr ? "إغلاق" : "Close"}
          </button>
        </div>
      </div>
    </div>
  );
}
