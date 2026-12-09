import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "مرصد الاستخبارات المفتوحة السيبراني | OSINT Cyber Intelligence Dashboard",
  description:
    "منصة مفتوحة المصدر تجمع بيانات الاستخبارات من المصادر المفتوحة المرخصة (OSINT) في لوحة تحكم تفاعلية واحدة مع خريطة وجدول زمني وجداول تحليلية.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl">
      <body className="min-h-screen bg-[#070b14] text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}
