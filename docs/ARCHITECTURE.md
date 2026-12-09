# التوثيق المعماري للنظام (System Architecture Documentation)

## 1. تدفق البيانات (End-to-End Data Pipeline)

1. **السحب المرخص (Collection):** يقوم جامع البيانات المشتق من `BaseCollector` بالتحقق من وجود رخصة مفتوحة صالحة (`assertLicenseCompliance`) ثم يسحب البيانات من المصدر العام.
2. **حساب البصمة والتوحيد (Hashing & Normalization):** يتم حساب بصمة `SHA-256` للحمولة الخام (`rawPayloadHash`) لضمان النزاهة ومنع التكرار، ثم تحويل السجل إلى النموذج الموحد `NormalizedIntelInput`.
3. **الإثراء الجغرافي (Geo-IP Enrichment):** في حال احتواء السجل على عنوان IP، يقوم `GeoIpEnricher` باستخراج الإحداثيات (`latitude`, `longitude`)، رمز الدولة (`ISO-3166-1 alpha-2`)، ورقم النظام المستقل (`ASN`).
4. **حساب درجة الثقة (Confidence Scoring):** تحسب الدالة `calculateConfidenceScore` في `@osint/shared` درجة الثقة من 0 إلى 100 بناءً على:
   - موثوقية المصدر الأساسية (45%)
   - عدد المصادر المستقلة التي أكدت نفس المؤشر أو الثغرة (25%)
   - اكتمال الحقول التقنية والجغرافية (15%)
   - الحداثة الزمنية للمعلومة (15%)
5. **المطابقة مع قوائم المراقبة (Watchlist Evaluation):** يتم فحص كل سجل جديد مقابل قواعد `WatchlistRule` النشطة لتوليد تنبيهات فورية.
