"use client";

import React from "react";
import { X, ArrowUpRight, ShieldCheck } from "lucide-react";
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-2xl rounded-md bg-white shadow-xl border border-[#E2E5E9] border-t-[3px] border-t-[#8A1538] text-[#181B20] overflow-hidden">
        <div className="flex items-start justify-between gap-4 border-b border-[#E2E5E9] px-6 py-4 bg-[#F8F9FA]">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-sm bg-[#181B20] text-white">
                {event.externalId}
              </span>
              <span className="font-mono text-[11px] text-[#5E646E] uppercase">
                {event.category} · {event.severity}
              </span>
            </div>
            <h3 className="text-base font-bold text-[#181B20]">
              {event.title}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-sm border border-[#E2E5E9] bg-white text-[#5E646E] hover:text-[#181B20] hover:border-gray-400 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs">
          <div className="rounded-sm bg-[#F4F5F7] border border-[#E2E5E9] p-3.5 text-[#2C3036] leading-relaxed">
            {isAr
              ? event.summaryAr || event.summaryEn
              : event.summaryEn || event.summaryAr}
          </div>

          {/* Mathematical Confidence Breakdown */}
          <div className="rounded-sm border border-[#E2E5E9] bg-white p-4">
            <div className="flex items-center justify-between mb-2 pb-2 border-b border-gray-100">
              <div className="flex items-center gap-1.5 font-bold text-[#181B20]">
                <ShieldCheck className="w-4 h-4 text-[#8A1538]" />
                <span>
                  {isAr
                    ? "تفصيل معادلة درجة الثقة والمصداقية"
                    : "Confidence Score Mathematical Breakdown"}
                </span>
              </div>
              <span className="text-base font-bold font-mono text-[#8A1538]">
                {event.confidenceScore}%
              </span>
            </div>
            <p className="text-[11px] text-[#5E646E] mb-3">
              {isAr ? bd.formulaExplanationAr : bd.formulaExplanationEn}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="rounded-sm bg-[#F4F5F7] p-2.5 border border-[#E2E5E9]">
                <div className="text-[10px] text-[#5E646E] uppercase font-mono">
                  {isAr ? "موثوقية المصدر (45%)" : "SOURCE BASE (45%)"}
                </div>
                <div className="text-sm font-mono font-bold text-[#181B20] mt-1">
                  {Math.round(bd.sourceReliability * 100)}%
                </div>
              </div>
              <div className="rounded-sm bg-[#F4F5F7] p-2.5 border border-[#E2E5E9]">
                <div className="text-[10px] text-[#5E646E] uppercase font-mono">
                  {isAr ? "التعضيد (25%)" : "CORROBORATION (25%)"}
                </div>
                <div className="text-sm font-mono font-bold text-[#181B20] mt-1">
                  {Math.round(bd.corroborationScore * 100)}% (
                  {bd.corroboratingSources.length}x)
                </div>
              </div>
              <div className="rounded-sm bg-[#F4F5F7] p-2.5 border border-[#E2E5E9]">
                <div className="text-[10px] text-[#5E646E] uppercase font-mono">
                  {isAr ? "اكتمال الأدلة (15%)" : "COMPLETENESS (15%)"}
                </div>
                <div className="text-sm font-mono font-bold text-[#181B20] mt-1">
                  {Math.round(bd.completenessScore * 100)}%
                </div>
              </div>
              <div className="rounded-sm bg-[#F4F5F7] p-2.5 border border-[#E2E5E9]">
                <div className="text-[10px] text-[#5E646E] uppercase font-mono">
                  {isAr ? "الحداثة الزمنية (15%)" : "FRESHNESS (15%)"}
                </div>
                <div className="text-sm font-mono font-bold text-[#181B20] mt-1">
                  {Math.round(bd.freshnessScore * 100)}%
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-sm border border-[#E2E5E9] bg-[#F8F9FA] p-3">
              <div className="text-[10px] font-mono uppercase text-[#5E646E] mb-1">
                {isAr ? "المصدر العام المرخص" : "LICENSED DATA SOURCE"}
              </div>
              <div className="font-bold text-[#181B20]">
                {isAr ? event.sourceNameAr : event.sourceNameEn}
              </div>
              <div className="mt-1">
                <a
                  href={event.licenseUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#8A1538] font-mono text-[11px] hover:underline inline-flex items-center gap-1"
                >
                  <span>{event.licenseName}</span>
                  <ArrowUpRight className="w-3 h-3" />
                </a>
              </div>
            </div>

            <div className="rounded-sm border border-[#E2E5E9] bg-[#F8F9FA] p-3">
              <div className="text-[10px] font-mono uppercase text-[#5E646E] mb-1">
                {isAr
                  ? "بصمة النزاهة الخام (SHA-256)"
                  : "RAW PAYLOAD HASH (SHA-256)"}
              </div>
              <div className="font-mono text-[11px] text-[#2C3036] break-all">
                {event.rawPayloadHash}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#E2E5E9] px-6 py-3.5 bg-[#F8F9FA]">
          <a
            href={event.originalUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded bg-[#8A1538] hover:bg-[#6E102C] px-4 py-1.5 text-xs font-semibold text-white transition-colors"
          >
            <span>
              {isAr ? "فتح السجل الأصلي في المصدر" : "Open Original Record"}
            </span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
          <button
            onClick={onClose}
            className="rounded border border-[#E2E5E9] bg-white px-4 py-1.5 text-xs font-medium text-[#2C3036] hover:bg-gray-50 transition-colors"
          >
            {isAr ? "إغلاق" : "Close"}
          </button>
        </div>
      </div>
    </div>
  );
}
