import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "مرصد الاستخبارات المفتوحة السيبراني | OSINT Cyber Intelligence Platform",
  description:
    "منصة استخبارات المصادر المفتوحة المرخصة (OSINT) لتحليل المؤشرات السيبرانية والسياق الجغرافي والزمني.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl">
      <body className="min-h-screen bg-[#F4F5F7] text-[#181B20] antialiased selection:bg-[#8A1538]/15 selection:text-[#8A1538]">
        {children}
      </body>
    </html>
  );
}
