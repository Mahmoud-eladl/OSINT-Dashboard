import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import helmet from "helmet";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Security headers (Capability #10: Security & Privacy)
  app.use(helmet());

  app.enableCors({
    origin: process.env.CORS_ORIGIN || ["http://localhost:3002", "http://localhost:3000"],
    methods: ["GET", "POST", "PATCH", "DELETE"],
    credentials: true,
  });

  app.setGlobalPrefix("api/v1");

  // OpenAPI / Swagger Documentation (Capability #7: Integration & Export)
  const swaggerConfig = new DocumentBuilder()
    .setTitle("OSINT Cyber Threat & Geo-Intelligence API")
    .setDescription(
      "واجهة برمجة التطبيقات لمنصة الاستخبارات مفتوحة المصدر (OSINT) — تدعم البحث الجغرافي والزمني، الشفافية ودرجات الثقة، قوائم المراقبة، والتصدير بصيغ CSV / JSON / GeoJSON / STIX 2.1"
    )
    .setVersion("1.0.0")
    .addTag("intelligence", "البحث والتصفية والتحليلات والتصدير")
    .addTag("collectors", "إدارة المصادر المفتوحة المرخصة وجامعي البيانات")
    .addTag("watchlists", "قوائم المراقبة والتنبيهات الفورية")
    .addTag("system", "الفحص الصحي وسجل التدقيق الأمني")
    .build();

  try {
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup("api/docs", app, document);
  } catch {
    SwaggerModule.setup("api/docs", app, {
      ...swaggerConfig,
      paths: {},
    });
  }

  const port = Number(process.env.API_PORT || 4000);
  await app.listen(port);
  console.log(`OSINT API Server running on http://localhost:${port}/api/v1`);
  console.log(`OpenAPI Documentation available at http://localhost:${port}/api/docs`);
}

bootstrap();
