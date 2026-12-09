# الخطة المعمارية والتصميمية الشاملة لمنصة الاستخبارات مفتوحة المصدر (OSINT Dashboard)

وثيقة تصميم نظام متكاملة (System Design & Architecture Plan) لبناء منصة استخبارات مصادر مفتوحة (OSINT) متخصصة في **البيانات الأمنية والسيبرانية المرخصة** وربطها بالسياق الجغرافي والزمني، مبنية بالكامل بلغة **TypeScript**، وتدعم الواجهة ثنائية اللغة (**العربية RTL كافتراضي + الإنجليزية LTR**).

---

## 1. النظرة المعمارية العامة وحزمة التقنيات (Architecture & Tech Stack)

تعتمد المنصة نمط **Monorepo** مُدار بواسطة `Turborepo` و `pnpm` لتوحيد الأنواع (Types) والتحقق من البيانات (`Zod`) بين الواجهة الأمامية والخلفية ومحركات الجمع.

```mermaid
flowchart TD
    subgraph Sources["المصادر السيبرانية المفتوحة والمرخصة (Licensed Open Sources)"]
        NVD["NIST NVD API 2.0 (CVEs)"]
        ABUSE["AbuseIPDB & Shodan InternetDB"]
        URLHAUS["abuse.ch (URLhaus / ThreatFox)"]
        CISA["CISA KEV & Cert-Feeds (RSS/JSON)"]
        GEOIP["MaxMind GeoLite2 (إثراء جغرافي)"]
    end

    subgraph Backend["الواجهة الخلفية - NestJS (apps/api)"]
        SCHED["جدولة المهام (BullMQ + Redis)"]
        COLL["محرك الجمع القابل للتوسع (Collector Plugins)"]
        NORM["وحدة التوحيد والإثراء (Normalizer & GeoIP Enricher)"]
        SCORE["محرك حساب الموثوقية (Confidence Engine)"]
        WATCH["محرك قوائم المراقبة والتنبيهات (Watchlist & Alert Worker)"]
        REST["بوابة API & WebSockets (REST / SSE / Socket.io)"]
    end

    subgraph Storage["طبقة البيانات والتخزين"]
        PG[("PostgreSQL 16 + PostGIS\n(Prisma ORM)")]
        REDIS[("Redis 7\n(Queue, Cache, Rate-Limits)")]
    end

    subgraph Frontend["الواجهة التفاعلية - Next.js 15 App Router (apps/web)"]
        MAP["الخريطة التفاعلية (MapLibre GL + Deck.gl)"]
        TIME["الجدول الزمني التفاعلي (Interactive Timeline)"]
        TABLE["الجداول التحليلية المتقدمة (TanStack Table)"]
        PROV["بطاقة الشفافية والمصدر (Provenance & Confidence Badge)"]
        I18N["نظام اللغات (next-intl: AR RTL / EN LTR)"]
    end

    Sources --> COLL
    SCHED --> COLL
    COLL --> NORM
    GEOIP --> NORM
    NORM --> SCORE
    SCORE --> PG
    SCORE --> WATCH
    WATCH --> REDIS
    WATCH --> REST
    PG --> REST
    REDIS --> REST
    REST --> MAP
    REST --> TIME
    REST --> TABLE
    REST --> PROV
```

### حزمة التقنيات المعتمدة (Full-Stack TypeScript)
| الطبقة | التقنية المختارة | الغرض المعماري |
| :--- | :--- | :--- |
| **إدارة المستودع** | `Turborepo` + `pnpm workspaces` | مشاركة الكود والأنواع (`packages/shared`, `packages/database`) |
| **الواجهة الأمامية** | `Next.js 15 (App Router)` + `TypeScript` | أداء عالٍ، Server Components، ودعم ممتاز للتوجيه الدولي (i18n) |
| **التصميم وتعدد اللغات** | `Tailwind CSS v4` + `shadcn/ui` + `next-intl` | خصائص منطقية (`ms-`, `me-`, `ps-`, `pe-`) لدعم RTL/LTR الفوري |
| **الخرائط والتصور** | `MapLibre GL JS` + `Deck.gl` + `Recharts` | رسم آلاف النقاط الجغرافية وتدفقات الهجمات والخطوط الزمنية بسلاسة |
| **الخادم الخلفي** | `NestJS` (Node.js 22 LTS) + `TypeScript` | معمارية معيارية (Modular) قابلة للاختبار والتوسع مع دعم Swagger/OpenAPI |
| **قاعدة البيانات** | `PostgreSQL 16` + امتداد `PostGIS` + `Prisma ORM` | استعلامات مكانية جغرافية (`ST_Within`, `ST_DWithin`)، وبحث نصي ثنائي اللغة |
| **الطوابير والتخزين المؤقت** | `Redis 7` + `BullMQ` | جدولة جامعي البيانات (Collectors)، منع تجاوز حدود المصادر (Rate Limiting)، والتنبيهات الفورية |

---

## 2. هيكل المستودع (Monorepo Directory Structure)

```text
osint-dashboard/
├── apps/
│   ├── web/                        # تطبيق Next.js 15 (لوحة التحكم التفاعلية RTL/LTR)
│   │   ├── src/
│   │   │   ├── app/[locale]/       # صفحات اللوحة، الخريطة، التنبيهات، المصادر
│   │   │   ├── components/         # MapView, TimelineBar, IntelTable, ProvenanceModal
│   │   │   └── messages/           # ملفات الترجمة (ar.json, en.json)
│   └── api/                        # خادم NestJS (محرك المعالجة والـ API)
│       └── src/
│           ├── modules/
│           │   ├── collectors/     # إدارة وتشغيل جامعي البيانات (BullMQ Jobs)
│           │   ├── normalization/  # تحويل البيانات الخام وإثرائها جغرافياً
│           │   ├── intelligence/   # البحث، التصفية، الإحصاءات، التصدير
│           │   ├── watchlists/     # قوائم المراقبة، قواعد المطابقة، إرسال التنبيهات
│           │   └── audit-auth/     # الصلاحيات (RBAC)، سجلات التدقيق، مفاتيح API
├── packages/
│   ├── database/                   # Prisma Schema, Migrations, PostGIS helpers
│   ├── shared/                     # Zod Schemas, Unified OSINT Models, Confidence Math
│   └── collector-sdk/              # واجهة قياسية (ICollectorPlugin) لبناء إضافات جمع جديدة
├── docker/                         # ملفات Dockerfile و docker-compose.yml وبيئة التشغيل
└── docs/                           # وثائق المصادر المرخصة، دليل المساهمة، وسياسة الخصوصية
```

---

## 3. التفصيل المعماري للقدرات العشر الأساسية

### 1. جمع البيانات (Collectors) — المصادر السيبرانية المرخصة
يتم عزل كل مصدر في حزمة تتبع الواجهة القياسية `ICollectorPlugin` وتُجدول عبر `BullMQ` مع احترام شروط الاستخدام (Terms of Service) وحدود الطلبات (`Bottleneck` / Redis Rate Limiter):

| المصدر | نوع البيانات | الرخصة / السياسة | دورية السحب الافتراضية |
| :--- | :--- | :--- | :--- |
| **NIST NVD API 2.0** | الثغرات الأمنية المسجلة (CVEs)، درجة خطورة CVSS، المنتجات المتأثرة (CPE) | ملكية عامة (Public Domain - US Gov) | كل 15 دقيقة (التحديثات التفاضلية) |
| **abuse.ch URLhaus & ThreatFox** | عناوين IP، النطاقات، والروابط الخبيثة النشطة ومؤشرات الاختراق (IOCs) | CC0 1.0 Universal (Public Domain) | كل 5 دقائق |
| **Shodan InternetDB** | المنافذ المفتوحة، الثغرات المرتبطة بـ IP، وأسماء المضيفين (بدون مفاتيح مدفوعة) | مجاني للاستخدام العام غير التجاري/البحثي | عند الطلب / إثراء تلقائي لعناوين IP |
| **AbuseIPDB API v2** | بلاغات إساءة استخدام عناوين IP، فئات الهجوم، الدولة، مزود الخدمة (ISP/ASN) | API عام (مجاني ضمن الحد اليومي) | كل 30 دقيقة + إثراء عند الطلب |
| **CISA KEV Catalog** | الثغرات المستغلة فعلياً في الهجمات (Known Exploited Vulnerabilities) | ملكية عامة (Public Domain) | كل ساعة |
| **MaxMind GeoLite2** | تحويل عناوين IP في البيانات السيبرانية إلى إحداثيات جغرافية (`lat`, `lng`) ودول ومدن | CC BY-SA 4.0 (مع ذكر المصدر) | قاعدة بيانات محلية تُحدّث أسبوعياً |

> [!IMPORTANT]
> **ضمان الالتزام القانوني:** يرفض المحرك تشغيل أي جامع بيانات (Collector) لا يحتوي في تعريفه البرمجي (`manifest.json`) على حقل `licenseType` واضح، رابط الشروط `tosUrl`، وحد أقصى للطلبات في الدقيقة `rateLimitPerMin`.

---

### 2. توحيد البيانات (Normalization & Unified Schema)
تمر كل معلومة مسحوبة عبر خط أنابيب (Pipeline) مكون من 4 مراحل:
1. **التحقق الخام (Raw Validation):** التحقق من البنية عبر `Zod` وحفظ نسخة خام (`rawPayloadHash` SHA-256) لمنع التكرار (Deduplication).
2. **التحويل للنموذج الموحد (Canonical Mapping):** تحويل الحقول المختلفة إلى كيان موحد `IntelEvent` متوافق مفاهيمياً مع معيار **STIX 2.1**.
3. **الإثراء الجغرافي والتقني (Geo & ASN Enrichment):** إذا تضمن الحدث عنوان IP أو نطاقاً، يتم استخراج الإحداثيات (`Latitude`, `Longitude`)، رمز الدولة (`ISO-3166-1 alpha-2`)، ورقم النظام المستقل (`ASN`) ليظهر على الخريطة.
4. **الفهرسة ثنائية اللغة:** حفظ العناوين والوسوم مع دعم البحث النصي الكامل (`tsvector` في PostgreSQL) باللغتين العربية والإنجليزية.

#### مخطط قاعدة البيانات الأساسي (Prisma + PostGIS Schema)
```prisma
enum IntelCategory {
  VULNERABILITY      // ثغرة أمنية (CVE / KEV)
  MALICIOUS_IP       // عنوان IP خبيث أو مصدر هجوم
  MALWARE_URL        // رابط برمجيات خبيثة / تصيد (URLhaus)
  EXPOSED_SERVICE    // خدمة مكشوفة / منفذ مفتوح (Shodan InternetDB)
  THREAT_ADVISORY    // تنبيه أمني عام (CERT / RSS)
}

enum SeverityLevel {
  LOW
  MEDIUM
  HIGH
  CRITICAL
}

model DataSource {
  id               String       @id @default(cuid())
  slug             String       @unique // e.g., "nist-nvd", "abusech-urlhaus"
  nameAr           String
  nameEn           String
  licenseName      String       // e.g., "CC0 1.0", "Public Domain"
  licenseUrl       String
  homepageUrl      String
  baseReliability  Float        @default(0.85) // درجة موثوقية المصدر الأساسية (0.0 - 1.0)
  rateLimitPerMin  Int          @default(30)
  isEnabled        Boolean      @default(true)
  lastSyncAt       DateTime?
  events           IntelEvent[]
}

model IntelEvent {
  id               String        @id @default(cuid())
  externalId       String        // معرف المعلومة في المصدر الأصلي (مثل CVE-2026-1234)
  sourceId         String
  source           DataSource    @relation(fields: [sourceId], references: [id])
  
  category         IntelCategory
  severity         SeverityLevel
  title            String
  summaryAr        String?       // ملخص مترجم أو مولد بالعربية
  summaryEn        String?       // الملخص الأصلي بالإنجليزية
  
  // المؤشرات السيبرانية (Indicators of Compromise / Technical Identifiers)
  cveId            String?
  cvssScore        Float?
  ipAddress        String?
  domain           String?
  url              String?
  asn              String?
  isp              String?
  tags             String[]

  // الموقع الجغرافي (Geo-Location)
  countryCode      String?       // ISO 2-letter (e.g., "SA", "US", "DE")
  cityName         String?
  latitude         Float?
  longitude        Float?
  // يتم إضافة عمود PostGIS geometry(Point, 4326) عبر ترحيل SQL مخصص للبحث المكاني السريع

  // الزمن
  occurredAt       DateTime      // وقت حدوث أو نشر المعلومة في المصدر الأصلي
  ingestedAt       DateTime      @default(now()) // وقت سحبها للمنصة

  // الشفافية والمصداقية (Provenance & Confidence)
  originalUrl      String        // الرابط المباشر للمعلومة في المصدر الأصلي
  confidenceScore  Int           // من 0 إلى 100
  confidenceBreakdown Json       // تفصيل حساب درجة الثقة (للعرض للمستخدم)
  corroborationCount Int         @default(1) // عدد المصادر المستقلة التي أكدت نفس المؤشر
  rawPayloadHash   String        // SHA-256 للبيانات الخام

  @@unique([sourceId, externalId])
  @@index([category, severity, occurredAt])
  @@index([countryCode, occurredAt])
  @@index([ipAddress])
  @@index([cveId])
}
```

---

### 3. التصفية والبحث المتقدم (Filtering & Search)
يوفر المحرك نقطة نهاية موحدة (`GET /api/v1/intel/events`) تدعم التصفية المتزامنة (Faceted Filtering) وتنعكس فوراً على الخريطة والجدول الزمني والجداول التحليلية في آنٍ واحد (URL State Sync عبر `nuqs`):
- **حسب نوع البيانات والخطورة:** فئة التهديد (`category`)، مستوى الخطورة (`severity`)، درجة CVSS، أو درجة الثقة الدنيا (`minConfidence`).
- **حسب الموقع الجغرافي:**
  - اختيار دولة أو عدة دول (`countryCode`).
  - **تصفية المضلع/الإطار الجغرافي (Bounding Box / Polygon):** عند تحريك الخريطة أو رسم مربع تحديد، يُرسل `bbox=minLng,minLat,maxLng,maxLat` ليتم تنفيذ استعلام `ST_MakeEnvelope` في PostGIS.
- **حسب الفترة الزمنية:** نطاقات سريعة (آخر ساعة، 24 ساعة، 7 أيام، 30 يوماً) أو تحديد فترة مخصصة عبر السحب على شريط الجدول الزمني (`from`, `to`).
- **البحث النصي والمؤشرات (IOC & Keyword Search):** بحث فوري عن `CVE-XXXX-XXXX`، عنوان `IP`، نطاق، `ASN`، أو كلمات مفتاحية بالعربية والإنجليزية.

---

### 4. العرض والتصور (Visualization & Interactive Dashboard)
تصمم الواجهة بنمط **Single-Pane-of-Glass Workspace** متجاوب ويدعم الوضع الداكن والفاتح (Dark/Light Cyber Theme) مع تبديل فوري بين العربية (RTL) والإنجليزية (LTR):

1. **الخريطة الجغرافية التفاعلية (MapLibre GL + Deck.gl):**
   - **طبقة التجميع الذكي (Clustered Points Layer):** تجميع آلاف الهجمات أو الخوادم المكشوفة في دوائر تتدرج ألوانها حسب الخطورة (`Severity`).
   - **طبقة الكثافة الحرارية (Heatmap Layer):** إظهار التركز الجغرافي للتهديدات السيبرانية عالمياً وإقليمياً.
   - عند النقر على أي نقطة على الخريطة، تفتح بطاقة تفصيلية تعرض المؤشر، المصدر، درجة الثقة، والرابط الأصلي.
2. **الجدول الزمني التفاعلي (Synchronized Timeline Histogram):**
   - رسم بياني شريطي زمني أسفل الخريطة يوضح كثافة الأحداث عبر الوقت مقسمة حسب النوع.
   - يدعم ميزة **Brush & Zoom** (السحب لتحديد فترة زمنية محددة فتتحدث الخريطة والجدول فوراً).
3. **الجداول التحليلية (Analytical Data Grid - TanStack Table):**
   - فرز متعدد الأعمدة، تثبيت الأعمدة، إخفاء/إظهار الحقول، والتصفح السريع (Server-side Pagination & Virtualization).
   - شريط إحصاءات علوي (KPI Cards): إجمالي الأحداث، التهديدات الحرجة، أعلى الدول نشاطاً، ومتوسط درجة الثقة.

---

### 5. الشفافية والمصداقية (Provenance & Confidence Scoring)
لا تُعرض أي معلومة في المنصة كحقيقة مطلقة؛ بل ترفق كل سجل بـ **بطاقة شفافية (Provenance Badge)** إلزامية تتضمن:
1. **اسم المصدر وشعاره ونوع ترخيصه** (مثال: `NIST NVD - Public Domain`).
2. **الرابط الأصلي المباشر (`originalUrl`)** للتحقق اليدوي بنقرة واحدة مع طابع زمني لوقت السحب (`ingestedAt`).
3. **بصمة النزاهة (`rawPayloadHash`):** لإثبات عدم تعديل البيانات منذ سحبها من المصدر.
4. **درجة الثقة المحسوبة آلياً (Confidence Score: 0–100%):**
   تُحسب بشفافية عبر المعادلة الموزونة التالية وتُعرض تفاصيلها للمحلل عند تمرير المؤشر (Tooltip):

$$C = \text{round}\Big(100 \times \big(0.45 \cdot S_{\text{source}} + 0.25 \cdot S_{\text{corroboration}} + 0.15 \cdot S_{\text{completeness}} + 0.15 \cdot S_{\text{freshness}}\big)\Big)$$

حيث:
- $S_{\text{source}} \in [0,1]$: الموثوقية التاريخية الأساسية للمصدر (مثلاً `NIST NVD = 0.98`، خلاصات البلاغات المجتمعية `= 0.75`).
- $S_{\text{corroboration}} = \min(1.0,\; 0.5 + 0.25 \times (N_{\text{sources}} - 1))$: معامل التعضيد؛ يرتفع عندما يؤكد أكثر من مصدر مستقل نفس المؤشر (مثلاً نفس عنوان الـ IP ظهر في `AbuseIPDB` وفي `URLhaus`).
- $S_{\text{completeness}} \in [0,1]$: نسبة اكتمال البيانات الوصفية (توفر الأدلة التقنية، الإحداثيات، درجة الخطورة).
- $S_{\text{freshness}} = e^{-\lambda \Delta t}$: معامل الحداثة الزمنية للمؤشرات المتغيرة (مثل عناوين IP الخبيثة).

---

### 6. التنبيهات وقوائم المراقبة (Watchlists & Real-Time Alerts)
يتيح النظام للمحللين إنشاء قوائم مراقبة مخصصة (`Watchlist`) تعمل في الخلفية فور وصول بيانات جديدة:
- **أنواع قواعد المراقبة:**
  - **مراقبة النطاق الجغرافي:** تنبيه عند ظهور أي تهديد بدرجة `CRITICAL` داخل دولة محددة (مثل `SA`, `AE`, `EG`) أو داخل مضلع جغرافي مرسوم.
  - **مراقبة البنية التحتية (ASN / CIDR / Domain):** مراقبة نطاقات عناوين IP أو أرقام ASN معينة.
  - **مراقبة الثغرات والمنتجات:** تنبيه فوري عند صدور ثغرة CVE تخص منتجاً معيناً (مثل `Fortinet`, `Nginx`, `Windows Server`) أو إضافتها لقائمة CISA KEV.
- **قنوات الإشعار:**
  1. إشعارات فورية داخل اللوحة عبر `WebSockets / Server-Sent Events (SSE)` مع عداد تنبيهات حي.
  2. إرسال Webhooks خارجية (متوافقة مع Slack / Microsoft Teams / Discord / أنظمة SOAR).
  3. البريد الإلكتروني عبر SMTP.

---

### 7. التكامل والتصدير (Integration & Export)
لتسهيل عمل المحللين وتكامل المنصة مع أدوات الأمن السيبراني الأخرى (مثل SIEM و MISP و OpenCTI):
- **تصدير البيانات المصفاة بنقرة واحدة:**
  - `CSV` و `JSON` للتحليل الجدولي.
  - `GeoJSON` لاستيراد الطبقات الجغرافية مباشرة في برامج GIS (مثل QGIS).
  - **حزمة `STIX 2.1 Bundle` (JSON):** لتبادل مؤشرات الاختراق (IOCs) بشكل قياسي مع منصات الاستخبارات السيبرانية.
- **واجهة برمجية موثقة (REST API + OpenAPI/Swagger):**
  - توثيق تفاعلي كامل على المسار `/api/docs` يتيح للأنظمة الخارجية سحب البيانات أو تغذية المنصة.

---

### 8. القابلية للتوسع (Extensibility & Plugin Architecture)
صُممت المنصة لتسهيل إضافة مصادر جديدة دون تعديل النواة الأساسية:
- **حزمة `packages/collector-sdk`:** توفر صنفاً مجرداً `BaseCollector` يفرض تطبيق 3 دوال فقط لإضافة أي مصدر جديد في أقل من 50 سطراً برمجياً:
  ```typescript
  export interface ICollectorPlugin<TRaw = unknown> {
    readonly metadata: CollectorManifest; // الاسم، الرخصة، حدود السحب
    fetchRaw(cursor?: string): Promise<{ items: TRaw[]; nextCursor?: string }>;
    normalize(rawItem: TRaw): Promise<NormalizedIntelInput>;
    healthCheck(): Promise<boolean>;
  }
  ```
- **إدارة المصادر من الواجهة:** شاشة خاصة في لوحة التحكم لتفعيل/تعطيل أي مصدر، تعديل دورية السحب (Cron/Interval)، ومراقبة حالة كل جامع بيانات (نجاح، فشل، عدد السجلات المسحوبة، زمن الاستجابة).

---

### 9. النشر والتشغيل (Deployment & Operations)
جاهزية كاملة للتشغيل المحلي أو السحابي عبر أمر واحد:
- **Docker Compose المتكامل:** يشمل خدمات `web` (Next.js)، `api` (NestJS)، `worker` (BullMQ Collectors)، `postgres` (صورة `postgis/postgis:16-3.4-alpine`)، و `redis`.
- **البيئة التجريبية الفورية (Demo / Seed Mode):** توفير أمر `pnpm db:seed` يقوم بتوليد وتغذية قاعدة البيانات بمجموعة غنية من البيانات السيبرانية الحقيقية المرخصة لتجربة الخريطة والجدول الزمني والتصفية فوراً حتى قبل إعداد مفاتيح API الاختيارية.
- **المراقبة والفحص الصحي (Observability):** نقاط نهاية `/health/live` و `/health/ready`، وسجلات مهيكلة بصيغة JSON عبر `Pino`.

---

### 10. الأمان والخصوصية (Security, Privacy & Compliance)
- **الالتزام بالمصادر العامة المرخصة فقط:** عدم جمع أي بيانات شخصية خاصة (PII) أو بيانات مسربة غير قانونية؛ تقتصر المنصة على المؤشرات التقنية والعامة المرخصة.
- **حماية الأسرار ومفاتيح API:** تخزين مفاتيح المصادر الاختيارية (مثل مفتاح AbuseIPDB أو NVD API Key) مشفرة بخوارزمية `AES-256-GCM` في قاعدة البيانات أو متغيرات البيئة، وعدم كشفها مطلقاً للواجهة الأمامية.
- **التحكم في الوصول (RBAC):**
  - `Viewer` (مشاهد): تصفح الخريطة، البحث، والتصدير.
  - `Analyst` (محلل): إنشاء وتعديل قوائم المراقبة والتنبيهات.
  - `Admin` (مدير): إدارة جامعي البيانات (Collectors)، مفاتيح المصادر، والمستخدمين.
- **سجل التدقيق غير القابل للتعديل (Audit Log):** تسجيل جميع العمليات الحساسة (تفعيل/إيقاف مصدر، تصدير بيانات، تغيير إعدادات التنبيهات) مع الطابع الزمني وهوية المستخدم.
- **حماية الـ API:** تفعيل `Helmet`، سياسات `CORS` الصارمة، التحقق الصارم من المدخلات عبر `Zod` لمنع هجمات الحقن (SQLi / XSS)، وتحديد معدل الطلبات (`ThrottlerGuard`).

---

## 4. خارطة طريق التنفيذ المرحلية (Implementation Roadmap)

عند الموافقة على هذه الخطة والبدء بالتنفيذ البرمجي، سيتم البناء وفق المراحل المتسلسلة التالية:

| المرحلة | النطاق والمخرجات التقنية |
| :--- | :--- |
| **المرحلة 1: البنية التحتية والبيانات** | إعداد `Turborepo`، إعداد `Docker Compose` (PostgreSQL/PostGIS + Redis)، كتابة مخطط `Prisma` الكامل، وبناء حزمة `packages/shared` (نماذج البيانات ومعادلة درجة الثقة). |
| **المرحلة 2: محرك الجمع والتوحيد** | بناء `collector-sdk`، وتنفيذ جامعي البيانات الأساسيين (`NIST NVD`, `URLhaus`, `Shodan InternetDB`, `AbuseIPDB`, `CISA KEV`) مع خدمة الإثراء الجغرافي لعناوين IP وجدولة `BullMQ`. |
| **المرحلة 3: الخادم الخلفي والـ API** | تطوير نقاط نهاية البحث والتصفية الجغرافية والزمنية في `NestJS`، محرك قوائم المراقبة (`Watchlists`)، WebSockets للتنبيهات الفورية، ووحدة التصدير (`CSV`, `JSON`, `GeoJSON`, `STIX 2.1`). |
| **المرحلة 4: لوحة التحكم التفاعلية (RTL/LTR)** | بناء تطبيق `Next.js 15` ثنائي اللغة (العربية/الإنجليزية) متضمناً الخريطة التفاعلية (`MapLibre`)، الجدول الزمني التفاعلي، الجداول التحليلية، نافذة الشفافية والمصداقية، وشاشة إدارة المصادر والتنبيهات. |
| **المرحلة 5: الأمان، الاختبار، والتوثيق** | إضافة صلاحيات المستخدمين وسجل التدقيق، بيانات البذور التجريبية (`Seed Data`)، اختبارات التكامل، وتوثيق التشغيل والمساهمة (`README.md` & `ARCHITECTURE.md`). |
