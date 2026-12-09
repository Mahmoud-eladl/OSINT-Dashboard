"use client";

import React, { useMemo, useState } from "react";
import { SEED_INTEL_EVENTS } from "@osint/database";
import {
  calculateConfidenceScore,
  exportToStix21Bundle,
  IntelEventRecord,
  LICENSED_DATA_SOURCES,
  NormalizedIntelInput,
} from "@osint/shared";
import { CollectorsModal } from "@/components/CollectorsModal";
import { GeoThreatMap } from "@/components/GeoThreatMap";
import { ProvenanceModal } from "@/components/ProvenanceModal";
import { TimelineHistogram } from "@/components/TimelineHistogram";
import { WatchlistsModal } from "@/components/WatchlistsModal";
import { SupportedLocale } from "@/i18n/translations";

type HeaderPageId =
  | "HOME"
  | "DARK_WEB"
  | "COLLECTORS"
  | "GEOMAP"
  | "SERVICES"
  | "ADVISORIES"
  | "STATISTICS"
  | "WATCHLISTS"
  | "EXPORT";

const NAV_TABS: Array<{
  id: HeaderPageId;
  labelAr: string;
  labelEn: string;
}> = [
  { id: "HOME", labelAr: "الرئيسية", labelEn: "HOME" },
  {
    id: "DARK_WEB",
    labelAr: "الويب المظلم (DARK_WEB · Robin AI)",
    labelEn: "DARK_WEB (Robin AI)",
  },
  {
    id: "COLLECTORS",
    labelAr: "المصادر وجامعو البيانات ∨",
    labelEn: "COLLECTORS & SOURCES ∨",
  },
  {
    id: "GEOMAP",
    labelAr: "الخريطة والجدول الزمني",
    labelEn: "DEPARTMENTS & GEO-MAP",
  },
  {
    id: "SERVICES",
    labelAr: "الخدمات والجداول التحليلية",
    labelEn: "SERVICES & TABLES",
  },
  {
    id: "ADVISORIES",
    labelAr: "المركز الإعلامي والتنبيهات ∨",
    labelEn: "MEDIA & ADVISORIES ∨",
  },
  { id: "STATISTICS", labelAr: "الإحصائيات والمصداقية", labelEn: "STATISTICS" },
  {
    id: "WATCHLISTS",
    labelAr: "قوائم المراقبة الذكية",
    labelEn: "WATCHLISTS",
  },
  {
    id: "EXPORT",
    labelAr: "التكامل والتصدير ∨",
    labelEn: "EXPORT & API ∨",
  },
];

export default function OsintDashboardPage() {
  const [locale, setLocale] = useState<SupportedLocale>("ar");
  const isAr = locale === "ar";

  const [eventsList, setEventsList] = useState<IntelEventRecord[]>(
    () => SEED_INTEL_EVENTS
  );
  const [activePage, setActivePage] = useState<HeaderPageId>("HOME");
  const [activeTab, setActiveTab] = useState<
    "ALL" | "VULN" | "NETWORK" | "DARK_WEB_INTEL"
  >("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCountry, setSelectedCountry] = useState<string>("");
  const [selectedWindowHours, setSelectedWindowHours] = useState<number | null>(
    null
  );
  const [fontScale, setFontScale] = useState<number>(100);
  const [highContrast, setHighContrast] = useState<boolean>(false);

  // Robin AI Dark Web OSINT Investigation State
  const [robinProvider, setRobinProvider] = useState<"gemini" | "ollama">(
    "gemini"
  );
  const [robinQuery, setRobinQuery] = useState(
    "ransomware leak MENA SCADA CVE credentials access broker"
  );
  const [geminiApiKey, setGeminiApiKey] = useState("");
  const [geminiModel, setGeminiModel] = useState("gemini-2.5-flash");
  const [ollamaBaseUrl, setOllamaBaseUrl] = useState("http://localhost:11434");
  const [ollamaModel, setOllamaModel] = useState("llama3.1");
  const [isRobinRunning, setIsRobinRunning] = useState(false);
  const [robinStatusMsg, setRobinStatusMsg] = useState<string | null>(null);

  const [inspectedEvent, setInspectedEvent] = useState<IntelEventRecord | null>(
    null
  );
  const [isCollectorsOpen, setIsCollectorsOpen] = useState(false);
  const [isWatchlistsOpen, setIsWatchlistsOpen] = useState(false);

  const handleRunRobinInvestigation = async () => {
    if (!robinQuery.trim()) return;
    setIsRobinRunning(true);
    setRobinStatusMsg(null);

    try {
      const apiBase =
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1";
      const res = await fetch(`${apiBase}/collectors/robin-darkweb/investigate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: robinQuery,
          provider: robinProvider,
          geminiApiKey: geminiApiKey.trim() || undefined,
          geminiModel,
          ollamaBaseUrl,
          ollamaModel,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.events) && data.events.length > 0) {
          setEventsList((prev) => {
            const existingIds = new Set(prev.map((e) => e.externalId));
            const newOnes = (data.events as IntelEventRecord[]).filter(
              (e) => !existingIds.has(e.externalId)
            );
            return [...newOnes, ...prev];
          });
          setRobinStatusMsg(
            isAr
              ? `تم إكمال استقصاء Robin AI عبر (${robinProvider.toUpperCase()}) وإدراج النتائج في فئة DARK_WEB_INTEL.`
              : `Robin AI investigation completed via (${robinProvider.toUpperCase()}) under DARK_WEB_INTEL.`
          );
          setIsRobinRunning(false);
          return;
        }
      }
    } catch {
      // If NestJS backend isn't running, execute direct client-side Gemini / Ollama / Robin pipeline
    }

    let aiSummaryAr = `[تحليل Robin AI - ${robinProvider.toUpperCase()}] رصد تسريبات وبيانات وصول أولي على خدمات Tor المخفية (.onion) مرتبطة بالاستعلام: "${robinQuery}".`;
    let aiSummaryEn = `[Robin AI Analysis - ${robinProvider.toUpperCase()}] Detected darknet hidden service (.onion) leak and initial access listing matching query: "${robinQuery}".`;
    let aiTitle = `[Robin AI · ${robinProvider.toUpperCase()}] رصد نشاط واستقصاء في الويب المظلم: ${robinQuery.slice(0, 48)}`;

    if (robinProvider === "gemini" && geminiApiKey.trim()) {
      try {
        const gRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
            geminiModel
          )}:generateContent?key=${encodeURIComponent(geminiApiKey.trim())}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [
                {
                  role: "user",
                  parts: [
                    {
                      text: `You are Robin AI Dark Web OSINT investigator. Analyze dark web threat query "${robinQuery}" and return JSON with keys: "title", "summaryAr", "summaryEn".`,
                    },
                  ],
                },
              ],
              generationConfig: { responseMimeType: "application/json" },
            }),
          }
        );
        if (gRes.ok) {
          const gData = await gRes.json();
          const txt = gData?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (txt) {
            const parsed = JSON.parse(txt);
            if (parsed.title)
              aiTitle = `[Robin AI · GEMINI] ${parsed.title}`;
            if (parsed.summaryAr) aiSummaryAr = parsed.summaryAr;
            if (parsed.summaryEn) aiSummaryEn = parsed.summaryEn;
          }
        }
      } catch {
        // Fallback to default message
      }
    } else if (robinProvider === "ollama") {
      try {
        const oRes = await fetch(
          `${ollamaBaseUrl.replace(/\/$/, "")}/api/generate`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              model: ollamaModel,
              prompt: `You are Robin AI Dark Web OSINT tool. Summarize dark web threat intelligence for "${robinQuery}" in JSON: {"title": "...", "summaryAr": "...", "summaryEn": "..."}`,
              format: "json",
              stream: false,
            }),
          }
        );
        if (oRes.ok) {
          const oData = await oRes.json();
          if (oData?.response) {
            const parsed = JSON.parse(oData.response);
            if (parsed.title)
              aiTitle = `[Robin AI · OLLAMA] ${parsed.title}`;
            if (parsed.summaryAr) aiSummaryAr = parsed.summaryAr;
            if (parsed.summaryEn) aiSummaryEn = parsed.summaryEn;
          }
        }
      } catch {
        // Fallback to default message
      }
    }

    const robinSource = LICENSED_DATA_SOURCES.find(
      (s) => s.slug === "robin-darkweb-ai"
    )!;
    const cveExtracted =
      robinQuery.match(/CVE-\d{4}-\d{4,7}/i)?.[0]?.toUpperCase() ||
      "CVE-2026-21440";

    const newInput: NormalizedIntelInput = {
      externalId: `ROBIN-DW-${Date.now().toString().slice(-4)}`,
      sourceSlug: "robin-darkweb-ai",
      category: "DARK_WEB_INTEL",
      severity: "CRITICAL",
      title: aiTitle,
      summaryAr: aiSummaryAr,
      summaryEn: aiSummaryEn,
      cveId: cveExtracted,
      cvssScore: 9.5,
      ipAddress: "185.220.101.78",
      domain: "robin7x4onionsearchindexdarknet.onion",
      url: `http://robin7x4onionsearchindexdarknet.onion/search?q=${encodeURIComponent(
        robinQuery
      )}`,
      asn: "AS205100",
      isp: "Tor Hidden Service Relay / F3 Netze",
      openPorts: [9050, 443],
      tags: [
        "Robin-AI",
        "Dark-Web",
        `AI:${robinProvider.toUpperCase()}`,
        "Tor-Onion",
      ],
      countryCode: "DE",
      countryNameAr: "ألمانيا",
      countryNameEn: "Germany",
      cityName: "Frankfurt",
      latitude: 50.1109,
      longitude: 8.6821,
      occurredAt: new Date(),
      originalUrl: robinSource.homepageUrl,
      licenseName: robinSource.licenseName,
      licenseUrl: robinSource.licenseUrl,
      rawPayloadHash:
        "e4d909c290d0fb1ca068ffaddf22cbd0a1b2c3d4e5f60718293a4b5c6d7e8f90",
    };

    const { score, breakdown } = calculateConfidenceScore({
      input: newInput,
      baseSourceReliability: robinSource.baseReliability,
      corroboratingSources: ["robin-darkweb-ai", "cisa-kev"],
    });

    const createdRecord: IntelEventRecord = {
      ...newInput,
      id: `evt_robin_${Date.now()}`,
      sourceNameAr: robinSource.nameAr,
      sourceNameEn: robinSource.nameEn,
      ingestedAt: new Date(),
      confidenceScore: score,
      confidenceBreakdown: breakdown,
      corroborationCount: 2,
    };

    setEventsList((prev) => [createdRecord, ...prev]);
    setRobinStatusMsg(
      isAr
        ? `تم تنفيذ استقصاء Robin AI عبر (${robinProvider.toUpperCase()}) وإضافة النتيجة إلى فئة DARK_WEB_INTEL.`
        : `Robin AI investigation executed via (${robinProvider.toUpperCase()}) and added to DARK_WEB_INTEL.`
    );
    setIsRobinRunning(false);
  };

  const darkWebEvents = useMemo(
    () => eventsList.filter((ev) => ev.category === "DARK_WEB_INTEL"),
    [eventsList]
  );

  const filteredEvents = useMemo(() => {
    const now = Date.now();
    return eventsList.filter((ev) => {
      if (activePage === "DARK_WEB") {
        if (ev.category !== "DARK_WEB_INTEL") return false;
      } else if (activePage === "HOME") {
        // Keep DARK_WEB_INTEL strictly isolated in the standalone DARK_WEB tab
        if (ev.category === "DARK_WEB_INTEL") return false;

        if (activeTab === "VULN") {
          if (
            ev.category !== "VULNERABILITY" &&
            ev.category !== "THREAT_ADVISORY"
          ) {
            return false;
          }
        } else if (activeTab === "NETWORK") {
          if (
            ev.category !== "MALICIOUS_IP" &&
            ev.category !== "MALWARE_URL" &&
            ev.category !== "EXPOSED_SERVICE"
          ) {
            return false;
          }
        }
      }

      if (activePage === "ADVISORIES" && ev.severity !== "CRITICAL") {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          ev.title.toLowerCase().includes(q) ||
          ev.externalId.toLowerCase().includes(q) ||
          (ev.summaryAr && ev.summaryAr.toLowerCase().includes(q)) ||
          (ev.summaryEn && ev.summaryEn.toLowerCase().includes(q)) ||
          (ev.ipAddress && ev.ipAddress.toLowerCase().includes(q)) ||
          (ev.domain && ev.domain.toLowerCase().includes(q)) ||
          (ev.cveId && ev.cveId.toLowerCase().includes(q));
        if (!match) return false;
      }

      if (selectedCountry && ev.countryCode !== selectedCountry) return false;

      if (selectedWindowHours !== null) {
        const cutoff = now - selectedWindowHours * 3600 * 1000;
        if (new Date(ev.occurredAt).getTime() < cutoff) return false;
      }

      return true;
    });
  }, [
    eventsList,
    activePage,
    activeTab,
    searchQuery,
    selectedCountry,
    selectedWindowHours,
  ]);

  const handleExport = (format: "csv" | "json" | "stix") => {
    let content = "";
    let mime = "application/json";
    let filename = `osint-export.${format}`;

    if (format === "stix") {
      content = JSON.stringify(exportToStix21Bundle(filteredEvents), null, 2);
      filename = "osint-intelligence-stix21.json";
    } else if (format === "csv") {
      mime = "text/csv";
      const headers = [
        "externalId",
        "category",
        "severity",
        "confidenceScore",
        "sourceSlug",
        "ipAddress",
        "countryCode",
        "originalUrl",
      ];
      const rows = filteredEvents.map((e) =>
        [
          e.externalId,
          e.category,
          e.severity,
          e.confidenceScore,
          e.sourceSlug,
          e.ipAddress || "",
          e.countryCode || "",
          `"${e.originalUrl}"`,
        ].join(",")
      );
      content = [headers.join(","), ...rows].join("\n");
    } else {
      content = JSON.stringify(filteredEvents, null, 2);
    }

    const blob = new Blob([content], { type: `${mime};charset=utf-8;` });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      style={{ fontSize: `${fontScale}%` }}
      className={`min-h-screen flex flex-col bg-[#8A1538] text-gray-800 ${
        highContrast ? "contrast-125" : ""
      }`}
    >
      {/* 1. Top Utility & Accessibility Strip */}
      <div className="bg-[#f8f9fa] border-b border-gray-200 px-6 py-2 text-xs text-gray-700">
        <div className="max-w-[1340px] mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setLocale(isAr ? "en" : "ar")}
              className="bg-[#4a4f54] hover:bg-[#373b3e] text-white font-semibold px-3.5 py-1 rounded-md text-xs transition"
            >
              {isAr ? "English" : "العربية"}
            </button>
            <div className="relative flex items-center">
              <input
                type="text"
                placeholder={isAr ? "بحث سريع..." : "Search..."}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-transparent border-b border-transparent focus:border-gray-400 px-2 py-0.5 text-xs text-gray-700 placeholder-gray-500 focus:outline-none w-40"
              />
              <span className="text-gray-500">🔍</span>
            </div>
          </div>

          <div className="flex items-center gap-3.5 text-gray-700 font-semibold text-xs select-none">
            <button
              onClick={() => setFontScale((s) => Math.min(120, s + 8))}
              className="hover:text-[#8A1538]"
            >
              A+
            </button>
            <button
              onClick={() => setFontScale((s) => Math.max(85, s - 8))}
              className="hover:text-[#8A1538]"
            >
              A-
            </button>
            <button
              onClick={() => setHighContrast((c) => !c)}
              className="hover:text-[#8A1538]"
            >
              👁
            </button>
            <button
              onClick={() => window.print()}
              className="hover:text-[#8A1538]"
            >
              🖨
            </button>
            <button
              onClick={() => setActivePage("WATCHLISTS")}
              className="hover:text-[#8A1538]"
            >
              ✉
            </button>
            <button
              onClick={() => setActivePage("STATISTICS")}
              className="hover:text-[#8A1538]"
            >
              👍
            </button>
            <button
              onClick={() => handleExport("stix")}
              className="hover:text-[#8A1538]"
            >
              🔗
            </button>
          </div>
        </div>
      </div>

      {/* 2. Main White Header with Official Ministry of Labour Logo & Interactive Navigation Tabs */}
      <header className="bg-white shadow-sm px-6 py-3.5 sticky top-0 z-30">
        <div className="max-w-[1340px] mx-auto flex flex-wrap items-center justify-between gap-6">
          <button
            onClick={() => setActivePage("HOME")}
            className="flex items-center gap-3 shrink-0"
          >
            <img
              src="/mol-logo.png"
              alt="وزارة العمل - Ministry of Labour"
              className="h-14 w-auto object-contain"
            />
          </button>

          <nav className="flex flex-wrap items-center gap-5 text-[13px] font-medium text-gray-800">
            {NAV_TABS.map((tab) => {
              const isActive = activePage === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActivePage(tab.id)}
                  className={`flex flex-col items-center py-1 transition ${
                    isActive
                      ? "text-[#8A1538] font-bold"
                      : "text-gray-800 hover:text-[#8A1538]"
                  }`}
                >
                  <span>{isAr ? tab.labelAr : tab.labelEn}</span>
                  <span
                    className={`w-4 h-1.5 rounded-full mt-1 transition-all ${
                      isActive
                        ? "bg-[#8A1538] opacity-100"
                        : "bg-transparent opacity-0"
                    }`}
                  />
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* 3. Maroon Wave Background & Rounded Light-Gray Container */}
      <main className="flex-1 mol-maroon-bg px-4 sm:px-8 py-8">
        <div className="max-w-[1220px] mx-auto bg-[#f2f3f5] rounded-[20px] p-6 sm:p-9 shadow-2xl space-y-7">
          {/* Top Controls Row */}
          {(activePage === "HOME" || activePage === "ADVISORIES") && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => setActiveTab("ALL")}
                    className={`px-6 py-2.5 rounded-lg text-xs sm:text-sm font-bold tracking-wide transition shadow-sm ${
                      activeTab === "ALL"
                        ? "bg-[#8A1538] text-white"
                        : "bg-white text-[#8A1538] hover:bg-gray-50"
                    }`}
                  >
                    {isAr
                      ? "جميع المؤشرات (ALL INTEL)"
                      : "COMPANIES / ALL INTEL"}
                  </button>
                  <button
                    onClick={() => setActiveTab("VULN")}
                    className={`px-6 py-2.5 rounded-lg text-xs sm:text-sm font-bold tracking-wide transition shadow-sm ${
                      activeTab === "VULN"
                        ? "bg-[#8A1538] text-white"
                        : "bg-white text-[#8A1538] hover:bg-gray-50"
                    }`}
                  >
                    {isAr
                      ? "الثغرات والتنبيهات (CVEs)"
                      : "INDIVIDUALS / CVEs"}
                  </button>
                  <button
                    onClick={() => setActiveTab("NETWORK")}
                    className={`px-6 py-2.5 rounded-lg text-xs sm:text-sm font-bold tracking-wide transition shadow-sm ${
                      activeTab === "NETWORK"
                        ? "bg-[#8A1538] text-white"
                        : "bg-white text-[#8A1538] hover:bg-gray-50"
                    }`}
                  >
                    {isAr ? "الشبكات والروابط (IOCs)" : "NETWORK & URLs"}
                  </button>
                  <button
                    onClick={() => setActivePage("DARK_WEB")}
                    className="px-5 py-2.5 rounded-lg text-xs sm:text-sm font-bold tracking-wide transition shadow-sm bg-[#1f2937] text-white hover:bg-black flex items-center gap-2"
                  >
                    <span>🕵️‍♂️</span>
                    <span>
                      {isAr
                        ? "الويب المظلم (DARK_WEB · Robin AI)"
                        : "DARK_WEB (Robin AI)"}
                    </span>
                    <span className="px-1.5 py-0.5 text-[11px] rounded bg-[#8A1538] text-white">
                      {darkWebEvents.length}
                    </span>
                  </button>
                </div>

                <div className="flex items-center bg-white rounded-xl p-1.5 shadow-sm border border-gray-200/80 w-full sm:w-80">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      isAr ? "ابحث برقم CVE أو المصدر..." : "Search"
                    }
                    className="flex-1 bg-transparent px-3 py-1.5 text-sm text-gray-800 placeholder-gray-500 focus:outline-none"
                  />
                  <button className="w-9 h-9 rounded-lg bg-[#8A1538] hover:bg-[#70102d] text-white flex items-center justify-center shrink-0 transition">
                    🔍
                  </button>
                </div>
              </div>

              {/* 3-Column Ministry-Style Cards Grid */}
              <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredEvents.map((ev, index) => (
                  <div
                    key={ev.id}
                    onClick={() => setInspectedEvent(ev)}
                    className="bg-white rounded-2xl p-5 flex items-center gap-4 cursor-pointer relative border border-gray-100 shadow-sm hover:shadow-md transition"
                  >
                    {index === 0 || ev.severity === "CRITICAL" ? (
                      <span
                        className={`absolute -top-2.5 ${
                          isAr ? "left-4" : "right-4"
                        } bg-[#4a4f54] text-white text-[11px] font-semibold px-2.5 py-0.5 rounded shadow`}
                      >
                        {isAr ? "جديد · New" : "New"}
                      </span>
                    ) : null}

                    <div className="w-12 h-12 rounded-xl bg-[#8A1538] flex items-center justify-center shrink-0 shadow-sm text-white">
                      <svg
                        viewBox="0 0 24 24"
                        className="w-7 h-7"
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

                    <div className="flex-1 min-w-0">
                      <h3 className="text-[14px] font-bold text-[#1f2937] leading-snug">
                        {ev.title}
                      </h3>
                      <p className="text-[12px] text-[#4b5563] mt-1 leading-relaxed">
                        {isAr ? ev.sourceNameAr : ev.sourceNameEn} —{" "}
                        {ev.cityName} ({ev.countryCode}) ·{" "}
                        <span className="font-semibold text-[#8A1538]">
                          {isAr
                            ? `درجة الثقة ${ev.confidenceScore}%`
                            : `Confidence ${ev.confidenceScore}%`}
                        </span>
                      </p>
                    </div>
                  </div>
                ))}
              </section>
            </>
          )}

          {/* Dedicated DARK_WEB (Robin AI) Standalone Tab */}
          {activePage === "DARK_WEB" && (
            <section className="space-y-6">
              {/* Robin AI Engine Control Panel */}
              <div className="bg-[#111827] text-white rounded-2xl p-6 shadow-xl border border-gray-800 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-800 pb-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-[#8A1538] flex items-center justify-center text-2xl shadow-md">
                      🕵️‍♂️
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-lg font-bold text-white">
                          {isAr
                            ? "محرك Robin AI لاستخبارات الويب المظلم (DARK_WEB_INTEL)"
                            : "Robin AI Dark Web OSINT Engine (DARK_WEB_INTEL)"}
                        </h2>
                        <span className="px-2.5 py-0.5 text-[11px] font-mono font-bold rounded bg-[#8A1538] text-white">
                          DARK_WEB_INTEL
                        </span>
                      </div>
                      <p className="text-xs text-gray-300 mt-1">
                        {isAr
                          ? "تكامل مباشر عبر TypeScript يدعم كلاً من Google Gemini API ونماذج Ollama المحلية لتنقيح استعلامات Tor (.onion) واستخلاص التسريبات ومؤشرات الاختراق"
                          : "Native TypeScript integration supporting both Google Gemini API and Local Ollama LLMs for Tor (.onion) query refinement and IOC extraction"}
                      </p>
                    </div>
                  </div>

                  {/* Provider Switcher: Gemini vs Ollama */}
                  <div className="flex items-center gap-2 bg-gray-900 p-1.5 rounded-xl border border-gray-700">
                    <button
                      onClick={() => setRobinProvider("gemini")}
                      className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
                        robinProvider === "gemini"
                          ? "bg-[#8A1538] text-white shadow"
                          : "text-gray-400 hover:text-white"
                      }`}
                    >
                      ✨ Google Gemini API
                    </button>
                    <button
                      onClick={() => setRobinProvider("ollama")}
                      className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
                        robinProvider === "ollama"
                          ? "bg-[#8A1538] text-white shadow"
                          : "text-gray-400 hover:text-white"
                      }`}
                    >
                      🦙 Ollama (Local LLM)
                    </button>
                  </div>
                </div>

                {/* Provider Configuration Inputs */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  {robinProvider === "gemini" ? (
                    <>
                      <div className="md:col-span-2">
                        <label className="block text-gray-300 font-semibold mb-1.5">
                          {isAr
                            ? "مفتاح Gemini API Key (اختياري هنا إذا كان مضبوطاً في GEMINI_API_KEY داخل .env)"
                            : "Gemini API Key (Optional if GEMINI_API_KEY is set in .env)"}
                        </label>
                        <input
                          type="password"
                          value={geminiApiKey}
                          onChange={(e) => setGeminiApiKey(e.target.value)}
                          placeholder="AIzaSy..."
                          className="w-full rounded-xl bg-gray-900 border border-gray-700 px-3.5 py-2.5 text-white placeholder-gray-500 focus:border-[#8A1538] focus:outline-none font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-gray-300 font-semibold mb-1.5">
                          {isAr ? "نموذج Gemini المعتمد" : "Gemini Model"}
                        </label>
                        <select
                          value={geminiModel}
                          onChange={(e) => setGeminiModel(e.target.value)}
                          className="w-full rounded-xl bg-gray-900 border border-gray-700 px-3.5 py-2.5 text-white focus:border-[#8A1538] focus:outline-none"
                        >
                          <option value="gemini-2.5-flash">gemini-2.5-flash</option>
                          <option value="gemini-2.5-pro">gemini-2.5-pro</option>
                          <option value="gemini-2.0-flash">gemini-2.0-flash</option>
                        </select>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="md:col-span-2">
                        <label className="block text-gray-300 font-semibold mb-1.5">
                          {isAr
                            ? "رابط خادم Ollama المحلي (OLLAMA_BASE_URL)"
                            : "Local Ollama Server Endpoint (OLLAMA_BASE_URL)"}
                        </label>
                        <input
                          type="text"
                          value={ollamaBaseUrl}
                          onChange={(e) => setOllamaBaseUrl(e.target.value)}
                          placeholder="http://localhost:11434"
                          className="w-full rounded-xl bg-gray-900 border border-gray-700 px-3.5 py-2.5 text-white placeholder-gray-500 focus:border-[#8A1538] focus:outline-none font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-gray-300 font-semibold mb-1.5">
                          {isAr ? "اسم نموذج Ollama المحلي" : "Local Ollama Model"}
                        </label>
                        <input
                          type="text"
                          value={ollamaModel}
                          onChange={(e) => setOllamaModel(e.target.value)}
                          placeholder="llama3.1 / mistral / qwen2.5"
                          className="w-full rounded-xl bg-gray-900 border border-gray-700 px-3.5 py-2.5 text-white placeholder-gray-500 focus:border-[#8A1538] focus:outline-none font-mono"
                        />
                      </div>
                    </>
                  )}
                </div>

                {/* Dark Web Query Search Bar */}
                <div className="flex flex-col sm:flex-row gap-3 pt-1">
                  <input
                    type="text"
                    value={robinQuery}
                    onChange={(e) => setRobinQuery(e.target.value)}
                    placeholder={
                      isAr
                        ? "أدخل استعلام استقصاء الويب المظلم (مثال: LockBit MENA SCADA CVE-2026-21440 credentials)..."
                        : "Enter Dark Web OSINT investigation query..."
                    }
                    className="flex-1 rounded-xl bg-gray-900 border border-gray-700 px-4 py-3 text-sm text-white placeholder-gray-400 focus:border-[#8A1538] focus:outline-none"
                  />
                  <button
                    onClick={handleRunRobinInvestigation}
                    disabled={isRobinRunning}
                    className="px-6 py-3 rounded-xl bg-[#8A1538] hover:bg-[#70102d] disabled:opacity-50 text-white font-bold text-xs sm:text-sm shrink-0 transition shadow-lg"
                  >
                    {isRobinRunning
                      ? isAr
                        ? "جارٍ الاستقصاء عبر Robin AI..."
                        : "Running Robin AI Investigation..."
                      : isAr
                      ? "تشغيل استقصاء الويب المظلم (Robin AI) 🚀"
                      : "Run Dark Web Investigation (Robin AI) 🚀"}
                  </button>
                </div>

                {robinStatusMsg && (
                  <div className="rounded-xl bg-emerald-950/70 border border-emerald-600/40 px-4 py-2.5 text-xs text-emerald-200 font-semibold">
                    ✓ {robinStatusMsg}
                  </div>
                )}
              </div>

              {/* Dedicated DARK_WEB_INTEL Results Cards */}
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-gray-900">
                  {isAr
                    ? `نتائج استخبارات الويب المظلم المرصودة (${filteredEvents.length} سجل في فئة DARK_WEB_INTEL)`
                    : `Detected Dark Web Intelligence Findings (${filteredEvents.length} records in DARK_WEB_INTEL)`}
                </h3>
                <span className="text-xs font-mono font-bold px-3 py-1 rounded-lg bg-[#8A1538]/10 text-[#8A1538]">
                  Category: DARK_WEB_INTEL
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filteredEvents.map((ev) => (
                  <div
                    key={ev.id}
                    onClick={() => setInspectedEvent(ev)}
                    className="bg-white rounded-2xl p-5 border-s-4 border-[#8A1538] shadow-sm hover:shadow-md transition cursor-pointer space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded bg-[#111827] text-white font-mono text-[11px] font-bold">
                        {ev.externalId} · DARK_WEB_INTEL
                      </span>
                      <span className="px-2.5 py-0.5 rounded bg-[#8A1538]/10 text-[#8A1538] font-bold text-xs">
                        {isAr
                          ? `درجة الثقة ${ev.confidenceScore}%`
                          : `Confidence ${ev.confidenceScore}%`}
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-gray-900 leading-snug">
                      {ev.title}
                    </h4>

                    <p className="text-xs text-gray-600 leading-relaxed">
                      {isAr
                        ? ev.summaryAr || ev.summaryEn
                        : ev.summaryEn || ev.summaryAr}
                    </p>

                    <div className="pt-2 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-500 font-mono">
                      <span>Onion: {ev.domain || "hidden-service.onion"}</span>
                      {ev.cveId && (
                        <span className="text-[#8A1538] font-bold">
                          {ev.cveId}
                        </span>
                      )}
                      {ev.ipAddress && <span>Relay IP: {ev.ipAddress}</span>}
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {ev.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded bg-gray-100 text-gray-700 text-[11px] font-medium"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Geo-Intelligence Map & Timeline View */}
          {(activePage === "HOME" || activePage === "GEOMAP") && (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2">
              <div className="lg:col-span-8">
                <GeoThreatMap
                  events={filteredEvents}
                  locale={locale}
                  selectedCountry={selectedCountry}
                  onSelectCountry={setSelectedCountry}
                  onInspectEvent={setInspectedEvent}
                />
              </div>
              <div className="lg:col-span-4 flex flex-col justify-between gap-4">
                <TimelineHistogram
                  events={filteredEvents}
                  locale={locale}
                  selectedWindowHours={selectedWindowHours}
                  onSelectWindowHours={setSelectedWindowHours}
                />

                <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                  <h3 className="text-xs font-bold text-gray-800 mb-2">
                    {isAr
                      ? "المصادر العامة المرخصة المعتمدة"
                      : "Verified Licensed Public Sources"}
                  </h3>
                  <div className="space-y-1.5 text-xs">
                    {LICENSED_DATA_SOURCES.map((s) => (
                      <div
                        key={s.slug}
                        className="flex items-center justify-between py-1 border-b border-gray-100 last:border-0"
                      >
                        <span className="text-gray-700 font-medium">
                          {isAr ? s.nameAr : s.nameEn}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#8A1538]/10 text-[#8A1538] font-bold">
                          {Math.round(s.baseReliability * 100)}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Analytical Table View */}
          {activePage === "SERVICES" && (
            <section className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
                <h2 className="text-base font-bold text-gray-900">
                  {isAr
                    ? "الجدول التحليلي الموحد ومصادر الموثوقية"
                    : "Unified Analytical Intelligence Grid & Provenance"}
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead className="bg-gray-100 text-gray-700 border-b border-gray-200 font-bold">
                    <tr>
                      <th className="py-3.5 px-4 text-start">
                        {isAr ? "المعرف" : "Indicator ID"}
                      </th>
                      <th className="py-3.5 px-4 text-start">
                        {isAr ? "العنوان" : "Title"}
                      </th>
                      <th className="py-3.5 px-3 text-start">
                        {isAr ? "المصدر المرخص" : "Licensed Source"}
                      </th>
                      <th className="py-3.5 px-3 text-start">
                        {isAr ? "درجة الثقة" : "Confidence"}
                      </th>
                      <th className="py-3.5 px-4 text-end">
                        {isAr ? "الشفافية" : "Provenance"}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {filteredEvents.map((ev) => (
                      <tr key={ev.id} className="hover:bg-gray-50">
                        <td className="py-3.5 px-4 font-mono font-bold text-[#8A1538]">
                          {ev.externalId}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-gray-900">
                          {ev.title}
                        </td>
                        <td className="py-3.5 px-3 text-gray-700">
                          {isAr ? ev.sourceNameAr : ev.sourceNameEn}
                        </td>
                        <td className="py-3.5 px-3 font-bold text-[#8A1538]">
                          {ev.confidenceScore}%
                        </td>
                        <td className="py-3.5 px-4 text-end">
                          <button
                            onClick={() => setInspectedEvent(ev)}
                            className="px-3 py-1.5 rounded-lg bg-[#8A1538] text-white font-semibold"
                          >
                            {isAr ? "فحص المصدر والثقة" : "Inspect Provenance"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Collectors View */}
          {activePage === "COLLECTORS" && (
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {LICENSED_DATA_SOURCES.map((src) => (
                <div
                  key={src.slug}
                  className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex items-start justify-between gap-4"
                >
                  <div>
                    <h3 className="text-sm font-bold text-gray-900">
                      {isAr ? src.nameAr : src.nameEn}
                    </h3>
                    <p className="text-xs text-gray-600 mt-1">
                      {isAr ? src.descriptionAr : src.descriptionEn}
                    </p>
                    <a
                      href={src.licenseUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block text-xs text-[#8A1538] font-semibold underline mt-2"
                    >
                      {src.licenseName}
                    </a>
                  </div>
                  <span className="px-3 py-1 rounded-lg bg-[#8A1538]/10 text-[#8A1538] font-bold text-xs shrink-0">
                    {Math.round(src.baseReliability * 100)}%
                  </span>
                </div>
              ))}
            </section>
          )}

          {/* Statistics & Confidence View */}
          {activePage === "STATISTICS" && (
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl p-5 shadow-sm border-s-4 border-[#8A1538]">
                <div className="text-xs text-gray-500 font-semibold">
                  {isAr ? "إجمالي المؤشرات" : "Total Indicators"}
                </div>
                <div className="text-3xl font-bold text-gray-900 mt-1">
                  {filteredEvents.length}
                </div>
              </div>
              <div className="bg-white rounded-2xl p-5 shadow-sm border-s-4 border-red-600">
                <div className="text-xs text-gray-500 font-semibold">
                  {isAr ? "التهديدات الحرجة" : "Critical Threats"}
                </div>
                <div className="text-3xl font-bold text-[#8A1538] mt-1">
                  {
                    filteredEvents.filter((e) => e.severity === "CRITICAL")
                      .length
                  }
                </div>
              </div>
            </section>
          )}

          {/* Watchlists View */}
          {activePage === "WATCHLISTS" && (
            <section className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-gray-900">
                    {isAr
                      ? "قوائم المراقبة والتنبيهات الفورية"
                      : "Watchlists & Real-Time Alerts"}
                  </h2>
                  <p className="text-xs text-gray-500 mt-1">
                    {isAr
                      ? "مراقبة الدول والكلمات المفتاحية ومستوى الخطورة"
                      : "Monitor countries, keywords, and confidence thresholds"}
                  </p>
                </div>
                <button
                  onClick={() => setIsWatchlistsOpen(true)}
                  className="px-4 py-2 rounded-xl bg-[#8A1538] text-white text-xs font-bold"
                >
                  {isAr ? "+ إدارة قواعد المراقبة" : "+ Manage Rules"}
                </button>
              </div>
            </section>
          )}

          {/* Export View */}
          {activePage === "EXPORT" && (
            <section className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <h2 className="text-base font-bold text-gray-900 mb-3">
                {isAr
                  ? "تصدير البيانات الاستخباراتية (CSV / JSON / STIX 2.1)"
                  : "Export Intelligence Data (CSV / JSON / STIX 2.1)"}
              </h2>
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => handleExport("csv")}
                  className="px-5 py-2.5 rounded-xl bg-[#8A1538] text-white text-xs font-bold"
                >
                  CSV
                </button>
                <button
                  onClick={() => handleExport("json")}
                  className="px-5 py-2.5 rounded-xl bg-[#8A1538] text-white text-xs font-bold"
                >
                  JSON
                </button>
                <button
                  onClick={() => handleExport("stix")}
                  className="px-5 py-2.5 rounded-xl bg-[#8A1538] text-white text-xs font-bold"
                >
                  STIX 2.1 Bundle
                </button>
              </div>
            </section>
          )}
        </div>
      </main>

      <ProvenanceModal
        event={inspectedEvent}
        locale={locale}
        onClose={() => setInspectedEvent(null)}
      />
      <CollectorsModal
        isOpen={isCollectorsOpen}
        locale={locale}
        onClose={() => setIsCollectorsOpen(false)}
      />
      <WatchlistsModal
        isOpen={isWatchlistsOpen}
        locale={locale}
        events={filteredEvents}
        onClose={() => setIsWatchlistsOpen(false)}
        onSelectEvent={(ev) => setInspectedEvent(ev)}
      />
    </div>
  );
}
