import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "中途岛战役 · 态势生成台",
  description:
    "以清洗数据与意图/威胁任务为输入，用提示词模板引导生成地图态势界面与统计图",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className="h-full antialiased">
      <body className="flex h-full min-h-0 flex-col overflow-hidden">{children}</body>
    </html>
  );
}
