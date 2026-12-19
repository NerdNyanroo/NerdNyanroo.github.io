"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BarChart3,
  Bookmark,
  CheckCircle2,
  Clock,
  RotateCcw,
  Target,
  Trash2,
  XCircle,
} from "lucide-react";
import { EMPTY_FILTERS, getAccuracyColorClass } from "@/data/constants";
import { useUserStore } from "@/hooks/useUserStore";
import {
  computeDashboardStats,
  encodeFilterParams,
  formatAcademicYear,
  formatDuration,
} from "@/lib/quiz-utils";

export function StatsDashboard() {
  const { store, questions, resetUserProgress } = useUserStore();
  const [confirmResetStep, setConfirmResetStep] = useState<0 | 1>(0);

  const stats = useMemo(
    () => computeDashboardStats(questions, store.progress, store.favorites, store.sessions),
    [questions, store.progress, store.favorites, store.sessions]
  );

  const handleReset = () => {
    if (confirmResetStep === 0) {
      setConfirmResetStep(1);
      return;
    }
    resetUserProgress();
    setConfirmResetStep(0);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6 dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              İlerleme ve Başarı Paneli
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Kurul, ders ve yıl bazında başarı oranlarınızı takip edip zayıf alanlara hızlıca
              odaklanın.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {confirmResetStep === 1 && (
            <button
              type="button"
              onClick={() => setConfirmResetStep(0)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Vazgeç
            </button>
          )}
          <button
            type="button"
            onClick={handleReset}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
              confirmResetStep === 1
                ? "border-rose-600 bg-rose-600 text-white hover:bg-rose-700"
                : "border-slate-200 bg-white text-slate-700 hover:border-rose-300 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            }`}
          >
            {confirmResetStep === 1 ? (
              <>
                <Trash2 className="h-3.5 w-3.5" />
                Eminim, Tüm İlerlemeyi Sıfırla
              </>
            ) : (
              <>
                <RotateCcw className="h-3.5 w-3.5" />
                İlerlemeyi Sıfırla
              </>
            )}
          </button>
        </div>
      </section>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Çözülen Soru</span>
            <Target className="h-4 w-4 text-teal-600 dark:text-teal-400" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
            {stats.answeredUnique}{" "}
            <span className="text-sm font-normal text-slate-400">
              / {stats.totalQuestions}
            </span>
          </p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-teal-600 dark:bg-teal-400"
              style={{ width: `${stats.completionPercent}%` }}
            />
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Kapsam: %{stats.completionPercent}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Genel Doğruluk</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            %{stats.overallAccuracyPercent}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {stats.correctUnique} doğru cevap
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Yanlış Havuzu</span>
            <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
            {stats.wrongPoolCount}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Tekrar bekleyen soru
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Favoriler</span>
            <Bookmark className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
            {stats.favoritesCount}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Kaydedilen soru
          </p>
        </div>

        <div className="col-span-2 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm lg:col-span-1 dark:border-slate-800 dark:bg-slate-900/80">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Tamamlanan Oturum</span>
            <Award className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
            {stats.completedSessionsCount}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Çalışma &amp; deneme kaydı
          </p>
        </div>
      </section>

      {/* Committee & Subject Breakdowns */}
      <div className={`grid gap-6 ${stats.byCommittee.length > 1 ? "lg:grid-cols-2" : ""}`}>
        {stats.byCommittee.length > 1 && (
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900/80">
            <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-50">
              Kurul / Komite Bazlı Başarı
            </h2>
            <div className="space-y-4">
              {stats.byCommittee.map((item) => {
                const color =
                  item.answered > 0
                    ? getAccuracyColorClass(item.accuracyPercent)
                    : {
                        text: "text-slate-400",
                        bar: "bg-slate-300 dark:bg-slate-700",
                        label: "Başlanmadı",
                      };
                const practiceUrl = `/coz?${encodeFilterParams({
                  mode: "study",
                  filters: { ...EMPTY_FILTERS, committees: [item.name] },
                })}`;

                return (
                  <div
                    key={item.name}
                    className="rounded-xl border border-slate-100 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-800/30"
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {item.answered}/{item.total} çözüldü · {item.correct}D / {item.wrong}Y
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className={`text-sm font-bold tabular-nums ${color.text}`}>
                          {item.answered > 0 ? `%${item.accuracyPercent}` : "—"}
                        </span>
                        <Link
                          href={practiceUrl}
                          className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-teal-700 shadow-2xs ring-1 ring-slate-200 transition-colors hover:bg-teal-50 dark:bg-slate-900 dark:text-teal-300 dark:ring-slate-700 dark:hover:bg-slate-800"
                        >
                          Çöz
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-700">
                      <div
                        className={`h-full rounded-full transition-all ${color.bar}`}
                        style={{
                          width: `${item.answered > 0 ? item.accuracyPercent : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900/80">
          <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-50">
            Ders Bazlı Başarı
          </h2>
          <div className={`grid gap-3 ${stats.byCommittee.length <= 1 ? "md:grid-cols-2" : ""}`}>
            {stats.bySubject.map((item) => {
              const color =
                item.answered > 0
                  ? getAccuracyColorClass(item.accuracyPercent)
                  : {
                      text: "text-slate-400",
                      bar: "bg-slate-300 dark:bg-slate-700",
                      label: "Başlanmadı",
                    };
              const practiceUrl = `/coz?${encodeFilterParams({
                mode: "study",
                filters: { ...EMPTY_FILTERS, subjects: [item.name] },
              })}`;

              return (
                <div
                  key={item.name}
                  className="rounded-xl border border-slate-100 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-800/30"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {item.answered}/{item.total} çözüldü · {item.correct}D / {item.wrong}Y
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className={`text-sm font-bold tabular-nums ${color.text}`}>
                        {item.answered > 0 ? `%${item.accuracyPercent}` : "—"}
                      </span>
                      <Link
                        href={practiceUrl}
                        className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-teal-700 shadow-2xs ring-1 ring-slate-200 transition-colors hover:bg-teal-50 dark:bg-slate-900 dark:text-teal-300 dark:ring-slate-700 dark:hover:bg-slate-800"
                      >
                        Çöz
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-700">
                    <div
                      className={`h-full rounded-full transition-all ${color.bar}`}
                      style={{
                        width: `${item.answered > 0 ? item.accuracyPercent : 0}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Year Coverage */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900/80">
        <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-50">
          Sınav Yıllarına Göre Çözüm Kapsamı
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          {stats.byYear.map((yr) => {
            const coverage = yr.total > 0 ? Math.round((yr.answered / yr.total) * 100) : 0;
            return (
              <div
                key={yr.year}
                className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="flex items-center justify-between">
                  <span className="text-base font-bold tabular-nums text-slate-900 dark:text-slate-50">
                    {formatAcademicYear(yr.year)}
                  </span>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {yr.answered}/{yr.total}
                  </span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className="h-full rounded-full bg-teal-600 dark:bg-teal-400"
                    style={{ width: `${coverage}%` }}
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>Kapsam: %{coverage}</span>
                  <span>
                    {yr.answered > 0 ? `Doğruluk: %${yr.accuracyPercent}` : "Çözülmedi"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Sessions */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900/80">
        <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-50">
          Son Tamamlanan Oturumlar
        </h2>

        {store.sessions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center dark:border-slate-700">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Henüz tamamlanmış bir çalışma veya deneme sınavı kaydınız yok.
            </p>
            <Link
              href="/"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950"
            >
              İlk Oturumu Başlat
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2.5 pr-4">Tarih</th>
                  <th className="px-3 py-2.5">Mod</th>
                  <th className="px-3 py-2.5">Filtre</th>
                  <th className="px-3 py-2.5 text-center">D / Y / B</th>
                  <th className="px-3 py-2.5 text-right">Net</th>
                  <th className="px-3 py-2.5 text-right">Başarı</th>
                  <th className="py-2.5 pl-3 text-right">Süre</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {store.sessions.map((session) => (
                  <tr key={session.id} className="text-slate-700 dark:text-slate-200">
                    <td className="whitespace-nowrap py-3 pr-4 text-xs text-slate-500 dark:text-slate-400">
                      {new Date(session.completedAt).toLocaleString("tr-TR", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <span
                        className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                          session.mode === "exam"
                            ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                            : "bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300"
                        }`}
                      >
                        {session.mode === "exam" ? "Deneme" : "Çalışma"}
                      </span>
                    </td>
                    <td className="max-w-[240px] truncate px-3 py-3 text-xs text-slate-600 dark:text-slate-300">
                      {session.filterSummary}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-center text-xs tabular-nums">
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {session.correctCount}
                      </span>{" "}
                      /{" "}
                      <span className="font-semibold text-rose-600 dark:text-rose-400">
                        {session.wrongCount}
                      </span>{" "}
                      / <span className="text-slate-400">{session.blankCount}</span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right font-bold tabular-nums text-teal-700 dark:text-teal-300">
                      {session.netScore}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right font-semibold tabular-nums">
                      %{session.accuracyPercent}
                    </td>
                    <td className="whitespace-nowrap py-3 pl-3 text-right text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatDuration(session.durationSeconds)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
