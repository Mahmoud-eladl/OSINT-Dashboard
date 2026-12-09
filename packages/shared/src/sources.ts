export interface LicensedDataSourceMeta {
  slug: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  licenseName: string;
  licenseUrl: string;
  homepageUrl: string;
  apiEndpoint: string;
  baseReliability: number;
  rateLimitPerMin: number;
  defaultIntervalMinutes: number;
}

/**
 * قائمة المصادر المفتوحة والمرخصة المعتمدة رسمياً في المنصة
 * (جميعها مصادر عامة مرخصة قانونياً مع روابط الشروط والرخص)
 */
export const LICENSED_DATA_SOURCES: LicensedDataSourceMeta[] = [
  {
    slug: "nist-nvd",
    nameAr: "قاعدة البيانات الوطنية للثغرات (NIST NVD)",
    nameEn: "NIST National Vulnerability Database (NVD)",
    descriptionAr:
      "المستودع الحكومي الأمريكي الرسمي للثغرات الأمنية القياسية (CVE) ودرجات خطورة CVSS.",
    descriptionEn:
      "Official U.S. government repository of standards-based vulnerability management data (CVE & CVSS).",
    licenseName: "Public Domain (US Government Work)",
    licenseUrl: "https://nvd.nist.gov/general/legal-disclaimer",
    homepageUrl: "https://nvd.nist.gov",
    apiEndpoint: "https://services.nvd.nist.gov/rest/json/cves/2.0",
    baseReliability: 0.98,
    rateLimitPerMin: 10,
    defaultIntervalMinutes: 15,
  },
  {
    slug: "cisa-kev",
    nameAr: "كتالوج الثغرات المستغلة فعلياً (CISA KEV)",
    nameEn: "CISA Known Exploited Vulnerabilities (KEV)",
    descriptionAr:
      "قائمة وكالة الأمن السيبراني وأمن البنية التحتية للثغرات التي تم تأكيد استغلالها في هجمات نشطة.",
    descriptionEn:
      "Authoritative catalog of vulnerabilities actively exploited in the wild maintained by CISA.",
    licenseName: "Public Domain (CC0 / US Gov)",
    licenseUrl: "https://www.cisa.gov/privacy-policy",
    homepageUrl: "https://www.cisa.gov/known-exploited-vulnerabilities-catalog",
    apiEndpoint:
      "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json",
    baseReliability: 0.99,
    rateLimitPerMin: 12,
    defaultIntervalMinutes: 60,
  },
  {
    slug: "abusech-urlhaus",
    nameAr: "مشروع URLhaus لرصد روابط البرمجيات الخبيثة (abuse.ch)",
    nameEn: "abuse.ch URLhaus Malware URL Feed",
    descriptionAr:
      "مشروع بحثي مفتوح يشارك عناوين URL الخبيثة المستخدمة في توزيع البرمجيات الضارة والـ Botnets.",
    descriptionEn:
      "Research project sharing malicious URLs actively used for malware distribution.",
    licenseName: "CC0 1.0 Universal (Public Domain)",
    licenseUrl: "https://urlhaus.abuse.ch/api/",
    homepageUrl: "https://urlhaus.abuse.ch",
    apiEndpoint: "https://urlhaus-api.abuse.ch/v1/urls/recent/",
    baseReliability: 0.91,
    rateLimitPerMin: 20,
    defaultIntervalMinutes: 5,
  },
  {
    slug: "shodan-internetdb",
    nameAr: "قاعدة بيانات Shodan InternetDB العامة",
    nameEn: "Shodan InternetDB Public Enrichment",
    descriptionAr:
      "واجهة عامة مجانية من Shodan توفر المنافذ المفتوحة وأسماء المضيفين والثغرات المرتبطة بعناوين IP.",
    descriptionEn:
      "Fast, free public API by Shodan providing open ports, hostnames, and CVEs for IP addresses.",
    licenseName: "Shodan InternetDB Public License (Free Non-Commercial/OSINT)",
    licenseUrl: "https://internetdb.shodan.io/",
    homepageUrl: "https://internetdb.shodan.io",
    apiEndpoint: "https://internetdb.shodan.io",
    baseReliability: 0.93,
    rateLimitPerMin: 30,
    defaultIntervalMinutes: 15,
  },
  {
    slug: "abuseipdb",
    nameAr: "منصة بلاغات إساءة استخدام العناوين (AbuseIPDB)",
    nameEn: "AbuseIPDB Threat Intelligence",
    descriptionAr:
      "قاعدة بيانات تعاونية لرصد عناوين IP المرتبطة بمحاولات الاختراق، فحص المنافذ، وهجمات حجب الخدمة.",
    descriptionEn:
      "Central repository for reporting and identifying IP addresses associated with malicious activity online.",
    licenseName: "AbuseIPDB API v2 Terms (Standard Attribution)",
    licenseUrl: "https://www.abuseipdb.com/legal",
    homepageUrl: "https://www.abuseipdb.com",
    apiEndpoint: "https://api.abuseipdb.com/api/v2/blacklist",
    baseReliability: 0.86,
    rateLimitPerMin: 15,
    defaultIntervalMinutes: 30,
  },
  {
    slug: "robin-darkweb-ai",
    nameAr: "محرك Robin AI لاستخبارات الويب المظلم (Gemini / Ollama)",
    nameEn: "Robin AI Dark Web OSINT Engine (Gemini / Ollama)",
    descriptionAr:
      "محرك استقصاء ذكي للويب المظلم (Tor / Onion & Ransomware Feeds) مدعوم بنماذج Gemini و Ollama المحلية لتنقيح الاستعلامات واستخلاص مؤشرات الاختراق والتسريبات.",
    descriptionEn:
      "AI-powered Dark Web OSINT investigation tool combining Tor/Onion search engines with Gemini & Ollama LLMs for query refinement, filtering, and IOC extraction.",
    licenseName: "MIT Open Source License (Robin OSINT)",
    licenseUrl: "https://github.com/apurvsinghgautam/robin/blob/main/LICENSE",
    homepageUrl: "https://github.com/apurvsinghgautam/robin",
    apiEndpoint: "https://ahmia.fi/search/",
    baseReliability: 0.89,
    rateLimitPerMin: 10,
    defaultIntervalMinutes: 30,
  },
];
