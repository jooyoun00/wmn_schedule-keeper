import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "월드멀티넷 일정관리",
  description: "월드멀티넷 경영지원팀 일정 자동화 서비스",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
