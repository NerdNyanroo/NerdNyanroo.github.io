import type { Metadata } from "next";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import { Navbar } from "@/components/layout/Navbar";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tıp2Çıkmış | Dönem 2 Çıkmış Sınav Soruları Platformu",
  description:
    "Tıp fakültesi Dönem 2 öğrencileri için yıllara, kurullara ve derslere göre filtrelenebilir çıkmış sınav soruları çalışma ve deneme sınavı platformu.",
};

const themeInitScript = `
(function () {
  try {
    var saved = localStorage.getItem('tip2cikmis_theme');
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (saved === 'dark' || (!saved && prefersDark)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" suppressHydrationWarning className="h-full">
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="flex min-h-full flex-col bg-slate-50 text-slate-900 dark:bg-[#0b1120] dark:text-slate-100">
        <ThemeProvider>
          <Navbar />
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-6 pb-24 sm:px-6 md:pb-12 lg:px-8">
            {children}
          </main>
        </ThemeProvider>
      </body>
    </html>
  );
}
