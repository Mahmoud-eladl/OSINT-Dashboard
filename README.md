# مرصد الاستخبارات المفتوحة السيبراني | OSINT Cyber Threat & Geo-Intelligence Platform

منصة مفتوحة المصدر تجمع بيانات الاستخبارات السيبرانية من **المصادر المفتوحة والمرخصة فقط (Licensed Open Sources)** في لوحة تحكم تفاعلية واحدة ثنائية اللغة (**العربية RTL + الإنجليزية LTR**). تعرض البيانات على خريطة جغرافية تفاعلية، وجدول زمني متزامن، وجداول تحليلية، وتُظهر لكل معلومة مصدرها المرخص ودرجة الثقة المحسوبة رياضياً ورابطها الأصلي وبصمة نزاهتها (`SHA-256`).

---

## القدرات العشر الأساسية المنفذة في المنصة

1. **جمع البيانات (Collectors):** حزمة `@osint/collector-sdk` تدعم 5 مصادر سيبرانية عامة مرخصة افتراضياً (`NIST NVD API 2.0`, `CISA KEV`, `abuse.ch URLhaus`, `Shodan InternetDB`, `AbuseIPDB API v2`) مع احترام حدود الطلبات (Rate Limiting) والتحقق الإلزامي من الرخصة.
2. **توحيد البيانات (Normalization):** خط أنابيب يحول البيانات الخام إلى نموذج موحد (`IntelEventRecord`) متوافق مع معيار **STIX 2.1** مع إثراء جغرافي لعناوين IP عبر `GeoIpEnricher` وحساب بصمة `SHA-256` لمنع التكرار.
3. **التصفية والبحث المتقدم (Filtering & Search):** تصفية متزامنة وفورية حسب الكلمات المفتاحية أو المؤشرات (`CVE`, `IP`, `Domain`, `ASN`)، نوع التهديد، مستوى الخطورة، الدولة أو النطاق الجغرافي (`Bounding Box`)، المصدر، درجة الثقة، والفترة الزمنية.
4. **العرض والتصور (Visualization):** لوحة تحكم تفاعلية (`Next.js 15`) تجمع بين الخريطة الجغرافية التفاعلية (مع طبقة الكثافة الحرارية)، والجدول الزمني التفاعلي (`TimelineHistogram`)، والجدول التحليلي الموحد.
5. **الشفافية والمصداقية (Provenance & Confidence):** معادلة رياضية موزونة لحساب درجة الثقة (0–100%) مع نافذة تفصيلية (`ProvenanceModal`) تعرض تفصيل الحساب، رخصة المصدر، بصمة `SHA-256`، والرابط الأصلي المباشر.
6. **التنبيهات وقوائم المراقبة (Watchlists & Alerts):** محرك قواعد مراقبة (`WatchlistsModule`) يتيح إعداد تنبيهات حسب الدولة، الكلمات المفتاحية، الخطورة، ودرجة الثقة.
7. **التكامل والتصدير (Integration & Export):** تصدير فوري للبيانات المصفاة بصيغ `CSV`, `JSON`, `GeoJSON`, وحزمة `STIX 2.1 Bundle`، بالإضافة إلى توثيق `OpenAPI / Swagger` على المسار `/api/docs`.
8. **القابلية للتوسع (Extensibility):** معمارية إضافات (`BaseCollector` في `@osint/collector-sdk`) تتيح إضافة أي مصدر مفتوح جديد في أقل من 50 سطراً برمجياً.
9. **النشر والتشغيل (Deployment & Operations):** جاهزية كاملة للتشغيل عبر `Docker Compose` (`PostgreSQL 16 + PostGIS`, `Redis 7`, `NestJS API`, `Next.js Web`) مع بيانات بذور أولية جاهزة (`Seed Data`).
10. **الأمان والخصوصية (Security & Privacy):** الاعتماد الحصري على المصادر العامة المرخصة (بدون بيانات شخصية PII)، ترويسات أمان `Helmet`، سياسات `CORS`، وسجل تدقيق للعمليات (`AuditLog`).

---

## هيكل المستودع (Turborepo Monorepo)

```text
├── apps/
│   ├── api/                    # الخادم الخلفي (NestJS + Swagger + REST API)
│   └── web/                    # لوحة التحكم التفاعلية (Next.js 15 - RTL/LTR)
├── packages/
│   ├── shared/                 # نماذج Zod المشتركة، معادلة الثقة، ومحوّل STIX 2.1
│   ├── database/               # مخطط Prisma + PostGIS وبيانات البذور (Seed Data)
│   └── collector-sdk/          # إطار بناء جامعي البيانات + الإثراء الجغرافي GeoIP
├── docker/                     # ملفات Dockerfile وتهيئة PostGIS
└── docs/                       # التوثيق المعماري ودليل إضافة المصادر
```

---

## طريقة التشغيل السريع (Quick Start)

### 1. التشغيل الكامل عبر Docker Compose
```bash
cp .env.example .env
docker compose up -d --build
```
- **لوحة التحكم التفاعلية (Web):** `http://localhost:3000`
- **بوابة الـ API الخلفية:** `http://localhost:4000/api/v1`
- **توثيق Swagger التفاعلي:** `http://localhost:4000/api/docs`

### 2. التشغيل المحلي للتطوير (Local Development)
```bash
pnpm install
pnpm db:generate
pnpm db:seed
pnpm dev
```
